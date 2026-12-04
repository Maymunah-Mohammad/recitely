'use client';

import React from 'react';
import Link from 'next/link';
import {
  Award,
  Calendar,
  CheckCircle2,
  Gift,
  Globe,
  Lock,
  PauseCircle,
  PhoneCall,
  Star,
} from 'lucide-react';
import {
  getLanguageLabel,
  getRiwayahLabel,
  hasCommonLanguage,
  t,
  type TeacherCardDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

interface TeacherCardProps {
  teacher: TeacherCardDTO;
  onCallNow: (teacher: TeacherCardDTO) => void;
  onBook: (teacher: TeacherCardDTO) => void;
}

export function TeacherCard({ teacher, onCallNow, onBook }: TeacherCardProps) {
  const { locale, user, onlineOverrides, busyOverrides } = useApp();
  const isOnline =
    onlineOverrides[teacher.id] !== undefined
      ? onlineOverrides[teacher.id]
      : teacher.profile.isOnline;
  const isBusy =
    busyOverrides[teacher.id] !== undefined
      ? busyOverrides[teacher.id]
      : Boolean(teacher.profile.isInActiveSession);

  const langMatch = user
    ? hasCommonLanguage(user.spokenLanguages, teacher.profile.spokenLanguages)
    : { compatible: true, commonLanguages: [] };
  const isLanguageMismatch = Boolean(user && !langMatch.compatible);
  const acceptedLanguagesText = teacher.profile.spokenLanguages
    .map((l) => getLanguageLabel(l, locale))
    .join(locale === 'ar' ? '، ' : ', ');

  const headline = locale === 'ar' ? teacher.profile.headlineAr : teacher.profile.headlineEn;
  const primaryRiwayah = teacher.profile.riwayat[0];
  const extraRiwayatCount = Math.max(0, teacher.profile.riwayat.length - 1);

  const statusText =
    isOnline && isBusy
      ? locale === 'ar'
        ? 'في جلسة حالية'
        : 'In a Session'
      : isOnline
        ? t(locale, 'onlineNow')
        : t(locale, 'offline');

  return (
    <article
      aria-label={`${teacher.name} — ${statusText}`}
      className="group flex flex-col justify-between rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-800/40 hover:shadow-md"
    >
      <div>
        {/* Header: Identity + Rating + Status */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={`/teachers/${teacher.id}`}
              aria-hidden="true"
              tabIndex={-1}
              className="relative shrink-0"
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-bold shadow-inner ${
                  teacher.gender === 'FEMALE'
                    ? 'bg-emerald-900/10 text-emerald-900'
                    : 'bg-emerald-800 text-gold-400'
                }`}
              >
                {teacher.name.replace(/^(الشيخ|الأستاذة)\s+/, '').charAt(0)}
              </div>
              <span
                className={`absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                  isOnline && isBusy
                    ? 'bg-amber-500'
                    : isOnline
                      ? 'bg-green-600'
                      : 'bg-stone-400'
                }`}
              />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-base font-bold text-emerald-950">
                  <Link
                    href={`/teachers/${teacher.id}`}
                    className="transition group-hover:text-emerald-800 hover:underline"
                  >
                    {teacher.name}
                  </Link>
                </h3>
                {teacher.profile.isVerified && (
                  <CheckCircle2
                    aria-label={t(locale, 'verified')}
                    className="h-4 w-4 shrink-0 text-emerald-700"
                  />
                )}
              </div>

              <div className="mt-0.5 flex items-center gap-2 text-xs text-stone-600">
                <span
                  aria-label={
                    locale === 'ar'
                      ? `التقييم ${teacher.profile.ratingAvg.toFixed(1)} من 5 بناءً على ${teacher.profile.reviewCount} تقييم`
                      : `Rated ${teacher.profile.ratingAvg.toFixed(1)} out of 5 from ${teacher.profile.reviewCount} reviews`
                  }
                  className="inline-flex items-center gap-0.5 font-bold text-gold-600"
                >
                  <Star aria-hidden="true" className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
                  {teacher.profile.ratingAvg.toFixed(1)}
                  <span className="font-normal text-stone-600">
                    ({teacher.profile.reviewCount})
                  </span>
                </span>
                <span aria-hidden="true">•</span>
                <span className="truncate">{teacher.profile.country}</span>
              </div>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              isOnline && isBusy
                ? 'border border-amber-600/40 bg-amber-50 text-amber-900'
                : isOnline
                  ? 'border border-green-700/30 bg-green-50 text-green-800'
                  : 'bg-stone-100 text-stone-700'
            }`}
          >
            {isOnline && isBusy && <PauseCircle aria-hidden="true" className="h-3.5 w-3.5" />}
            {statusText}
          </span>
        </div>

        {/* Concise Single-Line Headline */}
        <p className="mt-3.5 line-clamp-1 text-sm font-medium text-stone-700">{headline}</p>

        {/* Minimal Single Row: Ijazah + Primary Riwayah */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {teacher.profile.hasIjazah && (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/60 bg-gold-50 px-2.5 py-0.5 text-[11px] font-bold text-gold-600">
              <Award aria-hidden="true" className="h-3 w-3" />
              {t(locale, 'ijazahCertified')}
            </span>
          )}
          {primaryRiwayah && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
              {getRiwayahLabel(primaryRiwayah, locale)}
              {extraRiwayatCount > 0 ? ` +${extraRiwayatCount}` : ''}
            </span>
          )}
          {teacher.profile.acceptsFreeTrial !== false && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-700/25 bg-emerald-50/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              <Gift aria-hidden="true" className="h-3 w-3" />
              {locale === 'ar' ? 'تجربة 10 د مجاناً' : '10m Free Trial'}
            </span>
          )}
        </div>

        {/* Languages + Calm Profile Link */}
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-stone-600">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Globe aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-emerald-800" />
            <span className="truncate">
              {teacher.profile.spokenLanguages
                .slice(0, 2)
                .map((l) => getLanguageLabel(l, locale))
                .join(' • ')}
            </span>
          </span>

          <Link
            href={`/teachers/${teacher.id}`}
            aria-label={
              locale === 'ar'
                ? `عرض ملف ${teacher.name} والتفاصيل الكاملة`
                : `View full profile of ${teacher.name}`
            }
            className="inline-flex min-h-[36px] shrink-0 items-center rounded-lg px-2 font-bold text-emerald-900 transition hover:bg-emerald-50 hover:underline"
          >
            {locale === 'ar' ? 'عرض الملف' : 'Profile'}
          </Link>
        </div>
      </div>

      {/* Clean 2-Button Action Bar (or Language Mismatch Lock) */}
      <div className="mt-4 flex items-center gap-2.5 border-t border-parchment-200 pt-4">
        {isLanguageMismatch ? (
          <button
            type="button"
            disabled
            aria-label={
              locale === 'ar'
                ? `لا يمكنك التسجيل مع ${teacher.name} — اللغات المقبولة: ${acceptedLanguagesText}`
                : `Cannot register with ${teacher.name} — Accepted languages: ${acceptedLanguagesText}`
            }
            className="inline-flex min-h-[44px] w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-stone-100 px-3 py-2 text-xs font-bold text-stone-700"
          >
            <Lock aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-stone-600" />
            <span className="truncate">
              {locale === 'ar'
                ? `يقبل فقط: ${acceptedLanguagesText}`
                : `Accepts only: ${acceptedLanguagesText}`}
            </span>
          </button>
        ) : (
          <>
            {isOnline &&
              (isBusy ? (
                <button
                  type="button"
                  disabled
                  aria-label={
                    locale === 'ar'
                      ? `${teacher.name} في جلسة حالية الآن — الاتصال المباشر متوقف مؤقتاً`
                      : `${teacher.name} is currently in a session — instant calls paused`
                  }
                  className="inline-flex min-h-[44px] flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-amber-500/60 bg-amber-50 px-3.5 py-2.5 text-sm font-bold text-amber-950"
                >
                  <PauseCircle aria-hidden="true" className="h-4 w-4 text-amber-800" />
                  {locale === 'ar' ? 'في جلسة حالية' : 'In a Session'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onCallNow(teacher)}
                  aria-label={
                    locale === 'ar'
                      ? `اتصل الآن بـ ${teacher.name}`
                      : `Call ${teacher.name} now`
                  }
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
                >
                  <PhoneCall aria-hidden="true" className="h-4 w-4" />
                  {t(locale, 'callNow')}
                </button>
              ))}
            <button
              type="button"
              onClick={() => onBook(teacher)}
              aria-label={
                locale === 'ar'
                  ? `احجز موعداً مع ${teacher.name}`
                  : `Book a session with ${teacher.name}`
              }
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                isOnline
                  ? 'border border-emerald-800/40 bg-white text-emerald-900 hover:bg-emerald-50'
                  : 'bg-emerald-800 text-white hover:bg-emerald-900'
              }`}
            >
              <Calendar aria-hidden="true" className="h-4 w-4" />
              {t(locale, 'bookSession')}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
