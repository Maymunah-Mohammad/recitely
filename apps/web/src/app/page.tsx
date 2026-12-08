'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpenCheck,
  Lock,
  Mic,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { t, type SessionType, type TeacherCardDTO } from '@recitly/shared';
import { useApp } from '@/lib/context';
import { TeacherCard } from '@/components/TeacherCard';
import { BookingModal } from '@/components/BookingModal';
import { BrandName } from '@/components/BrandName';
import { PaymentLogos } from '@/components/PaymentLogos';

export default function HomePage() {
  const { locale, api, user, onlineOverrides } = useApp();
  const [teachers, setTeachers] = useState<TeacherCardDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalTeacher, setModalTeacher] = useState<TeacherCardDTO | null>(null);
  const [modalType, setModalType] = useState<SessionType>('INSTANT');

  useEffect(() => {
    api
      .listTeachers()
      .then((res) => setTeachers(res.teachers))
      .catch(() => setTeachers([]))
      .finally(() => setLoading(false));
  }, [api]);

  const featuredTeachers = teachers.filter((tc) => !user || tc.id !== user.id).slice(0, 3);

  const onlineCount = teachers.filter((tc) =>
    onlineOverrides[tc.id] !== undefined ? onlineOverrides[tc.id] : tc.profile.isOnline,
  ).length;

  const ArrowIcon = locale === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div>
      {/* Hero Section */}
      <section
        aria-labelledby="home-hero-heading"
        className="islamic-pattern relative overflow-hidden border-b border-parchment-300 bg-gradient-to-b from-parchment-50 to-parchment-100"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-800/20 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-900">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-green-600 animate-pulse" />
                {locale === 'ar'
                  ? `معلمون ومعلمات متاحون الآن للتسميع الفوري (${onlineCount}+ متصل الآن)`
                  : `Certified male & female teachers ready now (${onlineCount}+ online)`}
              </div>

              <h1
                id="home-hero-heading"
                className="mt-5 text-3xl font-bold leading-snug text-emerald-950 sm:text-5xl sm:leading-tight"
              >
                {t(locale, 'heroTitle')}
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-700 sm:text-lg">
                {t(locale, 'heroSubtitle')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/teachers"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-emerald-800 px-6 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-emerald-900"
                >
                  <PhoneCall aria-hidden="true" className="h-5 w-5" />
                  {t(locale, 'startRecitingNow')}
                  <ArrowIcon aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link
                  href="/auth?mode=register&role=TEACHER"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-emerald-800/40 bg-white px-6 py-3.5 text-base font-bold text-emerald-950 transition hover:bg-emerald-50"
                >
                  <Award aria-hidden="true" className="h-5 w-5 text-gold-600" />
                  {t(locale, 'joinAsTeacher')}
                </Link>
              </div>

              {/* Trust Pillars */}
              <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  {
                    icon: ShieldCheck,
                    label: locale === 'ar' ? 'معلمون ومعلمات' : 'Male & Female Teachers',
                  },
                  {
                    icon: Award,
                    label: locale === 'ar' ? 'معلمون مجازون' : 'Certified Teachers',
                  },
                  {
                    icon: Mic,
                    label: locale === 'ar' ? 'خيار صوت فقط' : 'Voice-Only Option',
                  },
                  {
                    icon: Smartphone,
                    label: locale === 'ar' ? 'على الجوال والكمبيوتر' : 'Phone & Computer',
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 rounded-xl border border-parchment-300/80 bg-white/80 px-3 py-2.5 text-xs font-semibold text-emerald-950"
                  >
                    <item.icon className="h-4 w-4 shrink-0 text-emerald-800" />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>

              {/* Accepted Payment Methods Trust Strip */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-parchment-300/80 bg-white/85 px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                  <Lock aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-800" />
                  <span>
                    {locale === 'ar'
                      ? 'خيارات الدفع وسحب الأرباح المعتمدة داخل السعودية وحول العالم:'
                      : 'Trusted payment & teacher payout methods in Saudi Arabia & worldwide:'}
                  </span>
                </div>
                <PaymentLogos compact />
              </div>
            </div>

            {/* Live Mushaf Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-parchment-200 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                    <span className="text-xs font-bold text-emerald-900">
                      {locale === 'ar'
                        ? 'غرفة القراءة المباشرة — سورة الفاتحة'
                        : 'Live Reading Room — Al-Fatihah'}
                    </span>
                  </div>
                  <span className="rounded-full bg-gold-50 px-2.5 py-0.5 text-[11px] font-bold text-gold-600">
                    {locale === 'ar' ? 'المصحف المشترك' : 'Shared Mushaf'}
                  </span>
                </div>

                <div
                  dir="rtl"
                  className="quran-text mt-4 rounded-2xl border border-parchment-200 bg-parchment-50 p-5 text-center text-2xl text-emerald-950"
                >
                  <p>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾</p>
                  <p className="mt-1">الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴿٢﴾</p>
                  <p className="mt-1 rounded-xl bg-amber-100/70 px-3 py-1 ring-1 ring-amber-300">
                    اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ﴿٦﴾
                  </p>
                </div>

                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-amber-900">
                    <span>{locale === 'ar' ? 'ملاحظة المعلم • آية ٦' : 'Teacher Tip • Ayah 6'}</span>
                    <span>{locale === 'ar' ? 'تظهر مباشرة' : 'Shows Live'}</span>
                  </div>
                  <p className="mt-1 text-stone-700">
                    {locale === 'ar'
                      ? 'انطق حرف الصاد والراء بقوة ووضوح في كلمة (الصِّرَاطَ).'
                      : 'Say the Saad and Raa letters clearly and strongly in (As-Siraat).'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Teachers */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold-600">
              {locale === 'ar' ? 'معلمون ومعلمات جاهزون لمساعدتك' : 'Teachers Ready to Help'}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-emerald-950 sm:text-3xl">
              {locale === 'ar' ? 'اختر معلمك وابدأ القراءة الآن' : 'Pick a Teacher and Start Now'}
            </h2>
          </div>
          <Link
            href="/teachers"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-950"
          >
            {locale === 'ar' ? 'عرض جميع المعلمين' : 'See All Teachers'}
            <ArrowIcon aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-parchment-200" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredTeachers.map((tc) => (
              <TeacherCard
                key={tc.id}
                teacher={tc}
                onCallNow={(teacher) => {
                  setModalTeacher(teacher);
                  setModalType('INSTANT');
                }}
                onBook={(teacher) => {
                  setModalTeacher(teacher);
                  setModalType('SCHEDULED');
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="border-t border-parchment-300 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-emerald-950">
            {locale === 'ar' ? (
              <>
                كيف تستخدم <BrandName size="xl" /> في ٣ خطوات؟
              </>
            ) : (
              <>
                How to Use <BrandName size="xl" /> in 3 Easy Steps
              </>
            )}
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Users,
                title:
                  locale === 'ar'
                    ? '١. اختر معلمك (نساء / رجال)'
                    : '1. Pick Your Teacher (Women / Men)',
                desc:
                  locale === 'ar'
                    ? 'اختر معلماً أو معلمة حسب اللغة ونوع الدرس والرواية التي تقرأ بها.'
                    : 'Choose a male or female teacher by language, lesson type, and reading style.',
              },
              {
                icon: PhoneCall,
                title: locale === 'ar' ? '٢. اتصل الآن أو احجز وقتاً' : '2. Call Now or Book Later',
                desc:
                  locale === 'ar'
                    ? 'اضغط «اتصل الآن» إذا كان المعلم متصلاً، أو اختر يوماً ووقتاً يناسبك.'
                    : 'Tap Call Now if your teacher is online, or pick a day and time that fits you.',
              },
              {
                icon: BookOpenCheck,
                title: locale === 'ar' ? '٣. اقرأ مع المصحف المشترك' : '3. Read Together on Screen',
                desc:
                  locale === 'ar'
                    ? 'يكتب معلمك الملاحظات مباشرة على الآيات، وتبقى محفوظة لتراجعها لاحقاً.'
                    : 'Your teacher writes helpful tips right on each Ayah so you can review them later.',
              },
            ].map((step, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-parchment-300 bg-parchment-50 p-6"
              >
                <div
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-800 text-gold-400"
                >
                  <step.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-emerald-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-700">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl bg-emerald-950 p-6 text-white sm:flex-row">
            <div className="flex items-center gap-3">
              <Sparkles aria-hidden="true" className="h-6 w-6 text-gold-400" />
              <div>
                <h3 className="font-bold">
                  {locale === 'ar' ? (
                    <>
                      جرّب <BrandName size="lg" onDark /> الآن بضغطة زر
                    </>
                  ) : (
                    <>
                      Try <BrandName size="lg" onDark /> with One Click
                    </>
                  )}
                </h3>
                <p className="text-xs text-white/85">
                  {locale === 'ar'
                    ? 'ادخل بحساب جاهز كطالب أو معلم وشاهد كيف تعمل غرفة القراءة.'
                    : 'Sign in with a demo Student or Teacher account to see how lessons work.'}
                </p>
              </div>
            </div>
            <Link
              href="/auth"
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl bg-gold-500 px-5 py-2.5 text-sm font-bold text-emerald-950 transition hover:bg-gold-400"
            >
              {t(locale, 'quickDemoAccounts')}
            </Link>
          </div>
        </div>
      </section>

      <BookingModal
        teacher={modalTeacher}
        type={modalType}
        onClose={() => setModalTeacher(null)}
      />
    </div>
  );
}
