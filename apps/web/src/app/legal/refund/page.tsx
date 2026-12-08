'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { BrandName } from '@/components/BrandName';

export default function RefundPage() {
  const { locale } = useApp();
  const isAr = locale === 'ar';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm sm:p-10">
        <h1 className="text-2xl font-extrabold text-emerald-950">
          {isAr ? (
            <>
              سياسة الإلغاء والاسترداد — <BrandName size="xl" />
            </>
          ) : (
            <>
              Cancellation &amp; Refund Policy — <BrandName size="xl" />
            </>
          )}
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          {isAr ? 'آخر تحديث: ديسمبر 2026' : 'Last updated: December 2026'}
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '1. إلغاء الجلسات المجدولة' : '1. Cancelling Scheduled Lessons'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'يمكن للطالب إلغاء أي جلسة مجدولة مجاناً قبل موعدها بساعتين (2 ساعة) على الأقل، ولا يُخصم أي رصيد من دقائقه. في حال تغيّب المعلم أو حدوث عطل تقني مؤكد، تُعاد الدقائق فوراً مع رصيد تعويضي.'
                : 'Students may cancel any scheduled lesson free of charge at least 2 hours before start time with zero minute deduction. If a teacher is absent or a verified technical issue occurs, minutes are immediately restored.'}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '2. استرداد الباقات والشحن' : '2. Plan & Top-Up Refunds'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'يحق للطالب استرداد المبلغ كاملاً خلال 7 أيام من تاريخ الشراء إذا لم تُستخدم أي دقائق مدفوعة من الباقة. في حال استخدام جزء من الدقائق، يتم احتساب استرداد نسبي للرصيد غير المستخدم عبر نفس وسيلة الدفع الأصلية خلال 5–10 أيام عمل.'
                : 'Full refunds are available within 7 days of purchase if no paid minutes have been used. For partially used plans, pro-rated refunds for unused balance are processed back to the original payment method within 5–10 business days.'}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '3. كيفية تقديم طلب استرداد' : '3. How to Request a Refund'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'تواصل معنا عبر support@recitely.app مع ذكر رقم الفاتورة أو البريد الإلكتروني المسجّل، وسيتولى فريق الدعم معالجة طلبك خلال 24 ساعة.'
                : 'Email support@recitely.app with your invoice reference or registered email, and our team will resolve your request within 24 hours.'}
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-parchment-200 pt-5 text-xs font-bold">
          <Link href="/billing" className="text-emerald-800 hover:underline">
            {isAr ? 'الباقات ورصيد الدقائق' : 'Plans & Minutes Wallet'}
          </Link>
          <span className="text-stone-300">•</span>
          <Link href="/legal/terms" className="text-emerald-800 hover:underline">
            {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
          </Link>
          <span className="text-stone-300">•</span>
          <Link href="/legal/privacy" className="text-emerald-800 hover:underline">
            {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
          </Link>
        </div>
      </div>
    </div>
  );
}
