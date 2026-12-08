'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Gift,
  Globe,
  Lock,
  PauseCircle,
  Plus,
  Radio,
  Save,
  Trash2,
  PhoneIncoming,
  Wallet,
} from 'lucide-react';
import {
  BOOKING_NOTICE_UNITS,
  DAYS_OF_WEEK,
  formatBookingNotice,
  formatMinutesRemaining,
  formatMoney,
  getLanguageLabel,
  getSessionAccessState,
  getSurahMeta,
  LANGUAGES_LIST,
  t,
  type AvailabilitySlotDTO,
  type BookingNoticeUnit,
  type LanguageCode,
  type SessionDTO,
  type TeacherEarningsSummaryDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

export default function TeacherHubPage() {
  const { locale, user, loadingAuth, api, refreshUser, socket, announce, setUnsavedGuard } = useApp();
  const router = useRouter();

  const [isOnline, setIsOnline] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [acceptsFreeTrial, setAcceptsFreeTrial] = useState(true);
  const [savingFreeTrial, setSavingFreeTrial] = useState(false);
  const [earnings, setEarnings] = useState<TeacherEarningsSummaryDTO | null>(null);
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [slots, setSlots] = useState<AvailabilitySlotDTO[]>([]);
  const [savingSlots, setSavingSlots] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Accepted student languages (required before activating teacher page)
  const [acceptedLanguages, setAcceptedLanguages] = useState<LanguageCode[]>([]);
  const [savingLanguages, setSavingLanguages] = useState(false);
  const [savedLanguagesNotice, setSavedLanguagesNotice] = useState(false);
  const [langError, setLangError] = useState<string | null>(null);

  // Advance booking notice settings (Number + Unit)
  const [bookingNoticeValue, setBookingNoticeValue] = useState<number>(2);
  const [bookingNoticeUnit, setBookingNoticeUnit] = useState<BookingNoticeUnit>('HOURS');
  const [savingBookingRule, setSavingBookingRule] = useState(false);
  const [savedBookingRule, setSavedBookingRule] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const loadData = useCallback(async () => {
    if (!user || user.role !== 'TEACHER') return;
    setIsOnline(Boolean(user.teacherProfile?.isOnline));
    setAcceptsFreeTrial(user.teacherProfile?.acceptsFreeTrial ?? true);
    setSlots(user.teacherProfile?.availabilitySlots ?? []);
    setAcceptedLanguages(user.teacherProfile?.spokenLanguages ?? []);
    setBookingNoticeValue(user.teacherProfile?.bookingNoticeValue ?? 2);
    setBookingNoticeUnit(user.teacherProfile?.bookingNoticeUnit ?? 'HOURS');
    const [res, earnRes] = await Promise.all([
      api.listMySessions(),
      api.getMyTeacherEarnings().catch(() => null),
    ]);
    setSessions(res.sessions.filter((s) => s.teacherId === user.id));
    if (earnRes) setEarnings(earnRes);
  }, [api, user]);

  useEffect(() => {
    if (!loadingAuth && user?.role === 'TEACHER') {
      loadData();
    }
  }, [loadingAuth, user, loadData]);

  useEffect(() => {
    if (!socket) return;
    const reload = () => loadData();
    socket.on('call:incoming', reload);
    socket.on('session:updated', reload);
    return () => {
      socket.off('call:incoming', reload);
      socket.off('session:updated', reload);
    };
  }, [socket, loadData]);

  // Compare normalized current edits vs saved teacher profile
  const normalizeSlots = (list: AvailabilitySlotDTO[]) =>
    [...list]
      .map((s) => `${s.dayOfWeek}:${s.startTime}-${s.endTime}`)
      .sort()
      .join('|');

  const savedNoticeVal = user?.teacherProfile?.bookingNoticeValue ?? 2;
  const savedNoticeUnit = user?.teacherProfile?.bookingNoticeUnit ?? 'HOURS';
  const savedSlotsSig = normalizeSlots(user?.teacherProfile?.availabilitySlots ?? []);
  const currentSlotsSig = normalizeSlots(slots);
  const savedLangs = user?.teacherProfile?.spokenLanguages ?? [];
  const savedLangsSig = [...savedLangs].sort().join(',');
  const currentLangsSig = [...acceptedLanguages].sort().join(',');
  const isPageActivated = savedLangs.length > 0;

  const isLanguagesDirty =
    Boolean(user?.teacherProfile) && currentLangsSig !== savedLangsSig;
  const isNoticeDirty =
    Boolean(user?.teacherProfile) &&
    (bookingNoticeValue !== savedNoticeVal || bookingNoticeUnit !== savedNoticeUnit);
  const isSlotsDirty = Boolean(user?.teacherProfile) && currentSlotsSig !== savedSlotsSig;
  const hasUnsavedChanges = isLanguagesDirty || isNoticeDirty || isSlotsDirty;

  const saveAllUnsavedChanges = useCallback(async () => {
    const tasks: Promise<unknown>[] = [];
    if (isLanguagesDirty && acceptedLanguages.length > 0) {
      tasks.push(api.updateTeacherProfile({ spokenLanguages: acceptedLanguages }));
    }
    if (isNoticeDirty) {
      tasks.push(
        api.updateTeacherProfile({
          bookingNoticeValue: Math.max(0, Math.min(365, Math.floor(bookingNoticeValue || 0))),
          bookingNoticeUnit,
        }),
      );
    }
    if (isSlotsDirty) {
      tasks.push(
        api.updateAvailability(slots).then((res) => {
          setSlots(res.slots);
        }),
      );
    }
    if (tasks.length > 0) {
      await Promise.all(tasks);
      await refreshUser();
    }
  }, [
    api,
    acceptedLanguages,
    bookingNoticeValue,
    bookingNoticeUnit,
    isLanguagesDirty,
    isNoticeDirty,
    isSlotsDirty,
    slots,
    refreshUser,
  ]);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      setUnsavedGuard(null);
      return;
    }

    const summary: string[] = [];
    if (isLanguagesDirty) {
      summary.push(
        locale === 'ar'
          ? `عدّلت اللغات المقبولة من الطلاب (${acceptedLanguages.map((l) => getLanguageLabel(l, 'ar')).join('، ') || 'لا توجد'})`
          : `Changed accepted student languages (${acceptedLanguages.map((l) => getLanguageLabel(l, 'en')).join(', ') || 'None'})`,
      );
    }
    if (isNoticeDirty) {
      summary.push(
        locale === 'ar'
          ? `عدّلت وقت الحجز قبل الدرس إلى: ${formatBookingNotice(bookingNoticeValue, bookingNoticeUnit, 'ar')}`
          : `Changed booking notice to: ${formatBookingNotice(bookingNoticeValue, bookingNoticeUnit, 'en')}`,
      );
    }
    if (isSlotsDirty) {
      const enabledCount = DAYS_OF_WEEK.filter((d) =>
        slots.some((s) => s.dayOfWeek === d.day),
      ).length;
      summary.push(
        locale === 'ar'
          ? `عدّلت أوقات المعلم المتاحة (${enabledCount} أيام مفعّلة)`
          : `Changed your open teaching days/times (${enabledCount} days on)`,
      );
    }

    setUnsavedGuard({
      isDirty: true,
      changesSummary: summary,
      onSave: saveAllUnsavedChanges,
      onDiscard: () => {
        setAcceptedLanguages(savedLangs);
        setBookingNoticeValue(savedNoticeVal);
        setBookingNoticeUnit(savedNoticeUnit);
        setSlots(user?.teacherProfile?.availabilitySlots ?? []);
      },
    });

    return () => setUnsavedGuard(null);
  }, [
    hasUnsavedChanges,
    isLanguagesDirty,
    isNoticeDirty,
    isSlotsDirty,
    acceptedLanguages,
    savedLangs,
    bookingNoticeValue,
    bookingNoticeUnit,
    slots,
    locale,
    saveAllUnsavedChanges,
    savedNoticeVal,
    savedNoticeUnit,
    user?.teacherProfile?.availabilitySlots,
    setUnsavedGuard,
  ]);

  if (!loadingAuth && (!user || user.role !== 'TEACHER')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-emerald-950">
          {locale === 'ar' ? 'هذه الصفحة مخصصة لحسابات المعلمين' : 'This dashboard is for Teacher accounts'}
        </p>
        <Link
          href="/auth?mode=register&role=TEACHER"
          className="mt-4 inline-block rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white"
        >
          {t(locale, 'joinAsTeacher')}
        </Link>
      </div>
    );
  }

  const handleToggleOnline = async () => {
    setToggling(true);
    try {
      const res = await api.toggleTeacherOnline(!isOnline);
      setIsOnline(res.isOnline);
      await refreshUser();
      announce(
        res.isOnline
          ? locale === 'ar'
            ? 'أنت الآن متصل لاستقبال طلبات التسميع الفورية'
            : 'You are now online for instant calls'
          : locale === 'ar'
            ? 'تم إيقاف التوفر الفوري'
            : 'You are now offline',
        'polite',
      );
    } finally {
      setToggling(false);
    }
  };

  const toggleDayEnabled = (dayOfWeek: number, dayLabel: string) => {
    const hasDay = slots.some((s) => s.dayOfWeek === dayOfWeek);
    if (hasDay) {
      setSlots((prev) => prev.filter((s) => s.dayOfWeek !== dayOfWeek));
      announce(
        locale === 'ar' ? `تم إلغاء تفعيل يوم ${dayLabel}` : `${dayLabel} turned off`,
        'polite',
      );
    } else {
      setSlots((prev) => [
        ...prev,
        { dayOfWeek, startTime: '16:00', endTime: '21:00', timezone: 'Asia/Riyadh' },
      ]);
      announce(
        locale === 'ar' ? `تم تفعيل يوم ${dayLabel}` : `${dayLabel} turned on`,
        'polite',
      );
    }
  };

  const addExtraSlotForDay = (dayOfWeek: number) => {
    setSlots((prev) => [
      ...prev,
      { dayOfWeek, startTime: '09:00', endTime: '12:00', timezone: 'Asia/Riyadh' },
    ]);
  };

  const handleSaveSlots = async () => {
    setSavingSlots(true);
    setSavedNotice(false);
    try {
      const res = await api.updateAvailability(slots);
      setSlots(res.slots);
      await refreshUser();
      setSavedNotice(true);
      announce(
        locale === 'ar' ? 'تم حفظ أوقاتك المتاحة بنجاح' : 'Your open times have been saved',
        'polite',
      );
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSavingSlots(false);
    }
  };

  const handleSaveBookingNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBookingRule(true);
    setSavedBookingRule(false);
    try {
      await api.updateTeacherProfile({
        bookingNoticeValue: Math.max(0, Math.min(365, Math.floor(bookingNoticeValue || 0))),
        bookingNoticeUnit,
      });
      await refreshUser();
      setSavedBookingRule(true);
      setTimeout(() => setSavedBookingRule(false), 2500);
    } finally {
      setSavingBookingRule(false);
    }
  };

  const toggleAcceptedLanguage = (code: LanguageCode) => {
    setLangError(null);
    setAcceptedLanguages((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleSaveAcceptedLanguages = async () => {
    if (acceptedLanguages.length === 0) {
      setLangError(
        locale === 'ar'
          ? 'يجب اختيار لغة واحدة على الأقل تقبلها من الطلاب قبل تفعيل صفحة المعلم.'
          : 'Please pick at least one student language before activating your teacher page.',
      );
      return;
    }
    setSavingLanguages(true);
    setSavedLanguagesNotice(false);
    setLangError(null);
    try {
      await api.updateTeacherProfile({ spokenLanguages: acceptedLanguages });
      await refreshUser();
      setSavedLanguagesNotice(true);
      announce(
        locale === 'ar'
          ? 'تم حفظ اللغات المقبولة من الطلاب وتفعيل صفحة المعلم بنجاح'
          : 'Accepted student languages saved',
        'polite',
      );
      setTimeout(() => setSavedLanguagesNotice(false), 2500);
    } finally {
      setSavingLanguages(false);
    }
  };

  const ringingCalls = sessions.filter((s) => s.status === 'RINGING');
  const activeSessions = sessions.filter((s) => s.status === 'ACTIVE');
  const isInActiveSession = activeSessions.length > 0 || ringingCalls.length > 0;
  const upcoming = sessions.filter((s) => s.status === 'SCHEDULED' || s.status === 'ACTIVE');

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Cambly-style Go Online Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-parchment-300 bg-emerald-950 p-6 text-white shadow-lg">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold-400">
              <Radio className="h-3.5 w-3.5" />
              {t(locale, 'teacherHub')}
            </span>
            {isInActiveSession && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200"
              >
                <PauseCircle aria-hidden="true" className="h-3.5 w-3.5" />
                {locale === 'ar'
                  ? 'في جلسة حالية — استقبال المكالمات متوقف مؤقتاً'
                  : 'In a Session — Incoming calls paused'}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold">{user?.name}</h1>
          <p className="mt-1 text-xs text-white/85">
            {isInActiveSession
              ? locale === 'ar'
                ? 'أنت الآن في جلسة حالية — تم إيقاف استقبال المكالمات الجديدة مؤقتاً حتى تنتهي الجلسة.'
                : 'You are in an active lesson — new instant calls are paused until your lesson ends.'
              : isOnline
                ? locale === 'ar'
                  ? 'أنت الآن متصل! يمكن للطلاب الاتصال بك فوراً.'
                  : 'You are online! Students can call you right now.'
                : locale === 'ar'
                  ? 'شغّل الزر لتستقبل مكالمات الطلاب المباشرة الآن.'
                  : 'Turn this on so students can call you live.'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          disabled={toggling || !isPageActivated}
          onClick={handleToggleOnline}
          className={`inline-flex min-h-[48px] items-center gap-2.5 rounded-2xl px-6 py-3.5 text-sm font-bold shadow-md transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isOnline && isInActiveSession
              ? 'bg-amber-300 text-amber-950 hover:bg-amber-200'
              : isOnline
                ? 'bg-green-500 text-emerald-950 hover:bg-green-400'
                : 'bg-white text-emerald-950 hover:bg-parchment-100'
          }`}
        >
          {!isPageActivated ? (
            <Lock aria-hidden="true" className="h-4 w-4 text-emerald-950" />
          ) : isOnline && isInActiveSession ? (
            <PauseCircle aria-hidden="true" className="h-4 w-4 text-amber-950" />
          ) : (
            <span
              aria-hidden="true"
              className={`h-3 w-3 rounded-full ${isOnline ? 'bg-emerald-950 animate-pulse' : 'bg-stone-500'}`}
            />
          )}
          {!isPageActivated
            ? locale === 'ar'
              ? 'حدد لغات الطلاب لتفعيل الصفحة'
              : 'Pick Student Languages to Activate'
            : isOnline && isInActiveSession
              ? locale === 'ar'
                ? 'في جلسة حالية (متوقف مؤقتاً)'
                : 'In a Session (Paused)'
              : isOnline
                ? t(locale, 'goOffline')
                : t(locale, 'goOnline')}
        </button>
      </div>

      {/* Activation Warning if teacher has no accepted student languages saved */}
      {!isPageActivated && (
        <div
          role="alert"
          className="mt-5 rounded-2xl border-2 border-amber-500 bg-amber-50 px-5 py-4 text-xs font-bold text-amber-950 shadow-sm"
        >
          {locale === 'ar'
            ? 'صفحة المعلم غير مفعّلة بعد — يجب تحديد لغة واحدة على الأقل تقبلها من الطلاب بالأسفل وحفظها لتفعيل صفحتك واستقبال الطلاب.'
            : 'Your Teacher Page is not active yet — pick and save at least one student language below to activate your page.'}
        </div>
      )}

      {/* Unsaved Changes Floating Status Bar */}
      {hasUnsavedChanges && (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-gold-500 bg-gold-50 px-5 py-3.5 shadow-sm"
        >
          <p className="text-xs font-bold text-emerald-950">
            {locale === 'ar'
              ? 'لديك تعديلات في إعداداتك لم تُحفظ بعد — احفظها قبل مغادرة الصفحة.'
              : 'You have unsaved settings — save them before leaving this page.'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await saveAllUnsavedChanges();
                announce(
                  locale === 'ar' ? 'تم حفظ جميع التعديلات بنجاح' : 'All changes saved',
                  'polite',
                );
              }}
              className="min-h-[40px] rounded-xl bg-emerald-800 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-900"
            >
              {locale === 'ar' ? 'حفظ كل التعديلات' : 'Save All Changes'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAcceptedLanguages(savedLangs);
                setBookingNoticeValue(savedNoticeVal);
                setBookingNoticeUnit(savedNoticeUnit);
                setSlots(user?.teacherProfile?.availabilitySlots ?? []);
              }}
              className="min-h-[40px] rounded-xl border border-parchment-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-parchment-100"
            >
              {locale === 'ar' ? 'تراجع' : 'Undo'}
            </button>
          </div>
        </div>
      )}

      {/* Ringing Instant Requests */}
      {ringingCalls.length > 0 && (
        <div className="mt-6 rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-emerald-950">
            <PhoneIncoming className="h-5 w-5 text-emerald-700 animate-bounce" />
            {t(locale, 'incomingCall')} ({ringingCalls.length})
          </h2>
          <div className="mt-3 space-y-3">
            {ringingCalls.map((call) => {
              const surah = getSurahMeta(call.surahNumber);
              return (
                <div
                  key={call.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm"
                >
                  <div>
                    <p className="font-bold text-emerald-950">{call.student?.name}</p>
                    <p className="text-xs text-stone-600">
                      {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} • {call.mode}
                      {call.studentGoal ? ` — ${call.studentGoal}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        await api.acceptSession(call.id);
                        router.push(`/session/${call.id}`);
                      }}
                      className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                    >
                      {t(locale, 'acceptCall')}
                    </button>
                    <button
                      onClick={async () => {
                        await api.declineSession(call.id);
                        loadData();
                      }}
                      className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-700"
                    >
                      {t(locale, 'declineCall')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Accepted Student Languages Card (Required for Teacher Page Activation) */}
        <section
          aria-label={
            locale === 'ar' ? 'اللغات التي تقبلها من الطلاب' : 'Student Languages You Accept'
          }
          className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm lg:col-span-12"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-emerald-950">
                <Globe aria-hidden="true" className="h-4 w-4 text-emerald-800" />
                {locale === 'ar'
                  ? 'اللغات التي تقبلها من الطلاب *'
                  : 'Student Languages You Accept *'}
              </h2>
              <p className="mt-1 text-xs text-stone-700">
                {locale === 'ar'
                  ? 'لن يتمكن أي طالب من التسجيل عندك إلا إذا كان يتحدث لغة واحدة على الأقل من اللغات التي تختارها هنا.'
                  : 'Only students who speak at least one language selected here can register with you.'}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                isPageActivated
                  ? 'bg-emerald-50 text-emerald-900'
                  : 'bg-amber-100 text-amber-950'
              }`}
            >
              {isPageActivated
                ? locale === 'ar'
                  ? `صفحتك مفعّلة (${savedLangs.length} لغات)`
                  : `Page Active (${savedLangs.length} languages)`
                : locale === 'ar'
                  ? 'مطلوب لتفعيل الصفحة'
                  : 'Required to Activate'}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {LANGUAGES_LIST.map((lang) => {
              const selected = acceptedLanguages.includes(lang.code);
              return (
                <button
                  key={lang.code}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleAcceptedLanguage(lang.code)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                    selected
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'border border-parchment-300 bg-parchment-50 text-emerald-950 hover:bg-parchment-200'
                  }`}
                >
                  {selected ? '✓ ' : ''}
                  {lang[locale]}
                </button>
              );
            })}
          </div>

          {langError && (
            <p role="alert" className="mt-3 text-xs font-bold text-red-700">
              {langError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={savingLanguages || acceptedLanguages.length === 0}
              onClick={handleSaveAcceptedLanguages}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
            >
              <Save aria-hidden="true" className="h-3.5 w-3.5" />
              {locale === 'ar' ? 'حفظ اللغات المقبولة' : 'Save Accepted Languages'}
            </button>
            {savedLanguagesNotice && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800"
              >
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                {locale === 'ar' ? 'تم حفظ اللغات المقبولة بنجاح' : 'Accepted languages saved'}
              </span>
            )}
          </div>
        </section>

        {/* Teacher Earnings & Payouts Ledger */}
        {earnings && (
          <section
            aria-label={locale === 'ar' ? 'مستحقات وأرباح المعلم' : 'Teacher Earnings & Payouts'}
            className="rounded-3xl border border-gold-400/60 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-6 text-white shadow-sm lg:col-span-12"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-gold-300">
                  <Wallet aria-hidden="true" className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold">
                    {locale === 'ar' ? 'محفظة ومستحقات المعلم' : 'Teacher Earnings Wallet'}
                  </h2>
                  <p className="text-xs text-emerald-100/85">
                    {locale === 'ar'
                      ? `معدل الأجر الحالي: ${formatMoney(earnings.ratePerMinuteHalala, 'SAR', 'ar')} / دقيقة (${formatMoney(earnings.ratePerMinuteHalala * 60, 'SAR', 'ar')} / ساعة)`
                      : `Current rate: ${formatMoney(earnings.ratePerMinuteHalala, 'SAR', 'en')} / min`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-white/10 px-4 py-2.5">
                  <p className="text-[10px] text-emerald-200">
                    {locale === 'ar' ? 'بانتظار الصرف' : 'Pending'}
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-gold-300">
                    {formatMoney(earnings.pendingAmountHalala, 'SAR', locale)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 px-4 py-2.5">
                  <p className="text-[10px] text-emerald-200">
                    {locale === 'ar' ? 'تم صرفه' : 'Paid Out'}
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-emerald-200">
                    {formatMoney(earnings.paidAmountHalala, 'SAR', locale)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 px-4 py-2.5">
                  <p className="text-[10px] text-emerald-200">
                    {locale === 'ar' ? 'إجمالي الدقائق' : 'Total Minutes'}
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-white">
                    {earnings.totalMinutesEarned} {locale === 'ar' ? 'د' : 'm'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Advance Booking Notice Settings Card */}
        <div className="rounded-3xl border border-emerald-800/20 bg-emerald-50/60 p-5 shadow-sm lg:col-span-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-800 text-gold-400">
                <Gift aria-hidden="true" className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-emerald-950">
                  {locale === 'ar'
                    ? 'استقبال جلسات تجريبية مجانية (10 دقائق للطلاب الجدد)'
                    : 'Accept 10-Minute Free Trial Lessons for New Students'}
                </h2>
                <p className="mt-0.5 text-xs text-stone-700">
                  {locale === 'ar'
                    ? 'تساعدك الجلسة التجريبية على جذب طلاب جدد للتعرف على أسلوبك في التسميع (محدودة بتجربتين فقط لكل طالب في المنصة، وتجربة واحدة كحد أقصى لكل معلم).'
                    : 'Helps attract new students to experience your teaching style (capped at 2 trials per student platform-wide, 1 per teacher).'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={acceptsFreeTrial}
              disabled={savingFreeTrial}
              onClick={async () => {
                const next = !acceptsFreeTrial;
                setSavingFreeTrial(true);
                setAcceptsFreeTrial(next);
                try {
                  await api.updateTeacherProfile({ acceptsFreeTrial: next });
                  await refreshUser();
                  announce(
                    next
                      ? locale === 'ar'
                        ? 'تم تفعيل استقبال الجلسات التجريبية المجانية'
                        : 'Free trial sessions enabled'
                      : locale === 'ar'
                        ? 'تم إيقاف استقبال الجلسات التجريبية المجانية'
                        : 'Free trial sessions paused',
                    'polite',
                  );
                } catch {
                  setAcceptsFreeTrial(!next);
                } finally {
                  setSavingFreeTrial(false);
                }
              }}
              className={`min-h-[44px] shrink-0 rounded-xl px-5 py-2.5 text-xs font-bold shadow-sm transition disabled:opacity-50 ${
                acceptsFreeTrial
                  ? 'bg-emerald-800 text-white hover:bg-emerald-900'
                  : 'border border-parchment-300 bg-white text-stone-700 hover:bg-parchment-100'
              }`}
            >
              {acceptsFreeTrial
                ? locale === 'ar'
                  ? '✓ مفعّل — أستقبل تجارب مجانية'
                  : '✓ Enabled — Accepting Trials'
                : locale === 'ar'
                  ? 'مغلق — اضغط للتفعيل'
                  : 'Paused — Click to Enable'}
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveBookingNotice}
          className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm lg:col-span-12"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-emerald-950">
                <Clock aria-hidden="true" className="h-4 w-4 text-emerald-800" />
                {locale === 'ar'
                  ? 'قبل كم وقت يمكن للطالب الحجز؟'
                  : 'How early should students book?'}
              </h2>
              <p className="mt-1 text-xs text-stone-700">
                {locale === 'ar'
                  ? 'اختر المدة قبل موعد الدرس التي تسمح فيها بالحجز (مثل: ساعة واحدة أو 24 ساعة أو يوم).'
                  : 'Pick how much time before a lesson students need to book (like 1 hour, 24 hours, or 1 day).'}
              </p>
            </div>

            <span className="rounded-full border border-gold-400/50 bg-gold-50 px-3.5 py-1.5 text-xs font-bold text-emerald-950">
              {bookingNoticeValue === 0
                ? formatBookingNotice(0, bookingNoticeUnit, locale)
                : locale === 'ar'
                  ? `قبل الموعد بـ ${formatBookingNotice(bookingNoticeValue, bookingNoticeUnit, locale)}`
                  : `At least ${formatBookingNotice(bookingNoticeValue, bookingNoticeUnit, locale)} in advance`}
            </span>
          </div>

          <div className="mt-4 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label
                htmlFor="teacher-notice-value"
                className="mb-1 block text-xs font-bold text-emerald-950"
              >
                {locale === 'ar' ? 'العدد' : 'Amount'}
              </label>
              <input
                id="teacher-notice-value"
                type="number"
                min={0}
                max={365}
                value={bookingNoticeValue}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    setBookingNoticeValue(Math.max(0, Math.min(365, Math.floor(val))));
                  }
                }}
                className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm font-bold text-emerald-950 focus:border-emerald-700 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="teacher-notice-unit"
                className="mb-1 block text-xs font-bold text-emerald-950"
              >
                {locale === 'ar' ? 'الوحدة' : 'Unit'}
              </label>
              <select
                id="teacher-notice-unit"
                value={bookingNoticeUnit}
                onChange={(e) => setBookingNoticeUnit(e.target.value as BookingNoticeUnit)}
                className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 text-sm font-bold text-emerald-950 focus:border-emerald-700 focus:bg-white"
              >
                {BOOKING_NOTICE_UNITS.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u[locale]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end sm:col-span-3">
              <button
                type="submit"
                disabled={savingBookingRule}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
              >
                <Save aria-hidden="true" className="h-3.5 w-3.5" />
                {locale === 'ar' ? 'حفظ المهلة' : 'Save'}
              </button>
            </div>
          </div>

          {savedBookingRule && (
            <p
              role="status"
              aria-live="polite"
              className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-800"
            >
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              {locale === 'ar' ? 'تم حفظ مهلة الحجز المسبق بنجاح' : 'Booking notice saved'}
            </p>
          )}
        </form>

        {/* Upcoming Bookings */}
        <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm lg:col-span-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-emerald-950">
            <Calendar className="h-4 w-4 text-emerald-800" />
            {t(locale, 'upcomingSessions')}
          </h2>

          {upcoming.length === 0 ? (
            <p className="mt-4 text-sm text-stone-500">
              {locale === 'ar' ? 'لا توجد حجوزات قادمة حالياً.' : 'No upcoming sessions.'}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {upcoming.map((s) => {
                const surah = getSurahMeta(s.surahNumber);
                const access = getSessionAccessState(s, nowMs);
                const isLockedEarly =
                  s.status === 'SCHEDULED' && !access.canJoin && access.reason === 'TOO_EARLY';
                return (
                  <div
                    key={s.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                      s.status === 'ACTIVE'
                        ? 'border-emerald-700 bg-emerald-50/70'
                        : 'border-parchment-200 bg-parchment-50'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-emerald-950">{s.student?.name}</p>
                        {s.status === 'ACTIVE' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-800 px-2 py-0.5 text-[10px] font-bold text-white">
                            {locale === 'ar' ? 'جلسة حالية' : 'Live Now'}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-stone-600">
                        {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} •{' '}
                        {s.scheduledAt
                          ? new Date(s.scheduledAt).toLocaleString(
                              locale === 'ar' ? 'ar-SA' : 'en-US',
                              { dateStyle: 'medium', timeStyle: 'short' },
                            )
                          : locale === 'ar'
                            ? 'جلسة مباشرة'
                            : 'Instant session'}
                      </p>
                    </div>
                    {isLockedEarly ? (
                      <button
                        type="button"
                        disabled
                        aria-label={
                          locale === 'ar'
                            ? `الغرفة مع ${s.student?.name} تفتح وقت الجلسة — متبقي ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                            : `Room with ${s.student?.name} opens at lesson time — in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`
                        }
                        className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-1.5 rounded-xl border border-parchment-300 bg-parchment-200 px-3.5 py-2 text-xs font-bold text-stone-700"
                      >
                        <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                        {locale === 'ar'
                          ? `تفتح وقت الجلسة • متبقي ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                          : `Opens at lesson time • in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`}
                      </button>
                    ) : (
                      <Link
                        href={`/session/${s.id}`}
                        className="inline-flex min-h-[44px] items-center rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                      >
                        {t(locale, 'joinRoom')}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Availability Manager — All 7 Days with Enable / Disable switches */}
        <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-emerald-950">
                {t(locale, 'availabilitySchedule')}
              </h2>
              <p className="mt-0.5 text-xs text-stone-700">
                {locale === 'ar'
                  ? 'فعّل الأيام التي يمكنك التدريس فيها وحدد أوقاتها، أو أوقف أيام الإجازة.'
                  : 'Turn on the days you can teach and set your times, or turn off your days off.'}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">
              {DAYS_OF_WEEK.filter((d) => slots.some((s) => s.dayOfWeek === d.day)).length}/7{' '}
              {locale === 'ar' ? 'أيام مفعّلة' : 'days on'}
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {DAYS_OF_WEEK.map((dayObj) => {
              const daySlotEntries = slots
                .map((slot, globalIdx) => ({ slot, globalIdx }))
                .filter((entry) => entry.slot.dayOfWeek === dayObj.day);
              const isEnabled = daySlotEntries.length > 0;
              const dayName = dayObj[locale];

              return (
                <div
                  key={dayObj.day}
                  className={`rounded-2xl border p-3 transition ${
                    isEnabled
                      ? 'border-emerald-800/30 bg-emerald-50/40'
                      : 'border-parchment-200 bg-parchment-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isEnabled}
                        aria-label={
                          locale === 'ar'
                            ? `${isEnabled ? 'إلغاء تفعيل' : 'تفعيل'} يوم ${dayName}`
                            : `${isEnabled ? 'Turn off' : 'Turn on'} ${dayName}`
                        }
                        onClick={() => toggleDayEnabled(dayObj.day, dayName)}
                        className={`relative inline-flex min-h-[32px] w-12 shrink-0 items-center rounded-full border p-1 transition ${
                          isEnabled
                            ? 'border-emerald-800 bg-emerald-800 justify-end'
                            : 'border-stone-400 bg-stone-200 justify-start'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-5 w-5 rounded-full bg-white shadow-sm"
                        />
                      </button>

                      <div>
                        <p className="text-sm font-bold text-emerald-950">{dayName}</p>
                        <p className="text-[11px] font-semibold text-stone-600">
                          {isEnabled
                            ? locale === 'ar'
                              ? 'مفعّل'
                              : 'Available'
                            : locale === 'ar'
                              ? 'غير مفعّل (إجازة)'
                              : 'Off'}
                        </p>
                      </div>
                    </div>

                    {isEnabled && (
                      <button
                        type="button"
                        onClick={() => addExtraSlotForDay(dayObj.day)}
                        aria-label={
                          locale === 'ar'
                            ? `إضافة فترة أخرى في يوم ${dayName}`
                            : `Add another time block on ${dayName}`
                        }
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-emerald-800/25 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-900 hover:bg-emerald-50"
                      >
                        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                        {locale === 'ar' ? 'فترة أخرى' : 'Add Block'}
                      </button>
                    )}
                  </div>

                  {isEnabled && (
                    <div className="mt-2.5 space-y-2 border-t border-emerald-800/10 pt-2.5">
                      {daySlotEntries.map(({ slot, globalIdx }, localIdx) => (
                        <div key={globalIdx} className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-stone-700">
                            {locale === 'ar' ? 'من' : 'From'}
                          </span>
                          <input
                            type="time"
                            aria-label={
                              locale === 'ar'
                                ? `بداية الوقت ليوم ${dayName} فترة ${localIdx + 1}`
                                : `Start time for ${dayName} block ${localIdx + 1}`
                            }
                            value={slot.startTime}
                            onChange={(e) => {
                              const next = [...slots];
                              next[globalIdx] = { ...next[globalIdx], startTime: e.target.value };
                              setSlots(next);
                            }}
                            className="min-h-[44px] rounded-xl border border-parchment-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-950"
                          />
                          <span className="text-xs font-semibold text-stone-700">
                            {locale === 'ar' ? 'إلى' : 'To'}
                          </span>
                          <input
                            type="time"
                            aria-label={
                              locale === 'ar'
                                ? `نهاية الوقت ليوم ${dayName} فترة ${localIdx + 1}`
                                : `End time for ${dayName} block ${localIdx + 1}`
                            }
                            value={slot.endTime}
                            onChange={(e) => {
                              const next = [...slots];
                              next[globalIdx] = { ...next[globalIdx], endTime: e.target.value };
                              setSlots(next);
                            }}
                            className="min-h-[44px] rounded-xl border border-parchment-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-950"
                          />

                          {daySlotEntries.length > 1 && (
                            <button
                              type="button"
                              aria-label={
                                locale === 'ar'
                                  ? `حذف الفترة ${localIdx + 1} من يوم ${dayName}`
                                  : `Remove block ${localIdx + 1} from ${dayName}`
                              }
                              onClick={() => setSlots(slots.filter((_, i) => i !== globalIdx))}
                              className="ms-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-600 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 aria-hidden="true" className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              disabled={savingSlots}
              onClick={handleSaveSlots}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              <Save aria-hidden="true" className="h-3.5 w-3.5" />
              {t(locale, 'saveSchedule')}
            </button>
            {savedNotice && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800"
              >
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                {locale === 'ar' ? 'تم حفظ الأوقات بنجاح' : 'Times saved'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
