const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const EMAIL_FROM = process.env.EMAIL_FROM || 'اتلُ • Recitely <onboarding@resend.dev>';

export interface SendEmailResult {
  sent: boolean;
  provider: 'resend' | 'console';
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<SendEmailResult> {
  if (RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: EMAIL_FROM,
          to: [params.to],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });
      if (res.ok) {
        return { sent: true, provider: 'resend' };
      }
      const errText = await res.text();
      console.error('[Email/Resend] Failed:', res.status, errText);
    } catch (err) {
      console.error('[Email/Resend] Error:', err);
    }
  }

  console.log(
    `[Recitely Mail Console Fallback] To: ${params.to} | Subject: ${params.subject}\n${params.text || ''}`,
  );
  return { sent: true, provider: 'console' };
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
  locale: 'ar' | 'en';
}) {
  const isAr = params.locale === 'ar';
  const subject = isAr
    ? 'إعادة تعيين كلمة المرور — اتلُ • Recitely'
    : 'Reset Your Password — اتلُ • Recitely';
  const html = isAr
    ? `<div dir="rtl" style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e7e5e4;border-radius:16px">
         <h2 style="color:#064e3b">مرحباً ${params.name}،</h2>
         <p style="color:#44403c;line-height:1.7">تلقّينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك في <strong style="color:#B2831D">اتلُ • Recitely</strong>. اضغط الزر أدناه لاختيار كلمة مرور جديدة (صالح لمدة 30 دقيقة):</p>
         <p style="text-align:center;margin:24px 0"><a href="${params.resetUrl}" style="background:#065f46;color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold">إعادة تعيين كلمة المرور</a></p>
         <p style="color:#78716c;font-size:12px">إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة بأمان.</p>
       </div>`
    : `<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e7e5e4;border-radius:16px">
         <h2 style="color:#064e3b">Hi ${params.name},</h2>
         <p style="color:#44403c;line-height:1.7">We received a request to reset your <strong>Recitely</strong> password. Click below to set a new password (valid for 30 minutes):</p>
         <p style="text-align:center;margin:24px 0"><a href="${params.resetUrl}" style="background:#065f46;color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold">Reset Password</a></p>
         <p style="color:#78716c;font-size:12px">If you didn't request this, you can safely ignore this email.</p>
       </div>`;
  return sendEmail({
    to: params.to,
    subject,
    html,
    text: `${subject}: ${params.resetUrl}`,
  });
}

export async function sendSessionReminderEmail(params: {
  to: string;
  recipientName: string;
  peerName: string;
  surahNameAr: string;
  sessionUrl: string;
  minutesBefore: number;
  locale: 'ar' | 'en';
}) {
  const isAr = params.locale === 'ar';
  const subject = isAr
    ? `تذكير: جلستك القرآنية مع ${params.peerName} تبدأ خلال ${params.minutesBefore} دقيقة`
    : `Reminder: Your Quran session with ${params.peerName} starts in ${params.minutesBefore} minutes`;
  const html = isAr
    ? `<div dir="rtl" style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e7e5e4;border-radius:16px">
         <h2 style="color:#064e3b">السلام عليكم ${params.recipientName}،</h2>
         <p style="color:#44403c;line-height:1.7">تذكير لطيف بأن جلستك القادمة مع <strong>${params.peerName}</strong> (سورة ${params.surahNameAr}) ستبدأ خلال <strong>${params.minutesBefore} دقيقة</strong>. تُفتح الغرفة قبل الموعد بـ 5 دقائق.</p>
         <p style="text-align:center;margin:24px 0"><a href="${params.sessionUrl}" style="background:#065f46;color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold">الدخول إلى غرفة الجلسة</a></p>
       </div>`
    : `<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e7e5e4;border-radius:16px">
         <h2 style="color:#064e3b">Assalamu Alaikum ${params.recipientName},</h2>
         <p style="color:#44403c;line-height:1.7">Friendly reminder: your Quran session with <strong>${params.peerName}</strong> starts in <strong>${params.minutesBefore} minutes</strong>. The room opens 5 minutes before start time.</p>
         <p style="text-align:center;margin:24px 0"><a href="${params.sessionUrl}" style="background:#065f46;color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold">Open Session Room</a></p>
       </div>`;
  return sendEmail({
    to: params.to,
    subject,
    html,
    text: `${subject} — ${params.sessionUrl}`,
  });
}

export async function sendPaymentReceiptEmail(params: {
  to: string;
  name: string;
  planNameAr: string;
  minutesGranted: number;
  amountFormatted: string;
  locale: 'ar' | 'en';
}) {
  const isAr = params.locale === 'ar';
  const subject = isAr
    ? `إيصال شحن ${params.minutesGranted} دقيقة — اتلُ • Recitely`
    : `Receipt: ${params.minutesGranted} Minutes Added — اتلُ • Recitely`;
  const html = isAr
    ? `<div dir="rtl" style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e7e5e4;border-radius:16px">
         <h2 style="color:#064e3b">شكراً لك ${params.name}!</h2>
         <p style="color:#44403c;line-height:1.7">تم تأكيد دفعتك بنجاح وإضافة <strong>${params.minutesGranted} دقيقة</strong> إلى رصيدك في <strong style="color:#B2831D">اتلُ • Recitely</strong>.</p>
         <p style="color:#44403c"><strong>الباقة:</strong> ${params.planNameAr}<br/><strong>المبلغ:</strong> ${params.amountFormatted}</p>
       </div>`
    : `<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e7e5e4;border-radius:16px">
         <h2 style="color:#064e3b">Thank you, ${params.name}!</h2>
         <p style="color:#44403c;line-height:1.7">Your payment is confirmed and <strong>${params.minutesGranted} minutes</strong> have been added to your Recitely wallet.</p>
         <p style="color:#44403c"><strong>Plan:</strong> ${params.planNameAr}<br/><strong>Amount:</strong> ${params.amountFormatted}</p>
       </div>`;
  return sendEmail({
    to: params.to,
    subject,
    html,
    text: `${subject} — ${params.amountFormatted}`,
  });
}
