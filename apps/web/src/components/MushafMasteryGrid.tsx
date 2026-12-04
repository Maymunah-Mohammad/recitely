'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildStudentMushafMap,
  getRiwayahLabel,
  getTajweedRuleMeta,
  JUZ_SURAH_RANGES,
  RIWAYAT_LIST,
  type Locale,
  type SessionDTO,
  type SurahMasteryItemDTO,
} from '@recitly/shared';

type SurahFilter = 'all' | 'started' | 'hifz' | 'tilawah_tajweed' | 'ijazah' | 'unstarted';

interface MushafMasteryGridProps {
  sessions: SessionDTO[];
  locale: Locale;
  loading?: boolean;
}

export function MushafMasteryGrid({ sessions, locale, loading }: MushafMasteryGridProps) {
  const map = useMemo(() => buildStudentMushafMap(sessions), [sessions]);
  const [filter, setFilter] = useState<SurahFilter>('all');
  const [juzFilter, setJuzFilter] = useState<number>(0); // 0 = all 30 Juz
  const [query, setQuery] = useState('');
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number | null>(null);

  const selectedSurah: SurahMasteryItemDTO | null = useMemo(
    () =>
      selectedSurahNumber !== null
        ? map.surahs.find((s) => s.surahNumber === selectedSurahNumber) ?? null
        : null,
    [map.surahs, selectedSurahNumber],
  );

  useEffect(() => {
    if (selectedSurahNumber === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedSurahNumber(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSurahNumber]);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return map.surahs.filter((s) => {
      if (juzFilter > 0 && !s.juzNumbers.includes(juzFilter)) return false;

      if (filter === 'started' && s.sessionsCount === 0) return false;
      if (filter === 'unstarted' && s.sessionsCount > 0) return false;
      if (filter === 'hifz' && !s.tracks.hifz && !s.tracks.revision) return false;
      if (filter === 'tilawah_tajweed' && !s.tracks.tilawah && !s.tracks.tajweed) return false;
      if (filter === 'ijazah' && !s.tracks.ijazah) return false;

      if (q) {
        const matchesNum = String(s.surahNumber) === q;
        const matchesAr = s.nameAr.toLowerCase().includes(q);
        const matchesEn = s.nameEn.toLowerCase().includes(q);
        if (!matchesNum && !matchesAr && !matchesEn) return false;
      }
      return true;
    });
  }, [map.surahs, juzFilter, filter, query]);

  const overallPercent = Math.round((map.surahsStarted / 114) * 100);
  const unstartedCount = 114 - map.surahsStarted;

  if (loading) {
    return (
      <div className="mt-6 rounded-3xl border border-parchment-300 bg-white p-10 text-center text-sm text-stone-500">
        {locale === 'ar'
          ? 'جاري تحميل خريطة المصحف الكامل (114 سورة)...'
          : 'Loading Full Mushaf Map (114 Surahs)...'}
      </div>
    );
  }

  return (
    <section
      aria-label={locale === 'ar' ? 'خريطة المصحف الكامل' : 'Full Mushaf Mastery Map'}
      className="mt-6 space-y-5"
    >
      {/* Hero Banner & Full-Mushaf KPI Cards */}
      <div className="rounded-3xl border border-emerald-800/20 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-gold-300">
              <Compass aria-hidden="true" className="h-3.5 w-3.5" />
              {locale === 'ar'
                ? 'رحلتك عبر المصحف كاملاً — 114 سورة'
                : 'Your Full Quran Journey — All 114 Surahs'}
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold sm:text-2xl">
              {locale === 'ar'
                ? 'خريطة إنجازك في سور القرآن الكريم'
                : 'Full Mushaf Mastery Grid'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-emerald-100/90 sm:text-sm">
              {locale === 'ar'
                ? 'شاهد ما أنجزته في كل سورة (التسميع والحفظ، المراجعة، تصحيح التلاوة، التجويد، الروايات، ومسار ختمة الإجازة) واكتشف السور والمسارات القادمة لتفكّر دائماً في المصحف كاملاً.'
                : 'Track every Surah across Hifz, Revision, Tilawah, Tajweed, Riwayat, and Ijazah Khatmah — automatically updated after each session.'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center backdrop-blur-xs">
            <p className="text-[11px] font-semibold text-emerald-100">
              {locale === 'ar' ? 'تغطية سور المصحف' : 'Mushaf Coverage'}
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-gold-300">
              {map.surahsStarted} <span className="text-sm font-bold text-white/75">/ 114</span>
            </p>
            <p className="text-[10px] text-emerald-100/80">
              {overallPercent}% ({map.totalAyahsCovered.toLocaleString()} {locale === 'ar' ? 'آية' : 'ayahs'})
            </p>
          </div>
        </div>

        {/* 4 Summary Track Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-3.5">
            <p className="text-[11px] font-semibold text-emerald-100">
              {locale === 'ar' ? 'التسميع والحفظ' : 'Hifz & Revision'}
            </p>
            <p className="mt-1 text-lg font-extrabold text-white">
              {map.surahsHifz}{' '}
              <span className="text-xs font-normal text-emerald-200">/ 114</span>
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-emerald-300"
                style={{ width: `${Math.max(map.surahsHifz > 0 ? 4 : 0, Math.round((map.surahsHifz / 114) * 100))}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 p-3.5">
            <p className="text-[11px] font-semibold text-emerald-100">
              {locale === 'ar' ? 'التلاوة والتجويد' : 'Tilawah & Tajweed'}
            </p>
            <p className="mt-1 text-lg font-extrabold text-white">
              {map.surahsTilawahOrTajweed}{' '}
              <span className="text-xs font-normal text-emerald-200">/ 114</span>
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-amber-300"
                style={{
                  width: `${Math.max(map.surahsTilawahOrTajweed > 0 ? 4 : 0, Math.round((map.surahsTilawahOrTajweed / 114) * 100))}%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 p-3.5">
            <p className="text-[11px] font-semibold text-emerald-100">
              {locale === 'ar' ? 'الروايات المقروءة' : 'Riwayat Recited'}
            </p>
            <p className="mt-1 text-lg font-extrabold text-white">
              {map.uniqueRiwayat.length}{' '}
              <span className="text-xs font-normal text-emerald-200">/ {RIWAYAT_LIST.length}</span>
            </p>
            <p className="mt-1 truncate text-[10px] text-emerald-100/90">
              {map.uniqueRiwayat.length > 0
                ? map.uniqueRiwayat.map((r) => getRiwayahLabel(r, locale)).join(' • ')
                : locale === 'ar'
                  ? 'ابدأ بأول رواية لك'
                  : 'Start your first Riwayah'}
            </p>
          </div>

          <div className="rounded-2xl border border-gold-400/35 bg-gold-500/15 p-3.5">
            <p className="flex items-center gap-1 text-[11px] font-semibold text-gold-200">
              <Award aria-hidden="true" className="h-3.5 w-3.5" />
              {locale === 'ar' ? 'ختمة الإجازة' : 'Ijazah Khatmah'}
            </p>
            <p className="mt-1 text-lg font-extrabold text-gold-300">
              {map.surahsIjazahTrack}{' '}
              <span className="text-xs font-normal text-gold-100/80">/ 114</span>
            </p>
            <p className="mt-1 text-[10px] text-gold-100/90">
              {locale === 'ar' ? 'سور مقروءة ضمن مسار الإجازة' : 'Surahs on Ijazah track'}
            </p>
          </div>
        </div>
      </div>

      {/* Filters, Search & Juz Selector */}
      <div className="rounded-2xl border border-parchment-300 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
            />
            <label htmlFor="mushaf-surah-search" className="sr-only">
              {locale === 'ar' ? 'ابحث باسم السورة أو رقمها' : 'Search Surah by name or number'}
            </label>
            <input
              id="mushaf-surah-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locale === 'ar'
                  ? 'ابحث باسم السورة أو رقمها (مثلاً: الأعلى أو 87)...'
                  : 'Search Surah by name or number (e.g., Al-Ala or 87)...'
              }
              className="min-h-[42px] w-full rounded-xl border border-parchment-300 bg-parchment-50 pe-3 ps-9 text-xs text-emerald-950 focus:border-emerald-700 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="mushaf-juz-filter" className="text-xs font-bold text-stone-600">
              {locale === 'ar' ? 'الجزء:' : 'Juz:'}
            </label>
            <select
              id="mushaf-juz-filter"
              value={juzFilter}
              onChange={(e) => setJuzFilter(Number(e.target.value))}
              className="min-h-[42px] rounded-xl border border-parchment-300 bg-parchment-50 px-3 text-xs font-semibold text-emerald-950"
            >
              <option value={0}>
                {locale === 'ar' ? 'جميع الأجزاء (1 – 30)' : 'All Juz (1 – 30)'}
              </option>
              {JUZ_SURAH_RANGES.map((j) => (
                <option key={j.juz} value={j.juz}>
                  {locale === 'ar'
                    ? `الجزء ${j.juz}${j.juz === 30 ? ' (جزء عمّ)' : j.juz === 29 ? ' (جزء تبارك)' : ''}`
                    : `Juz ${j.juz}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter Pills */}
        <div
          role="group"
          aria-label={locale === 'ar' ? 'تصفية السور حسب المسار' : 'Filter Surahs by track'}
          className="mt-3 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'all', ar: `الكل (114)`, en: `All (114)` },
                { key: 'started', ar: `بدأت فيها (${map.surahsStarted})`, en: `Started (${map.surahsStarted})` },
                { key: 'hifz', ar: `تسميع وحفظ (${map.surahsHifz})`, en: `Hifz (${map.surahsHifz})` },
                {
                  key: 'tilawah_tajweed',
                  ar: `تلاوة وتجويد (${map.surahsTilawahOrTajweed})`,
                  en: `Tilawah & Tajweed (${map.surahsTilawahOrTajweed})`,
                },
                {
                  key: 'ijazah',
                  ar: `ختمة الإجازة (${map.surahsIjazahTrack})`,
                  en: `Ijazah (${map.surahsIjazahTrack})`,
                },
                {
                  key: 'unstarted',
                  ar: `لم تبدأ بعد (${unstartedCount})`,
                  en: `Not Started (${unstartedCount})`,
                },
              ] as Array<{ key: SurahFilter; ar: string; en: string }>
            ).map((btn) => (
              <button
                key={btn.key}
                type="button"
                aria-pressed={filter === btn.key}
                onClick={() => setFilter(btn.key)}
                className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-bold transition ${
                  filter === btn.key
                    ? 'border-emerald-800 bg-emerald-800 text-white shadow-xs'
                    : 'border-parchment-300 bg-parchment-50 text-emerald-950 hover:bg-emerald-50'
                }`}
              >
                {btn[locale]}
              </button>
            ))}
          </div>

          {/* Color Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full border border-parchment-300 bg-parchment-100" />
              {locale === 'ar' ? 'لم تبدأ' : 'Unstarted'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
              {locale === 'ar' ? 'قيد التقدّم' : 'In Progress'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />
              {locale === 'ar' ? 'مساران+' : '2+ Tracks'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-gold-500" />
              {locale === 'ar' ? 'إجازة / روايات متعددة' : 'Ijazah / Multi-Riwayah'}
            </span>
          </div>
        </div>
      </div>

      {/* All 114 Surahs Grid */}
      {filteredSurahs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-parchment-300 bg-white p-10 text-center text-sm text-stone-500">
          {locale === 'ar'
            ? 'لا توجد سور مطابقة للفلتر الحالي — جرّب اختيار «الكل (114)».'
            : 'No Surahs match the current filter — try selecting "All (114)".'}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filteredSurahs.map((surah) => {
            const trackCount = [
              surah.tracks.hifz,
              surah.tracks.revision,
              surah.tracks.tilawah,
              surah.tracks.tajweed,
              surah.tracks.ijazah,
            ].filter(Boolean).length;

            const isGoldHighlight = surah.tracks.ijazah || surah.riwayat.length > 1;
            const isStrong = trackCount >= 2 || surah.coveragePercent >= 80;
            const isStarted = surah.sessionsCount > 0;

            return (
              <button
                key={surah.surahNumber}
                type="button"
                onClick={() => setSelectedSurahNumber(surah.surahNumber)}
                aria-label={
                  locale === 'ar'
                    ? `سورة ${surah.nameAr} رقم ${surah.surahNumber} — ${
                        isStarted ? `${surah.sessionsCount} جلسات` : 'لم تبدأ بعد'
                      }`
                    : `Surah ${surah.nameEn} #${surah.surahNumber} — ${
                        isStarted ? `${surah.sessionsCount} sessions` : 'Not started'
                      }`
                }
                className={`group relative flex flex-col justify-between rounded-2xl border p-3 text-start transition hover:-translate-y-0.5 hover:shadow-md ${
                  isGoldHighlight
                    ? 'border-gold-500 bg-gradient-to-br from-emerald-50 via-white to-gold-50 ring-1 ring-gold-400/50'
                    : isStrong
                      ? 'border-emerald-700 bg-emerald-50/80'
                      : isStarted
                        ? 'border-emerald-400/70 bg-emerald-50/40'
                        : 'border-parchment-200 bg-white hover:border-emerald-600/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg px-1.5 text-[10px] font-extrabold ${
                        isGoldHighlight
                          ? 'bg-gold-500 text-emerald-950'
                          : isStarted
                            ? 'bg-emerald-800 text-white'
                            : 'bg-parchment-200 text-stone-600'
                      }`}
                    >
                      {surah.surahNumber}
                    </span>
                    <span className="text-[10px] font-semibold text-stone-500">
                      {surah.ayahCount} {locale === 'ar' ? 'آية' : 'v.'}
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-extrabold text-emerald-950 group-hover:text-emerald-800">
                    {locale === 'ar' ? surah.nameAr : surah.nameEn}
                  </p>
                  {locale === 'ar' ? (
                    <p className="text-[10px] text-stone-500">{surah.nameEn}</p>
                  ) : (
                    <p className="text-[10px] text-stone-500">{surah.nameAr}</p>
                  )}

                  {/* Track Badges on Started Surahs */}
                  {isStarted ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {surah.tracks.hifz && (
                        <span className="rounded-md bg-emerald-800/15 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-950">
                          {locale === 'ar' ? 'تسميع' : 'Hifz'}
                        </span>
                      )}
                      {surah.tracks.revision && (
                        <span className="rounded-md bg-teal-100 px-1.5 py-0.5 text-[9px] font-extrabold text-teal-900">
                          {locale === 'ar' ? 'مراجعة' : 'Rev'}
                        </span>
                      )}
                      {surah.tracks.tilawah && (
                        <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-900">
                          {locale === 'ar' ? 'تلاوة' : 'Tilawah'}
                        </span>
                      )}
                      {surah.tracks.tajweed && (
                        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-900">
                          {locale === 'ar' ? 'تجويد' : 'Tajweed'}
                        </span>
                      )}
                      {surah.tracks.ijazah && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-gold-400/40 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-950">
                          <Award aria-hidden="true" className="h-2.5 w-2.5" />
                          {locale === 'ar' ? 'إجازة' : 'Ijazah'}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 text-[10px] text-stone-400">
                      {locale === 'ar' ? 'اضغط للاستكشاف' : 'Tap to explore'}
                    </p>
                  )}
                </div>

                {/* Riwayah + Coverage Progress Bar */}
                <div className="mt-2.5 pt-2 border-t border-parchment-200/70">
                  {isStarted && surah.riwayat.length > 0 && (
                    <p className="mb-1 truncate text-[9px] font-bold text-emerald-900">
                      {getRiwayahLabel(surah.riwayat[0], locale)}
                      {surah.riwayat.length > 1 ? ` +${surah.riwayat.length - 1}` : ''}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-parchment-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isGoldHighlight ? 'bg-gold-500' : 'bg-emerald-700'
                        }`}
                        style={{ width: `${surah.coveragePercent}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-bold text-stone-500">
                      {surah.coveragePercent}%
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Surah Detail Modal / Drawer */}
      {selectedSurah && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedSurahNumber(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="surah-detail-title"
            className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-parchment-300 bg-white p-6 shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-parchment-200 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-emerald-800 px-2.5 py-0.5 text-xs font-extrabold text-white">
                    #{selectedSurah.surahNumber}
                  </span>
                  <h3 id="surah-detail-title" className="text-xl font-extrabold text-emerald-950">
                    {locale === 'ar'
                      ? `سورة ${selectedSurah.nameAr}`
                      : `Surah ${selectedSurah.nameEn}`}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-stone-600">
                  {selectedSurah.ayahCount} {locale === 'ar' ? 'آية' : 'Ayahs'} •{' '}
                  {locale === 'ar'
                    ? `الجزء ${selectedSurah.juzNumbers.join('، ')}`
                    : `Juz ${selectedSurah.juzNumbers.join(', ')}`}{' '}
                  •{' '}
                  {selectedSurah.sessionsCount > 0
                    ? locale === 'ar'
                      ? `${selectedSurah.sessionsCount} جلسات مكتملة (${selectedSurah.totalMinutes} دقيقة)`
                      : `${selectedSurah.sessionsCount} completed lessons (${selectedSurah.totalMinutes} min)`
                    : locale === 'ar'
                      ? 'لم تبدأ هذه السورة بعد — فرصة رائعة للبدء!'
                      : 'Not started yet — a great Surah to begin!'}
                </p>
              </div>
              <button
                type="button"
                aria-label={locale === 'ar' ? 'إغلاق' : 'Close'}
                onClick={() => setSelectedSurahNumber(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-parchment-300 bg-parchment-50 text-stone-600 hover:bg-parchment-200"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {/* Ayah Coverage Progress */}
            <div className="mt-4 rounded-2xl border border-emerald-800/15 bg-emerald-50/60 p-3.5">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
                <span>
                  {locale === 'ar' ? 'تغطية آيات السورة في جلساتك' : 'Ayah Coverage in Your Lessons'}
                </span>
                <span>
                  {selectedSurah.ayahsCovered} / {selectedSurah.ayahCount} ({selectedSurah.coveragePercent}%)
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-emerald-700 transition-all"
                  style={{ width: `${selectedSurah.coveragePercent}%` }}
                />
              </div>
            </div>

            {/* 5 Mastery Tracks Checklist */}
            <div className="mt-4">
              <h4 className="text-xs font-extrabold text-emerald-950">
                {locale === 'ar'
                  ? 'مسارات الإتقان في هذه السورة (ما أنجزته وما يمكنك إضافته):'
                  : 'Mastery Tracks for This Surah:'}
              </h4>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    {
                      done: selectedSurah.tracks.hifz,
                      ar: 'التسميع والحفظ',
                      en: 'Hifz & Memorization',
                    },
                    {
                      done: selectedSurah.tracks.revision,
                      ar: 'المراجعة والتثبيت',
                      en: 'Revision & Consolidation',
                    },
                    {
                      done: selectedSurah.tracks.tilawah,
                      ar: 'تصحيح التلاوة',
                      en: 'Tilawah Correction',
                    },
                    {
                      done: selectedSurah.tracks.tajweed,
                      ar: 'أحكام التجويد والمخارج',
                      en: 'Tajweed & Makharij',
                    },
                    {
                      done: selectedSurah.tracks.ijazah,
                      ar: 'قُرئت ضمن ختمة الإجازة',
                      en: 'Recited on Ijazah Khatmah',
                      noteAr: 'تُمنح الإجازة السندية عند إتمام الختمة الكاملة مع معلم مجاز',
                      noteEn: 'Ijazah is granted upon completing a full Khatmah with a certified teacher',
                    },
                  ] as Array<{
                    done: boolean;
                    ar: string;
                    en: string;
                    noteAr?: string;
                    noteEn?: string;
                  }>
                ).map((item) => (
                  <div
                    key={item.en}
                    className={`rounded-xl border p-2.5 ${
                      item.done
                        ? 'border-emerald-700/40 bg-emerald-50/80'
                        : 'border-parchment-200 bg-parchment-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                        {item.done ? (
                          <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                        ) : (
                          <Circle aria-hidden="true" className="h-4 w-4 text-stone-300" />
                        )}
                        {item[locale]}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.done
                            ? 'bg-emerald-800 text-white'
                            : 'bg-white text-stone-500 border border-parchment-300'
                        }`}
                      >
                        {item.done
                          ? locale === 'ar'
                            ? 'مُنجز'
                            : 'Done'
                          : locale === 'ar'
                            ? 'متاح'
                            : 'Open'}
                      </span>
                    </div>
                    {item.noteAr && (
                      <p className="mt-1 text-[10px] text-stone-500">
                        {locale === 'ar' ? item.noteAr : item.noteEn}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Riwayat Grid for this Surah */}
            <div className="mt-4">
              <h4 className="text-xs font-extrabold text-emerald-950">
                {locale === 'ar'
                  ? `الروايات العشر في سورة ${selectedSurah.nameAr} (${selectedSurah.riwayat.length} / ${RIWAYAT_LIST.length}):`
                  : `Riwayat for Surah ${selectedSurah.nameEn} (${selectedSurah.riwayat.length} / ${RIWAYAT_LIST.length}):`}
              </h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {RIWAYAT_LIST.map((r) => {
                  const completed = selectedSurah.riwayat.includes(r.code);
                  return (
                    <span
                      key={r.code}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        completed
                          ? 'border-emerald-800 bg-emerald-800 text-white'
                          : 'border-parchment-300 bg-parchment-50 text-stone-500'
                      }`}
                    >
                      {completed && <Check aria-hidden="true" className="h-3 w-3" />}
                      {r[locale]}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Tajweed Focus Recorded on This Surah */}
            {selectedSurah.tajweedRulesPracticed.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-extrabold text-emerald-950">
                  {locale === 'ar'
                    ? 'أحكام التجويد المرصودة في هذه السورة:'
                    : 'Tajweed Rules Practiced in This Surah:'}
                </h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedSurah.tajweedRulesPracticed.map((entry) => {
                    const meta = getTajweedRuleMeta(entry.ruleCode);
                    return (
                      <span
                        key={entry.ruleCode}
                        className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                        style={{ backgroundColor: meta.bg, color: meta.color }}
                      >
                        {meta[locale]} ({entry.count})
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent Sessions on This Surah */}
            {selectedSurah.recentSessions.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-extrabold text-emerald-950">
                  {locale === 'ar' ? 'آخر جلساتك في هذه السورة:' : 'Your Recent Lessons on This Surah:'}
                </h4>
                <div className="mt-2 space-y-2">
                  {selectedSurah.recentSessions.map((rs) => (
                    <div
                      key={rs.id}
                      className="rounded-xl border border-parchment-200 bg-parchment-50/70 p-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-emerald-950">
                          {rs.teacherName}
                          {rs.teacherHasIjazah && (
                            <span className="ms-1.5 rounded-full bg-gold-400/40 px-2 py-0.5 text-[10px] text-emerald-950">
                              {locale === 'ar' ? 'معلم مجاز' : 'Ijazah'}
                            </span>
                          )}
                        </span>
                        <span className="text-[11px] text-stone-500">
                          {locale === 'ar'
                            ? `الآيات ${rs.ayahFrom} – ${rs.ayahTo}`
                            : `Ayahs ${rs.ayahFrom} – ${rs.ayahTo}`}{' '}
                          •{' '}
                          {new Date(rs.date).toLocaleDateString(
                            locale === 'ar' ? 'ar-SA' : 'en-US',
                            { dateStyle: 'medium' },
                          )}
                        </span>
                      </div>
                      {rs.summary && <p className="mt-1 text-[11px] text-stone-700">{rs.summary}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Footer */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-parchment-200 pt-4">
              <button
                type="button"
                onClick={() => setSelectedSurahNumber(null)}
                className="min-h-[42px] rounded-xl border border-parchment-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-parchment-100"
              >
                {locale === 'ar' ? 'إغلاق' : 'Close'}
              </button>
              <Link
                href="/teachers"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-900"
              >
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                {locale === 'ar'
                  ? `احجز جلسة لسورة ${selectedSurah.nameAr}`
                  : `Book Lesson for ${selectedSurah.nameEn}`}
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
