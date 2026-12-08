'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Globe, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  getLanguageLabel,
  getRiwayahLabel,
  getSpecialtyLabel,
  LANGUAGES_LIST,
  RIWAYAT_LIST,
  SPECIALTIES_LIST,
  t,
  type Gender,
  type LanguageCode,
  type RiwayahCode,
  type SessionType,
  type SpecialtyCode,
  type TeacherCardDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';
import { TeacherCard } from '@/components/TeacherCard';
import { BookingModal } from '@/components/BookingModal';
import { MultiSelectDropdown } from '@/components/MultiSelectDropdown';

export function TeachersBrowser({
  embedded = false,
  onEditLanguages,
}: {
  embedded?: boolean;
  onEditLanguages?: () => void;
}) {
  const { locale, api, user, onlineOverrides } = useApp();

  const [teachers, setTeachers] = useState<TeacherCardDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [genders, setGenders] = useState<Gender[]>([]);
  const [riwayat, setRiwayat] = useState<RiwayahCode[]>([]);
  const [specialties, setSpecialties] = useState<SpecialtyCode[]>([]);
  const [languages, setLanguages] = useState<LanguageCode[]>([]);
  const [hasIjazah, setHasIjazah] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(false);

  const [modalTeacher, setModalTeacher] = useState<TeacherCardDTO | null>(null);
  const [modalType, setModalType] = useState<SessionType>('INSTANT');

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listTeachers({
        search: search.trim() || undefined,
        gender: genders.length > 0 ? genders : undefined,
        riwayah: riwayat.length > 0 ? riwayat : undefined,
        specialty: specialties.length > 0 ? specialties : undefined,
        language: languages.length > 0 ? languages : undefined,
        hasIjazah: hasIjazah || undefined,
        onlineOnly: onlineOnly || undefined,
      });
      setTeachers(res.teachers);
    } finally {
      setLoading(false);
    }
  }, [api, search, genders, riwayat, specialties, languages, hasIjazah, onlineOnly]);

  useEffect(() => {
    const timer = setTimeout(fetchTeachers, 150);
    return () => clearTimeout(timer);
  }, [fetchTeachers]);

  const clearFilters = () => {
    setSearch('');
    setGenders([]);
    setRiwayat([]);
    setSpecialties([]);
    setLanguages([]);
    setHasIjazah(false);
    setOnlineOnly(false);
  };

  const visibleTeachers = teachers.filter((tc) => {
    if (user && tc.id === user.id) return false;
    const isOnline =
      onlineOverrides[tc.id] !== undefined ? onlineOverrides[tc.id] : tc.profile.isOnline;
    if (onlineOnly && !isOnline) return false;
    return true;
  });

  const hasActiveFilters = Boolean(
    search ||
      genders.length > 0 ||
      riwayat.length > 0 ||
      specialties.length > 0 ||
      languages.length > 0 ||
      hasIjazah ||
      onlineOnly,
  );

  return (
    <div className={embedded ? '' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6'}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {embedded ? (
            <h2 className="text-xl font-bold text-emerald-950 sm:text-2xl">
              {locale === 'ar' ? 'اختر معلمك أو معلمتك للقرآن' : 'Pick Your Quran Teacher'}
            </h2>
          ) : (
            <h1 className="text-2xl font-bold text-emerald-950 sm:text-3xl">
              {locale === 'ar' ? 'اختر معلمك أو معلمتك للقرآن' : 'Pick Your Quran Teacher'}
            </h1>
          )}
          <p className="mt-1 text-sm text-stone-700">
            {user?.role === 'TEACHER'
              ? locale === 'ar'
                ? 'يمكنك التسميع أو المراجعة مع أي معلم أو معلمة أخرى (تم إخفاء بطاقتك الشخصية تلقائياً).'
                : 'You can recite or revise with another teacher here (your own profile is hidden automatically).'
              : locale === 'ar'
                ? 'اتصل الآن بأي معلم متصل، أو احجز وقتاً يناسبك للقراءة أو التسميع.'
                : 'Call any online teacher now, or book a time that works for you.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && user.spokenLanguages?.length > 0 &&
            (onEditLanguages ? (
              <button
                type="button"
                onClick={onEditLanguages}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-parchment-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-950 transition hover:border-emerald-800/40 hover:bg-parchment-50"
              >
                <Globe aria-hidden="true" className="h-3.5 w-3.5 text-emerald-800" />
                <span>
                  {locale === 'ar' ? 'لغاتك: ' : 'Your languages: '}
                  {user.spokenLanguages
                    .map((l) => getLanguageLabel(l, locale))
                    .join(locale === 'ar' ? '، ' : ', ')}
                </span>
              </button>
            ) : (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-parchment-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-950 transition hover:border-emerald-800/40 hover:bg-parchment-50"
              >
                <Globe aria-hidden="true" className="h-3.5 w-3.5 text-emerald-800" />
                <span>
                  {locale === 'ar' ? 'لغاتك: ' : 'Your languages: '}
                  {user.spokenLanguages
                    .map((l) => getLanguageLabel(l, locale))
                    .join(locale === 'ar' ? '، ' : ', ')}
                </span>
              </Link>
            ))}
        </div>
      </div>

      {/* Accessible Multi-Select Search & Filters Landmark */}
      <section
        aria-label={locale === 'ar' ? 'البحث وتصفية المعلمين' : 'Search and Filter Teachers'}
        className="mt-6 rounded-2xl border border-parchment-300 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <label htmlFor="teacher-search" className="sr-only">
              {t(locale, 'searchPlaceholder')}
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500"
            />
            <input
              id="teacher-search"
              type="search"
              aria-label={t(locale, 'searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(locale, 'searchPlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-parchment-50 py-2.5 pe-3 ps-10 text-sm text-emerald-950 placeholder:text-stone-500 focus:border-emerald-700 focus:bg-white"
            />
          </div>

          <div className="md:col-span-2">
            <MultiSelectDropdown
              id="filter-gender"
              label={t(locale, 'filterGender')}
              allLabel={t(locale, 'all')}
              locale={locale}
              selected={genders}
              onChange={setGenders}
              options={[
                { value: 'MALE', label: t(locale, 'male') },
                { value: 'FEMALE', label: t(locale, 'female') },
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <MultiSelectDropdown
              id="filter-riwayah"
              label={t(locale, 'filterRiwayah')}
              allLabel={t(locale, 'all')}
              locale={locale}
              selected={riwayat}
              onChange={setRiwayat}
              options={RIWAYAT_LIST.map((r) => ({ value: r.code, label: r[locale] }))}
            />
          </div>

          <div className="md:col-span-2">
            <MultiSelectDropdown
              id="filter-specialty"
              label={t(locale, 'filterSpecialty')}
              allLabel={t(locale, 'all')}
              locale={locale}
              selected={specialties}
              onChange={setSpecialties}
              options={SPECIALTIES_LIST.map((s) => ({ value: s.code, label: s[locale] }))}
            />
          </div>

          <div className="md:col-span-2">
            <MultiSelectDropdown
              id="filter-language"
              label={t(locale, 'filterLanguage')}
              allLabel={t(locale, 'all')}
              locale={locale}
              selected={languages}
              onChange={setLanguages}
              options={LANGUAGES_LIST.map((l) => ({ value: l.code, label: l[locale] }))}
            />
          </div>
        </div>

        {/* Selected Multi-Filter Chips */}
        {(genders.length > 0 ||
          riwayat.length > 0 ||
          specialties.length > 0 ||
          languages.length > 0) && (
          <div
            aria-label={locale === 'ar' ? 'الفلاتر المحددة حالياً' : 'Selected filters'}
            className="mt-3 flex flex-wrap items-center gap-1.5"
          >
            {genders.map((g) => (
              <button
                key={`g-${g}`}
                type="button"
                onClick={() => setGenders((prev) => prev.filter((x) => x !== g))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-emerald-700/30 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-950 hover:bg-emerald-100"
              >
                <span>{g === 'MALE' ? t(locale, 'male') : t(locale, 'female')}</span>
                <X aria-hidden="true" className="h-3 w-3" />
              </button>
            ))}
            {riwayat.map((r) => (
              <button
                key={`r-${r}`}
                type="button"
                onClick={() => setRiwayat((prev) => prev.filter((x) => x !== r))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-emerald-700/30 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-950 hover:bg-emerald-100"
              >
                <span>{getRiwayahLabel(r, locale)}</span>
                <X aria-hidden="true" className="h-3 w-3" />
              </button>
            ))}
            {specialties.map((s) => (
              <button
                key={`s-${s}`}
                type="button"
                onClick={() => setSpecialties((prev) => prev.filter((x) => x !== s))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-emerald-700/30 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-950 hover:bg-emerald-100"
              >
                <span>{getSpecialtyLabel(s, locale)}</span>
                <X aria-hidden="true" className="h-3 w-3" />
              </button>
            ))}
            {languages.map((l) => (
              <button
                key={`l-${l}`}
                type="button"
                onClick={() => setLanguages((prev) => prev.filter((x) => x !== l))}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-indigo-700/30 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-950 hover:bg-indigo-100"
              >
                <span>{getLanguageLabel(l, locale)}</span>
                <X aria-hidden="true" className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-parchment-200 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span aria-hidden="true" className="inline-flex items-center gap-1 text-stone-600">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-gold-400/60 bg-gold-50 px-4 py-1.5 text-xs font-bold text-gold-600">
              <input
                type="checkbox"
                checked={hasIjazah}
                onChange={(e) => setHasIjazah(e.target.checked)}
                className="h-4 w-4 accent-emerald-800"
              />
              {t(locale, 'filterIjazahOnly')}
            </label>
            <label
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                specialties.includes('KIDS')
                  ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                  : 'border-emerald-800/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <input
                type="checkbox"
                checked={specialties.includes('KIDS')}
                onChange={(e) =>
                  setSpecialties((prev) =>
                    e.target.checked
                      ? prev.includes('KIDS')
                        ? prev
                        : [...prev, 'KIDS']
                      : prev.filter((s) => s !== 'KIDS'),
                  )
                }
                className="h-4 w-4 accent-emerald-800"
              />
              {locale === 'ar' ? 'تعليم الأطفال' : 'Kids Lessons'}
            </label>
            <label
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                onlineOnly
                  ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                  : 'border-emerald-800/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <input
                type="checkbox"
                checked={onlineOnly}
                onChange={(e) => setOnlineOnly(e.target.checked)}
                className="h-4 w-4 accent-emerald-800"
              />
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  onlineOnly ? 'bg-green-300' : 'bg-green-600 animate-pulse'
                }`}
              />
              {t(locale, 'filterOnlineOnly')}
            </label>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold text-stone-700">
            <span role="status" aria-live="polite">
              {visibleTeachers.length}{' '}
              {locale === 'ar' ? 'معلم متاح في النتائج' : 'teachers found'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 font-bold text-emerald-900 hover:bg-emerald-50 hover:underline"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                {t(locale, 'clearFilters')}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Results Grid */}
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-label={locale === 'ar' ? 'جاري تحميل المعلمين' : 'Loading teachers'}
          className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-parchment-200" />
          ))}
        </div>
      ) : visibleTeachers.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-parchment-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-emerald-950">{t(locale, 'noTeachersFound')}</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 min-h-[44px] rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white"
          >
            {t(locale, 'clearFilters')}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleTeachers.map((tc) => (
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

      <BookingModal
        teacher={modalTeacher}
        type={modalType}
        onClose={() => setModalTeacher(null)}
      />
    </div>
  );
}
