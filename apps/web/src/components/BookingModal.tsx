'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Eye,
  EyeOff,
  Gift,
  Mic,
  PhoneCall,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import {
  estimateSessionDuration,
  formatBookingNotice,
  formatCalendarDay,
  formatTimeSlotLabel,
  FREE_TRIAL_DURATION_MINUTES,
  generateTimeSlotsForDay,
  getBookingNoticeMinutes,
  getSurahMeta,
  getUpcomingDates,
  isTimeSlotEligible,
  MAX_FREE_TRIALS_PER_STUDENT,
  SESSION_GOAL_PRESETS,
  SURAHS,
  t,
  type CalendarSystem,
  type RecitationUnit,
  type SessionMode,
  type SessionType,
  type TeacherCardDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

interface BookingModalProps {
  teacher: TeacherCardDTO | null;
  type: SessionType;
  onClose: () => void;
}

export function BookingModal({ teacher, type, onClose }: BookingModalProps) {
  const { locale, user, api, refreshUser, announce } = useApp();
  const router = useRouter();
  const closeBtnRef = React.useRef<HTMLButtonElement | null>(null);

  // WCAG 2.1.2 Keyboard: Escape closes modal + auto-focus on open
  useEffect(() => {
    if (!teacher) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [teacher, onClose]);

  const [mode, setMode] = useState<SessionMode>('AUDIO');
  const [isFreeTrial, setIsFreeTrial] = useState<boolean>(false);
  const [surahNumber, setSurahNumber] = useState<number>(1);

  // Recitation amount: Radio (Awjuh vs Ayahs: from -> to + full surah capsule)
  const [recitationUnit, setRecitationUnit] = useState<RecitationUnit>('AWJUH');
  const [awjuhCount, setAwjuhCount] = useState<number>(1);
  const [ayahFrom, setAyahFrom] = useState<number>(1);
  const [ayahTo, setAyahTo] = useState<number>(7);

  // Goal capsules + optional custom note
  const [selectedGoals, setSelectedGoals] = useState<string[]>(['TILAWAH']);
  const [customGoal, setCustomGoal] = useState<string>('');

  // Hijri / Gregorian capsule date & time picker
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>(
    locale === 'ar' ? 'hijri' : 'gregorian',
  );
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0);

  const minNoticeValue = teacher?.profile.bookingNoticeValue ?? 2;
  const minNoticeUnit = teacher?.profile.bookingNoticeUnit ?? 'HOURS';
  const minNoticeMinutes = getBookingNoticeMinutes(minNoticeValue, minNoticeUnit);

  const selectedDateObj = upcomingDates[selectedDayIndex] ?? upcomingDates[0];
  const selectedSurah = useMemo(() => getSurahMeta(surahNumber), [surahNumber]);

  const getEligibleTimesForDate = (dateObj: Date) => {
    const { times, isTeacherScheduledDay } = generateTimeSlotsForDay(
      teacher?.profile.availabilitySlots,
      dateObj.getDay(),
    );
    const eligible = times.filter((tm) =>
      isTimeSlotEligible(dateObj, tm, minNoticeMinutes),
    );
    return { allTimes: times, eligibleTimes: eligible, isTeacherScheduledDay };
  };

  // Reset ayah range whenever surah changes
  useEffect(() => {
    setAyahFrom(1);
    setAyahTo(Math.min(10, selectedSurah.ayahCount));
  }, [selectedSurah]);

  const safeAyahFrom = Math.max(1, Math.min(selectedSurah.ayahCount, ayahFrom));
  const safeAyahTo = Math.max(safeAyahFrom, Math.min(selectedSurah.ayahCount, ayahTo));
  const selectedAyahCount = safeAyahTo - safeAyahFrom + 1;
  const isFullSurah = safeAyahFrom === 1 && safeAyahTo === selectedSurah.ayahCount;

  // Automatic duration derived from Goals + Awjuh/Ayahs quantity
  const autoDurationMinutes = useMemo(
    () =>
      estimateSessionDuration({
        goalCodes: selectedGoals,
        unit: recitationUnit,
        quantity: recitationUnit === 'AWJUH' ? awjuhCount : selectedAyahCount,
      }),
    [selectedGoals, recitationUnit, awjuhCount, selectedAyahCount],
  );

  const {
    allTimes: availableTimes,
    eligibleTimes,
    isTeacherScheduledDay,
  } = useMemo(
    () => getEligibleTimesForDate(selectedDateObj),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teacher?.profile.availabilitySlots, selectedDateObj, minNoticeMinutes],
  );

  const [selectedTime, setSelectedTime] = useState<string>(
    eligibleTimes[0] ?? availableTimes[0] ?? '18:00',
  );

  // Auto-select first day that has at least one eligible time (preferring teacher scheduled days)
  useEffect(() => {
    if (!teacher || type !== 'SCHEDULED') return;
    const slots = teacher.profile.availabilitySlots ?? [];
    const firstScheduledEligible = upcomingDates.findIndex((d) => {
      const hasSlot = slots.some((s) => s.dayOfWeek === d.getDay());
      if (!hasSlot) return false;
      const { times } = generateTimeSlotsForDay(slots, d.getDay());
      return times.some((tm) => isTimeSlotEligible(d, tm, minNoticeMinutes));
    });
    if (firstScheduledEligible >= 0) {
      setSelectedDayIndex(firstScheduledEligible);
      return;
    }
    const firstAnyEligible = upcomingDates.findIndex((d) => {
      const { times } = generateTimeSlotsForDay(slots, d.getDay());
      return times.some((tm) => isTimeSlotEligible(d, tm, minNoticeMinutes));
    });
    if (firstAnyEligible >= 0) {
      setSelectedDayIndex(firstAnyEligible);
    }
  }, [teacher, type, upcomingDates, minNoticeMinutes]);

  useEffect(() => {
    if (!eligibleTimes.includes(selectedTime)) {
      setSelectedTime(eligibleTimes[0] ?? availableTimes[0] ?? '18:00');
    }
  }, [eligibleTimes, availableTimes, selectedTime]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!teacher) return null;

  const teacherAcceptsTrial = teacher.profile.acceptsFreeTrial !== false;
  const freeTrialsRemaining = user?.freeTrialsRemaining ?? MAX_FREE_TRIALS_PER_STUDENT;
  const alreadyTriedTeacher = Boolean(user?.freeTrialTeacherIds?.includes(teacher.id));
  const canUseFreeTrial =
    teacherAcceptsTrial && !alreadyTriedTeacher && freeTrialsRemaining > 0;
  const effectiveDurationMinutes = isFreeTrial
    ? FREE_TRIAL_DURATION_MINUTES
    : autoDurationMinutes;

  const toggleGoal = (code: string) => {
    setSelectedGoals((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const moveGoal = (index: number, delta: -1 | 1) => {
    setSelectedGoals((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const formatAwjuhText = (val: number) => {
    if (locale === 'en') return val === 1 ? '1 Page (Wajh)' : `${val} Pages (Awjuh)`;
    if (val === 0.5) return 'نصف وجه';
    if (val === 1) return 'وجه واحد';
    if (val === 2) return 'وجهان';
    return `${val} أوجه`;
  };

  const quantitySummaryText =
    recitationUnit === 'AWJUH'
      ? formatAwjuhText(awjuhCount)
      : isFullSurah
        ? locale === 'ar'
          ? `السورة كاملة (${selectedSurah.ayahCount} آية)`
          : `Full Surah (${selectedSurah.ayahCount} Ayahs)`
        : locale === 'ar'
          ? `من آية ${safeAyahFrom} إلى آية ${safeAyahTo} (${selectedAyahCount} آيات)`
          : `Ayah ${safeAyahFrom} to ${safeAyahTo} (${selectedAyahCount} Ayahs)`;

  const buildCombinedGoal = () => {
    const presetLabels = selectedGoals
      .map((code) => SESSION_GOAL_PRESETS.find((g) => g.code === code)?.[locale])
      .filter(Boolean) as string[];
    const parts: string[] = [];
    if (presetLabels.length > 0) parts.push(presetLabels.join(' • '));
    parts.push(
      locale === 'ar'
        ? `المقدار: ${quantitySummaryText}`
        : `Amount: ${quantitySummaryText}`,
    );
    if (customGoal.trim()) parts.push(customGoal.trim());
    return parts.join(' — ').slice(0, 295);
  };

  const buildScheduledIso = () => {
    const [hh, mm] = selectedTime.split(':').map(Number);
    const dt = new Date(selectedDateObj);
    dt.setHours(hh || 18, mm || 0, 0, 0);
    return dt.toISOString();
  };

  const primaryDaySummary = formatCalendarDay(selectedDateObj, calendarSystem, locale);
  const secondaryCalendar: CalendarSystem =
    calendarSystem === 'hijri' ? 'gregorian' : 'hijri';
  const secondaryDaySummary = formatCalendarDay(selectedDateObj, secondaryCalendar, locale);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push('/auth');
      onClose();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.createSession({
        teacherId: teacher.id,
        type,
        mode,
        isFreeTrial: isFreeTrial && canUseFreeTrial,
        durationMinutes: effectiveDurationMinutes,
        surahNumber,
        ayahFrom: recitationUnit === 'AYAHS' ? safeAyahFrom : 1,
        ayahTo: recitationUnit === 'AYAHS' ? safeAyahTo : undefined,
        studentGoal: buildCombinedGoal(),
        goalCodes: selectedGoals,
        scheduledAt: type === 'SCHEDULED' ? buildScheduledIso() : undefined,
      });
      if (isFreeTrial && canUseFreeTrial) {
        refreshUser().catch(() => {});
      }
      onClose();
      announce(
        type === 'INSTANT'
          ? locale === 'ar'
            ? `جاري الاتصال بـ ${teacher.name}`
            : `Calling ${teacher.name}`
          : locale === 'ar'
            ? `تم تأكيد الحجز مع ${teacher.name} لمدة ${effectiveDurationMinutes} دقيقة`
            : `Session booked with ${teacher.name} for ${effectiveDurationMinutes} minutes`,
        'polite',
      );
      if (type === 'INSTANT') {
        router.push(`/session/${res.session.id}`);
      } else {
        router.push(user.role === 'TEACHER' ? '/student' : '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-parchment-300 bg-parchment-50 p-6 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-parchment-200 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
              {type === 'INSTANT' ? (
                <>
                  <PhoneCall aria-hidden="true" className="h-3.5 w-3.5" />
                  {t(locale, 'callNow')}
                </>
              ) : (
                <>
                  <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                  {t(locale, 'bookSession')}
                </>
              )}
            </span>
            <h2 id="booking-modal-title" className="mt-1.5 text-lg font-bold text-emerald-950">
              {teacher.name}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={locale === 'ar' ? 'إغلاق نافذة الحجز' : 'Close booking dialog'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-600 hover:bg-parchment-200 hover:text-emerald-950"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          {/* 10-Minute Free Trial Option (Max 2 trials per student, 1 per teacher) */}
          {teacherAcceptsTrial && (
            <div
              className={`rounded-2xl border p-3.5 transition ${
                isFreeTrial
                  ? 'border-emerald-700 bg-emerald-50 shadow-xs'
                  : 'border-emerald-800/20 bg-white'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    <Gift aria-hidden="true" className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-emerald-950">
                      {locale === 'ar'
                        ? `جلسة تجريبية مجانية (${FREE_TRIAL_DURATION_MINUTES} دقائق)`
                        : `Free Trial Lesson (${FREE_TRIAL_DURATION_MINUTES} minutes)`}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-600">
                      {alreadyTriedTeacher
                        ? locale === 'ar'
                          ? 'لقد استفدت من تجربتك المجانية مع هذا المعلم سابقاً.'
                          : 'You already used your free trial with this teacher.'
                        : freeTrialsRemaining === 0
                          ? locale === 'ar'
                            ? `استنفدت تجاربك المجانية (${MAX_FREE_TRIALS_PER_STUDENT}/${MAX_FREE_TRIALS_PER_STUDENT}).`
                            : `You have used all ${MAX_FREE_TRIALS_PER_STUDENT} free trials.`
                          : locale === 'ar'
                            ? `تعارف وتلاوة سريعة مجاناً • متبقي لك ${freeTrialsRemaining} من ${MAX_FREE_TRIALS_PER_STUDENT} تجربة`
                            : `Quick intro & recitation • ${freeTrialsRemaining} of ${MAX_FREE_TRIALS_PER_STUDENT} free trials left`}
                    </p>
                  </div>
                </div>

                {canUseFreeTrial && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isFreeTrial}
                    onClick={() => setIsFreeTrial((v) => !v)}
                    className={`min-h-[38px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                      isFreeTrial
                        ? 'bg-emerald-800 text-white shadow-sm'
                        : 'border border-emerald-800 bg-white text-emerald-900 hover:bg-emerald-50'
                    }`}
                  >
                    {isFreeTrial
                      ? locale === 'ar'
                        ? '✓ مفعّلة (مجانية)'
                        : '✓ Free Trial On'
                      : locale === 'ar'
                        ? 'اجعلها تجريبية مجانية'
                        : 'Use Free Trial'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Audio vs Video privacy toggle */}
          <fieldset>
            <legend className="mb-1.5 block text-xs font-bold text-emerald-950">
              {t(locale, 'sessionMode')}
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={mode === 'AUDIO'}
                onClick={() => setMode('AUDIO')}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                  mode === 'AUDIO'
                    ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                    : 'border-parchment-300 bg-white text-emerald-950 hover:bg-parchment-100'
                }`}
              >
                <Mic aria-hidden="true" className="h-4 w-4" />
                {t(locale, 'audioOnly')}
              </button>
              <button
                type="button"
                aria-pressed={mode === 'VIDEO'}
                onClick={() => setMode('VIDEO')}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                  mode === 'VIDEO'
                    ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                    : 'border-parchment-300 bg-white text-emerald-950 hover:bg-parchment-100'
                }`}
              >
                <Video aria-hidden="true" className="h-4 w-4" />
                {t(locale, 'videoCall')}
              </button>
            </div>
          </fieldset>

          {/* Session Goal Capsules + Optional Input */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-bold text-emerald-950">
                {locale === 'ar'
                  ? 'ماذا تريد أن تفعل في هذه الجلسة؟ (يُحسب الوقت تلقائياً)'
                  : 'What do you want to practice? (Time updates automatically)'}
              </label>
              {selectedGoals.length > 0 && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  {selectedGoals.length} {locale === 'ar' ? 'مختار' : 'selected'}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {SESSION_GOAL_PRESETS.map((goal) => {
                const orderIdx = selectedGoals.indexOf(goal.code);
                const active = orderIdx >= 0;
                return (
                  <button
                    key={goal.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleGoal(goal.code)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                        : 'border-parchment-300 bg-white text-emerald-950 hover:border-emerald-700/50 hover:bg-emerald-50/50'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 items-center justify-center rounded-full border text-[10px] font-bold ${
                        active
                          ? 'border-gold-400 bg-gold-500 text-emerald-950'
                          : 'border-stone-400 bg-parchment-50'
                      }`}
                    >
                      {active ? orderIdx + 1 : ''}
                    </span>
                    {goal[locale]}
                  </button>
                );
              })}
            </div>

            {/* Ordered Goals Preview & Reordering when 2+ goals selected */}
            {selectedGoals.length > 1 && (
              <div className="mt-2.5 rounded-2xl border border-emerald-800/15 bg-white p-3">
                <p className="mb-2 text-[11px] font-bold text-emerald-900">
                  {locale === 'ar'
                    ? 'ترتيب خطوات جلستك (تظهر الآيات وتختفي تلقائياً حسب كل خطوة):'
                    : 'Your lesson steps in order (Ayahs show or hide for each step):'}
                </p>
                <div className="space-y-1.5">
                  {selectedGoals.map((code, idx) => {
                    const preset = SESSION_GOAL_PRESETS.find((g) => g.code === code);
                    if (!preset) return null;
                    return (
                      <div
                        key={code}
                        className="flex items-center justify-between gap-2 rounded-xl bg-parchment-50 px-3 py-1.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-[10px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-emerald-950">{preset[locale]}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              preset.requiresHiddenMushaf
                                ? 'bg-amber-100 text-amber-950'
                                : 'bg-emerald-50 text-emerald-900'
                            }`}
                          >
                            {preset.requiresHiddenMushaf ? (
                              <>
                                <EyeOff aria-hidden="true" className="h-3 w-3 shrink-0" />
                                {locale === 'ar'
                                  ? 'ستختفي الآيات في هذه الخطوة'
                                  : 'Ayahs hide in this step'}
                              </>
                            ) : (
                              <>
                                <Eye aria-hidden="true" className="h-3 w-3 shrink-0" />
                                {locale === 'ar'
                                  ? 'ستظهر الآيات في هذه الخطوة'
                                  : 'Ayahs show in this step'}
                              </>
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveGoal(idx, -1)}
                            className="rounded-md border border-parchment-300 bg-white p-1 text-stone-600 hover:bg-emerald-50 disabled:opacity-30"
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedGoals.length - 1}
                            onClick={() => moveGoal(idx, 1)}
                            className="rounded-md border border-parchment-300 bg-white p-1 text-stone-600 hover:bg-emerald-50 disabled:opacity-30"
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <input
              type="text"
              value={customGoal}
              onChange={(e) => setCustomGoal(e.target.value)}
              placeholder={
                locale === 'ar'
                  ? 'ملاحظة إضافية اختيارية للمعلم (مثال: التركيز على المدود أو الوقف)...'
                  : 'Optional note for teacher (e.g., focus on Madd or Waqf)...'
              }
              className="mt-2.5 w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2.5 text-xs text-emerald-950 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          {/* Surah + Radio Choice: Awjuh (Pages) vs Ayahs */}
          <div className="space-y-3 rounded-2xl border border-parchment-300 bg-white p-4">
            <div>
              <label
                htmlFor="booking-surah"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-950"
              >
                <BookOpen aria-hidden="true" className="h-4 w-4 text-emerald-800" />
                {locale === 'ar' ? 'اختر السورة والكمية التي ستقرؤها' : 'Pick a Surah and How Much to Read'}
              </label>
              <select
                id="booking-surah"
                value={surahNumber}
                onChange={(e) => setSurahNumber(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2.5 text-sm font-medium focus:border-emerald-700 focus:bg-white"
              >
                {SURAHS.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}.{' '}
                    {locale === 'ar'
                      ? `${s.nameAr} (${s.ayahCount} آية)`
                      : `${s.nameEn} (${s.nameAr} • ${s.ayahCount} ayahs)`}
                  </option>
                ))}
              </select>
            </div>

            {/* Radio Buttons: Awjuh vs Ayahs */}
            <div>
              <p className="mb-2 text-xs font-bold text-stone-700">
                {locale === 'ar' ? 'كيف تريد تحديد الكمية؟' : 'How do you want to choose the amount?'}
              </p>
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup">
                <label
                  className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                    recitationUnit === 'AWJUH'
                      ? 'border-emerald-800 bg-emerald-50 text-emerald-950'
                      : 'border-parchment-300 bg-parchment-50 text-stone-700 hover:bg-parchment-100'
                  }`}
                >
                  <input
                    type="radio"
                    name="recitationUnit"
                    value="AWJUH"
                    checked={recitationUnit === 'AWJUH'}
                    onChange={() => setRecitationUnit('AWJUH')}
                    className="h-4 w-4 accent-emerald-800"
                  />
                  <span>{locale === 'ar' ? 'بعدد الصفحات (الأوجه)' : 'By Pages (Awjuh)'}</span>
                </label>

                <label
                  className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                    recitationUnit === 'AYAHS'
                      ? 'border-emerald-800 bg-emerald-50 text-emerald-950'
                      : 'border-parchment-300 bg-parchment-50 text-stone-700 hover:bg-parchment-100'
                  }`}
                >
                  <input
                    type="radio"
                    name="recitationUnit"
                    value="AYAHS"
                    checked={recitationUnit === 'AYAHS'}
                    onChange={() => setRecitationUnit('AYAHS')}
                    className="h-4 w-4 accent-emerald-800"
                  />
                  <span>{locale === 'ar' ? 'بتحديد الآيات' : 'By Ayahs'}</span>
                </label>
              </div>
            </div>

            {/* Unit-Specific Controls */}
            {recitationUnit === 'AWJUH' ? (
              <div className="space-y-3 rounded-xl bg-parchment-50 p-3">
                <div>
                  <label
                    htmlFor="booking-awjuh-input"
                    className="mb-1 block text-xs font-bold text-emerald-950"
                  >
                    {locale === 'ar' ? 'عدد الأوجه' : 'Number of Pages (Awjuh)'}
                  </label>
                  <input
                    id="booking-awjuh-input"
                    type="number"
                    min={0.5}
                    max={20}
                    step={0.5}
                    value={awjuhCount}
                    onChange={(e) => {
                      const parsed = Number(e.target.value);
                      if (!Number.isNaN(parsed)) {
                        setAwjuhCount(Math.max(0.5, Math.min(20, parsed)));
                      }
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3 py-2 text-sm font-bold text-emerald-950 focus:border-emerald-700"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {[0.5, 1, 2, 3, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        aria-pressed={awjuhCount === num}
                        onClick={() => setAwjuhCount(num)}
                        className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          awjuhCount === num
                            ? 'bg-emerald-800 text-white shadow-sm'
                            : 'border border-parchment-300 bg-white text-emerald-950 hover:bg-emerald-50'
                        }`}
                      >
                        {formatAwjuhText(num)}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-emerald-900">
                    {formatAwjuhText(awjuhCount)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl bg-parchment-50 p-3">
                {/* Two direct inputs: From Ayah & To Ayah */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="booking-ayah-from"
                      className="mb-1 block text-xs font-bold text-emerald-950"
                    >
                      {t(locale, 'fromAyah')}
                    </label>
                    <input
                      id="booking-ayah-from"
                      type="number"
                      min={1}
                      max={selectedSurah.ayahCount}
                      value={safeAyahFrom}
                      onChange={(e) => {
                        const nextFrom = Math.max(
                          1,
                          Math.min(selectedSurah.ayahCount, Number(e.target.value) || 1),
                        );
                        setAyahFrom(nextFrom);
                        if (nextFrom > ayahTo) setAyahTo(nextFrom);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3 py-2 text-sm font-bold text-emerald-950 focus:border-emerald-700"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="booking-ayah-to"
                      className="mb-1 block text-xs font-bold text-emerald-950"
                    >
                      {t(locale, 'toAyah')}
                    </label>
                    <input
                      id="booking-ayah-to"
                      type="number"
                      min={safeAyahFrom}
                      max={selectedSurah.ayahCount}
                      value={safeAyahTo}
                      onChange={(e) => {
                        const nextTo = Math.max(
                          safeAyahFrom,
                          Math.min(selectedSurah.ayahCount, Number(e.target.value) || safeAyahFrom),
                        );
                        setAyahTo(nextTo);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3 py-2 text-sm font-bold text-emerald-950 focus:border-emerald-700"
                    />
                  </div>
                </div>

                {/* Full Surah Capsule */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAyahFrom(1);
                      setAyahTo(selectedSurah.ayahCount);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                      isFullSurah
                        ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                        : 'border-emerald-800/30 bg-white text-emerald-900 hover:bg-emerald-50'
                    }`}
                  >
                    {isFullSurah && <Check className="h-3.5 w-3.5" />}
                    {locale === 'ar'
                      ? `تسميع السورة كاملة (${selectedSurah.ayahCount} آية)`
                      : `Recite Full Surah (${selectedSurah.ayahCount} Ayahs)`}
                  </button>

                  <span className="text-[11px] font-semibold text-emerald-800">
                    {locale === 'ar'
                      ? `${selectedAyahCount} آيات من سورة ${selectedSurah.nameAr}`
                      : `${selectedAyahCount} Ayahs of ${selectedSurah.nameEn}`}
                  </span>
                </div>
              </div>
            )}

            {/* Auto-calculated Duration Banner based on Goals & Amount */}
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-between gap-3 rounded-xl border border-gold-400/60 bg-gold-50 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2">
                <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-600" />
                <div>
                  <p className="text-xs font-bold text-emerald-950">
                    {isFreeTrial
                      ? locale === 'ar'
                        ? 'مدة الجلسة التجريبية المجانية'
                        : 'Free Trial Session Duration'
                      : locale === 'ar'
                        ? 'وقت الجلسة المقترح لك'
                        : 'Suggested Session Time'}
                  </p>
                  <p className="text-[11px] font-medium text-stone-700">{quantitySummaryText}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-800 px-3.5 py-1.5 text-sm font-extrabold text-white shadow-sm">
                {effectiveDurationMinutes} {t(locale, 'minutes')}
                {isFreeTrial ? (locale === 'ar' ? ' • مجاناً' : ' • Free') : ''}
              </span>
            </div>
          </div>

          {/* Scheduled Date & Time Capsules with Hijri / Gregorian Switcher */}
          {type === 'SCHEDULED' && (
            <div className="space-y-3 rounded-2xl border border-parchment-300 bg-white p-4">
              {/* Calendar Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                  <Calendar className="h-4 w-4 text-emerald-800" />
                  {t(locale, 'selectSlot')}
                </label>

                <div
                  role="tablist"
                  aria-label={locale === 'ar' ? 'نظام التقويم' : 'Calendar system'}
                  className="inline-flex rounded-full border border-parchment-300 bg-parchment-100 p-0.5 text-xs font-bold"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={calendarSystem === 'hijri'}
                    onClick={() => setCalendarSystem('hijri')}
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 transition ${
                      calendarSystem === 'hijri'
                        ? 'bg-emerald-800 text-white shadow-sm'
                        : 'text-stone-700 hover:text-emerald-950'
                    }`}
                  >
                    {locale === 'ar' ? 'هجري' : 'Hijri'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={calendarSystem === 'gregorian'}
                    onClick={() => setCalendarSystem('gregorian')}
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 transition ${
                      calendarSystem === 'gregorian'
                        ? 'bg-emerald-800 text-white shadow-sm'
                        : 'text-stone-700 hover:text-emerald-950'
                    }`}
                  >
                    {locale === 'ar' ? 'ميلادي' : 'Gregorian'}
                  </button>
                </div>
              </div>

              {/* Teacher Advance Booking Notice Banner */}
              {minNoticeMinutes > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-gold-400/40 bg-gold-50 px-3 py-2 text-[11px] font-semibold text-emerald-950">
                  <span>
                    {locale === 'ar'
                      ? `يجب الحجز قبل الموعد بـ ${formatBookingNotice(minNoticeValue, minNoticeUnit, locale)} على الأقل`
                      : `Please book at least ${formatBookingNotice(minNoticeValue, minNoticeUnit, locale)} early`}
                  </span>
                </div>
              )}

              {/* Date Capsules */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {upcomingDates.map((d, idx) => {
                  const formatted = formatCalendarDay(d, calendarSystem, locale);
                  const isSelected = idx === selectedDayIndex;
                  const { eligibleTimes: dayEligible, isTeacherScheduledDay: hasTeacherSlot } =
                    getEligibleTimesForDate(d);
                  const dayDisabled = dayEligible.length === 0;
                  const relativeTag =
                    idx === 0
                      ? locale === 'ar'
                        ? 'اليوم'
                        : 'Today'
                      : idx === 1
                        ? locale === 'ar'
                          ? 'غداً'
                          : 'Tomorrow'
                        : formatted.weekday;

                  return (
                    <button
                      key={formatted.isoDate}
                      type="button"
                      disabled={dayDisabled}
                      onClick={() => setSelectedDayIndex(idx)}
                      className={`relative flex min-w-[78px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 text-center transition ${
                        dayDisabled
                          ? 'cursor-not-allowed border-parchment-200 bg-stone-100 text-stone-400 opacity-55'
                          : isSelected
                            ? 'border-emerald-800 bg-emerald-800 text-white shadow-md'
                            : 'border-parchment-300 bg-parchment-50 text-emerald-950 hover:border-emerald-700/50 hover:bg-emerald-50/60'
                      }`}
                    >
                      {hasTeacherSlot && !dayDisabled && (
                        <span
                          className={`absolute end-2 top-2 h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-gold-400' : 'bg-green-500'
                          }`}
                          title={
                            locale === 'ar' ? 'ضمن جدول المعلم' : 'Teacher scheduled day'
                          }
                        />
                      )}
                      <span
                        className={`text-[11px] font-semibold ${
                          isSelected ? 'text-gold-400' : 'text-stone-500'
                        }`}
                      >
                        {relativeTag}
                      </span>
                      <span className="mt-0.5 text-lg font-extrabold leading-tight">
                        {formatted.dayNumber}
                      </span>
                      <span
                        className={`mt-0.5 max-w-[70px] truncate text-[10px] font-medium ${
                          isSelected ? 'text-white/85' : 'text-stone-500'
                        }`}
                      >
                        {formatted.monthShort}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Dual Hijri + Gregorian confirmation pill */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-parchment-100 px-3 py-2 text-[11px]">
                <span className="font-bold text-emerald-950">{primaryDaySummary.fullLabel}</span>
                <span className="text-stone-500">
                  {locale === 'ar' ? 'الموافق:' : 'Equivalent:'} {secondaryDaySummary.fullLabel}
                </span>
              </div>

              {/* Time Capsules */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-950/80">
                    <Clock className="h-3.5 w-3.5 text-emerald-800" />
                    {locale === 'ar' ? 'اختر الوقت' : 'Choose Time'}
                  </span>
                  {isTeacherScheduledDay && (
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                      {locale === 'ar' ? '● أوقات المعلم المتاحة' : '● Teacher available hours'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {availableTimes.map((timeStr) => {
                    const eligible = eligibleTimes.includes(timeStr);
                    const active = selectedTime === timeStr && eligible;
                    return (
                      <button
                        key={timeStr}
                        type="button"
                        disabled={!eligible}
                        onClick={() => setSelectedTime(timeStr)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                          !eligible
                            ? 'cursor-not-allowed border-parchment-200 bg-stone-100 text-stone-400 line-through opacity-55'
                            : active
                              ? 'border-emerald-800 bg-emerald-800 text-white shadow-sm'
                              : 'border-parchment-300 bg-parchment-50 text-emerald-950 hover:border-emerald-700/50 hover:bg-emerald-50'
                        }`}
                      >
                        {formatTimeSlotLabel(timeStr, locale)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
              {error}
            </p>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 border-t border-parchment-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-parchment-200"
            >
              {locale === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-xl bg-emerald-800 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-50"
            >
              {submitting
                ? '...'
                : type === 'INSTANT'
                  ? `${t(locale, 'callNow')} (${effectiveDurationMinutes} ${t(locale, 'minutes')}${isFreeTrial ? (locale === 'ar' ? ' • مجاناً' : ' • Free') : ''})`
                  : `${t(locale, 'confirmBooking')} (${effectiveDurationMinutes} ${t(locale, 'minutes')}${isFreeTrial ? (locale === 'ar' ? ' • مجاناً' : ' • Free') : ''})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
