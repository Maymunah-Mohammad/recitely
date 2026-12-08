'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Lock,
  MapPin,
  PauseCircle,
  PhoneCall,
  Star,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  formatBookingNotice,
  getLanguageLabel,
  getRiwayahLabel,
  getSpecialtyLabel,
  hasCommonLanguage,
  t,
  type SessionType,
  type TeacherCardDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';
import { BookingModal } from '@/components/BookingModal';

export default function TeacherProfilePage() {
  const params = useParams<{ id: string }>();
  const { locale, api, user, onlineOverrides, busyOverrides } = useApp();
  const [teacher, setTeacher] = useState<TeacherCardDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState<SessionType | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    api
      .getTeacher(params.id)
      .then((res) => setTeacher(res.teacher))
      .catch(() => setTeacher(null))
      .finally(() => setLoading(false));
  }, [api, params?.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-3xl bg-parchment-200" />
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-emerald-950">
          {locale === 'ar' ? 'المعلم غير موجود' : 'Teacher not found'}
        </p>
        <Link href="/teachers" className="mt-4 inline-block text-sm font-bold text-emerald-800 underline">
          {t(locale, 'discoverTeachers')}
        </Link>
      </div>
    );
  }

  const isOnline =
    onlineOverrides[teacher.id] !== undefined
      ? onlineOverrides[teacher.id]
      : teacher.profile.isOnline;
  const isBusy =
    busyOverrides[teacher.id] !== undefined
      ? busyOverrides[teacher.id]
      : Boolean(teacher.profile.isInActiveSession);
  const isOwnProfile = Boolean(user && user.id === teacher.id);
  const langMatch = user
    ? hasCommonLanguage(user.spokenLanguages, teacher.profile.spokenLanguages)
    : { compatible: true, commonLanguages: [] };
  const isLanguageMismatch = Boolean(user && !isOwnProfile && !langMatch.compatible);
  const acceptedLanguagesText = teacher.profile.spokenLanguages
    .map((l) => getLanguageLabel(l, locale))
    .join(locale === 'ar' ? '، ' : ', ');

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href="/teachers"
        className="inline-flex min-h-[44px] items-center text-xs font-bold text-emerald-900 hover:underline"
      >
        ← {t(locale, 'discoverTeachers')}
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-12">
        {/* Main Profile */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-emerald-800 text-3xl font-bold text-gold-400">
                  {teacher.name.replace(/^(الشيخ|الأستاذة)\s+/, '').charAt(0)}
                  <span
                    className={`absolute -bottom-1 -end-1 h-5 w-5 rounded-full border-2 border-white ${
                      isOnline && isBusy
                        ? 'bg-amber-500'
                        : isOnline
                          ? 'bg-green-500'
                          : 'bg-stone-300'
                    }`}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold text-emerald-950">{teacher.name}</h1>
                    {teacher.profile.isVerified && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-emerald-800">
                    {locale === 'ar' ? teacher.profile.headlineAr : teacher.profile.headlineEn}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-stone-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {teacher.profile.country}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {teacher.profile.ratingAvg.toFixed(1)} ({teacher.profile.reviewCount})
                    </span>
                    <span>
                      {teacher.profile.totalSessions} {t(locale, 'sessionsCount')}
                    </span>
                  </div>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  isOnline && isBusy
                    ? 'border border-amber-500/50 bg-amber-50 text-amber-950'
                    : isOnline
                      ? 'bg-green-100 text-green-800'
                      : 'bg-stone-100 text-stone-600'
                }`}
              >
                {isOnline && isBusy && <PauseCircle aria-hidden="true" className="h-3.5 w-3.5" />}
                {isOnline && isBusy
                  ? locale === 'ar'
                    ? 'في جلسة حالية'
                    : 'In a Session'
                  : isOnline
                    ? t(locale, 'onlineNow')
                    : t(locale, 'offline')}
              </span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-stone-700">
              {locale === 'ar' ? teacher.profile.bioAr : teacher.profile.bioEn}
            </p>

            {teacher.profile.hasIjazah && (
              <div className="mt-5 rounded-2xl border border-gold-400/50 bg-gold-50 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-gold-600">
                  <Award className="h-4 w-4" />
                  {t(locale, 'ijazahCertified')}
                </div>
                {teacher.profile.ijazahRiwayat && teacher.profile.ijazahRiwayat.length > 0 && (
                  <div className="mt-2">
                    <p className="text-[11px] font-bold text-emerald-950">
                      {locale === 'ar' ? 'الروايات المُجاز فيها بسند:' : 'Ijazah-Certified Riwayat:'}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {teacher.profile.ijazahRiwayat.map((r) => (
                        <span
                          key={r}
                          className="rounded-full bg-emerald-800 px-2.5 py-0.5 text-[11px] font-bold text-white"
                        >
                          ✓ {getRiwayahLabel(r, locale)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {teacher.profile.ijazahDetails && (
                  <p className="mt-2 text-xs text-emerald-950/80">
                    {teacher.profile.ijazahDetails}
                  </p>
                )}
              </div>
            )}

            <div className="mt-5 grid gap-4 border-t border-parchment-200 pt-5 sm:grid-cols-3">
              <div>
                <p className="text-xs font-bold text-stone-500">
                  {teacher.profile.hasIjazah
                    ? locale === 'ar'
                      ? 'روايات أخرى يدرّسها (بدون إجازة)'
                      : 'Other Taught Riwayat'
                    : t(locale, 'filterRiwayah')}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(teacher.profile.hasIjazah
                    ? teacher.profile.riwayat.filter(
                        (r) => !(teacher.profile.ijazahRiwayat ?? []).includes(r),
                      )
                    : teacher.profile.riwayat
                  ).length > 0 ? (
                    (teacher.profile.hasIjazah
                      ? teacher.profile.riwayat.filter(
                          (r) => !(teacher.profile.ijazahRiwayat ?? []).includes(r),
                        )
                      : teacher.profile.riwayat
                    ).map((r) => (
                      <span
                        key={r}
                        className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                      >
                        {getRiwayahLabel(r, locale)}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-stone-500">
                      {locale === 'ar'
                        ? 'يدرّس الروايات المجاز فيها أعلاه'
                        : 'Teaches certified Riwayat above'}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-stone-500">{t(locale, 'filterSpecialty')}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {teacher.profile.specialties.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-parchment-100 px-2.5 py-1 text-xs font-medium text-emerald-950"
                    >
                      {getSpecialtyLabel(s, locale)}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-stone-500">{t(locale, 'filterLanguage')}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-medium text-stone-700">
                  <Globe className="h-3.5 w-3.5 text-emerald-800" />
                  {teacher.profile.spokenLanguages
                    .map((l) => getLanguageLabel(l, locale))
                    .join(' • ')}
                </div>
              </div>
            </div>
          </div>

          {/* Reviews */}
          <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-emerald-950">
              {locale === 'ar' ? 'تقييمات الطلاب' : 'Student Reviews'}
            </h2>
            {teacher.reviews && teacher.reviews.length > 0 ? (
              <div className="mt-4 space-y-3">
                {teacher.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-parchment-200 bg-parchment-50 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-emerald-950">
                        {rev.studentName || (locale === 'ar' ? 'طالب' : 'Student')}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}/5
                      </span>
                    </div>
                    {rev.comment && <p className="mt-1.5 text-xs text-stone-600">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-stone-500">
                {locale === 'ar' ? 'لا توجد تقييمات مكتوبة بعد.' : 'No written reviews yet.'}
              </p>
            )}
          </div>
        </div>

        {/* Sticky Action & Availability Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-4 rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-emerald-950">
              {isOwnProfile
                ? locale === 'ar'
                  ? 'هذا ملفك الشخصي'
                  : 'This Is Your Profile'
                : locale === 'ar'
                  ? 'ابدأ جلسة مع المعلم'
                  : 'Start a 1-on-1 Session'}
            </h3>

            {isOwnProfile ? (
              <div className="space-y-3">
                <p className="rounded-2xl border border-emerald-800/20 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-950">
                  {locale === 'ar'
                    ? 'هذه الصفحة توضح كيف يرى الطلاب ملفك الشخصي. لإدارة أوقاتك وتوفر المكالمات انتقل إلى إعدادات المعلم.'
                    : 'This is how students see your profile. Go to Teacher Settings to manage your schedule and availability.'}
                </p>
                <Link
                  href="/teacher"
                  className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-emerald-800 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
                >
                  {locale === 'ar' ? 'الانتقال إلى إعدادات المعلم' : 'Go to Teacher Settings'}
                </Link>
              </div>
            ) : isLanguageMismatch ? (
              <div className="space-y-3 rounded-2xl border border-stone-300 bg-stone-100 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <Lock aria-hidden="true" className="h-4 w-4 text-stone-700" />
                  {locale === 'ar'
                    ? 'لا يمكنك التسجيل عند هذا المعلم'
                    : 'Cannot Register With This Teacher'}
                </div>
                <p className="text-xs leading-relaxed text-stone-700">
                  {locale === 'ar'
                    ? `هذا المعلم يقبل الطلاب المتحدثين بـ: ${acceptedLanguagesText}. يمكنك تعديل لغاتك من صفحة جلساتي إذا كنت تتحدث إحدى هذه اللغات.`
                    : `This teacher accepts students who speak: ${acceptedLanguagesText}. You can update your spoken languages from My Sessions if you speak one of these.`}
                </p>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-emerald-800/30 bg-white px-4 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50"
                >
                  {locale === 'ar' ? 'تحديث لغاتي' : 'Update My Languages'}
                </Link>
              </div>
            ) : (
              <>
                {isOnline &&
                  (isBusy ? (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        disabled
                        aria-label={
                          locale === 'ar'
                            ? `${teacher.name} في جلسة حالية الآن — المكالمات متوقفة مؤقتاً`
                            : `${teacher.name} is in a session — instant calls paused`
                        }
                        className="flex min-h-[48px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-amber-500/60 bg-amber-50 py-3 text-sm font-bold text-amber-950"
                      >
                        <PauseCircle aria-hidden="true" className="h-4 w-4 text-amber-800" />
                        {locale === 'ar' ? 'في جلسة حالية' : 'In a Session'}
                      </button>
                      <p className="text-center text-[11px] font-semibold text-amber-900">
                        {locale === 'ar'
                          ? 'المكالمات المباشرة متوقفة مؤقتاً أثناء الجلسة — يمكنك حجز موعد لاحق.'
                          : 'Live calls are paused during a lesson — you can still book a later time.'}
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setModalOpen('INSTANT')}
                      aria-label={
                        locale === 'ar' ? `اتصل الآن بـ ${teacher.name}` : `Call ${teacher.name} now`
                      }
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
                    >
                      <PhoneCall aria-hidden="true" className="h-4 w-4" />
                      {t(locale, 'callNow')}
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={() => setModalOpen('SCHEDULED')}
                  aria-label={
                    locale === 'ar'
                      ? `احجز موعداً مع ${teacher.name}`
                      : `Book session with ${teacher.name}`
                  }
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-800 bg-emerald-50 py-3 text-sm font-bold text-emerald-900 transition hover:bg-emerald-100"
                >
                  <Calendar aria-hidden="true" className="h-4 w-4" />
                  {t(locale, 'bookSession')}
                </button>
              </>
            )}

            <div className="border-t border-parchment-200 pt-4">
              <div className="mb-3 rounded-xl border border-gold-400/40 bg-gold-50 px-3 py-2 text-xs font-semibold text-emerald-950">
                {locale === 'ar'
                  ? `مهلة الحجز المسبق: قبل الموعد بـ ${formatBookingNotice(teacher.profile.bookingNoticeValue, teacher.profile.bookingNoticeUnit, locale)}`
                  : `Advance notice: ${formatBookingNotice(teacher.profile.bookingNoticeValue, teacher.profile.bookingNoticeUnit, locale)}`}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                <Clock className="h-4 w-4 text-emerald-800" />
                {t(locale, 'availabilitySchedule')}
              </div>
              <div className="mt-3 space-y-2">
                {teacher.profile.availabilitySlots && teacher.profile.availabilitySlots.length > 0 ? (
                  teacher.profile.availabilitySlots.map((slot, i) => {
                    const day = DAYS_OF_WEEK.find((d) => d.day === slot.dayOfWeek);
                    return (
                      <div
                        key={slot.id ?? i}
                        className="flex items-center justify-between rounded-xl bg-parchment-50 px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-emerald-950">
                          {day ? day[locale] : ''}
                        </span>
                        <span className="font-mono text-emerald-800">
                          {slot.startTime} – {slot.endTime}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-stone-500">
                    {locale === 'ar' ? 'متاح بالاتصال الفوري' : 'Available via instant calls'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <BookingModal
        teacher={modalOpen ? teacher : null}
        type={modalOpen ?? 'INSTANT'}
        onClose={() => setModalOpen(null)}
      />
    </div>
  );
}
