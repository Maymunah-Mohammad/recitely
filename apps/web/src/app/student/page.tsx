'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Calendar,
  Compass,
  Gift,
  GraduationCap,
  Users,
  Wallet,
} from 'lucide-react';
import { t, type SessionDTO } from '@recitly/shared';
import { useApp } from '@/lib/context';
import { StudentSessionsView } from '@/components/StudentSessionsView';
import { TeachersBrowser } from '@/components/TeachersBrowser';
import { StudentBillingPanel } from '@/components/StudentBillingPanel';
import { MushafMasteryGrid } from '@/components/MushafMasteryGrid';

type StudentTab = 'sessions' | 'teachers' | 'mushaf' | 'billing';

function StudentPortalInner() {
  const { locale, user, loadingAuth, api, socket } = useApp();
  const searchParams = useSearchParams();

  const initialTab = (() => {
    const param = searchParams.get('tab');
    if (param === 'teachers' || param === 'mushaf' || param === 'billing' || param === 'sessions') {
      return param;
    }
    if (searchParams.get('verify_tx') || searchParams.get('cancelled')) {
      return 'billing';
    }
    return 'sessions';
  })();

  const [activeTab, setActiveTab] = useState<StudentTab>(initialTab);
  const [studentSessions, setStudentSessions] = useState<SessionDTO[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param === 'teachers' || param === 'mushaf' || param === 'billing' || param === 'sessions') {
      setActiveTab(param);
    } else if (searchParams.get('verify_tx') || searchParams.get('cancelled')) {
      setActiveTab('billing');
    }
  }, [searchParams]);

  const loadStudentSessions = useCallback(async () => {
    if (!user) {
      setLoadingSessions(false);
      return;
    }
    setLoadingSessions(true);
    try {
      const res = await api.listMySessions();
      setStudentSessions(res.sessions.filter((s) => s.studentId === user.id));
    } finally {
      setLoadingSessions(false);
    }
  }, [api, user]);

  useEffect(() => {
    if (!loadingAuth) loadStudentSessions();
  }, [loadingAuth, loadStudentSessions]);

  useEffect(() => {
    if (!socket) return;
    const onUpdated = () => loadStudentSessions();
    socket.on('session:updated', onUpdated);
    return () => {
      socket.off('session:updated', onUpdated);
    };
  }, [socket, loadStudentSessions]);

  if (!loadingAuth && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-[#5F410A]">
          {locale === 'ar'
            ? 'سجّل الدخول للوصول إلى صفحتك كطالب'
            : 'Sign in to access your Student Page'}
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#9A6E14] px-6 py-3 text-sm font-bold text-white hover:bg-[#7A540E]"
        >
          {t(locale, 'login')}
        </Link>
      </div>
    );
  }

  const completedStudentSessions = studentSessions.filter((s) => s.status === 'COMPLETED');
  const uniqueSurahsStarted = new Set(completedStudentSessions.map((s) => s.surahNumber)).size;

  const selectTab = (tab: StudentTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = tab === 'sessions' ? '/student' : `/student?tab=${tab}`;
      window.history.replaceState({}, '', url);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-gradient-to-b from-gold-50 via-amber-50/40 to-parchment-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Golden Student Portal Header (Warm Gold = Student Mode, contrasting with Emerald = Teacher Mode) */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-gold-400/80 bg-gradient-to-br from-[#6B4A0C] via-[#8F6512] to-[#B6861E] p-6 text-white shadow-lg">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/40 bg-white/15 px-3 py-1 text-xs font-extrabold text-amber-100">
              <GraduationCap aria-hidden="true" className="h-3.5 w-3.5 text-amber-200" />
              {locale === 'ar' ? 'صفحتي كطالب' : 'My Student Page'}
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
              {locale === 'ar'
                ? `أهلاً ${user?.name ?? ''} — مساحة التسميع والتلاوة كطالب`
                : `Welcome ${user?.name ?? ''} — Your Student Recitation Hub`}
            </h1>
            <p className="mt-1 text-sm text-amber-50/90">
              {locale === 'ar'
                ? 'ابحث عن معلم أو معلمة، احجز جلساتك، تابع خريطة المصحف وملاحظات التجويد، واشحن رصيد الدقائق في مكان واحد.'
                : 'Browse teachers, book lessons, track your Mushaf mastery & Tajweed notes, and manage your minutes wallet in one place.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => selectTab('billing')}
              className="flex items-center gap-3 rounded-2xl border border-amber-200/40 bg-black/20 px-4 py-3 text-start text-white shadow-sm backdrop-blur-sm transition hover:bg-black/30"
            >
              <div>
                <p className="text-[10px] font-semibold text-amber-100">
                  {locale === 'ar' ? 'رصيدك كطالب' : 'Student Balance'}
                </p>
                <p className="text-xl font-extrabold text-amber-200">
                  {user?.minuteBalance ?? 0}{' '}
                  <span className="text-xs font-bold text-white">
                    {locale === 'ar' ? 'دقيقة' : 'min'}
                  </span>
                </p>
              </div>
              <div className="h-8 w-px bg-white/20" />
              <div className="text-[11px]">
                <p className="inline-flex items-center gap-1 font-bold text-amber-100">
                  <Gift aria-hidden="true" className="h-3.5 w-3.5 text-amber-200" />
                  {locale === 'ar'
                    ? `تجارب: ${user?.freeTrialsRemaining ?? 0}/2`
                    : `Trials: ${user?.freeTrialsRemaining ?? 0}/2`}
                </p>
                <p className="mt-0.5 font-bold text-white underline">
                  {locale === 'ar' ? 'شحن الرصيد' : 'Top Up'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => selectTab('teachers')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-[#6B4A0C] shadow-md transition hover:bg-gold-50"
            >
              <Users aria-hidden="true" className="h-4 w-4" />
              {locale === 'ar' ? 'تصفح المعلمين والحجز' : 'Browse Teachers & Book'}
            </button>
          </div>
        </div>

        {/* 4-Tab Golden Student Workspace Navigation */}
        <div
          role="tablist"
          aria-label={locale === 'ar' ? 'أقسام صفحتي كطالب' : 'My Student Page Sections'}
          className="mt-6 grid grid-cols-2 gap-2 rounded-2xl border-2 border-gold-400/60 bg-white/95 p-1.5 shadow-sm lg:grid-cols-4"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sessions'}
            onClick={() => selectTab('sessions')}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'sessions'
                ? 'bg-[#9A6E14] text-white shadow-sm'
                : 'text-[#5F410A] hover:bg-gold-50'
            }`}
          >
            <Calendar aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>{locale === 'ar' ? 'جلساتي وتقدمي' : 'My Sessions & Progress'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'teachers'}
            onClick={() => selectTab('teachers')}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'teachers'
                ? 'bg-[#9A6E14] text-white shadow-sm'
                : 'text-[#5F410A] hover:bg-gold-50'
            }`}
          >
            <Users aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>{locale === 'ar' ? 'تصفح المعلمين والحجز' : 'Browse Teachers'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mushaf'}
            onClick={() => selectTab('mushaf')}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'mushaf'
                ? 'bg-[#9A6E14] text-white shadow-sm'
                : 'text-[#5F410A] hover:bg-gold-50'
            }`}
          >
            <Compass aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>{locale === 'ar' ? 'خريطة المصحف' : 'Mushaf Map'}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                activeTab === 'mushaf'
                  ? 'bg-white/20 text-white'
                  : 'bg-gold-50 text-[#7A540E]'
              }`}
            >
              {uniqueSurahsStarted}/114
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'billing'}
            onClick={() => selectTab('billing')}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'billing'
                ? 'bg-[#9A6E14] text-white shadow-sm'
                : 'text-[#5F410A] hover:bg-gold-50'
            }`}
          >
            <Wallet aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>
              {locale === 'ar'
                ? `الباقات والشحن (${user?.minuteBalance ?? 0} د)`
                : `Plans & Top-Up (${user?.minuteBalance ?? 0}m)`}
            </span>
          </button>
        </div>

        {/* Tab Panel Content */}
        <div className="mt-6">
          {activeTab === 'sessions' && (
            <StudentSessionsView
              mode="STUDENT"
              accent="gold"
              embedded
              hideProfileTabs
              onBrowseTeachers={() => selectTab('teachers')}
            />
          )}

          {activeTab === 'teachers' && (
            <TeachersBrowser
              embedded
              onEditLanguages={() => {
                selectTab('sessions');
                setTimeout(() => {
                  document
                    .getElementById('student-spoken-languages')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 100);
              }}
            />
          )}

          {activeTab === 'mushaf' && (
            <MushafMasteryGrid
              sessions={studentSessions}
              locale={locale}
              loading={loadingSessions}
            />
          )}

          {activeTab === 'billing' && (
            <StudentBillingPanel embedded accent="gold" returnPath="/student?tab=billing" />
          )}
        </div>
      </div>
    </div>
  );
}

export default function StudentPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-stone-500">...</div>}>
      <StudentPortalInner />
    </Suspense>
  );
}
