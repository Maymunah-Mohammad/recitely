'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BellRing,
  Clock,
  PhoneIncoming,
  Play,
  Radio,
} from 'lucide-react';
import {
  formatMinutesRemaining,
  getSessionAccessState,
  getSurahMeta,
  t,
  type SessionDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

export function TeacherAlertsBanner() {
  const { locale, user, api, socket, incomingCall, clearIncomingCall, onlineOverrides, announce } =
    useApp();
  const router = useRouter();
  const [teachingSessions, setTeachingSessions] = useState<SessionDTO[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  const loadTeachingSessions = useCallback(async () => {
    if (!user || user.role !== 'TEACHER') return;
    try {
      const res = await api.listMySessions();
      setTeachingSessions(res.sessions.filter((s) => s.teacherId === user.id));
    } catch {
      // ignore transient errors
    }
  }, [api, user]);

  useEffect(() => {
    loadTeachingSessions();
  }, [loadTeachingSessions]);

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

  if (!user || user.role !== 'TEACHER') return null;

  const isTeacherOnline =
    onlineOverrides[user.id] !== undefined
      ? onlineOverrides[user.id]
      : Boolean(user.teacherProfile?.isOnline);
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

  const hasUrgentAlert =
    ringingCalls.length > 0 || activeTeaching.length > 0 || imminentTeaching.length > 0;

  return (
    <section
      aria-label={locale === 'ar' ? 'تنبيهات حساب المعلم' : 'Teacher Account Alerts'}
      className="mb-6 space-y-3"
    >
      {/* 1) Urgent Ringing Calls from Students */}
      {ringingCalls.map((call) => {
        const surah = getSurahMeta(call.surahNumber);
        return (
          <div
            key={call.id}
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-gold-400 bg-emerald-950 px-5 py-4 text-white shadow-lg"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700/60 text-gold-400 animate-pulse"
              >
                <PhoneIncoming className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-extrabold text-gold-400">
                  {locale === 'ar'
                    ? 'تنبيه عاجل من حساب المعلم — مكالمة واردة الآن'
                    : 'Urgent Teacher Alert — Incoming Call Now'}
                </p>
                <p className="text-sm font-bold">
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
                className="min-h-[42px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {t(locale, 'acceptCall')}
              </button>
              <Link
                href="/teacher"
                className="inline-flex min-h-[42px] items-center rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                {t(locale, 'teacherHub')}
              </Link>
            </div>
          </div>
        );
      })}

      {/* 2) Active Teaching Sessions */}
      {activeTeaching.map((s) => {
        const surah = getSurahMeta(s.surahNumber);
        return (
          <div
            key={s.id}
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-emerald-700 bg-emerald-50 px-5 py-3.5 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-gold-400"
              >
                <BellRing className="h-4 w-4 animate-bounce" />
              </span>
              <div>
                <p className="text-[11px] font-extrabold text-emerald-800">
                  {locale === 'ar'
                    ? 'تنبيه من حساب المعلم — لديك جلسة تدريس جارية الآن'
                    : 'Teacher Alert — Active Teaching Session'}
                </p>
                <p className="text-sm font-bold text-emerald-950">
                  {s.student?.name} •{' '}
                  {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
                </p>
              </div>
            </div>
            <Link
              href={`/session/${s.id}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
              {locale === 'ar' ? 'دخول غرفة التدريس' : 'Join Teaching Room'}
            </Link>
          </div>
        );
      })}

      {/* 3) Imminent Scheduled Teaching Sessions (open now or within 60 min) */}
      {imminentTeaching.map((s) => {
        const surah = getSurahMeta(s.surahNumber);
        const access = getSessionAccessState(s, nowMs);
        return (
          <div
            key={s.id}
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400 bg-amber-50 px-5 py-3.5 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-900"
              >
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-extrabold text-amber-900">
                  {access.canJoin
                    ? locale === 'ar'
                      ? 'تنبيه من حساب المعلم — غرفة التدريس مفتوحة الآن!'
                      : 'Teacher Alert — Your Teaching Room is Open Now!'
                    : locale === 'ar'
                      ? `تنبيه من حساب المعلم — جلسة تدريس تبدأ خلال ${formatMinutesRemaining(access.minutesUntilOpen, 'ar')}`
                      : `Teacher Alert — Teaching session starts in ${formatMinutesRemaining(access.minutesUntilOpen, 'en')}`}
                </p>
                <p className="text-sm font-bold text-emerald-950">
                  {s.student?.name} •{' '}
                  {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {access.canJoin ? (
                <Link
                  href={`/session/${s.id}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                  {t(locale, 'joinRoom')}
                </Link>
              ) : (
                <Link
                  href="/teacher"
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-amber-500 bg-white px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
                >
                  {t(locale, 'teacherHub')}
                </Link>
              )}
            </div>
          </div>
        );
      })}

      {/* 4) Teacher Account Unactivated Warning */}
      {!isTeacherActivated && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/80 px-4 py-3 text-xs font-bold text-amber-950"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-700" />
            {locale === 'ar'
              ? 'تنبيه من حساب المعلم: صفحتك كمعلم غير مفعّلة بعد (حدّد لغات الطلاب في صفحة المعلم).'
              : 'Teacher Account Notice: Your teacher profile is not activated yet (select student languages).'}
          </span>
          <Link href="/teacher" className="text-emerald-900 underline">
            {t(locale, 'teacherHub')}
          </Link>
        </div>
      )}

      {/* 5) Compact Live Teacher Account Status Bar (when online or has scheduled teaching sessions) */}
      {!hasUrgentAlert && (isTeacherOnline || scheduledTeaching.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-800/20 bg-emerald-50/75 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 font-bold text-emerald-950">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] shadow-sm">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isTeacherOnline ? 'bg-green-500 animate-pulse' : 'bg-stone-400'
                }`}
              />
              {isTeacherOnline
                ? locale === 'ar'
                  ? 'حساب المعلم: متصل لاستقبال الطلاب'
                  : 'Teacher Account: Online for students'
                : locale === 'ar'
                  ? 'حساب المعلم: غير متصل'
                  : 'Teacher Account: Offline'}
            </span>
            {scheduledTeaching.length > 0 && (
              <span className="inline-flex items-center gap-1 text-emerald-900">
                <BellRing aria-hidden="true" className="h-3.5 w-3.5 text-emerald-800" />
                {locale === 'ar'
                  ? `لديك ${scheduledTeaching.length} جلسة تدريس قادمة في حساب المعلم`
                  : `You have ${scheduledTeaching.length} upcoming teaching session(s)`}
              </span>
            )}
          </div>
          <Link
            href="/teacher"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-800/30 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-800 hover:text-white"
          >
            <Radio aria-hidden="true" className="h-3.5 w-3.5" />
            {locale === 'ar' ? 'الانتقال إلى صفحة المعلم' : 'Go to Teacher Hub'}
          </Link>
        </div>
      )}
    </section>
  );
}
