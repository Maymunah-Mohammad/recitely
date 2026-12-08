'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Lock,
  Mic,
  Play,
  Plus,
  Video,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  formatMinutesRemaining,
  getSessionAccessState,
  getSurahMeta,
  t,
  type SessionDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

type RoleFilter = 'ALL' | 'TEACHING' | 'LEARNING';

function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

function getSessionDate(session: SessionDTO): Date {
  const iso = session.scheduledAt ?? session.startedAt ?? session.createdAt;
  return new Date(iso);
}

interface CalendarCell {
  date: Date;
  dateKey: string;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export default function SchedulePage() {
  const { locale, user, loadingAuth, api, socket, announce } = useApp();
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const [viewYear, setViewYear] = useState<number>(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => todayKey);
  const dayDetailsRef = useRef<HTMLElement | null>(null);

  const scrollToSelectedDay = useCallback(() => {
    const el = dayDetailsRef.current;
    if (!el || typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const targetTop = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 92);
    window.scrollTo({
      top: targetTop,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const loadSessions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.listMySessions();
      setSessions(res.sessions);
    } finally {
      setLoading(false);
    }
  }, [api, user]);

  useEffect(() => {
    if (!loadingAuth && user) loadSessions();
    if (!loadingAuth && !user) setLoading(false);
  }, [loadingAuth, user, loadSessions]);

  useEffect(() => {
    if (!socket) return;
    const reload = () => loadSessions();
    socket.on('session:updated', reload);
    socket.on('call:incoming', reload);
    return () => {
      socket.off('session:updated', reload);
      socket.off('call:incoming', reload);
    };
  }, [socket, loadSessions]);

  const isFemale = user?.gender === 'FEMALE';
  const teachingShortLabel =
    locale === 'ar' ? (isFemale ? 'معلمة' : 'معلم') : 'Teaching';
  const teachingFullLabel =
    locale === 'ar'
      ? isFemale
        ? 'جلسات التدريس (كمعلمة)'
        : 'جلسات التدريس (كمعلم)'
      : 'Teaching Sessions (As Teacher)';
  const learningShortLabel = locale === 'ar' ? 'تسميع' : 'Learn';
  const learningFullLabel =
    locale === 'ar'
      ? 'جلسات التسميع (عند معلم/معلمة أخرى)'
      : 'Learning Sessions (With Another Teacher)';

  // Active & scheduled & completed sessions (exclude cancelled/declined from schedule counts)
  const validSessions = useMemo(
    () =>
      sessions.filter((s) => s.status !== 'CANCELLED' && s.status !== 'DECLINED'),
    [sessions],
  );

  // Build 42-day (6x7) month grid starting Sunday (day 0)
  const calendarCells = useMemo<CalendarCell[]>(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = firstOfMonth.getDay(); // 0 = Sunday
    const gridStart = new Date(viewYear, viewMonth, 1 - startOffset);

    const cells: CalendarCell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      d.setHours(0, 0, 0, 0);
      const dateKey = toLocalDateKey(d);
      cells.push({
        date: d,
        dateKey,
        isCurrentMonth: d.getMonth() === viewMonth && d.getFullYear() === viewYear,
        isToday: dateKey === todayKey,
      });
    }
    return cells;
  }, [viewYear, viewMonth, todayKey]);

  // Group sessions by YYYY-MM-DD with separate teaching vs learning arrays
  const sessionsByDay = useMemo(() => {
    const map = new Map<
      string,
      { teaching: SessionDTO[]; learning: SessionDTO[]; all: SessionDTO[] }
    >();

    for (const s of validSessions) {
      const isTeaching = Boolean(user && s.teacherId === user.id);
      if (roleFilter === 'TEACHING' && !isTeaching) continue;
      if (roleFilter === 'LEARNING' && isTeaching) continue;

      const key = toLocalDateKey(getSessionDate(s));
      let bucket = map.get(key);
      if (!bucket) {
        bucket = { teaching: [], learning: [], all: [] };
        map.set(key, bucket);
      }
      if (isTeaching) {
        bucket.teaching.push(s);
      } else {
        bucket.learning.push(s);
      }
      bucket.all.push(s);
    }

    // Sort each day's sessions chronologically
    for (const bucket of map.values()) {
      bucket.all.sort(
        (a, b) => getSessionDate(a).getTime() - getSessionDate(b).getTime(),
      );
    }

    return map;
  }, [validSessions, user, roleFilter]);

  // Summary counts for the currently visible month
  const monthStats = useMemo(() => {
    let teaching = 0;
    let learning = 0;
    for (const s of validSessions) {
      const d = getSessionDate(s);
      if (d.getFullYear() === viewYear && d.getMonth() === viewMonth) {
        if (user && s.teacherId === user.id) teaching++;
        else learning++;
      }
    }
    return { teaching, learning, total: teaching + learning };
  }, [validSessions, viewYear, viewMonth, user]);

  const monthTitle = useMemo(() => {
    const mid = new Date(viewYear, viewMonth, 15);
    const greg = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
      month: 'long',
      year: 'numeric',
    }).format(mid);
    let hijri = '';
    try {
      hijri = new Intl.DateTimeFormat(
        locale === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-US-u-ca-islamic-umalqura',
        { month: 'long', year: 'numeric' },
      ).format(mid);
    } catch {
      hijri = '';
    }
    return { greg, hijri };
  }, [viewYear, viewMonth, locale]);

  const selectedDayDate = useMemo(() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }, [selectedDateKey]);

  const selectedDayBucket = sessionsByDay.get(selectedDateKey) ?? {
    teaching: [],
    learning: [],
    all: [],
  };

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDateKey(todayKey);
  };

  if (!loadingAuth && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-emerald-950">
          {locale === 'ar'
            ? 'سجّل الدخول لعرض جدول جلساتك الشهري'
            : 'Sign in to view your monthly schedule'}
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white"
        >
          {t(locale, 'login')}
        </Link>
      </div>
    );
  }

  const formatSessionCountText = (count: number) => {
    if (locale === 'en') return count === 1 ? '1 session' : `${count} sessions`;
    if (count === 1) return 'جلسة واحدة';
    if (count === 2) return 'جلستان';
    if (count <= 10) return `${count} جلسات`;
    return `${count} جلسة`;
  };

  const statusLabel = (status: SessionDTO['status']) => {
    if (locale === 'en') {
      if (status === 'ACTIVE') return 'Live Now';
      if (status === 'RINGING') return 'Ringing';
      if (status === 'SCHEDULED') return 'Scheduled';
      if (status === 'COMPLETED') return 'Completed';
      return status;
    }
    if (status === 'ACTIVE') return 'جارية الآن';
    if (status === 'RINGING') return 'مكالمة واردة';
    if (status === 'SCHEDULED') return 'مجدولة';
    if (status === 'COMPLETED') return 'مكتملة';
    return status;
  };

  const PrevIcon = locale === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = locale === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-emerald-950 sm:text-3xl">
            <CalendarDays aria-hidden="true" className="h-7 w-7 text-emerald-800" />
            {t(locale, 'schedule')}
          </h1>
          <p className="mt-1 text-sm text-stone-700">
            {user?.role === 'TEACHER'
              ? locale === 'ar'
                ? 'شاهد أيام الشهر وعدد جلساتك في كل يوم بلونين واضحين: للتدريس كمعلمة/معلم، وللتسميع عند معلم آخر.'
                : 'See every day and session count in two clear colors: teaching as a teacher, and reciting with another teacher.'
              : locale === 'ar'
                ? 'شاهد أيام الشهر وعدد جلساتك في كل يوم بوضوح.'
                : 'See your monthly lessons day by day.'}
          </p>
        </div>

        {user?.role === 'TEACHER' ? (
          <Link
            href="/teacher"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
          >
            <GraduationCap aria-hidden="true" className="h-4 w-4" />
            {t(locale, 'teacherHub')}
          </Link>
        ) : (
          <Link
            href="/teachers"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            {locale === 'ar' ? 'احجز جلسة جديدة' : 'Book New Session'}
          </Link>
        )}
      </div>

      {/* Upcoming Teaching Sessions (moved from Teacher Settings into Teacher's Schedule) */}
      {user?.role === 'TEACHER' && (() => {
        const upcomingTeaching = sessions
          .filter(
            (s) =>
              s.teacherId === user.id &&
              (s.status === 'ACTIVE' || s.status === 'SCHEDULED'),
          )
          .sort((a, b) => {
            if (a.status === 'ACTIVE' && b.status !== 'ACTIVE') return -1;
            if (b.status === 'ACTIVE' && a.status !== 'ACTIVE') return 1;
            return getSessionDate(a).getTime() - getSessionDate(b).getTime();
          });
        return (
          <section
            aria-label={t(locale, 'upcomingSessions')}
            className="mt-6 rounded-3xl border border-parchment-300 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-emerald-950">
                <Clock aria-hidden="true" className="h-4 w-4 text-emerald-800" />
                {t(locale, 'upcomingSessions')}
              </h2>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">
                {formatSessionCountText(upcomingTeaching.length)}
              </span>
            </div>

            {upcomingTeaching.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">
                {locale === 'ar' ? 'لا توجد حجوزات قادمة حالياً.' : 'No upcoming sessions.'}
              </p>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {upcomingTeaching.map((s) => {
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
          </section>
        );
      })()}

      {/* Color Legend & Role Filter Bar */}
      <section
        aria-label={locale === 'ar' ? 'دليل الألوان وتصفية الجدول' : 'Color Legend and Filter'}
        className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-parchment-300 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Emerald = Teaching as Teacher */}
          <div className="inline-flex items-center gap-2 rounded-xl border-2 border-emerald-700/40 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-950">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-800 text-white"
            >
              <GraduationCap className="h-3.5 w-3.5" />
            </span>
            <span>{teachingFullLabel}</span>
            <span className="rounded-full bg-emerald-800 px-2 py-0.5 text-[11px] font-bold text-white">
              {monthStats.teaching}
            </span>
          </div>

          {/* Indigo = Learning / Registered with another teacher */}
          <div className="inline-flex items-center gap-2 rounded-xl border-2 border-indigo-700/40 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-950">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-700 text-white"
            >
              <BookOpen className="h-3.5 w-3.5" />
            </span>
            <span>{learningFullLabel}</span>
            <span className="rounded-full bg-indigo-700 px-2 py-0.5 text-[11px] font-bold text-white">
              {monthStats.learning}
            </span>
          </div>
        </div>

        {/* Role filter pills */}
        {user?.role === 'TEACHER' && (
          <div
            role="group"
            aria-label={locale === 'ar' ? 'تصفية حسب الدور' : 'Filter by role'}
            className="flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { code: 'ALL', ar: 'الكل', en: 'All' },
                { code: 'TEACHING', ar: isFemale ? 'كمعلمة فقط' : 'كمعلم فقط', en: 'Teaching Only' },
                { code: 'LEARNING', ar: 'عند معلم آخر', en: 'With Another Teacher' },
              ] as const
            ).map((opt) => {
              const active = roleFilter === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRoleFilter(opt.code)}
                  className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? opt.code === 'LEARNING'
                        ? 'bg-indigo-700 text-white shadow-sm'
                        : 'bg-emerald-800 text-white shadow-sm'
                      : 'border border-parchment-300 bg-parchment-50 text-emerald-950 hover:bg-parchment-200'
                  }`}
                >
                  {opt[locale]}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Split: Calendar Grid (8 cols) + Selected Day Details (4 cols) */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Calendar Month Grid */}
        <section
          aria-label={locale === 'ar' ? 'شبكة أيام الشهر' : 'Monthly Calendar Grid'}
          className="rounded-3xl border border-parchment-300 bg-white p-4 shadow-sm sm:p-6 lg:col-span-8"
        >
          {/* Month Navigation Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-parchment-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-emerald-950 sm:text-xl">
                {monthTitle.greg}
              </h2>
              {monthTitle.hijri && (
                <p className="text-xs font-semibold text-stone-600">{monthTitle.hijri}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToToday}
                className="min-h-[44px] rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2 text-xs font-bold text-emerald-950 transition hover:bg-parchment-200"
              >
                {locale === 'ar' ? 'اليوم' : 'Today'}
              </button>
              <button
                type="button"
                onClick={goToPrevMonth}
                aria-label={locale === 'ar' ? 'الشهر السابق' : 'Previous month'}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-parchment-300 bg-white text-emerald-950 transition hover:bg-parchment-100"
              >
                <PrevIcon aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goToNextMonth}
                aria-label={locale === 'ar' ? 'الشهر التالي' : 'Next month'}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-parchment-300 bg-white text-emerald-950 transition hover:bg-parchment-100"
              >
                <NextIcon aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* 7-Day Weekday Headers */}
          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center sm:gap-2">
            {DAYS_OF_WEEK.map((d) => (
              <div
                key={d.day}
                className="rounded-xl bg-parchment-100 py-2 text-[11px] font-bold text-emerald-950 sm:text-xs"
              >
                {d[locale]}
              </div>
            ))}
          </div>

          {/* 6x7 Day Cells Grid */}
          {loading ? (
            <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2">
              {Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-parchment-200" />
              ))}
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2">
              {calendarCells.map((cell) => {
                const bucket = sessionsByDay.get(cell.dateKey);
                const teachingCount = bucket?.teaching.length ?? 0;
                const learningCount = bucket?.learning.length ?? 0;
                const totalCount = teachingCount + learningCount;
                const isSelected = cell.dateKey === selectedDateKey;

                const fullDayReadable = new Intl.DateTimeFormat(
                  locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US',
                  { weekday: 'long', day: 'numeric', month: 'long' },
                ).format(cell.date);

                const ariaSummary =
                  totalCount === 0
                    ? locale === 'ar'
                      ? `${fullDayReadable}: لا توجد جلسات`
                      : `${fullDayReadable}: No sessions`
                    : locale === 'ar'
                      ? `${fullDayReadable}: إجمالي ${formatSessionCountText(totalCount)}${teachingCount > 0 ? ` — ${teachingCount} ${teachingShortLabel}` : ''}${learningCount > 0 ? ` — ${learningCount} ${learningShortLabel}` : ''}`
                      : `${fullDayReadable}: ${totalCount} total${teachingCount > 0 ? `, ${teachingCount} teaching` : ''}${learningCount > 0 ? `, ${learningCount} learning` : ''}`;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={ariaSummary}
                    onClick={() => {
                      setSelectedDateKey(cell.dateKey);
                      announce(ariaSummary, 'polite');
                      requestAnimationFrame(scrollToSelectedDay);
                    }}
                    className={`flex min-h-[92px] flex-col justify-between rounded-2xl border p-1.5 text-start transition sm:min-h-[112px] sm:p-2.5 ${
                      isSelected
                        ? 'border-emerald-800 bg-emerald-50/70 ring-2 ring-emerald-800/30 shadow-sm'
                        : cell.isCurrentMonth
                          ? 'border-parchment-300 bg-white hover:border-emerald-700/50 hover:bg-parchment-50'
                          : 'border-parchment-200/70 bg-parchment-50/60 opacity-55 hover:opacity-85'
                    }`}
                  >
                    {/* Top row: Day number + total sessions count */}
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          cell.isToday
                            ? 'bg-emerald-800 text-white'
                            : cell.isCurrentMonth
                              ? 'text-emerald-950'
                              : 'text-stone-500'
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>

                      {totalCount > 0 && (
                        <span className="rounded-full bg-parchment-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-950">
                          {totalCount}
                        </span>
                      )}
                    </div>

                    {/* Two-color Session Role Badges */}
                    <div className="mt-1.5 flex w-full flex-col gap-1">
                      {teachingCount > 0 && (
                        <div className="flex items-center justify-between gap-1 rounded-lg border border-emerald-700/35 bg-emerald-100 px-1.5 py-1 text-[10px] font-bold text-emerald-950">
                          <span className="inline-flex items-center gap-1 truncate">
                            <GraduationCap aria-hidden="true" className="h-3 w-3 shrink-0 text-emerald-800" />
                            <span className="hidden truncate sm:inline">{teachingShortLabel}</span>
                          </span>
                          <span className="shrink-0">{teachingCount}</span>
                        </div>
                      )}

                      {learningCount > 0 && (
                        <div className="flex items-center justify-between gap-1 rounded-lg border border-indigo-700/35 bg-indigo-100 px-1.5 py-1 text-[10px] font-bold text-indigo-950">
                          <span className="inline-flex items-center gap-1 truncate">
                            <BookOpen aria-hidden="true" className="h-3 w-3 shrink-0 text-indigo-700" />
                            <span className="hidden truncate sm:inline">{learningShortLabel}</span>
                          </span>
                          <span className="shrink-0">{learningCount}</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Selected Day Details Sidebar */}
        <aside
          ref={dayDetailsRef}
          aria-label={locale === 'ar' ? 'تفاصيل جلسات اليوم المختار' : 'Selected Day Sessions'}
          className="scroll-mt-24 lg:col-span-4"
        >
          <div className="sticky top-24 rounded-3xl border border-parchment-300 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-2 border-b border-parchment-200 pb-3.5">
              <div>
                <p className="text-xs font-bold text-emerald-800">
                  {locale === 'ar' ? 'جلسات اليوم المختار' : 'Selected Day'}
                </p>
                <h2 className="mt-0.5 text-base font-bold text-emerald-950">
                  {new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }).format(selectedDayDate)}
                </h2>
              </div>
              <span className="shrink-0 rounded-full bg-parchment-100 px-3 py-1 text-xs font-bold text-emerald-950">
                {formatSessionCountText(selectedDayBucket.all.length)}
              </span>
            </div>

            {/* Day mini breakdown */}
            {selectedDayBucket.all.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-emerald-700/25 bg-emerald-50 px-3 py-2 text-center">
                  <p className="text-[11px] font-bold text-emerald-900">{teachingShortLabel}</p>
                  <p className="text-lg font-extrabold text-emerald-950">
                    {selectedDayBucket.teaching.length}
                  </p>
                </div>
                <div className="rounded-xl border border-indigo-700/25 bg-indigo-50 px-3 py-2 text-center">
                  <p className="text-[11px] font-bold text-indigo-900">{learningShortLabel}</p>
                  <p className="text-lg font-extrabold text-indigo-950">
                    {selectedDayBucket.learning.length}
                  </p>
                </div>
              </div>
            )}

            {/* Sessions List for Selected Day */}
            <div role="region" aria-live="polite" className="mt-4 space-y-3">
              {selectedDayBucket.all.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-parchment-300 bg-parchment-50 p-6 text-center">
                  <p className="text-sm font-bold text-emerald-950">
                    {locale === 'ar' ? 'لا توجد جلسات في هذا اليوم' : 'No sessions on this day'}
                  </p>
                  <p className="mt-1 text-xs text-stone-600">
                    {locale === 'ar'
                      ? 'اختر يوماً آخر من الجدول أو احجز جلسة جديدة.'
                      : 'Pick another day from the grid or book a new session.'}
                  </p>
                </div>
              ) : (
                selectedDayBucket.all.map((s) => {
                  const isTeaching = Boolean(user && s.teacherId === user.id);
                  const surah = getSurahMeta(s.surahNumber);
                  const sessionDt = getSessionDate(s);
                  const peerName = isTeaching ? s.student?.name : s.teacher?.name;
                  const access = getSessionAccessState(s, nowMs);
                  const isLockedEarly =
                    s.status === 'SCHEDULED' && !access.canJoin && access.reason === 'TOO_EARLY';

                  return (
                    <div
                      key={s.id}
                      className={`rounded-2xl border border-s-4 p-3.5 shadow-sm ${
                        isTeaching
                          ? 'border-emerald-700/30 border-s-emerald-700 bg-emerald-50/50'
                          : 'border-indigo-700/30 border-s-indigo-700 bg-indigo-50/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isTeaching
                              ? 'bg-emerald-800 text-white'
                              : 'bg-indigo-700 text-white'
                          }`}
                        >
                          {isTeaching ? (
                            <GraduationCap aria-hidden="true" className="h-3 w-3" />
                          ) : (
                            <BookOpen aria-hidden="true" className="h-3 w-3" />
                          )}
                          {isTeaching
                            ? locale === 'ar'
                              ? isFemale
                                ? 'كمعلمة'
                                : 'كمعلم'
                              : 'Teaching'
                            : locale === 'ar'
                              ? 'عند معلم آخر'
                              : 'With Another Teacher'}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-stone-700">
                          <Clock aria-hidden="true" className="h-3 w-3" />
                          {sessionDt.toLocaleTimeString(locale === 'ar' ? 'ar-SA' : 'en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-bold text-emerald-950">
                        {isTeaching
                          ? locale === 'ar'
                            ? `الطالب: ${peerName}`
                            : `Student: ${peerName}`
                          : locale === 'ar'
                            ? `المعلم: ${peerName}`
                            : `Teacher: ${peerName}`}
                      </p>

                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-stone-700">
                        <span>
                          {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
                        </span>
                        <span aria-hidden="true">•</span>
                        <span className="inline-flex items-center gap-0.5">
                          {s.mode === 'VIDEO' ? (
                            <Video aria-hidden="true" className="h-3 w-3" />
                          ) : (
                            <Mic aria-hidden="true" className="h-3 w-3" />
                          )}
                          {s.durationMinutes} {t(locale, 'minutes')}
                        </span>
                        <span aria-hidden="true">•</span>
                        <span>{statusLabel(s.status)}</span>
                      </p>

                      {s.studentGoal && (
                        <p className="mt-1.5 line-clamp-2 text-[11px] text-stone-600">
                          {s.studentGoal}
                        </p>
                      )}

                      <div className="mt-3">
                        {s.status === 'COMPLETED' ? (
                          <span className="inline-flex items-center rounded-xl bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-900">
                            ✓ {statusLabel('COMPLETED')}
                          </span>
                        ) : isLockedEarly ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex min-h-[40px] w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-parchment-300 bg-white/80 px-3 py-1.5 text-[11px] font-bold text-stone-700"
                          >
                            <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                            {locale === 'ar'
                              ? `تفتح وقت الجلسة • متبقي ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                              : `Opens at lesson time • in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`}
                          </button>
                        ) : (
                          <Link
                            href={`/session/${s.id}`}
                            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
                              isTeaching
                                ? 'bg-emerald-800 hover:bg-emerald-900'
                                : 'bg-indigo-700 hover:bg-indigo-800'
                            }`}
                          >
                            <Play aria-hidden="true" className="h-3.5 w-3.5" />
                            {t(locale, 'joinRoom')}
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
