'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Gift,
  Receipt,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  BILLING_PLANS,
  formatMoney,
  type BillingPlanDTO,
  type StudentWalletDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';
import { PaymentLogos } from '@/components/PaymentLogos';

export function StudentBillingPanel({
  embedded = false,
  accent = 'emerald',
  returnPath = '/billing',
}: {
  embedded?: boolean;
  accent?: 'emerald' | 'gold';
  returnPath?: string;
}) {
  const isGold = accent === 'gold';
  const { locale, user, loadingAuth, api, refreshUser, announce } = useApp();
  const params = useSearchParams();

  const [wallet, setWallet] = useState<StudentWalletDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadWallet = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getMyWallet();
      setWallet(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load wallet');
    } finally {
      setLoading(false);
    }
  }, [api, user]);

  useEffect(() => {
    if (!loadingAuth) loadWallet();
  }, [loadingAuth, loadWallet]);

  // Verify payment when returning from Moyasar redirect
  useEffect(() => {
    const verifyTx = params.get('verify_tx');
    const cancelled = params.get('cancelled');
    if (cancelled === '1') {
      setError(locale === 'ar' ? 'تم إلغاء عملية الدفع.' : 'Payment was cancelled.');
      window.history.replaceState({}, '', returnPath);
      return;
    }
    if (verifyTx && user) {
      api
        .verifyPayment(verifyTx)
        .then(async (res) => {
          setNotice(
            locale === 'ar'
              ? `تم تأكيد الدفع بنجاح! رصيدك الحالي الآن ${res.minuteBalance} دقيقة.`
              : `Payment confirmed! Your balance is now ${res.minuteBalance} minutes.`,
          );
          await refreshUser();
          await loadWallet();
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : 'Payment verification pending');
        })
        .finally(() => {
          window.history.replaceState({}, '', returnPath);
        });
    }
  }, [params, user, api, locale, refreshUser, loadWallet, returnPath]);

  const handleCheckout = async (plan: BillingPlanDTO) => {
    if (!user) return;
    setBusyPlan(plan.code);
    setError(null);
    setNotice(null);
    try {
      const returnUrl = `${window.location.origin}${returnPath}`;
      const res = await api.createCheckout({
        planCode: plan.code,
        gateway: 'MOYASAR',
        currency: 'SAR',
        returnUrl,
      });

      if (res.mode === 'redirect' && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }

      const msg =
        locale === 'ar'
          ? `تمت إضافة ${plan.minutes} دقيقة إلى رصيدك بنجاح! رصيدك الآن ${res.minuteBalance ?? 0} دقيقة.`
          : `${plan.minutes} minutes added to your wallet! Balance: ${res.minuteBalance ?? 0} min.`;
      setNotice(msg);
      announce(msg, 'polite');
      await refreshUser();
      await loadWallet();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setBusyPlan(null);
    }
  };

  const plans = wallet?.plans ?? BILLING_PLANS;
  const monthlyPlans = plans.filter((p) => p.type === 'SUBSCRIPTION');
  const topupPlans = plans.filter((p) => p.type === 'TOPUP');
  const currency: 'SAR' = 'SAR';

  return (
    <div className={embedded ? '' : 'mx-auto max-w-6xl px-4 py-8 sm:px-6'}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/60 bg-gold-50 px-3 py-1 text-xs font-bold text-emerald-950">
            <Wallet aria-hidden="true" className="h-3.5 w-3.5 text-emerald-800" />
            {locale === 'ar' ? 'محفظة الدقائق والباقات' : 'Minutes Wallet & Plans'}
          </span>
          {embedded ? (
            <h2 className="mt-2 text-xl font-extrabold text-emerald-950 sm:text-2xl">
              {locale === 'ar'
                ? 'باقات التسميع المباشر ورصيد الدقائق'
                : 'Live Recitation Plans & Top-Up Minutes'}
            </h2>
          ) : (
            <h1 className="mt-2 text-2xl font-extrabold text-emerald-950 sm:text-3xl">
              {locale === 'ar'
                ? 'باقات التسميع المباشر ورصيد الدقائق'
                : 'Live Recitation Plans & Top-Up Minutes'}
            </h1>
          )}
          <p className="mt-1 text-sm text-stone-600">
            {locale === 'ar'
              ? 'اختر باقة شهرية منتظمة أو اشحن دقائق بصلاحية مفتوحة — وتذكّر أن لديك تجربتين مجانيتين (10 دقائق) مع المعلمين الجدد.'
              : 'Choose a monthly minute plan or buy no-expiry top-up minutes — plus 2 free 10-minute trials with new teachers.'}
          </p>
        </div>

        {user ? (
          <div
            className={`flex items-center gap-3 rounded-2xl border px-5 py-3.5 shadow-sm ${
              isGold
                ? 'border-gold-400/80 bg-[#FBF6EA] text-[#7A540E]'
                : 'border-emerald-800/20 bg-emerald-950 text-white'
            }`}
          >
            <div>
              <p className={`text-[11px] font-semibold ${isGold ? 'text-[#8A6D3B]' : 'text-emerald-200'}`}>
                {locale === 'ar' ? 'رصيدك الحالي' : 'Current Balance'}
              </p>
              <p className={`text-2xl font-extrabold ${isGold ? 'text-[#A37414]' : 'text-gold-300'}`}>
                {wallet?.minuteBalance ?? user.minuteBalance ?? 0}{' '}
                <span className={`text-xs font-bold ${isGold ? 'text-[#7A540E]' : 'text-white'}`}>
                  {locale === 'ar' ? 'دقيقة' : 'min'}
                </span>
              </p>
            </div>
            <div className={`h-9 w-px ${isGold ? 'bg-gold-400/40' : 'bg-white/20'}`} />
            <div className="text-xs">
              <p className={`inline-flex items-center gap-1 font-bold ${isGold ? 'text-[#7A540E]' : 'text-emerald-200'}`}>
                <Gift aria-hidden="true" className={`h-3.5 w-3.5 ${isGold ? 'text-[#B2831D]' : 'text-gold-300'}`} />
                {locale === 'ar'
                  ? `تجارب مجانية: ${wallet?.freeTrialsRemaining ?? user.freeTrialsRemaining ?? 0}/2`
                  : `Free trials: ${wallet?.freeTrialsRemaining ?? user.freeTrialsRemaining ?? 0}/2`}
              </p>
              {wallet?.activePlanCode && (
                <p className={`mt-0.5 text-[11px] ${isGold ? 'text-[#8A6112]' : 'text-white/80'}`}>
                  {locale === 'ar' ? 'باقة نشطة ✓' : 'Active Plan ✓'}
                </p>
              )}
            </div>
          </div>
        ) : (
          <Link
            href="/auth"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-900"
          >
            {locale === 'ar' ? 'سجّل الدخول للشحن' : 'Sign In to Subscribe'}
          </Link>
        )}
      </div>

      {/* Notices */}
      {notice && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-400 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950"
        >
          <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-900"
        >
          {error}
        </div>
      )}

      {/* Single Unified Payment Gateway Bar (Saudi Arabia & Worldwide) */}
      <section className="mt-6 rounded-2xl border border-parchment-300 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <CreditCard aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800" />
            <div>
              <p className="text-xs font-extrabold text-emerald-950">
                {locale === 'ar'
                  ? 'الدفع الإلكتروني داخل السعودية وحول العالم'
                  : 'Electronic Payments in Saudi Arabia & Worldwide'}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-600">
                {locale === 'ar'
                  ? 'يُقبل الدفع بـ مدى، Apple Pay، STC Bank، وبطاقات Visa وMastercard الدولية من أي دولة في العالم.'
                  : 'Accepts mada, Apple Pay, STC Bank, and international Visa & Mastercard from any country worldwide.'}
              </p>
            </div>
          </div>
          <PaymentLogos />
        </div>
        {wallet && !wallet.gateways.moyasar && (
          <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900">
            {locale === 'ar'
              ? '⚡ وضع التجربة (Sandbox) مفعّل حالياً لاختبار الشحن الفوري بدون خصم حقيقي — وبمجرد إضافة مفتاح MOYASAR_SECRET_KEY ينتقل الدفع تلقائياً إلى البوابة الحية.'
              : '⚡ Sandbox test mode is active — adding MOYASAR_SECRET_KEY automatically switches checkout to live hosted payments.'}
          </p>
        )}
      </section>

      {/* Monthly Minute Plans */}
      <section className="mt-7">
        <div className="flex items-center gap-2">
          <Sparkles aria-hidden="true" className="h-5 w-5 text-gold-600" />
          <h3 className="text-lg font-extrabold text-emerald-950">
            {locale === 'ar' ? 'الباقات الشهرية (أفضل سعر للدقيقة)' : 'Monthly Minute Plans'}
          </h3>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {monthlyPlans.map((plan) => {
            const isPopular = plan.code === 'PLAN_150_MONTHLY';
            const priceMinor = currency === 'SAR' ? plan.priceSarHalala : plan.priceUsdCents;
            return (
              <div
                key={plan.code}
                className={`relative flex flex-col justify-between rounded-3xl border p-6 shadow-sm transition hover:shadow-md ${
                  isPopular
                    ? isGold
                      ? 'border-[#B2831D] bg-gradient-to-b from-gold-50 to-white ring-2 ring-gold-400/35'
                      : 'border-emerald-800 bg-gradient-to-b from-emerald-50/70 to-white ring-2 ring-emerald-800/15'
                    : 'border-parchment-300 bg-white'
                }`}
              >
                <div>
                  {plan.badgeAr && (
                    <span className="inline-flex rounded-full bg-gold-400 px-3 py-0.5 text-[11px] font-extrabold text-emerald-950">
                      {locale === 'ar' ? plan.badgeAr : plan.badgeEn}
                    </span>
                  )}
                  <h4 className="mt-2 text-lg font-extrabold text-emerald-950">
                    {locale === 'ar' ? plan.nameAr : plan.nameEn}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    {locale === 'ar' ? plan.descAr : plan.descEn}
                  </p>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-emerald-950">
                      {formatMoney(priceMinor, currency, locale)}
                    </span>
                    <span className="text-xs font-semibold text-stone-500">
                      / {locale === 'ar' ? 'شهرياً' : 'month'}
                    </span>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">
                    <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                    {plan.minutes} {locale === 'ar' ? 'دقيقة مباشرة مع أي معلم' : 'live minutes with any teacher'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!user || busyPlan !== null}
                  onClick={() => handleCheckout(plan)}
                  className={`mt-6 min-h-[46px] w-full rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:opacity-50 ${
                    isPopular
                      ? isGold
                        ? 'border-2 border-[#C89B3C] bg-[#F5E8C8] text-[#7A540E] hover:bg-[#EFE0BA]'
                        : 'bg-emerald-800 text-white hover:bg-emerald-900'
                      : isGold
                        ? 'border border-[#C89B3C] bg-white text-[#8A6112] hover:bg-[#FBF6EA]'
                        : 'border border-emerald-800 bg-white text-emerald-900 hover:bg-emerald-800 hover:text-white'
                  }`}
                >
                  {busyPlan === plan.code
                    ? '...'
                    : locale === 'ar'
                      ? 'اشترك الآن'
                      : 'Subscribe Now'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* No-Expiry Top-Up Packs */}
      <section className="mt-8">
        <div className="flex items-center gap-2">
          <Zap aria-hidden="true" className="h-5 w-5 text-emerald-800" />
          <h3 className="text-lg font-extrabold text-emerald-950">
            {locale === 'ar'
              ? 'شحن دقائق إضافية (صلاحية مفتوحة بدون انتهاء)'
              : 'Top-Up Minute Packs (Never Expire)'}
          </h3>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {topupPlans.map((plan) => {
            const priceMinor = currency === 'SAR' ? plan.priceSarHalala : plan.priceUsdCents;
            return (
              <div
                key={plan.code}
                className="flex flex-col justify-between rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-extrabold text-emerald-950">
                      {locale === 'ar' ? plan.nameAr : plan.nameEn}
                    </h4>
                    {plan.badgeAr && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-900">
                        {locale === 'ar' ? plan.badgeAr : plan.badgeEn}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    {locale === 'ar' ? plan.descAr : plan.descEn}
                  </p>
                  <p className="mt-3 text-2xl font-extrabold text-emerald-950">
                    {formatMoney(priceMinor, currency, locale)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!user || busyPlan !== null}
                  onClick={() => handleCheckout(plan)}
                  className={`mt-4 min-h-[44px] w-full rounded-xl border px-4 py-2 text-xs font-extrabold transition disabled:opacity-50 ${
                    isGold
                      ? 'border-[#C89B3C] bg-[#FBF6EA] text-[#7A540E] hover:bg-[#F5E8C8]'
                      : 'border-parchment-300 bg-parchment-100 text-emerald-950 hover:bg-emerald-800 hover:text-white'
                  }`}
                >
                  {busyPlan === plan.code
                    ? '...'
                    : locale === 'ar'
                      ? `شحن ${plan.minutes} دقيقة الآن`
                      : `Top Up ${plan.minutes} Minutes`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trust & Refund Policy Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-800/15 bg-emerald-50/70 px-5 py-3.5 text-xs text-emerald-950">
        <span className="inline-flex items-center gap-2 font-semibold">
          <ShieldCheck aria-hidden="true" className="h-4 w-4 text-emerald-800" />
          {locale === 'ar'
            ? 'إلغاء مجاني قبل الموعد بساعتين مع استرجاع الدقائق تلقائياً إلى رصيدك.'
            : 'Free cancellation up to 2 hours before your lesson with instant minute refund.'}
        </span>
        <Link href="/legal/refund" className="font-bold text-emerald-800 hover:underline">
          {locale === 'ar' ? 'سياسة الإلغاء والاسترداد ←' : 'Cancellation & Refund Policy →'}
        </Link>
      </div>

      {/* Wallet Ledger & Transactions History */}
      {user && !loading && wallet && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
              <Clock aria-hidden="true" className="h-4 w-4 text-emerald-800" />
              {locale === 'ar' ? 'سجل حركات رصيد الدقائق' : 'Minute Balance Ledger'}
            </h3>
            {wallet.ledger.length === 0 ? (
              <p className="mt-4 text-xs text-stone-500">
                {locale === 'ar' ? 'لا توجد حركات رصيد بعد.' : 'No ledger entries yet.'}
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {wallet.ledger.slice(0, 10).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl border border-parchment-200 bg-parchment-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-emerald-950">{entry.note || entry.reason}</p>
                      <p className="text-[10px] text-stone-500">
                        {new Date(entry.createdAt).toLocaleString(
                          locale === 'ar' ? 'ar-SA' : 'en-US',
                          { dateStyle: 'medium', timeStyle: 'short' },
                        )}
                      </p>
                    </div>
                    <div className="text-end">
                      <p
                        className={`font-extrabold ${
                          entry.deltaMinutes >= 0 ? 'text-emerald-700' : 'text-amber-800'
                        }`}
                      >
                        {entry.deltaMinutes >= 0 ? `+${entry.deltaMinutes}` : entry.deltaMinutes}{' '}
                        {locale === 'ar' ? 'د' : 'm'}
                      </p>
                      <p className="text-[10px] text-stone-500">
                        {locale === 'ar' ? `الرصيد: ${entry.balanceAfter} د` : `Bal: ${entry.balanceAfter}m`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
              <Receipt aria-hidden="true" className="h-4 w-4 text-emerald-800" />
              {locale === 'ar' ? 'فواتيرك ومدفوعاتك' : 'Invoices & Payments'}
            </h3>
            {wallet.transactions.length === 0 ? (
              <p className="mt-4 text-xs text-stone-500">
                {locale === 'ar' ? 'لم تُجرِ أي عمليات دفع بعد.' : 'No payments yet.'}
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {wallet.transactions.slice(0, 10).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-xl border border-parchment-200 bg-parchment-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-emerald-950">
                        {tx.minutesGranted} {locale === 'ar' ? 'دقيقة' : 'min'} • {tx.gateway}
                      </p>
                      <p className="text-[10px] text-stone-500">
                        {new Date(tx.createdAt).toLocaleDateString(
                          locale === 'ar' ? 'ar-SA' : 'en-US',
                          { dateStyle: 'medium' },
                        )}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="font-extrabold text-emerald-950">
                        {formatMoney(tx.amountMinor, tx.currency, locale)}
                      </p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          tx.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {tx.status === 'PAID'
                          ? locale === 'ar'
                            ? 'مدفوعة'
                            : 'Paid'
                          : tx.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
