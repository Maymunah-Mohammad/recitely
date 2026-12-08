'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { BrandName } from '@/components/BrandName';

export default function TermsPage() {
  const { locale } = useApp();
  const isAr = locale === 'ar';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm sm:p-10">
        <h1 className="text-2xl font-extrabold text-emerald-950">
          {isAr ? (
            <>
              الشروط والأحكام — <BrandName size="xl" />
            </>
          ) : (
            <>
              Terms &amp; Conditions — <BrandName size="xl" />
            </>
          )}
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          {isAr ? 'آخر تحديث: ديسمبر 2026' : 'Last updated: December 2026'}
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '1. نطاق الخدمة' : '1. Scope of Service'}
            </h2>
            <p className="mt-1">
              {isAr ? (
                <>
                  منصة <BrandName size="sm" /> تقدّم جلسات تعليم وتسميع القرآن الكريم وتصحيح التلاوة والتجويد المباشرة (1-on-1) بين الطلاب ومعلمي القرآن الكريم المعتمدين عبر الويب وتطبيقات الجوال.
                </>
              ) : (
                <>
                  <BrandName size="sm" /> provides live 1-on-1 Quran recitation, memorization (Hifz), and Tajweed lessons connecting students with verified Quran teachers across Web and Mobile apps.
                </>
              )}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '2. الحسابات والأهلية' : '2. Accounts & Eligibility'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'يلتزم المستخدم بتقديم معلومات صحيحة عند التسجيل والحفاظ على سرية بيانات دخوله. يتعهد المعلم المجاز بصحة شهادة الإجازة المرفقة ومطابقتها للروايات المختارة، وتحتفظ الإدارة بحق التحقق من الشهادات أو تعليق الحساب عند المخالفة.'
                : 'Users agree to provide accurate registration information and safeguard their credentials. Ijazah-certified teachers warrant the authenticity of uploaded certificates, subject to administrative verification.'}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '3. آداب الجلسة وضبط الجودة' : '3. Session Conduct & Quality Assurance'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'يلتزم الطالب والمعلم باحترام وقت الجلسة والآداب الإسلامية. تتابع المنصة مؤشرات الجودة والالتزام بالمواعيد والبلاغات، وقد تقوم بتفعيل التسجيل الصوتي للجلسات مستقبلاً لأغراض ضبط الجودة والتدريب فقط وفق ضوابط خصوصية صارمة.'
                : 'Both students and teachers must maintain respectful conduct and punctuality. Recitely monitors quality indicators, punctuality, and reports, and may enable cloud audio recording strictly for quality assurance.'}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '4. الباقات والمدفوعات' : '4. Plans & Payments'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'تُعالج جميع المدفوعات عبر بوابة الدفع المرخّصة مُيسّر (Moyasar) في المملكة العربية السعودية (مدى، Apple Pay، STC Bank، وبطاقات Visa وMastercard الدولية). يُخصم رصيد الدقائق فقط عند إتمام الجلسات المدفوعة، بينما تبقى الجلسات التجريبية (10 دقائق) مجانية بالكامل.'
                : 'All payments are processed securely via Moyasar, a licensed payment gateway in Saudi Arabia (mada, Apple Pay, STC Bank, and international Visa/Mastercard). Minutes are deducted only upon completed paid sessions; 10-minute trial lessons remain completely free.'}
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-parchment-200 pt-5 text-xs font-bold">
          <Link href="/legal/privacy" className="text-emerald-800 hover:underline">
            {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
          </Link>
          <span className="text-stone-300">•</span>
          <Link href="/legal/refund" className="text-emerald-800 hover:underline">
            {isAr ? 'سياسة الإلغاء والاسترداد' : 'Cancellation & Refund Policy'}
          </Link>
        </div>
      </div>
    </div>
  );
}
