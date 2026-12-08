'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Globe,
  Lock,
  Mic,
  Play,
  Radio,
  Save,
  Star,
  Video,
} from 'lucide-react';
import {
  formatMinutesRemaining,
  getLanguageLabel,
  getNoteCategoryMeta,
  getSessionAccessState,
  getSurahMeta,
  getTajweedRuleMeta,
  LANGUAGES_LIST,
  t,
  type LanguageCode,
  type SessionDTO,
  type StudentTajweedMapDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';
import { TajweedErrorMap } from '@/components/TajweedErrorMap';
import { MushafMasteryGrid } from '@/components/MushafMasteryGrid';

export function StudentSessionsView({
  mode = 'STUDENT',
  accent = 'emerald',
  embedded = false,
  hideProfileTabs = false,
  onBrowseTeachers,
}: {
  mode?: 'STUDENT' | 'TEACHER';
  accent?: 'emerald' | 'gold';
  embedded?: boolean;
  hideProfileTabs?: boolean;
  onBrowseTeachers?: () => void;
}) {
  const { locale, user, loadingAuth, api, refreshUser, socket, announce, setUnsavedGuard } =
    useApp();
  const [allSessions, setAllSessions] = useState<SessionDTO[]>([]);
  const [tajweedMap, setTajweedMap] = useState<StudentTajweedMapDTO | null>(null);
  const [loadingTajweedMap, setLoadingTajweedMap] = useState(true);
  const [profileTab, setProfileTab] = useState<'overview' | 'mushaf-map'>('overview');
  const [sessionsTab, setSessionsTab] = useState<'upcoming' | 'past'>('upcoming');
  const [loading, setLoading] = useState(true);
  const [reviewingSessionId, setReviewingSessionId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [myLanguages, setMyLanguages] = useState<LanguageCode[]>(['ar']);
  const [savingLangs, setSavingLangs] = useState(false);
  const [savedLangsNotice, setSavedLangsNotice] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const isTeacherMode = mode === 'TEACHER';
  const isGold = accent === 'gold';
  const primaryBtnCls = isGold
    ? 'border border-[#C89B3C] bg-[#F5E8C8] text-[#7A540E] hover:bg-[#EFE0BA]'
    : 'bg-emerald-800 text-white hover:bg-emerald-900';
  const activeCardBorderCls = isGold
    ? 'border-[#C89B3C] bg-[#FBF6EA] ring-1 ring-gold-400/30'
    : 'border-emerald-800 bg-white ring-1 ring-emerald-800/15';
  const cardBorderCls = isGold ? 'border-gold-400/50 bg-white' : 'border-parchment-300 bg-white';

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const loadSessions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadingTajweedMap(true);
    try {
      const [sessRes, mapRes] = await Promise.all([
        api.listMySessions(),
        !isTeacherMode ? api.getMyTajweedMap().catch(() => null) : Promise.resolve(null),
      ]);
      setAllSessions(sessRes.sessions);
      if (mapRes) setTajweedMap(mapRes);
    } finally {
      setLoading(false);
      setLoadingTajweedMap(false);
    }
  }, [api, user, isTeacherMode]);

  useEffect(() => {
    if (!loadingAuth && user) {
      setMyLanguages(user.spokenLanguages?.length ? user.spokenLanguages : ['ar']);
      loadSessions();
    }
    if (!loadingAuth && !user) setLoading(false);
  }, [loadingAuth, user, loadSessions]);

  useEffect(() => {
    if (!socket) return;
    const onUpdated = () => {
      loadSessions();
    };
    socket.on('session:updated', onUpdated);
    return () => {
      socket.off('session:updated', onUpdated);
    };
  }, [socket, loadSessions]);

  const handleReviewSubmit = useCallback(
    async (sessionId: string) => {
      await api.submitReview(sessionId, { rating, comment });
      setReviewingSessionId(null);
      setComment('');
      setRating(5);
      announce(
        locale === 'ar' ? 'تم إرسال تقييمك بنجاح' : 'Your review has been submitted',
        'polite',
      );
      loadSessions();
    },
    [api, rating, comment, announce, locale, loadSessions],
  );

  const savedMyLangs = user?.spokenLanguages?.length
    ? user.spokenLanguages
    : (['ar'] as LanguageCode[]);
  const isMyLangsDirty =
    !isTeacherMode &&
    Boolean(user) &&
    [...myLanguages].sort().join(',') !== [...savedMyLangs].sort().join(',');

  const handleSaveMyLanguages = useCallback(async () => {
    if (myLanguages.length === 0) return;
    setSavingLangs(true);
    setSavedLangsNotice(false);
    try {
      await api.updateMyLanguages(myLanguages);
      await refreshUser();
      setSavedLangsNotice(true);
      announce(
        locale === 'ar' ? 'تم حفظ لغاتك بنجاح' : 'Your languages have been saved',
        'polite',
      );
      setTimeout(() => setSavedLangsNotice(false), 2500);
    } finally {
      setSavingLangs(false);
    }
  }, [api, myLanguages, refreshUser, announce, locale]);

  useEffect(() => {
    const hasDraftReview = Boolean(reviewingSessionId && comment.trim());
    if (!hasDraftReview && !isMyLangsDirty) {
      setUnsavedGuard(null);
      return;
    }
    const changes: string[] = [];
    if (isMyLangsDirty) {
      changes.push(
        locale === 'ar'
          ? `عدّلت لغاتك للتواصل إلى: ${myLanguages.map((l) => getLanguageLabel(l, 'ar')).join('، ')}`
          : `Changed your spoken languages to: ${myLanguages.map((l) => getLanguageLabel(l, 'en')).join(', ')}`,
      );
    }
    if (hasDraftReview) {
      changes.push(
        locale === 'ar'
          ? 'كتبت تقييماً لإحدى جلساتك ولم ترسله بعد'
          : 'You wrote a session review that has not been sent yet',
      );
    }
    setUnsavedGuard({
      isDirty: true,
      changesSummary: changes,
      onSave: async () => {
        if (isMyLangsDirty && myLanguages.length > 0) {
          await handleSaveMyLanguages();
        }
        if (hasDraftReview && reviewingSessionId) {
          await handleReviewSubmit(reviewingSessionId);
        }
      },
      onDiscard: () => {
        setMyLanguages(savedMyLangs);
        setReviewingSessionId(null);
        setComment('');
      },
    });
    return () => setUnsavedGuard(null);
  }, [
    reviewingSessionId,
    comment,
    isMyLangsDirty,
    myLanguages,
    savedMyLangs,
    locale,
    handleSaveMyLanguages,
    handleReviewSubmit,
    setUnsavedGuard,
  ]);

  if (!loadingAuth && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-emerald-950">
          {locale === 'ar'
            ? 'سجّل الدخول لعرض جلساتك وسجل التسميع'
            : 'Sign in to view your sessions and recitation history'}
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-block rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white"
        >
          {t(locale, 'login')}
        </Link>
      </div>
    );
  }

  // Strictly separate Teacher's teaching sessions vs Student's learning sessions!
  const sessions = user
    ? allSessions.filter((s) =>
        isTeacherMode ? s.teacherId === user.id : s.studentId === user.id,
      )
    : [];

  const activeSessions = sessions.filter((s) => s.status === 'ACTIVE' || s.status === 'RINGING');
  const upcomingSessions = sessions.filter((s) => s.status === 'SCHEDULED');
  const pastSessions = sessions.filter((s) => s.status === 'COMPLETED');
  const cancelledSessions = sessions.filter((s) => s.status === 'CANCELLED');
  const uniqueSurahsStarted = new Set(pastSessions.map((s) => s.surahNumber)).size;

  const avgAyahsPerSession =
    pastSessions.length > 0
      ? Math.round(
          pastSessions.reduce((acc, s) => {
            const count = s.ayahTo && s.ayahTo >= s.ayahFrom ? s.ayahTo - s.ayahFrom + 1 : 7;
            return acc + count;
          }, 0) / pastSessions.length,
        )
      : 0;
  const attendanceRate =
    pastSessions.length + cancelledSessions.length > 0
      ? Math.round(
          (pastSessions.length / (pastSessions.length + cancelledSessions.length)) * 100,
        )
      : 100;
  const noteCounts: Record<string, number> = { HIFZ: 0, TAJWEED: 0, TASHKEEL: 0, GENERAL: 0 };
  pastSessions.forEach((s) => {
    (s.notes ?? []).forEach((n) => {
      if (n.category in noteCounts) noteCounts[n.category] += 1;
    });
  });
  const topFocusEntry = Object.entries(noteCounts).sort((a, b) => b[1] - a[1])[0];
  const topFocusMeta =
    topFocusEntry && topFocusEntry[1] > 0
      ? getNoteCategoryMeta(topFocusEntry[0] as 'HIFZ' | 'TAJWEED' | 'TASHKEEL' | 'GENERAL')
      : null;

  return (
    <div className={embedded ? '' : 'mx-auto max-w-6xl px-4 py-8 sm:px-6'}>
      {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-emerald-950">
              {isTeacherMode
                ? locale === 'ar'
                  ? 'جلساتي كمعلم'
                  : 'My Teaching Sessions'
                : t(locale, 'mySessions')}
            </h1>
            <p className="mt-1 text-sm text-stone-700">
              {isTeacherMode
                ? locale === 'ar'
                  ? `أهلاً ${user?.name} — هنا تجد جلسات التدريس القادمة والمكتملة مع طلابك.`
                  : `Hi ${user?.name} — here are your upcoming and completed lessons with your students.`
                : locale === 'ar'
                  ? `أهلاً ${user?.name} — هنا تجد جلساتك القادمة، وملاحظات معلمك من الجلسات السابقة.`
                  : `Hi ${user?.name} — here are your next lessons and your teacher’s notes from past lessons.`}
            </p>
          </div>

          {isTeacherMode ? (
            <Link
              href="/teacher"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-900"
            >
              <Radio aria-hidden="true" className="h-4 w-4" />
              {t(locale, 'teacherHub')}
            </Link>
          ) : onBrowseTeachers ? (
            <button
              type="button"
              onClick={onBrowseTeachers}
              className="inline-flex min-h-[44px] items-center rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-900"
            >
              {locale === 'ar' ? 'حجز جديد' : 'New Booking'}
            </button>
          ) : (
            <Link
              href="/teachers"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-900"
            >
              {locale === 'ar' ? 'حجز جديد' : 'New Booking'}
            </Link>
          )}
        </div>
      )}

      {/* Main Student Profile Navigation Tabs (Sessions & Progress vs Full 114-Surah Mushaf Map) */}
      {!isTeacherMode && !hideProfileTabs && (
        <div
          role="tablist"
          aria-label={locale === 'ar' ? 'أقسام ملف الطالب' : 'Student Profile Sections'}
          className="mt-6 flex flex-wrap gap-2 rounded-2xl border border-parchment-300 bg-white p-1.5 shadow-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={profileTab === 'overview'}
            onClick={() => setProfileTab('overview')}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              profileTab === 'overview'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'text-emerald-950 hover:bg-parchment-100'
            }`}
          >
            <Calendar aria-hidden="true" className="h-4 w-4" />
            <span>{locale === 'ar' ? 'جلساتي وتقدمي' : 'My Sessions & Progress'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={profileTab === 'mushaf-map'}
            onClick={() => setProfileTab('mushaf-map')}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              profileTab === 'mushaf-map'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'text-emerald-950 hover:bg-parchment-100'
            }`}
          >
            <Compass aria-hidden="true" className="h-4 w-4" />
            <span>
              {locale === 'ar' ? 'خريطة المصحف (114 سورة)' : 'Full Mushaf Map (114 Surahs)'}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                profileTab === 'mushaf-map'
                  ? 'bg-gold-400 text-emerald-950'
                  : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {uniqueSurahsStarted} / 114
            </span>
          </button>
        </div>
      )}

      {!isTeacherMode && !hideProfileTabs && profileTab === 'mushaf-map' ? (
        <MushafMasteryGrid sessions={sessions} locale={locale} loading={loading} />
      ) : (
        <>
          {/* Progress / Summary Stats */}
          <section
            aria-label={
              isTeacherMode
                ? locale === 'ar'
                  ? 'ملخص جلسات التدريس'
                  : 'Teaching Sessions Summary'
                : locale === 'ar'
                  ? 'ملخص تقدمك القرآني'
                  : 'Your Quran Progress Summary'
            }
            className={`grid gap-3 ${
              isTeacherMode ? 'mt-6 grid-cols-2 sm:grid-cols-3' : 'mt-6 grid-cols-2 sm:grid-cols-4'
            }`}
          >
            <button
              type="button"
              onClick={() => setSessionsTab('upcoming')}
              className={`rounded-2xl border p-4 text-start shadow-sm transition ${
                isGold ? 'hover:border-[#9A6E14]' : 'hover:border-emerald-700'
              } ${sessionsTab === 'upcoming' ? activeCardBorderCls : cardBorderCls}`}
            >
              <p className="text-[11px] font-semibold text-stone-500">
                {t(locale, 'upcomingSessions')}
              </p>
              <p className={`mt-1 text-2xl font-bold ${isGold ? 'text-[#5F410A]' : 'text-emerald-950'}`}>
                {upcomingSessions.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-600">
                {locale === 'ar'
                  ? `نسبة الالتزام: ${attendanceRate}%`
                  : `Attendance: ${attendanceRate}%`}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSessionsTab('past')}
              className={`rounded-2xl border p-4 text-start shadow-sm transition ${
                isGold ? 'hover:border-[#9A6E14]' : 'hover:border-emerald-700'
              } ${sessionsTab === 'past' ? activeCardBorderCls : cardBorderCls}`}
            >
              <p className="text-[11px] font-semibold text-stone-500">
                {t(locale, 'pastSessions')}
              </p>
              <p className={`mt-1 text-2xl font-bold ${isGold ? 'text-[#9A6E14]' : 'text-emerald-800'}`}>
                {pastSessions.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-600">
                {pastSessions.reduce((acc, s) => acc + s.durationMinutes, 0)} {t(locale, 'minutes')}
              </p>
            </button>

            <div className={`rounded-2xl border p-4 shadow-sm ${cardBorderCls}`}>
              <p className="text-[11px] font-semibold text-stone-500">
                {isTeacherMode
                  ? locale === 'ar'
                    ? 'متوسط الآيات في الجلسة'
                    : 'Avg. Ayahs / Lesson'
                  : locale === 'ar'
                    ? 'معدل إنجازك'
                    : 'Avg. Progress'}
              </p>
              <p className="mt-1 text-2xl font-bold text-gold-600">
                {avgAyahsPerSession > 0
                  ? locale === 'ar'
                    ? `${avgAyahsPerSession} آية`
                    : `${avgAyahsPerSession} ayahs`
                  : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-600">
                {locale === 'ar' ? 'متوسط الإنجاز في الجلسة' : 'Average per lesson'}
              </p>
            </div>

            {!isTeacherMode && (
              <div
                className={`rounded-2xl border p-4 shadow-sm ${
                  isGold
                    ? 'border-gold-400/70 bg-gold-50/90'
                    : 'border-emerald-800/20 bg-emerald-50/70'
                }`}
              >
                <p
                  className={`text-[11px] font-semibold ${
                    isGold ? 'text-[#7A540E]' : 'text-emerald-900'
                  }`}
                >
                  {locale === 'ar' ? 'مجال التركيز القادم' : 'Next Focus Area'}
                </p>
                <p
                  className={`mt-1 text-lg font-extrabold ${
                    isGold ? 'text-[#5F410A]' : 'text-emerald-950'
                  }`}
                >
                  {topFocusMeta
                    ? topFocusMeta[locale]
                    : locale === 'ar'
                      ? 'استمر في التلاوة!'
                      : 'Keep Reciting!'}
                </p>
                <p
                  className={`mt-0.5 text-[11px] ${
                    isGold ? 'text-[#7A540E]/85' : 'text-emerald-900/80'
                  }`}
                >
                  {topFocusMeta
                    ? locale === 'ar'
                      ? 'بناءً على ملاحظات معلميك'
                      : 'Based on teacher notes'
                    : locale === 'ar'
                      ? 'ستظهر توصياتك بعد جلساتك'
                      : 'Tips appear after lessons'}
                </p>
              </div>
            )}
          </section>

          {/* Student-only: Personal Tajweed Error Map */}
          {!isTeacherMode && (
            <TajweedErrorMap data={tajweedMap} loading={loadingTajweedMap} locale={locale} />
          )}

          {/* Student-only: Spoken Languages Selector */}
          {!isTeacherMode && (
            <section
              id="student-spoken-languages"
              aria-label={locale === 'ar' ? 'لغاتك للتواصل مع المعلمين' : 'Your Spoken Languages'}
              className="mt-6 rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                    <Globe aria-hidden="true" className="h-4 w-4 text-emerald-800" />
                    {locale === 'ar' ? 'لغاتك للتواصل مع المعلمين' : 'Your Spoken Languages'}
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-600">
                    {locale === 'ar'
                      ? 'يمكنك التسجيل فقط مع المعلمين الذين يقبلون لغة واحدة على الأقل من لغاتك هنا.'
                      : 'You can register only with teachers who accept at least one of the languages you select here.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {savedLangsNotice && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800"
                    >
                      <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                      {locale === 'ar' ? 'تم الحفظ' : 'Saved'}
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={savingLangs || myLanguages.length === 0 || !isMyLangsDirty}
                    onClick={handleSaveMyLanguages}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-45 ${primaryBtnCls}`}
                  >
                    <Save aria-hidden="true" className="h-3.5 w-3.5" />
                    {locale === 'ar' ? 'حفظ لغاتي' : 'Save Languages'}
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {LANGUAGES_LIST.map((lang) => {
                  const selected = myLanguages.includes(lang.code);
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setMyLanguages((prev) =>
                          prev.includes(lang.code)
                            ? prev.length > 1
                              ? prev.filter((c) => c !== lang.code)
                              : prev
                            : [...prev, lang.code],
                        );
                      }}
                      className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        selected
                          ? isGold
                            ? 'border border-[#C89B3C] bg-[#F5E8C8] text-[#7A540E] shadow-sm'
                            : 'bg-emerald-800 text-white shadow-sm'
                          : 'border border-parchment-300 bg-parchment-50 text-emerald-950 hover:bg-parchment-200'
                      }`}
                    >
                      {selected ? '✓ ' : ''}
                      {lang[locale]}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {loading ? (
            <div className="mt-8 space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-32 animate-pulse rounded-2xl bg-parchment-200" />
              ))}
            </div>
          ) : (
            <div className="mt-8 space-y-8">
              {/* Active / Ringing */}
              {activeSessions.length > 0 && (
                <section>
                  <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-emerald-900">
                    <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
                    {t(locale, 'activeSessions')}
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    {activeSessions.map((s) => {
                      const surah = getSurahMeta(s.surahNumber);
                      const peerName =
                        user?.id === s.studentId ? s.teacher?.name : s.student?.name;
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-2xl border-2 border-emerald-700 bg-emerald-50/70 p-5"
                        >
                          <div>
                            <p className="font-bold text-emerald-950">{peerName}</p>
                            <p className="mt-1 text-xs text-emerald-800">
                              {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} •{' '}
                              {s.status}
                            </p>
                          </div>
                          <Link
                            href={`/session/${s.id}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900"
                          >
                            <Play className="h-4 w-4" />
                            {t(locale, 'joinRoom')}
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Sessions Tabs (Upcoming vs Past) */}
              <section>
                <div
                  role="tablist"
                  aria-label={locale === 'ar' ? 'أقسام الجلسات' : 'Sessions Sections'}
                  className={`mb-4 inline-flex w-full gap-1.5 rounded-2xl p-1.5 sm:w-auto ${
                    isGold ? 'border border-gold-400/50 bg-gold-50' : 'bg-parchment-200'
                  }`}
                >
                  <button
                    type="button"
                    role="tab"
                    id="tab-upcoming-sessions"
                    aria-selected={sessionsTab === 'upcoming'}
                    aria-controls="panel-upcoming-sessions"
                    onClick={() => setSessionsTab('upcoming')}
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2 text-xs font-bold transition sm:flex-initial ${
                      sessionsTab === 'upcoming'
                        ? isGold
                          ? 'border border-[#C89B3C] bg-[#F5E8C8] text-[#7A540E] shadow-sm'
                          : 'bg-emerald-800 text-white shadow-sm'
                        : isGold
                          ? 'text-[#8A6D3B] hover:bg-white/80'
                          : 'text-emerald-950 hover:bg-white/70'
                    }`}
                  >
                    <Calendar aria-hidden="true" className="h-4 w-4" />
                    <span>{t(locale, 'upcomingSessions')}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        sessionsTab === 'upcoming'
                          ? isGold
                            ? 'bg-white text-[#8A6112]'
                            : 'bg-white/20 text-white'
                          : 'bg-parchment-300/80 text-emerald-950'
                      }`}
                    >
                      {upcomingSessions.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    id="tab-past-sessions"
                    aria-selected={sessionsTab === 'past'}
                    aria-controls="panel-past-sessions"
                    onClick={() => setSessionsTab('past')}
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2 text-xs font-bold transition sm:flex-initial ${
                      sessionsTab === 'past'
                        ? isGold
                          ? 'border border-[#C89B3C] bg-[#F5E8C8] text-[#7A540E] shadow-sm'
                          : 'bg-emerald-800 text-white shadow-sm'
                        : isGold
                          ? 'text-[#8A6D3B] hover:bg-white/80'
                          : 'text-emerald-950 hover:bg-white/70'
                    }`}
                  >
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                    <span>{t(locale, 'pastSessions')}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        sessionsTab === 'past'
                          ? 'bg-white/20 text-white'
                          : 'bg-parchment-300/80 text-emerald-950'
                      }`}
                    >
                      {pastSessions.length}
                    </span>
                  </button>
                </div>

                {sessionsTab === 'upcoming' ? (
                  <div
                    id="panel-upcoming-sessions"
                    role="tabpanel"
                    aria-labelledby="tab-upcoming-sessions"
                  >
                    {upcomingSessions.length === 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-parchment-300 bg-white p-6 text-sm text-stone-500">
                        <span>
                          {locale === 'ar'
                            ? 'لا توجد جلسات مجدولة قادمة حالياً.'
                            : 'No upcoming scheduled sessions.'}
                        </span>
                        {!isTeacherMode && onBrowseTeachers && (
                          <button
                            type="button"
                            onClick={onBrowseTeachers}
                            className={`inline-flex min-h-[40px] items-center rounded-xl px-4 py-2 text-xs font-bold ${primaryBtnCls}`}
                          >
                            {locale === 'ar' ? 'تصفح المعلمين واحجز الآن' : 'Browse Teachers & Book'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2">
                        {upcomingSessions.map((s) => {
                          const surah = getSurahMeta(s.surahNumber);
                          const peerName =
                            user?.id === s.studentId ? s.teacher?.name : s.student?.name;
                          const access = getSessionAccessState(s, nowMs);
                          const isLockedEarly = !access.canJoin && access.reason === 'TOO_EARLY';
                          return (
                            <div
                              key={s.id}
                              className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="font-bold text-emerald-950">{peerName}</p>
                                  <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-600">
                                    <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                                    {s.scheduledAt
                                      ? new Date(s.scheduledAt).toLocaleString(
                                          locale === 'ar' ? 'ar-SA' : 'en-US',
                                          { dateStyle: 'medium', timeStyle: 'short' },
                                        )
                                      : ''}
                                  </p>
                                </div>
                                <span className="inline-flex items-center gap-1 rounded-full bg-parchment-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                                  {s.mode === 'VIDEO' ? (
                                    <Video aria-hidden="true" className="h-3 w-3" />
                                  ) : (
                                    <Mic aria-hidden="true" className="h-3 w-3" />
                                  )}
                                  {s.durationMinutes} {t(locale, 'minutes')}
                                  {s.isFreeTrial && (
                                    <span className="ms-1 rounded-full bg-emerald-800 px-2 py-0.5 text-[10px] font-bold text-white">
                                      {locale === 'ar' ? 'تجربة مجانية' : 'Free Trial'}
                                    </span>
                                  )}
                                </span>
                              </div>
                              <p className="mt-3 text-xs font-semibold text-emerald-800">
                                {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
                                {s.studentGoal ? ` — ${s.studentGoal}` : ''}
                              </p>
                              <div className="mt-4 flex flex-wrap items-center gap-2">
                                {isLockedEarly ? (
                                  <button
                                    type="button"
                                    disabled
                                    aria-label={
                                      locale === 'ar'
                                        ? `غرفة الجلسة مع ${peerName} تفتح وقت الجلسة — متبقي ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                                        : `Session room with ${peerName} opens at lesson time — in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`
                                    }
                                    className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-1.5 rounded-xl border border-parchment-300 bg-parchment-100 px-3.5 py-2 text-xs font-bold text-stone-700"
                                  >
                                    <Lock aria-hidden="true" className="h-3.5 w-3.5 text-stone-600" />
                                    {locale === 'ar'
                                      ? `تفتح وقت الجلسة • متبقي ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                                      : `Opens at lesson time • in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`}
                                  </button>
                                ) : (
                                  <Link
                                    href={`/session/${s.id}`}
                                    aria-label={
                                      locale === 'ar'
                                        ? `دخول غرفة الجلسة مع ${peerName} — سورة ${surah.nameAr}`
                                        : `Join session room with ${peerName} — Surah ${surah.nameEn}`
                                    }
                                    className="inline-flex min-h-[44px] items-center rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                                  >
                                    {t(locale, 'joinRoom')}
                                  </Link>
                                )}
                                <button
                                  type="button"
                                  aria-label={
                                    locale === 'ar'
                                      ? `إلغاء الجلسة مع ${peerName}`
                                      : `Cancel session with ${peerName}`
                                  }
                                  onClick={async () => {
                                    await api.cancelSession(s.id);
                                    announce(
                                      locale === 'ar' ? 'تم إلغاء الجلسة' : 'Session cancelled',
                                      'polite',
                                    );
                                    loadSessions();
                                  }}
                                  className="min-h-[44px] rounded-xl border border-red-300 px-4 py-2 text-xs font-bold text-red-800 hover:bg-red-50"
                                >
                                  {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                                </button>
                              </div>
                              {isLockedEarly && (
                                <p className="mt-2 text-[11px] font-medium text-stone-600">
                                  {locale === 'ar'
                                    ? 'تفتح الغرفة تلقائياً قبل موعد الدرس بـ 5 دقائق.'
                                    : 'The room opens automatically 5 minutes before lesson time.'}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    id="panel-past-sessions"
                    role="tabpanel"
                    aria-labelledby="tab-past-sessions"
                  >
                    {pastSessions.length === 0 ? (
                      <div className="rounded-2xl border border-parchment-300 bg-white p-6 text-sm text-stone-500">
                        {locale === 'ar' ? 'لم تكمل أي جلسة بعد.' : 'No completed sessions yet.'}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {pastSessions.map((s) => {
                          const surah = getSurahMeta(s.surahNumber);
                          const peerName =
                            user?.id === s.studentId ? s.teacher?.name : s.student?.name;
                          return (
                            <div
                              key={s.id}
                              className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <BookOpen className="h-4 w-4 text-emerald-800" />
                                    <h3 className="font-bold text-emerald-950">
                                      {locale === 'ar'
                                        ? `سورة ${surah.nameAr}`
                                        : `Surah ${surah.nameEn}`}{' '}
                                      ({s.ayahFrom}–{s.ayahTo ?? surah.ayahCount})
                                    </h3>
                                  </div>
                                  <p className="mt-1 text-xs text-stone-500">
                                    {peerName} • {s.durationMinutes} {t(locale, 'minutes')}
                                  </p>
                                </div>

                                {user?.id === s.studentId && !s.review && (
                                  <button
                                    onClick={() => setReviewingSessionId(s.id)}
                                    className="inline-flex items-center gap-1 rounded-xl border border-gold-400 bg-gold-50 px-3 py-1.5 text-xs font-bold text-gold-600 hover:bg-gold-500 hover:text-white"
                                  >
                                    <Star className="h-3.5 w-3.5" />
                                    {t(locale, 'rateTeacher')}
                                  </button>
                                )}
                              </div>

                              {s.teacherSummary && (
                                <div className="mt-3 rounded-xl bg-parchment-50 p-3 text-xs leading-relaxed text-stone-700">
                                  <span className="font-bold text-emerald-900">
                                    {t(locale, 'summary')}:{' '}
                                  </span>
                                  {s.teacherSummary}
                                </div>
                              )}

                              {s.nextHomework && (
                                <p className="mt-2 text-xs text-emerald-800">
                                  <span className="font-bold">{t(locale, 'nextHomework')}: </span>
                                  {s.nextHomework}
                                </p>
                              )}

                              {s.tajweedErrors && s.tajweedErrors.length > 0 && (
                                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                  <span className="text-[11px] font-bold text-stone-500">
                                    {locale === 'ar' ? 'أحكام التجويد للتدريب:' : 'Tajweed Focus:'}
                                  </span>
                                  {s.tajweedErrors.map((err) => {
                                    const rm = getTajweedRuleMeta(err.ruleCode);
                                    return (
                                      <span
                                        key={err.ruleCode}
                                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                                        style={{ backgroundColor: rm.bg, color: rm.color }}
                                      >
                                        {rm[locale]} ({err.count})
                                      </span>
                                    );
                                  })}
                                </div>
                              )}

                              {s.notes && s.notes.length > 0 && (
                                <div className="mt-3 space-y-1.5">
                                  <p className="text-[11px] font-bold text-stone-500">
                                    {locale === 'ar'
                                      ? 'ملاحظات التجويد والحفظ:'
                                      : 'Tajweed & Hifz Notes:'}
                                  </p>
                                  {s.notes.map((n) => {
                                    const meta = getNoteCategoryMeta(n.category);
                                    return (
                                      <div
                                        key={n.id}
                                        className="flex items-start gap-2 rounded-lg border border-parchment-200 px-3 py-2 text-xs"
                                      >
                                        <span
                                          className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold"
                                          style={{ backgroundColor: meta.bg, color: meta.color }}
                                        >
                                          {meta[locale]} • {t(locale, 'ayah')} {n.ayahNumber}
                                        </span>
                                        <span className="text-stone-700">{n.text}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {reviewingSessionId === s.id && (
                                <div className="mt-4 rounded-xl border border-gold-400/50 bg-gold-50/70 p-4">
                                  <div
                                    role="radiogroup"
                                    aria-label={t(locale, 'rateTeacher')}
                                    className="flex items-center gap-2"
                                  >
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <button
                                        key={star}
                                        type="button"
                                        role="radio"
                                        aria-checked={rating === star}
                                        aria-label={
                                          locale === 'ar'
                                            ? `${star} من 5 نجوم`
                                            : `${star} out of 5 stars`
                                        }
                                        onClick={() => setRating(star)}
                                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1"
                                      >
                                        <Star
                                          aria-hidden="true"
                                          className={`h-6 w-6 ${
                                            star <= rating
                                              ? 'fill-amber-400 text-amber-500'
                                              : 'text-stone-400'
                                          }`}
                                        />
                                      </button>
                                    ))}
                                  </div>
                                  <label htmlFor={`review-comment-${s.id}`} className="sr-only">
                                    {locale === 'ar' ? 'اكتب تقييمك للجلسة' : 'Write your review'}
                                  </label>
                                  <textarea
                                    id={`review-comment-${s.id}`}
                                    rows={2}
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder={
                                      locale === 'ar'
                                        ? 'اكتب تقييمك للجلسة...'
                                        : 'Write your review...'
                                    }
                                    className="mt-2 w-full rounded-xl border border-parchment-300 bg-white p-2.5 text-xs"
                                  />
                                  <div className="mt-2 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleReviewSubmit(s.id)}
                                      className="min-h-[44px] rounded-lg bg-emerald-800 px-4 py-1.5 text-xs font-bold text-white"
                                    >
                                      {t(locale, 'submitReview')}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReviewingSessionId(null)}
                                      className="min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold text-stone-700"
                                    >
                                      {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
