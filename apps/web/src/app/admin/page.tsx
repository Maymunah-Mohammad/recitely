'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Calendar,
  CheckCircle2,
  Globe,
  GraduationCap,
  PauseCircle,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  getLanguageLabel,
  getSurahMeta,
  t,
  type AdminOverviewDTO,
  type SessionStatus,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

type AdminTab = 'teachers' | 'students' | 'sessions' | 'languages';

export default function AdminDashboardPage() {
  const { locale, user, loadingAuth, api, announce } = useApp();
  const [overview, setOverview] = useState<AdminOverviewDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('teachers');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview');
    } finally {
      setLoading(false);
    }
  }, [api, user]);

  useEffect(() => {
    if (!loadingAuth && user?.role === 'ADMIN') {
      loadOverview();
    } else if (!loadingAuth) {
      setLoading(false);
    }
  }, [loadingAuth, user, loadOverview]);

  const filteredTeachers = useMemo(() => {
    if (!overview) return [];
    const q = search.trim().toLowerCase();
    if (!q) return overview.teachers;
    return overview.teachers.filter(
      (tc) =>
        tc.name.toLowerCase().includes(q) ||
        tc.email.toLowerCase().includes(q) ||
        tc.country.toLowerCase().includes(q),
    );
  }, [overview, search]);

  const filteredStudents = useMemo(() => {
    if (!overview) return [];
    const q = search.trim().toLowerCase();
    if (!q) return overview.students;
    return overview.students.filter(
      (st) => st.name.toLowerCase().includes(q) || st.email.toLowerCase().includes(q),
    );
  }, [overview, search]);

  if (!loadingAuth && (!user || user.role !== 'ADMIN')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div
          aria-hidden="true"
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-950 text-gold-400"
        >
          <ShieldCheck className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-emerald-950">
          {locale === 'ar' ? 'هذه الصفحة مخصصة لمدير المنصة فقط' : 'Admin Access Only'}
        </h1>
        <p className="mt-2 text-sm text-stone-700">
          {locale === 'ar'
            ? 'سجّل الدخول بحساب المدير للوصول إلى لوحة إدارة Recitly.'
            : 'Please sign in with an Admin account to manage Recitly.'}
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-emerald-800 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-900"
        >
          {locale === 'ar' ? 'الدخول' : 'Sign In'}
        </Link>
      </div>
    );
  }

  const handleToggleVerify = async (teacherId: string, nextVal: boolean, name: string) => {
    setBusyId(teacherId);
    try {
      await api.adminSetTeacherVerified(teacherId, nextVal);
      announce(
        nextVal
          ? locale === 'ar'
            ? `تم توثيق ${name}`
            : `Verified ${name}`
          : locale === 'ar'
            ? `تم إلغاء توثيق ${name}`
            : `Removed verification from ${name}`,
        'polite',
      );
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleOnline = async (teacherId: string, nextVal: boolean) => {
    setBusyId(teacherId);
    try {
      await api.adminSetTeacherOnline(teacherId, nextVal);
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    const confirmed = window.confirm(
      locale === 'ar'
        ? `هل أنت متأكد من حذف حساب "${name}"؟ لا يمكن التراجع عن هذا الإجراء.`
        : `Are you sure you want to delete "${name}"? This cannot be undone.`,
    );
    if (!confirmed) return;
    setBusyId(userId);
    try {
      await api.adminDeleteUser(userId);
      announce(locale === 'ar' ? `تم حذف حساب ${name}` : `Deleted ${name}`, 'polite');
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelSession = async (sessionId: string) => {
    setBusyId(sessionId);
    try {
      await api.adminCancelSession(sessionId);
      announce(locale === 'ar' ? 'تم إلغاء الجلسة' : 'Session cancelled', 'polite');
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const statusBadge = (status: SessionStatus) => {
    if (status === 'ACTIVE' || status === 'RINGING') {
      return {
        cls: 'bg-green-100 text-green-900',
        label: locale === 'ar' ? 'جارية الآن' : 'Live',
      };
    }
    if (status === 'SCHEDULED') {
      return {
        cls: 'bg-indigo-100 text-indigo-950',
        label: locale === 'ar' ? 'مجدولة' : 'Scheduled',
      };
    }
    if (status === 'COMPLETED') {
      return {
        cls: 'bg-emerald-100 text-emerald-950',
        label: locale === 'ar' ? 'مكتملة' : 'Completed',
      };
    }
    return {
      cls: 'bg-stone-200 text-stone-700',
      label: locale === 'ar' ? 'ملغاة' : 'Cancelled',
    };
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-parchment-300 bg-emerald-950 p-6 text-white shadow-lg">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-gold-400">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" />
            {t(locale, 'adminHub')}
          </span>
          <h1 className="mt-2 text-2xl font-bold">
            {locale === 'ar' ? `أهلاً ${user?.name}` : `Welcome, ${user?.name}`}
          </h1>
          <p className="mt-1 text-xs text-white/80">
            {locale === 'ar'
              ? 'إدارة المعلمين والطلاب ومراقبة الجلسات وتغطية اللغات في المنصة.'
              : 'Manage teachers, students, live sessions, and platform language coverage.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadOverview}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-emerald-950 shadow-sm transition hover:bg-parchment-100 disabled:opacity-60"
        >
          <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {locale === 'ar' ? 'تحديث البيانات' : 'Refresh'}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-800">
          {error}
        </p>
      )}

      {/* KPI Cards */}
      {overview && (
        <section
          aria-label={locale === 'ar' ? 'إحصائيات المنصة' : 'Platform Stats'}
          className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span>{locale === 'ar' ? 'المعلمون' : 'Teachers'}</span>
              <GraduationCap aria-hidden="true" className="h-4 w-4 text-emerald-800" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-950">
              {overview.stats.totalTeachers}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-emerald-800">
              {locale === 'ar'
                ? `${overview.stats.onlineTeachers} متصل الآن • ${overview.stats.verifiedTeachers} موثّق`
                : `${overview.stats.onlineTeachers} online • ${overview.stats.verifiedTeachers} verified`}
            </p>
          </div>

          <div className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span>{locale === 'ar' ? 'الطلاب' : 'Students'}</span>
              <Users aria-hidden="true" className="h-4 w-4 text-indigo-700" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-950">
              {overview.stats.totalStudents}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-stone-600">
              {locale === 'ar' ? 'حسابات طلاب مسجلة' : 'Registered student accounts'}
            </p>
          </div>

          <div className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span>{locale === 'ar' ? 'الجلسات' : 'Sessions'}</span>
              <Calendar aria-hidden="true" className="h-4 w-4 text-gold-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-950">
              {overview.stats.totalSessions}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-stone-600">
              {locale === 'ar'
                ? `${overview.stats.activeSessions} جارية • ${overview.stats.scheduledSessions} قادمة • ${overview.stats.completedSessions} مكتملة`
                : `${overview.stats.activeSessions} live • ${overview.stats.scheduledSessions} upcoming • ${overview.stats.completedSessions} done`}
            </p>
          </div>

          <div className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span>{locale === 'ar' ? 'تغطية اللغات' : 'Language Coverage'}</span>
              <Globe aria-hidden="true" className="h-4 w-4 text-emerald-800" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-950">
              {overview.languageCoverage.filter((l) => l.teacherCount > 0).length}/
              {overview.languageCoverage.length}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-stone-600">
              {locale === 'ar' ? 'لغات يتوفر لها معلمون حالياً' : 'Languages with active teachers'}
            </p>
          </div>
        </section>
      )}

      {/* Tabs + Search */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={locale === 'ar' ? 'أقسام لوحة المدير' : 'Admin Dashboard Sections'}
          className="flex flex-wrap gap-1.5 rounded-2xl bg-parchment-200 p-1.5"
        >
          {(
            [
              { id: 'teachers', ar: 'المعلمون', en: 'Teachers' },
              { id: 'students', ar: 'الطلاب', en: 'Students' },
              { id: 'sessions', ar: 'الجلسات', en: 'Sessions' },
              { id: 'languages', ar: 'تغطية اللغات', en: 'Languages' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'text-emerald-950 hover:bg-white/70'
              }`}
            >
              {tab[locale]}
            </button>
          ))}
        </div>

        {(activeTab === 'teachers' || activeTab === 'students') && (
          <div className="relative w-full sm:w-72">
            <label htmlFor="admin-search" className="sr-only">
              {locale === 'ar' ? 'ابحث بالاسم أو البريد' : 'Search by name or email'}
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500"
            />
            <input
              id="admin-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={locale === 'ar' ? 'ابحث بالاسم أو البريد...' : 'Search by name or email...'}
              className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white py-2 pe-3 ps-9 text-xs text-emerald-950 focus:border-emerald-700"
            />
          </div>
        )}
      </div>

      {/* Content Area */}
      {loading && !overview ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-parchment-200" />
          ))}
        </div>
      ) : overview ? (
        <div className="mt-5">
          {/* TEACHERS TAB */}
          {activeTab === 'teachers' && (
            <div className="space-y-3">
              {filteredTeachers.map((tc) => (
                <div
                  key={tc.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-parchment-300 bg-white p-4 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/teachers/${tc.id}`}
                        className="text-sm font-bold text-emerald-950 hover:underline"
                      >
                        {tc.name}
                      </Link>
                      {tc.isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                          <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                          {t(locale, 'verified')}
                        </span>
                      )}
                      {tc.hasIjazah && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 px-2 py-0.5 text-[10px] font-bold text-gold-600">
                          <Award aria-hidden="true" className="h-3 w-3" />
                          {t(locale, 'ijazahCertified')}
                        </span>
                      )}
                      {tc.isInActiveSession ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                          <PauseCircle aria-hidden="true" className="h-3 w-3" />
                          {locale === 'ar' ? 'في جلسة حالية' : 'In a Session'}
                        </span>
                      ) : tc.isOnline ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-900">
                          <Radio aria-hidden="true" className="h-3 w-3" />
                          {t(locale, 'onlineNow')}
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                          {t(locale, 'offline')}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone-600">
                      {tc.email} • {tc.country} • ★ {tc.ratingAvg.toFixed(1)} ({tc.reviewCount}) •{' '}
                      {tc.totalSessions} {t(locale, 'sessionsCount')}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-emerald-900">
                      {locale === 'ar' ? 'اللغات المقبولة: ' : 'Accepted languages: '}
                      {tc.spokenLanguages.length > 0
                        ? tc.spokenLanguages
                            .map((l) => getLanguageLabel(l, locale))
                            .join(locale === 'ar' ? '، ' : ', ')
                        : locale === 'ar'
                          ? 'غير محددة (غير مفعّل)'
                          : 'None (Inactive)'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === tc.id}
                      onClick={() => handleToggleVerify(tc.id, !tc.isVerified, tc.name)}
                      className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        tc.isVerified
                          ? 'border border-parchment-300 bg-parchment-50 text-stone-700 hover:bg-parchment-200'
                          : 'bg-emerald-800 text-white hover:bg-emerald-900'
                      }`}
                    >
                      {tc.isVerified
                        ? locale === 'ar'
                          ? 'إلغاء التوثيق'
                          : 'Unverify'
                        : locale === 'ar'
                          ? 'توثيق المعلم'
                          : 'Verify'}
                    </button>

                    {tc.isOnline && (
                      <button
                        type="button"
                        disabled={busyId === tc.id}
                        onClick={() => handleToggleOnline(tc.id, false)}
                        className="min-h-[40px] rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
                      >
                        {locale === 'ar' ? 'إيقاف الاتصال' : 'Set Offline'}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === tc.id}
                      aria-label={locale === 'ar' ? `حذف ${tc.name}` : `Delete ${tc.name}`}
                      onClick={() => handleDeleteUser(tc.id, tc.name)}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* STUDENTS TAB */}
          {activeTab === 'students' && (
            <div className="space-y-3">
              {filteredStudents.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-parchment-300 bg-white p-4 shadow-sm"
                >
                  <div>
                    <p className="text-sm font-bold text-emerald-950">{st.name}</p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      {st.email} • {st.sessionsCount} {t(locale, 'sessionsCount')}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-indigo-900">
                      {locale === 'ar' ? 'اللغات: ' : 'Languages: '}
                      {st.spokenLanguages
                        .map((l) => getLanguageLabel(l, locale))
                        .join(locale === 'ar' ? '، ' : ', ')}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === st.id}
                    aria-label={locale === 'ar' ? `حذف ${st.name}` : `Delete ${st.name}`}
                    onClick={() => handleDeleteUser(st.id, st.name)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                    {locale === 'ar' ? 'حذف' : 'Delete'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* SESSIONS TAB */}
          {activeTab === 'sessions' && (
            <div className="space-y-3">
              {overview.recentSessions.map((s) => {
                const surah = getSurahMeta(s.surahNumber);
                const badge = statusBadge(s.status);
                const canCancel =
                  s.status === 'ACTIVE' || s.status === 'RINGING' || s.status === 'SCHEDULED';
                return (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-parchment-300 bg-white p-4 shadow-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <p className="text-sm font-bold text-emerald-950">
                          {s.student?.name} ← {s.teacher?.name}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-stone-600">
                        {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} •{' '}
                        {s.durationMinutes} {t(locale, 'minutes')} •{' '}
                        {new Date(s.scheduledAt ?? s.createdAt).toLocaleString(
                          locale === 'ar' ? 'ar-SA' : 'en-US',
                          { dateStyle: 'medium', timeStyle: 'short' },
                        )}
                      </p>
                    </div>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={busyId === s.id}
                        onClick={() => handleCancelSession(s.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                      >
                        <XCircle aria-hidden="true" className="h-4 w-4" />
                        {locale === 'ar' ? 'إلغاء الجلسة' : 'Cancel Session'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* LANGUAGE COVERAGE TAB */}
          {activeTab === 'languages' && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {overview.languageCoverage.map((item) => {
                const needsTeachers = item.teacherCount === 0;
                return (
                  <div
                    key={item.code}
                    className={`rounded-2xl border p-4 shadow-sm ${
                      needsTeachers
                        ? 'border-amber-400/70 bg-amber-50/70'
                        : 'border-parchment-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-emerald-950">
                        {getLanguageLabel(item.code, locale)}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          needsTeachers
                            ? 'bg-amber-200 text-amber-950'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {needsTeachers
                          ? locale === 'ar'
                            ? 'تحتاج معلمين'
                            : 'Needs Teachers'
                          : locale === 'ar'
                            ? 'مغطاة'
                            : 'Covered'}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                      <div className="rounded-xl bg-emerald-50 p-2">
                        <p className="text-[11px] font-semibold text-emerald-900">
                          {locale === 'ar' ? 'المعلمون' : 'Teachers'}
                        </p>
                        <p className="text-lg font-extrabold text-emerald-950">
                          {item.teacherCount}
                        </p>
                      </div>
                      <div className="rounded-xl bg-indigo-50 p-2">
                        <p className="text-[11px] font-semibold text-indigo-900">
                          {locale === 'ar' ? 'الطلاب' : 'Students'}
                        </p>
                        <p className="text-lg font-extrabold text-indigo-950">
                          {item.studentCount}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
