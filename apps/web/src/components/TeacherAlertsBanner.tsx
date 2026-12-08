'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BellRing,
  CalendarDays,
  Clock,
  PhoneIncoming,
  Play,
  Settings,
  X,
} from 'lucide-react';
import {
  formatMinutesRemaining,
  getSessionAccessState,
  getSurahMeta,
  t,
  type SessionDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

const DISMISSED_STORAGE_KEY = 'recitely_dismissed_teacher_alerts_v1';

function readDismissedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(DISMISSED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function TeacherAlertsBanner() {
  const { locale, user, api, socket, incomingCall, clearIncomingCall, announce } = useApp();
  const pathname = usePathname();
  const router = useRouter();

  const [teachingSessions, setTeachingSessions] = useState<SessionDTO[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  useEffect(() => {
    setDismissedIds(readDismissedIds());
  }, []);

  const dismissAlert = useCallback(
    (alertId: string) => {
      setDismissedIds((prev) => {
        if (prev.includes(alertId)) return prev;
        const next = [...prev, alertId];
        try {
          window.sessionStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      announce(locale === 'ar' ? 'تم إخفاء التنبيه' : 'Alert dismissed', 'polite');
    },
    [announce, locale],
  );

  const loadTeachingSessions = useCallback(async () => {
    if (!user || user.role !== 'TEACHER') return;
    try {
      const res = await api.listMySessions();
      setTeachingSessions(res.sessions.filter((s) => s.teacherId === user.id));
    } catch {
      // ignore transient network errors
    }
  }, [api, user]);

  useEffect(() => {
    loadTeachingSessions();
  }, [loadTeachingSessions, pathname]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!socket || user?.role !== 'TEACHER') return;
    const reload = () => loadTeachingSessions();
    socket.on('call:incoming', reload);
    socket.on('session:updated', reload);
    return () => {
      socket.off('call:incoming', reload);
      socket.off('session:updated', reload);
    };
  }, [socket, user?.role, loadTeachingSessions]);

  // Only show for Teachers, and avoid overlaying the active live recitation room
  if (!user || user.role !== 'TEACHER') return null;
  if (pathname?.startsWith('/session/')) return null;

  const isTeacherActivated = Boolean(user.teacherProfile?.spokenLanguages?.length);

  const ringingCalls = teachingSessions.filter((s) => s.status === 'RINGING');
  if (incomingCall && !ringingCalls.some((c) => c.id === incomingCall.id)) {
    ringingCalls.unshift(incomingCall);
  }
  const activeTeaching = teachingSessions.filter((s) => s.status === 'ACTIVE');
  const scheduledTeaching = teachingSessions
    .filter((s) => s.status === 'SCHEDULED')
    .sort((a, b) => {
      const ta = a.scheduledAt ? new Date(a.scheduledAt).getTime() : 0;
      const tb = b.scheduledAt ? new Date(b.scheduledAt).getTime() : 0;
      return ta - tb;
    });

  // Imminent scheduled sessions (open now or starting within 60 minutes)
  const imminentTeaching = scheduledTeaching.filter((s) => {
    const access = getSessionAccessState(s, nowMs);
    return access.canJoin || (access.reason === 'TOO_EARLY' && access.minutesUntilOpen <= 60);
  });
  const imminentIds = new Set(imminentTeaching.map((s) => s.id));
  const laterScheduled = scheduledTeaching.filter((s) => !imminentIds.has(s.id));

  const visibleRinging = ringingCalls.filter((c) => !dismissedIds.includes(`ringing:${c.id}`));
  const visibleActive = activeTeaching.filter((s) => !dismissedIds.includes(`active:${s.id}`));
  const visibleImminent = imminentTeaching.filter((s) => {
    const access = getSessionAccessState(s, nowMs);
    const id = `imminent:${s.id}:${access.canJoin ? 'open' : 'soon'}`;
    return !dismissedIds.includes(id);
  });

  const upcomingSummaryId =
    laterScheduled.length > 0
      ? `upcoming:${laterScheduled.map((s) => s.id).join(',')}`
      : null;
  const showUpcomingSummary = Boolean(
    upcomingSummaryId && !dismissedIds.includes(upcomingSummaryId),
  );

  const unactivatedId = `unactivated:${user.id}`;
  const showUnactivated = !isTeacherActivated && !dismissedIds.includes(unactivatedId);

  const hasAnyVisibleAlert =
    visibleRinging.length > 0 ||
    visibleActive.length > 0 ||
    visibleImminent.length > 0 ||
    showUpcomingSummary ||
    showUnactivated;

  if (!hasAnyVisibleAlert) return null;

  const handleAcceptCall = async (sessionId: string) => {
    setAcceptingId(sessionId);
    try {
      await api.acceptSession(sessionId);
      if (incomingCall?.id === sessionId) clearIncomingCall();
      announce(
        locale === 'ar'
          ? 'تم قبول المكالمة، جاري الانتقال إلى غرفة التسميع'
          : 'Call accepted, entering live session room',
        'assertive',
      );
      router.push(`/session/${sessionId}`);
    } finally {
      setAcceptingId(null);
    }
  };

  const dismissLabel = locale === 'ar' ? 'إخفاء' : 'Dismiss';

  return (
    <section
      aria-label={locale === 'ar' ? 'تنبيهات حساب المعلم' : 'Teacher Account Alerts'}
      className="mx-auto max-w-7xl px-4 pt-4 sm:px-6"
    >
      <div className="space-y-2.5">
        {/* 1) Urgent Ringing Calls — Distinct Vivid Crimson-Rose Palette */}
        {visibleRinging.map((call) => {
          const surah = getSurahMeta(call.surahNumber);
          const alertId = `ringing:${call.id}`;
          return (
            <div
              key={alertId}
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-rose-300 bg-gradient-to-l from-rose-700 via-red-600 to-rose-700 px-5 py-3.5 text-white shadow-lg"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white animate-pulse"
                >
                  <PhoneIncoming className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-extrabold tracking-wide text-rose-100">
                    {locale === 'ar'
                      ? 'تنبيه عاجل من حساب المعلم — مكالمة تسميع واردة الآن'
                      : 'Urgent Teacher Alert — Incoming Live Call'}
                  </p>
                  <p className="text-sm font-extrabold text-white">
                    {call.student?.name} •{' '}
                    {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={acceptingId === call.id}
                  onClick={() => handleAcceptCall(call.id)}
                  className="min-h-[40px] rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-rose-700 shadow-sm transition hover:bg-rose-50 disabled:opacity-50"
                >
                  {t(locale, 'acceptCall')}
                </button>
                <Link
                  href="/teacher"
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-white/35 bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
                >
                  {t(locale, 'teacherHub')}
                </Link>
                <button
                  type="button"
                  onClick={() => dismissAlert(alertId)}
                  aria-label={locale === 'ar' ? 'إخفاء هذا التنبيه' : 'Dismiss this alert'}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/35 bg-black/15 px-3 py-2 text-xs font-bold text-white transition hover:bg-black/30"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{dismissLabel}</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* 2) Active Teaching Sessions — Distinct Royal Indigo-Blue Palette */}
        {visibleActive.map((s) => {
          const surah = getSurahMeta(s.surahNumber);
          const alertId = `active:${s.id}`;
          return (
            <div
              key={alertId}
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-sky-300 bg-gradient-to-l from-indigo-700 via-blue-700 to-indigo-800 px-5 py-3.5 text-white shadow-lg"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-sky-200"
                >
                  <BellRing className="h-5 w-5 animate-bounce" />
                </span>
                <div>
                  <p className="text-[11px] font-extrabold text-sky-200">
                    {locale === 'ar'
                      ? 'تنبيه من حساب المعلم — لديك جلسة تدريس جارية الآن'
                      : 'Teacher Alert — Active Teaching Session Now'}
                  </p>
                  <p className="text-sm font-extrabold text-white">
                    {s.student?.name} •{' '}
                    {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/session/${s.id}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-indigo-800 shadow-sm transition hover:bg-sky-50"
                >
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                  {locale === 'ar' ? 'دخول غرفة التدريس' : 'Join Teaching Room'}
                </Link>
                <button
                  type="button"
                  onClick={() => dismissAlert(alertId)}
                  aria-label={locale === 'ar' ? 'إخفاء هذا التنبيه' : 'Dismiss this alert'}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/35 bg-black/15 px-3 py-2 text-xs font-bold text-white transition hover:bg-black/30"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{dismissLabel}</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* 3) Imminent Scheduled Teaching Sessions — Distinct Electric Violet-Blue Palette */}
        {visibleImminent.map((s) => {
          const surah = getSurahMeta(s.surahNumber);
          const access = getSessionAccessState(s, nowMs);
          const alertId = `imminent:${s.id}:${access.canJoin ? 'open' : 'soon'}`;
          return (
            <div
              key={alertId}
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-violet-300 bg-gradient-to-l from-violet-700 via-indigo-700 to-blue-700 px-5 py-3.5 text-white shadow-lg"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-violet-100"
                >
                  <Clock className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-extrabold text-violet-200">
                    {access.canJoin
                      ? locale === 'ar'
                        ? 'تنبيه من حساب المعلم — غرفة التدريس مفتوحة الآن!'
                        : 'Teacher Alert — Your Teaching Room is Open Now!'
                      : locale === 'ar'
                        ? `تنبيه من حساب المعلم — جلسة تدريس تبدأ خلال ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                        : `Teacher Alert — Teaching session starts in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`}
                  </p>
                  <p className="text-sm font-extrabold text-white">
                    {s.student?.name} •{' '}
                    {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {access.canJoin ? (
                  <Link
                    href={`/session/${s.id}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-indigo-800 shadow-sm transition hover:bg-violet-50"
                  >
                    <Play aria-hidden="true" className="h-3.5 w-3.5" />
                    {t(locale, 'joinRoom')}
                  </Link>
                ) : (
                  <Link
                    href="/schedule"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-indigo-800 shadow-sm hover:bg-violet-50"
                  >
                    <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
                    {t(locale, 'schedule')}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => dismissAlert(alertId)}
                  aria-label={locale === 'ar' ? 'إخفاء هذا التنبيه' : 'Dismiss this alert'}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/35 bg-black/15 px-3 py-2 text-xs font-bold text-white transition hover:bg-black/30"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{dismissLabel}</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* 4) Teacher Profile Not Activated Yet — Distinct Fuchsia-Purple Palette */}
        {showUnactivated && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-fuchsia-300 bg-gradient-to-l from-fuchsia-700 via-purple-700 to-fuchsia-800 px-5 py-3 text-white shadow-md"
          >
            <div className="flex items-center gap-2.5 text-xs font-bold">
              <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0 text-fuchsia-200" />
              <span>
                {locale === 'ar'
                  ? 'تنبيه من حساب المعلم: صفحتك كمعلم غير مفعّلة بعد — حدّد لغات الطلاب في إعدادات المعلم لاستقبال الحجوزات.'
                  : 'Teacher Alert: Your teacher profile is not activated yet — pick student languages in Teacher Settings.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/teacher"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-purple-800 shadow-sm hover:bg-fuchsia-50"
              >
                <Settings aria-hidden="true" className="h-3.5 w-3.5" />
                {t(locale, 'teacherHub')}
              </Link>
              <button
                type="button"
                onClick={() => dismissAlert(unactivatedId)}
                aria-label={locale === 'ar' ? 'إخفاء هذا التنبيه' : 'Dismiss this alert'}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/35 bg-black/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-black/30"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{dismissLabel}</span>
              </button>
            </div>
          </div>
        )}

        {/* 5) Upcoming Scheduled Teaching Sessions Notice — Distinct Cobalt Blue Palette */}
        {showUpcomingSummary && upcomingSummaryId && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-sky-300 bg-gradient-to-l from-blue-700 via-indigo-700 to-blue-800 px-5 py-3 text-white shadow-md"
          >
            <div className="flex items-center gap-2.5 text-xs font-bold">
              <BellRing aria-hidden="true" className="h-4 w-4 shrink-0 text-sky-200" />
              <span>
                {locale === 'ar'
                  ? `تنبيه من حساب المعلم: لديك ${laterScheduled.length} جلسة تدريس قادمة في جدولك`
                  : `Teacher Alert: You have ${laterScheduled.length} upcoming teaching session(s) in your schedule`}
                {laterScheduled[0]?.scheduledAt && (
                  <span className="ms-1.5 font-normal text-sky-100">
                    ({locale === 'ar' ? 'أقربها: ' : 'Next: '}
                    {new Date(laterScheduled[0].scheduledAt).toLocaleString(
                      locale === 'ar' ? 'ar-SA' : 'en-US',
                      { dateStyle: 'medium', timeStyle: 'short' },
                    )}
                    )
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/schedule"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-blue-800 shadow-sm hover:bg-sky-50"
              >
                <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
                {locale === 'ar' ? 'عرض الجدول' : 'View Schedule'}
              </Link>
              <button
                type="button"
                onClick={() => dismissAlert(upcomingSummaryId)}
                aria-label={locale === 'ar' ? 'إخفاء هذا التنبيه' : 'Dismiss this alert'}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/35 bg-black/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-black/30"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{dismissLabel}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
