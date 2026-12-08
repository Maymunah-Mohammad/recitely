'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { BrandName } from '@/components/BrandName';

export default function PrivacyPage() {
  const { locale } = useApp();
  const isAr = locale === 'ar';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm sm:p-10">
        <h1 className="text-2xl font-extrabold text-emerald-950">
          {isAr ? (
            <>
              سياسة الخصوصية — <BrandName size="xl" />
            </>
          ) : (
            <>
              Privacy Policy — <BrandName size="xl" />
            </>
          )}
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          {isAr ? 'آخر تحديث: ديسمبر 2026' : 'Last updated: December 2026'}
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '1. البيانات التي نجمعها' : '1. Data We Collect'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'نجمع بيانات الحساب الأساسية (الاسم، البريد الإلكتروني، الحالة، الدولة، ولغات التواصل)، وسجل جلساتك القرآنية وملاحظات المعلم وخريطة أخطاء التجويد لتخصيص تجربتك التعليمية.'
                : 'We collect essential account information (name, email, gender, country, spoken languages) plus your Quran session history, teacher notes, and Tajweed progress map to personalize your learning.'}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '2. الخصوصية في الجلسات وضبط الجودة' : '2. Session Privacy & Quality Assurance'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'الجلسات الصوتية الافتراضية تمنحك خصوصية كاملة دون الحاجة لتشغيل الكاميرا. نستخدم بيانات جودة الجلسات (الالتزام بالمواعيد، الملاحظات النصية، وقد نضيف مستقبلاً التسجيل الصوتي المشفّر عند الحاجة لضبط الجودة) حصراً للتحقق من الجودة وحماية الطلاب والمعلمين، ولا نشاركها مع أي طرف ثالث تجاري.'
                : 'Audio-first sessions provide full visual privacy without requiring a camera. Session quality records (punctuality, notes, and future encrypted audio QA recording) are strictly used to uphold educational quality and user safety, and are never sold or shared commercially.'}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '3. أمان المدفوعات وتسجيل الدخول' : '3. Payment & OAuth Security'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'عند الدفع عبر بوابة مُيسّر (Moyasar) لا تصل بيانات بطاقتك الائتمانية إلى خوادمنا إطلاقاً. وعند تسجيل الدخول عبر Google أو Huawei أو Apple نطلب فقط الاسم والبريد الإلكتروني الموثّق.'
                : 'Card details are processed directly by Moyasar and never touch our servers. When signing in via Google, Huawei ID, or Apple, we request only your name and verified email.'}
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-emerald-950">
              {isAr ? '4. حقوقك وحذف الحساب' : '4. Your Rights & Account Deletion'}
            </h2>
            <p className="mt-1">
              {isAr
                ? 'يمكنك طلب تصدير بياناتك أو حذف حسابك نهائياً في أي وقت بالتواصل معنا عبر البريد support@recitely.app.'
                : 'You may request data export or permanent account deletion at any time by contacting support@recitely.app.'}
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-parchment-200 pt-5 text-xs font-bold">
          <Link href="/legal/terms" className="text-emerald-800 hover:underline">
            {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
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
