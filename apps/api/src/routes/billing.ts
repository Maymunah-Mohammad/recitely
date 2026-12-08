import crypto from 'crypto';
import { Router } from 'express';
import {
  BILLING_PLANS,
  createCheckoutSchema,
  formatMoney,
  getBillingPlan,
  type PaymentGateway,
  type PaymentTransactionDTO,
} from '@recitly/shared';
import { getUserFreeTrialState, prisma } from '../db';
import { requireAuth, requireTeacher } from '../auth';
import { sendPaymentReceiptEmail } from '../notifications';

export const billingRouter = Router();

function serializeTx(tx: {
  id: string;
  gateway: string;
  planCode: string;
  planType: string;
  minutesGranted: number;
  amountMinor: number;
  currency: string;
  status: string;
  externalId: string | null;
  checkoutUrl: string | null;
  paidAt: Date | null;
  createdAt: Date;
}): PaymentTransactionDTO {
  return {
    id: tx.id,
    gateway: (tx.gateway === 'MOYASAR' || tx.gateway === 'STRIPE'
      ? tx.gateway
      : 'SANDBOX') as PaymentGateway,
    planCode: tx.planCode,
    planType: tx.planType === 'TOPUP' ? 'TOPUP' : 'SUBSCRIPTION',
    minutesGranted: tx.minutesGranted,
    amountMinor: tx.amountMinor,
    currency: tx.currency === 'USD' ? 'USD' : 'SAR',
    status:
      tx.status === 'PAID' || tx.status === 'FAILED' || tx.status === 'REFUNDED'
        ? tx.status
        : 'PENDING',
    externalId: tx.externalId,
    checkoutUrl: tx.checkoutUrl,
    paidAt: tx.paidAt ? tx.paidAt.toISOString() : null,
    createdAt: tx.createdAt.toISOString(),
  };
}

function getGatewayAvailability() {
  return {
    moyasar: Boolean(process.env.MOYASAR_SECRET_KEY),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    sandbox: process.env.NODE_ENV !== 'production' || Boolean(process.env.ALLOW_SANDBOX_BILLING),
  };
}

/**
 * Idempotently settles a PAID PaymentTransaction: credits student minuteBalance,
 * sets activePlanCode / planRenewsAt (for monthly plans), logs MinuteLedgerEntry,
 * and sends a receipt email.
 */
async function settlePaidTransaction(transactionId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: { user: true },
    });
    if (!existing) return null;
    if (existing.status === 'PAID') {
      return { transaction: existing, user: existing.user, alreadyPaid: true };
    }

    const paidAt = new Date();
    const updatedTx = await tx.paymentTransaction.update({
      where: { id: existing.id },
      data: { status: 'PAID', paidAt },
    });

    const newBalance = existing.user.minuteBalance + existing.minutesGranted;
    const isSub = existing.planType === 'SUBSCRIPTION';
    const renewsAt = isSub ? new Date(Date.now() + 30 * 24 * 60 * 60_000) : existing.user.planRenewsAt;

    const updatedUser = await tx.user.update({
      where: { id: existing.userId },
      data: {
        minuteBalance: newBalance,
        ...(isSub ? { activePlanCode: existing.planCode, planRenewsAt: renewsAt } : {}),
      },
    });

    const plan = getBillingPlan(existing.planCode);
    await tx.minuteLedgerEntry.create({
      data: {
        userId: existing.userId,
        deltaMinutes: existing.minutesGranted,
        balanceAfter: newBalance,
        reason: isSub ? 'PLAN_PURCHASE' : 'TOPUP_PURCHASE',
        referenceId: existing.id,
        note: plan ? plan.nameAr : existing.planCode,
      },
    });

    return { transaction: updatedTx, user: updatedUser, alreadyPaid: false };
  });

  if (result && !result.alreadyPaid) {
    const plan = getBillingPlan(result.transaction.planCode);
    const locale = result.user.preferredLocale === 'en' ? 'en' : 'ar';
    const currency = result.transaction.currency === 'USD' ? 'USD' : 'SAR';
    sendPaymentReceiptEmail({
      to: result.user.email,
      name: result.user.name,
      planNameAr: plan ? (locale === 'ar' ? plan.nameAr : plan.nameEn) : result.transaction.planCode,
      minutesGranted: result.transaction.minutesGranted,
      amountFormatted: formatMoney(result.transaction.amountMinor, currency, locale),
      locale,
    }).catch(() => {});
  }

  return result;
}

// Public Plans & Gateway Availability
billingRouter.get('/plans', (_req, res) => {
  return res.json({
    plans: BILLING_PLANS,
    gateways: getGatewayAvailability(),
  });
});

// Logged-in Student Wallet, Transactions & Minute Ledger
billingRouter.get('/wallet', requireAuth, async (req, res) => {
  const userId = req.auth!.userId;
  const [user, transactions, ledger, trialState] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.paymentTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
    prisma.minuteLedgerEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    getUserFreeTrialState(userId),
  ]);

  if (!user) return res.status(404).json({ error: 'User not found' });

  return res.json({
    minuteBalance: user.minuteBalance,
    activePlanCode: user.activePlanCode,
    planRenewsAt: user.planRenewsAt ? user.planRenewsAt.toISOString() : null,
    freeTrialsRemaining: trialState.freeTrialsRemaining,
    gateways: getGatewayAvailability(),
    plans: BILLING_PLANS,
    transactions: transactions.map(serializeTx),
    ledger: ledger.map((e) => ({
      id: e.id,
      deltaMinutes: e.deltaMinutes,
      balanceAfter: e.balanceAfter,
      reason: e.reason,
      referenceId: e.referenceId,
      note: e.note,
      createdAt: e.createdAt.toISOString(),
    })),
  });
});

// Create Checkout Session (Moyasar Invoice | Stripe Checkout | Sandbox Instant Credit)
billingRouter.post('/checkout', requireAuth, async (req, res) => {
  const parsed = createCheckoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'بيانات الدفع غير صالحة', details: parsed.error.flatten() });
  }

  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const plan = getBillingPlan(parsed.data.planCode);
  if (!plan) return res.status(404).json({ error: 'الباقة المطلوبة غير موجودة' });

  const requestedGateway = parsed.data.gateway;
  const currency: 'SAR' | 'USD' =
    parsed.data.currency ?? (requestedGateway === 'STRIPE' ? 'USD' : 'SAR');
  const amountMinor = currency === 'SAR' ? plan.priceSarHalala : plan.priceUsdCents;
  const webBase = (process.env.WEB_URL || 'http://localhost:3001').replace(/\/+$/, '');
  const returnBase = parsed.data.returnUrl || `${webBase}/billing`;

  // 1) Live Moyasar Hosted Invoice (mada, Apple Pay, STC Pay, Visa/MC)
  if (requestedGateway === 'MOYASAR' && process.env.MOYASAR_SECRET_KEY) {
    const txRecord = await prisma.paymentTransaction.create({
      data: {
        userId: user.id,
        gateway: 'MOYASAR',
        planCode: plan.code,
        planType: plan.type,
        minutesGranted: plan.minutes,
        amountMinor,
        currency: 'SAR',
        status: 'PENDING',
      },
    });

    const authHeader = `Basic ${Buffer.from(`${process.env.MOYASAR_SECRET_KEY}:`).toString('base64')}`;
    const callbackUrl = `${returnBase}?verify_tx=${txRecord.id}`;

    try {
      const moyasarRes = await fetch('https://api.moyasar.com/v1/invoices', {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: plan.priceSarHalala,
          currency: 'SAR',
          description: `اتلُ Recitely — ${plan.nameAr} (${plan.minutes} دقيقة)`,
          callback_url: callbackUrl,
          success_url: callbackUrl,
          back_url: `${returnBase}?cancelled=1`,
          metadata: {
            transactionId: txRecord.id,
            userId: user.id,
            planCode: plan.code,
          },
        }),
      });

      const moyasarJson = (await moyasarRes.json()) as {
        id?: string;
        url?: string;
        message?: string;
      };
      if (!moyasarRes.ok || !moyasarJson.url) {
        await prisma.paymentTransaction.update({
          where: { id: txRecord.id },
          data: { status: 'FAILED' },
        });
        return res
          .status(502)
          .json({ error: moyasarJson.message || 'تعذّر إنشاء فاتورة مُيسّر حالياً' });
      }

      const updated = await prisma.paymentTransaction.update({
        where: { id: txRecord.id },
        data: {
          externalId: moyasarJson.id || null,
          checkoutUrl: moyasarJson.url,
        },
      });

      return res.json({
        mode: 'redirect',
        checkoutUrl: moyasarJson.url,
        transaction: serializeTx(updated),
      });
    } catch (err) {
      console.error('[Billing/Moyasar] error:', err);
      await prisma.paymentTransaction.update({
        where: { id: txRecord.id },
        data: { status: 'FAILED' },
      });
      return res.status(502).json({ error: 'تعذّر الاتصال ببوابة مُيسّر' });
    }
  }

  // 2) Live Stripe Checkout Session (Global Visa/MC/Apple Pay)
  if (requestedGateway === 'STRIPE' && process.env.STRIPE_SECRET_KEY) {
    const txRecord = await prisma.paymentTransaction.create({
      data: {
        userId: user.id,
        gateway: 'STRIPE',
        planCode: plan.code,
        planType: plan.type,
        minutesGranted: plan.minutes,
        amountMinor,
        currency,
        status: 'PENDING',
      },
    });

    const form = new URLSearchParams({
      mode: 'payment',
      'payment_method_types[0]': 'card',
      success_url: `${returnBase}?verify_tx=${txRecord.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnBase}?cancelled=1`,
      customer_email: user.email,
      'line_items[0][price_data][currency]': currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': String(amountMinor),
      'line_items[0][price_data][product_data][name]': `Recitely — ${plan.nameEn} (${plan.minutes} min)`,
      'line_items[0][quantity]': '1',
      'metadata[transactionId]': txRecord.id,
      'metadata[userId]': user.id,
      'metadata[planCode]': plan.code,
    });

    try {
      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      const stripeJson = (await stripeRes.json()) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };
      if (!stripeRes.ok || !stripeJson.url) {
        await prisma.paymentTransaction.update({
          where: { id: txRecord.id },
          data: { status: 'FAILED' },
        });
        return res
          .status(502)
          .json({ error: stripeJson.error?.message || 'تعذّر إنشاء جلسة دفع Stripe' });
      }

      const updated = await prisma.paymentTransaction.update({
        where: { id: txRecord.id },
        data: {
          externalId: stripeJson.id || null,
          checkoutUrl: stripeJson.url,
        },
      });

      return res.json({
        mode: 'redirect',
        checkoutUrl: stripeJson.url,
        transaction: serializeTx(updated),
      });
    } catch (err) {
      console.error('[Billing/Stripe] error:', err);
      await prisma.paymentTransaction.update({
        where: { id: txRecord.id },
        data: { status: 'FAILED' },
      });
      return res.status(502).json({ error: 'تعذّر الاتصال ببوابة Stripe' });
    }
  }

  // 3) Sandbox Instant Test Checkout (when live keys aren't set in dev/staging)
  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_SANDBOX_BILLING) {
    return res.status(503).json({
      error:
        requestedGateway === 'MOYASAR'
          ? 'مفاتيح بوابة مُيسّر غير مهيأة بعد على الخادم'
          : 'مفاتيح بوابة Stripe غير مهيأة بعد على الخادم',
    });
  }

  const sandboxTx = await prisma.paymentTransaction.create({
    data: {
      userId: user.id,
      gateway: requestedGateway,
      planCode: plan.code,
      planType: plan.type,
      minutesGranted: plan.minutes,
      amountMinor,
      currency,
      status: 'PENDING',
      externalId: `sandbox_${crypto.randomBytes(8).toString('hex')}`,
    },
  });

  const settled = await settlePaidTransaction(sandboxTx.id);
  if (!settled) return res.status(500).json({ error: 'Failed to settle sandbox payment' });

  return res.json({
    mode: 'instant',
    transaction: serializeTx(settled.transaction),
    minuteBalance: settled.user.minuteBalance,
  });
});

// Verify payment after redirect return from Moyasar or Stripe
billingRouter.post('/verify', requireAuth, async (req, res) => {
  const transactionId = typeof req.body?.transactionId === 'string' ? req.body.transactionId : '';
  if (!transactionId) return res.status(400).json({ error: 'Missing transactionId' });

  const txRecord = await prisma.paymentTransaction.findUnique({ where: { id: transactionId } });
  if (!txRecord || txRecord.userId !== req.auth!.userId) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  if (txRecord.status === 'PAID') {
    const user = await prisma.user.findUnique({ where: { id: txRecord.userId } });
    return res.json({
      transaction: serializeTx(txRecord),
      minuteBalance: user?.minuteBalance ?? 0,
    });
  }

  if (txRecord.gateway === 'MOYASAR' && process.env.MOYASAR_SECRET_KEY && txRecord.externalId) {
    const authHeader = `Basic ${Buffer.from(`${process.env.MOYASAR_SECRET_KEY}:`).toString('base64')}`;
    const r = await fetch(`https://api.moyasar.com/v1/invoices/${txRecord.externalId}`, {
      headers: { Authorization: authHeader },
    });
    if (r.ok) {
      const json = (await r.json()) as { status?: string };
      if (json.status === 'paid') {
        const settled = await settlePaidTransaction(txRecord.id);
        if (settled) {
          return res.json({
            transaction: serializeTx(settled.transaction),
            minuteBalance: settled.user.minuteBalance,
          });
        }
      }
    }
  }

  if (txRecord.gateway === 'STRIPE' && process.env.STRIPE_SECRET_KEY && txRecord.externalId) {
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${txRecord.externalId}`, {
      headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
    });
    if (r.ok) {
      const json = (await r.json()) as { payment_status?: string };
      if (json.payment_status === 'paid') {
        const settled = await settlePaidTransaction(txRecord.id);
        if (settled) {
          return res.json({
            transaction: serializeTx(settled.transaction),
            minuteBalance: settled.user.minuteBalance,
          });
        }
      }
    }
  }

  return res.status(402).json({ error: 'لم يتم تأكيد الدفع بعد — حاول مرة أخرى بعد لحظات' });
});

// Moyasar Webhook (Production)
billingRouter.post('/moyasar/webhook', async (req, res) => {
  const secretToken = process.env.MOYASAR_WEBHOOK_SECRET;
  if (secretToken && req.body?.secret_token !== secretToken) {
    return res.status(401).json({ error: 'Invalid Moyasar webhook secret' });
  }
  const txId = req.body?.data?.metadata?.transactionId;
  const status = req.body?.data?.status;
  if (txId && status === 'paid') {
    await settlePaidTransaction(String(txId));
  }
  return res.json({ received: true });
});

// Stripe Webhook (Production)
billingRouter.post('/stripe/webhook', async (req, res) => {
  const event = req.body as {
    type?: string;
    data?: { object?: { metadata?: { transactionId?: string }; payment_status?: string } };
  };
  if (
    event?.type === 'checkout.session.completed' &&
    event.data?.object?.payment_status === 'paid' &&
    event.data?.object?.metadata?.transactionId
  ) {
    await settlePaidTransaction(event.data.object.metadata.transactionId);
  }
  return res.json({ received: true });
});

// Teacher Earnings & Payouts Ledger
billingRouter.get('/teacher-earnings', requireAuth, requireTeacher, async (req, res) => {
  const teacherId = req.auth!.userId;
  const [profile, earnings] = await Promise.all([
    prisma.teacherProfile.findUnique({ where: { userId: teacherId } }),
    prisma.teacherEarning.findMany({
      where: { teacherId },
      include: {
        session: {
          select: {
            surahNumber: true,
            student: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);

  let totalMinutesEarned = 0;
  let pendingAmountHalala = 0;
  let paidAmountHalala = 0;

  for (const e of earnings) {
    totalMinutesEarned += e.minutesEarned;
    if (e.status === 'PAID') paidAmountHalala += e.amountHalala;
    else pendingAmountHalala += e.amountHalala;
  }

  return res.json({
    ratePerMinuteHalala: profile?.ratePerMinuteHalala ?? 150,
    totalMinutesEarned,
    pendingAmountHalala,
    paidAmountHalala,
    totalAmountHalala: pendingAmountHalala + paidAmountHalala,
    earnings: earnings.map((e) => ({
      id: e.id,
      teacherId: e.teacherId,
      sessionId: e.sessionId,
      surahNumber: e.session?.surahNumber,
      studentName: e.session?.student?.name,
      minutesEarned: e.minutesEarned,
      amountHalala: e.amountHalala,
      currency: 'SAR' as const,
      status: e.status === 'PAID' ? ('PAID' as const) : ('PENDING' as const),
      paidAt: e.paidAt ? e.paidAt.toISOString() : null,
      payoutRef: e.payoutRef,
      createdAt: e.createdAt.toISOString(),
    })),
  });
});
