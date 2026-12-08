'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Award,
  Ban,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSearch,
  Flag,
  Globe,
  GraduationCap,
  MessageSquare,
  NotebookPen,
  PauseCircle,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatMoney,
  getLanguageLabel,
  getNoteCategoryMeta,
  getPayoutMethodMeta,
  getQualityAlertMeta,
  getReportReasonLabel,
  getReportStatusMeta,
  getStudentActivityMeta,
  getSupportCategoryMeta,
  getSupportStatusMeta,
  getSurahMeta,
  t,
  type AdminOverviewDTO,
  type AdminSessionAuditDTO,
  type ReportStatus,
  type SessionStatus,
  type SupportTicketDTO,
  type SupportTicketStatus,
} from '@recitly/shared';
import { useApp } from '@/lib/context';
import { BrandName } from '@/components/BrandName';

type AdminTab = 'quality' | 'billing' | 'support' | 'teachers' | 'students' | 'sessions' | 'languages';

export default function AdminDashboardPage() {
  const { locale, user, loadingAuth, api, announce } = useApp();
  const [overview, setOverview] = useState<AdminOverviewDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('quality');
  const [reportFilter, setReportFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  const [studentFilter, setStudentFilter] = useState<
    'ALL' | 'ACTIVE' | 'AT_RISK' | 'INACTIVE' | 'SAFETY'
  >('ALL');
  const [expandedStudentReportsId, setExpandedStudentReportsId] = useState<string | null>(null);
  const [reportNotesDraft, setReportNotesDraft] = useState<Record<string, string>>({});
  const [supportTickets, setSupportTickets] = useState<SupportTicketDTO[]>([]);
  const [ticketReplyDraft, setTicketReplyDraft] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Session Text Audit Modal (Level-1 QA)
  const [auditModal, setAuditModal] = useState<AdminSessionAuditDTO | null>(null);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') return;
    setLoading(true);
    setError(null);
    try {
      const [data, ticketsRes] = await Promise.all([
        api.getAdminOverview(),
        api.adminListSupportTickets().catch(() => ({ tickets: [] })),
      ]);
      setOverview(data);
      setSupportTickets(ticketsRes.tickets);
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
    return overview.students.filter((st) => {
      if (q && !st.name.toLowerCase().includes(q) && !st.email.toLowerCase().includes(q)) {
        return false;
      }
      if (studentFilter === 'ACTIVE') return st.activityStatus === 'ACTIVE';
      if (studentFilter === 'AT_RISK') return st.activityStatus === 'AT_RISK';
      if (studentFilter === 'INACTIVE') {
        return st.activityStatus === 'INACTIVE' || st.activityStatus === 'NEW';
      }
      if (studentFilter === 'SAFETY') {
        return (
          st.teacherReportsCount > 0 ||
          st.blockedByTeachersCount > 0 ||
          st.suspiciousRater ||
          st.lateCancellations >= 2 ||
          st.isSuspended
        );
      }
      return true;
    });
  }, [overview, search, studentFilter]);

  const filteredReports = useMemo(() => {
    if (!overview) return [];
    const all = overview.quality.reports;
    if (reportFilter === 'OPEN') {
      return all.filter((r) => r.status === 'OPEN' || r.status === 'REVIEWING');
    }
    if (reportFilter === 'CLOSED') {
      return all.filter((r) => r.status === 'RESOLVED' || r.status === 'DISMISSED');
    }
    return all;
  }, [overview, reportFilter]);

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
          {locale === 'ar' ? (
            <>
              سجّل الدخول بحساب المدير للوصول إلى لوحة إدارة <BrandName size="sm" />.
            </>
          ) : (
            <>
              Please sign in with an Admin account to manage <BrandName size="sm" />.
            </>
          )}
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

  const handleToggleSuspend = async (userId: string, nextVal: boolean, name: string) => {
    setBusyId(userId);
    try {
      await api.adminSetUserSuspended(userId, nextVal);
      announce(
        nextVal
          ? locale === 'ar'
            ? `تم تعليق حساب ${name}`
            : `Suspended ${name}`
          : locale === 'ar'
            ? `تم إعادة تفعيل حساب ${name}`
            : `Reactivated ${name}`,
        'polite',
      );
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

  const handleUpdateReportStatus = async (reportId: string, nextStatus: ReportStatus) => {
    setBusyId(reportId);
    try {
      await api.adminUpdateReport(reportId, {
        status: nextStatus,
        adminNotes: reportNotesDraft[reportId],
      });
      announce(
        locale === 'ar' ? 'تم تحديث حالة البلاغ بنجاح' : 'Report status updated',
        'polite',
      );
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const openSessionAudit = async (sessionId: string) => {
    setLoadingAudit(true);
    try {
      const data = await api.adminGetSessionAudit(sessionId);
      setAuditModal(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session audit');
    } finally {
      setLoadingAudit(false);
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

  const standingBadge = (standing: 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION') => {
    if (standing === 'EXCELLENT') {
      return {
        cls: 'bg-emerald-100 text-emerald-900',
        label: locale === 'ar' ? 'ممتاز' : 'Excellent',
      };
    }
    if (standing === 'GOOD') {
      return {
        cls: 'bg-indigo-100 text-indigo-950',
        label: locale === 'ar' ? 'جيد' : 'Good',
      };
    }
    return {
      cls: 'bg-red-100 text-red-900',
      label: locale === 'ar' ? 'يحتاج متابعة' : 'Needs Attention',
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
              ? 'ضبط جودة الجلسات، إدارة المعلمين والطلاب، ومراقبة الالتزام وتغطية اللغات.'
              : 'Quality assurance monitoring, teacher/student management, punctuality, and language coverage.'}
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
          className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5"
        >
          <button
            type="button"
            onClick={() => setActiveTab('quality')}
            className={`rounded-2xl border p-5 text-start shadow-sm transition hover:shadow-md ${
              overview.quality.openReportsCount > 0
                ? 'border-amber-400 bg-amber-50/70'
                : 'border-parchment-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span>{locale === 'ar' ? 'ضبط الجودة' : 'Quality QA'}</span>
              <ClipboardCheck aria-hidden="true" className="h-4 w-4 text-amber-700" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-950">
              {overview.quality.openReportsCount}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-amber-900">
              {locale === 'ar'
                ? `بلاغ مفتوح • ${overview.quality.flaggedSessionsCount} تنبيه • التزام ${overview.quality.avgOnTimeRate}%`
                : `open reports • ${overview.quality.flaggedSessionsCount} alerts • ${overview.quality.avgOnTimeRate}% on-time`}
            </p>
          </button>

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
              { id: 'quality', ar: 'ضبط الجودة', en: 'Quality QA' },
              { id: 'billing', ar: 'المالية والمستحقات', en: 'Billing & Payouts' },
              { id: 'support', ar: 'الدعم والتذاكر', en: 'Support Inbox' },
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
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'text-emerald-950 hover:bg-white/70'
              }`}
            >
              <span>{tab[locale]}</span>
              {tab.id === 'quality' && overview && overview.quality.openReportsCount > 0 && (
                <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {overview.quality.openReportsCount}
                </span>
              )}
              {tab.id === 'support' &&
                supportTickets.filter((tk) => tk.status !== 'RESOLVED').length > 0 && (
                  <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {supportTickets.filter((tk) => tk.status !== 'RESOLVED').length}
                  </span>
                )}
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
          {/* SUPPORT INBOX TAB */}
          {activeTab === 'support' && (
            <div className="rounded-3xl border border-parchment-300 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-emerald-950">
                    {locale === 'ar'
                      ? 'صندوق تذاكر خدمة العملاء والدعم'
                      : 'Customer Service Support Tickets'}
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-600">
                    {locale === 'ar'
                      ? 'استعرض رسائل الطلاب والمعلمين والزوار وردّ عليها مباشرة ليظهر الرد في صفحة الدعم.'
                      : 'Review messages from students, teachers, and visitors and send direct replies.'}
                  </p>
                </div>
                <span className="rounded-full bg-parchment-100 px-3 py-1 text-xs font-bold text-emerald-950">
                  {supportTickets.length} {locale === 'ar' ? 'تذكرة' : 'tickets'}
                </span>
              </div>

              {supportTickets.length === 0 ? (
                <p className="mt-5 rounded-2xl bg-parchment-50 p-6 text-center text-xs text-stone-500">
                  {locale === 'ar' ? 'لا توجد تذاكر دعم حالياً.' : 'No support tickets yet.'}
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {supportTickets.map((tk) => {
                    const catMeta = getSupportCategoryMeta(tk.category);
                    const statusMeta = getSupportStatusMeta(tk.status);
                    const draftVal = ticketReplyDraft[tk.id] ?? tk.adminReply ?? '';
                    const handleReply = async (nextStatus: SupportTicketStatus) => {
                      setBusyId(tk.id);
                      try {
                        await api.adminReplySupportTicket(tk.id, {
                          status: nextStatus,
                          adminReply: draftVal.trim(),
                        });
                        announce(
                          locale === 'ar' ? 'تم تحديث التذكرة وإرسال الرد' : 'Ticket updated',
                          'polite',
                        );
                        await loadOverview();
                      } finally {
                        setBusyId(null);
                      }
                    };
                    return (
                      <div
                        key={tk.id}
                        className="rounded-2xl border border-parchment-300 bg-parchment-50/60 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-bold text-stone-500">
                                #{tk.id.slice(-6).toUpperCase()}
                              </span>
                              <span className="text-sm font-extrabold text-emerald-950">
                                {tk.subject}
                              </span>
                              <span className="rounded-full border border-parchment-300 bg-white px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
                                {catMeta[locale]}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-stone-600">
                              {tk.name} ({tk.email}) • {tk.role} •{' '}
                              {new Date(tk.createdAt).toLocaleString(
                                locale === 'ar' ? 'ar-SA' : 'en-US',
                                { dateStyle: 'medium', timeStyle: 'short' },
                              )}
                            </p>
                          </div>
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold"
                            style={{ backgroundColor: statusMeta.bg, color: statusMeta.color }}
                          >
                            {statusMeta[locale]}
                          </span>
                        </div>

                        <p className="mt-2.5 rounded-xl bg-white p-3 text-xs leading-relaxed text-stone-800 border border-parchment-200">
                          {tk.message}
                        </p>

                        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                          <textarea
                            rows={2}
                            value={draftVal}
                            onChange={(e) =>
                              setTicketReplyDraft((prev) => ({
                                ...prev,
                                [tk.id]: e.target.value,
                              }))
                            }
                            placeholder={
                              locale === 'ar'
                                ? 'اكتب رد خدمة العملاء هنا...'
                                : 'Write customer service reply...'
                            }
                            className="flex-1 rounded-xl border border-parchment-300 bg-white p-2.5 text-xs text-emerald-950 focus:border-emerald-700"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === tk.id}
                              onClick={() => handleReply('IN_PROGRESS')}
                              className="min-h-[38px] rounded-xl border border-amber-400 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-950 hover:bg-amber-100 disabled:opacity-50"
                            >
                              {locale === 'ar' ? 'قيد المعالجة' : 'In Progress'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === tk.id}
                              onClick={() => handleReply('RESOLVED')}
                              className="min-h-[38px] rounded-xl bg-emerald-800 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
                            >
                              {locale === 'ar' ? 'إرسال الرد وإغلاق' : 'Reply & Resolve'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* BILLING & TEACHER PAYOUTS TAB */}
          {activeTab === 'billing' && overview.billing && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-emerald-800/20 bg-emerald-50/70 p-4">
                  <p className="text-[11px] font-bold text-emerald-900">
                    {locale === 'ar' ? 'إجمالي الإيرادات (مُيسّر — ر.س)' : 'Total Revenue (Moyasar SAR)'}
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-emerald-950">
                    {formatMoney(overview.billing.totalRevenueSarHalala, 'SAR', locale)}
                  </p>
                </div>
                <div className="rounded-2xl border border-parchment-300 bg-white p-4">
                  <p className="text-[11px] font-bold text-stone-600">
                    {locale === 'ar' ? 'العمليات المدفوعة' : 'Paid Transactions'}
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-emerald-950">
                    {overview.billing.paidTransactionsCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4">
                  <p className="text-[11px] font-bold text-amber-900">
                    {locale === 'ar' ? 'مستحقات معلمين بانتظار الصرف' : 'Pending Teacher Payouts'}
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-amber-950">
                    {formatMoney(overview.billing.pendingPayoutsHalala, 'SAR', locale)}
                  </p>
                </div>
                <div className="rounded-2xl border border-parchment-300 bg-white p-4">
                  <p className="text-[11px] font-bold text-stone-600">
                    {locale === 'ar' ? 'مستحقات تم صرفها' : 'Paid Teacher Payouts'}
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-emerald-800">
                    {formatMoney(overview.billing.paidPayoutsHalala, 'SAR', locale)}
                  </p>
                </div>
              </div>

              {/* Teacher Payouts Management */}
              <div className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-extrabold text-emerald-950">
                  {locale === 'ar' ? 'مستحقات المعلمين حسب الجلسات المكتملة' : 'Teacher Earnings & Payouts'}
                </h3>
                {overview.billing.teacherEarnings.length === 0 ? (
                  <p className="mt-3 text-xs text-stone-500">
                    {locale === 'ar' ? 'لا توجد مستحقات مسجلة بعد.' : 'No teacher earnings recorded yet.'}
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {overview.billing.teacherEarnings.map((e) => (
                      <div
                        key={e.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-parchment-200 bg-parchment-50/60 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-emerald-950">
                            {e.teacherName || e.teacherId} • {e.minutesEarned}{' '}
                            {locale === 'ar' ? 'دقيقة' : 'min'}
                          </p>
                          <p className="text-[11px] text-stone-600">
                            {e.studentName ? `${locale === 'ar' ? 'الطالب:' : 'Student:'} ${e.studentName} • ` : ''}
                            {new Date(e.createdAt).toLocaleDateString(
                              locale === 'ar' ? 'ar-SA' : 'en-US',
                              { dateStyle: 'medium' },
                            )}
                            {e.payoutRef ? ` • #${e.payoutRef}` : ''}
                          </p>
                          {e.payoutMethod ? (
                            <p className="mt-1 text-[11px] font-semibold text-emerald-900">
                              {locale === 'ar' ? 'طريقة التحويل: ' : 'Payout: '}
                              {locale === 'ar'
                                ? getPayoutMethodMeta(e.payoutMethod).titleAr
                                : getPayoutMethodMeta(e.payoutMethod).titleEn}
                              {e.payoutDetails?.provider ? ` (${e.payoutDetails.provider})` : ''}
                              {e.payoutDetails?.bankName ? ` • ${e.payoutDetails.bankName}` : ''}
                              {e.payoutDetails?.email ? ` • ${e.payoutDetails.email}` : ''}
                              {e.payoutDetails?.iban ? ` • ${e.payoutDetails.iban}` : ''}
                            </p>
                          ) : (
                            <p className="mt-1 text-[11px] font-semibold text-amber-800">
                              {locale === 'ar'
                                ? '⚠ لم يحدد المعلم طريقة استلام الأرباح بعد'
                                : '⚠ Teacher has not set a payout method yet'}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-extrabold text-emerald-950">
                            {formatMoney(e.amountHalala, 'SAR', locale)}
                          </span>
                          {e.status === 'PAID' ? (
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-900">
                              ✓ {locale === 'ar' ? 'تم الصرف' : 'Paid'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === e.id}
                              onClick={async () => {
                                setBusyId(e.id);
                                try {
                                  await api.adminMarkEarningPaid(e.id);
                                  announce(
                                    locale === 'ar'
                                      ? 'تم توثيق صرف المستحق للمعلم'
                                      : 'Teacher payout marked as paid',
                                    'polite',
                                  );
                                  await loadOverview();
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="min-h-[36px] rounded-xl bg-emerald-800 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
                            >
                              {locale === 'ar' ? 'تأكيد الصرف' : 'Mark Paid'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Student Payment Transactions */}
              <div className="rounded-2xl border border-parchment-300 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-extrabold text-emerald-950">
                  {locale === 'ar' ? 'آخر عمليات الدفع وشحن الباقات' : 'Recent Student Payments'}
                </h3>
                {overview.billing.recentTransactions.length === 0 ? (
                  <p className="mt-3 text-xs text-stone-500">
                    {locale === 'ar' ? 'لا توجد مدفوعات بعد.' : 'No payment transactions yet.'}
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {overview.billing.recentTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-parchment-200 bg-parchment-50/60 px-4 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-emerald-950">
                            {tx.userName || tx.userEmail} — {tx.minutesGranted}{' '}
                            {locale === 'ar' ? 'دقيقة' : 'min'} ({tx.gateway})
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {tx.planCode} •{' '}
                            {new Date(tx.createdAt).toLocaleString(
                              locale === 'ar' ? 'ar-SA' : 'en-US',
                              { dateStyle: 'medium', timeStyle: 'short' },
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-emerald-950">
                            {formatMoney(tx.amountMinor, tx.currency, locale)}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              tx.status === 'PAID'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* LEVEL-1 QUALITY ASSURANCE TAB */}
          {activeTab === 'quality' && (
            <div className="space-y-6">
              {/* Privacy & Level-1 Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-800/20 bg-emerald-50/80 p-4 text-xs text-emerald-950">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800" />
                  <div>
                    <p className="font-bold">
                      {locale === 'ar'
                        ? 'نظام مراقبة وضبط جودة الجلسات'
                        : 'Session Quality Assurance Monitoring'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-700">
                      {locale === 'ar'
                        ? 'يرصد النظام تلقائياً التأخر، الجلسات المنتهية قبل وقتها، التقييمات المنخفضة، والبلاغات الواردة مع إمكانية فحص سجل الملاحظات والدردشة النصية.'
                        : 'Automatically flags late joins, short sessions, low ratings, and participant reports with session audit.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 1: Participant Reports */}
              <section className="rounded-3xl border border-parchment-300 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Flag aria-hidden="true" className="h-5 w-5 text-amber-600" />
                    <h2 className="text-base font-bold text-emerald-950">
                      {locale === 'ar'
                        ? `البلاغات الواردة من الجلسات (${overview.quality.reports.length})`
                        : `Session Issue Reports (${overview.quality.reports.length})`}
                    </h2>
                  </div>

                  <div className="flex gap-1.5 rounded-xl bg-parchment-100 p-1">
                    {(
                      [
                        { id: 'ALL', ar: 'الكل', en: 'All' },
                        { id: 'OPEN', ar: 'مفتوحة', en: 'Open' },
                        { id: 'CLOSED', ar: 'مغلقة', en: 'Closed' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setReportFilter(f.id)}
                        className={`min-h-[34px] rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                          reportFilter === f.id
                            ? 'bg-emerald-800 text-white'
                            : 'text-stone-700 hover:bg-white'
                        }`}
                      >
                        {f[locale]}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredReports.length === 0 ? (
                  <p className="mt-4 rounded-2xl bg-parchment-50 py-8 text-center text-xs font-semibold text-stone-500">
                    {locale === 'ar'
                      ? 'لا توجد بلاغات في هذا القسم حالياً — ممتاز!'
                      : 'No reports in this filter right now.'}
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {filteredReports.map((r) => {
                      const stMeta = getReportStatusMeta(r.status, locale);
                      const surah = r.sessionSummary
                        ? getSurahMeta(r.sessionSummary.surahNumber)
                        : null;
                      return (
                        <div
                          key={r.id}
                          className="rounded-2xl border border-parchment-300 bg-parchment-50/50 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${stMeta.cls}`}
                                >
                                  {stMeta.label}
                                </span>
                                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-950">
                                  {getReportReasonLabel(r.reason, locale)}
                                </span>
                                <span className="text-xs font-bold text-emerald-950">
                                  {r.reporterRole === 'TEACHER'
                                    ? locale === 'ar'
                                      ? `من المعلم: ${r.reporterName}`
                                      : `From Teacher: ${r.reporterName}`
                                    : locale === 'ar'
                                      ? `من الطالب: ${r.reporterName}`
                                      : `From Student: ${r.reporterName}`}
                                </span>
                              </div>
                              {r.sessionSummary && (
                                <p className="mt-1 text-xs text-stone-600">
                                  {r.sessionSummary.studentName} ← {r.sessionSummary.teacherName}
                                  {surah
                                    ? ` • ${locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}`
                                    : ''}{' '}
                                  •{' '}
                                  {new Date(r.createdAt).toLocaleString(
                                    locale === 'ar' ? 'ar-SA' : 'en-US',
                                    { dateStyle: 'medium', timeStyle: 'short' },
                                  )}
                                </p>
                              )}
                              {r.details && (
                                <p className="mt-2 rounded-xl bg-white p-2.5 text-xs text-stone-800 border border-parchment-200">
                                  {r.details}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={loadingAudit}
                              onClick={() => openSessionAudit(r.sessionId)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-800 bg-white px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50"
                            >
                              <FileSearch aria-hidden="true" className="h-4 w-4" />
                              {locale === 'ar' ? 'فحص سجل الجلسة' : 'Audit Session'}
                            </button>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-parchment-200 pt-3">
                            <input
                              value={reportNotesDraft[r.id] ?? r.adminNotes ?? ''}
                              onChange={(e) =>
                                setReportNotesDraft((prev) => ({
                                  ...prev,
                                  [r.id]: e.target.value,
                                }))
                              }
                              placeholder={
                                locale === 'ar'
                                  ? 'ملاحظة المدير حول الإجراء المتخذ...'
                                  : 'Admin resolution note...'
                              }
                              className="min-h-[38px] flex-1 rounded-xl border border-parchment-300 bg-white px-3 py-1.5 text-xs text-emerald-950"
                            />
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => handleUpdateReportStatus(r.id, 'REVIEWING')}
                              className="min-h-[38px] rounded-xl border border-amber-400 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-950 hover:bg-amber-100"
                            >
                              {locale === 'ar' ? 'قيد المراجعة' : 'Reviewing'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => handleUpdateReportStatus(r.id, 'RESOLVED')}
                              className="min-h-[38px] rounded-xl bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900"
                            >
                              {locale === 'ar' ? 'تم الحل' : 'Resolve'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => handleUpdateReportStatus(r.id, 'DISMISSED')}
                              className="min-h-[38px] rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-100"
                            >
                              {locale === 'ar' ? 'إغلاق' : 'Dismiss'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Section 2: Automated QA Alerts */}
              <section className="rounded-3xl border border-parchment-300 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <AlertTriangle aria-hidden="true" className="h-5 w-5 text-amber-600" />
                  <h2 className="text-base font-bold text-emerald-950">
                    {locale === 'ar'
                      ? `تنبيهات الجودة التلقائية (${overview.quality.alerts.length})`
                      : `Automated Quality Alerts (${overview.quality.alerts.length})`}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-stone-600">
                  {locale === 'ar'
                    ? 'جلسات رصد فيها النظام قِصر المدة الفعلية، أو تأخر عن الموعد، أو تقييم منخفض، أو غياب الملاحظات.'
                    : 'Sessions automatically flagged for short duration, late join, low rating, or missing teacher feedback.'}
                </p>

                {overview.quality.alerts.length === 0 ? (
                  <p className="mt-4 rounded-2xl bg-emerald-50/70 py-6 text-center text-xs font-bold text-emerald-900">
                    {locale === 'ar'
                      ? 'لا توجد أي تنبيهات جودة حالياً — جميع الجلسات مطابقة للمعايير.'
                      : 'No quality alerts — all sessions look great.'}
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {overview.quality.alerts.map((al) => {
                      const surah = getSurahMeta(al.surahNumber);
                      return (
                        <div
                          key={al.sessionId}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                            al.severity === 'HIGH'
                              ? 'border-amber-300 bg-amber-50/40'
                              : 'border-parchment-200 bg-parchment-50/50'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-emerald-950">
                                {al.studentName} ← {al.teacherName}
                              </span>
                              {al.flags.map((flag) => {
                                const fm = getQualityAlertMeta(flag, locale);
                                return (
                                  <span
                                    key={flag}
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${fm.cls}`}
                                  >
                                    {fm.label}
                                  </span>
                                );
                              })}
                            </div>
                            <p className="text-[11px] text-stone-600">
                              {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} •{' '}
                              {locale === 'ar'
                                ? `المحجوز: ${al.bookedMinutes} د`
                                : `Booked: ${al.bookedMinutes}m`}
                              {al.actualMinutes !== null
                                ? locale === 'ar'
                                  ? ` • الفعلي: ${al.actualMinutes} د`
                                  : ` • Actual: ${al.actualMinutes}m`
                                : ''}
                              {al.lateMinutes !== null && al.lateMinutes > 0
                                ? locale === 'ar'
                                  ? ` • تأخر: ${al.lateMinutes} د`
                                  : ` • Late: ${al.lateMinutes}m`
                                : ''}
                              {' • '}
                              {locale === 'ar'
                                ? `${al.notesCount} ملاحظات`
                                : `${al.notesCount} notes`}
                              {al.rating !== null ? ` • ★ ${al.rating}/5` : ''}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={loadingAudit}
                            onClick={() => openSessionAudit(al.sessionId)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-800 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-50"
                          >
                            <FileSearch aria-hidden="true" className="h-3.5 w-3.5" />
                            {locale === 'ar' ? 'فحص السجل' : 'Audit'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Section 3: Teacher Quality Scorecards */}
              <section className="rounded-3xl border border-parchment-300 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <ClipboardCheck aria-hidden="true" className="h-5 w-5 text-emerald-800" />
                  <h2 className="text-base font-bold text-emerald-950">
                    {locale === 'ar' ? 'بطاقة مؤشرات جودة المعلمين' : 'Teacher Quality Scorecards'}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-stone-600">
                  {locale === 'ar'
                    ? 'مرتّبة من الأقل للأعلى لتسهيل متابعة المعلمين الذين يحتاجون دعماً أو مراجعة.'
                    : 'Sorted lowest-first so teachers needing follow-up appear at the top.'}
                </p>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {overview.quality.teacherScorecards.map((sc) => {
                    const st = standingBadge(sc.standing);
                    return (
                      <div
                        key={sc.teacherId}
                        className="rounded-2xl border border-parchment-300 bg-parchment-50/40 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/teachers/${sc.teacherId}`}
                              className="text-sm font-bold text-emerald-950 hover:underline"
                            >
                              {sc.name}
                            </Link>
                            <p className="text-[11px] text-stone-500">{sc.email}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${st.cls}`}
                            >
                              {st.label}
                            </span>
                            <span className="rounded-xl bg-emerald-950 px-2.5 py-1 text-xs font-extrabold text-gold-400">
                              {sc.qualityScore}/100
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-xl bg-white p-2 border border-parchment-200">
                            <p className="text-[10px] font-semibold text-stone-500">
                              {locale === 'ar' ? 'الالتزام بالوقت' : 'On-Time'}
                            </p>
                            <p className="mt-0.5 text-sm font-extrabold text-emerald-950">
                              {sc.onTimeRate}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-white p-2 border border-parchment-200">
                            <p className="text-[10px] font-semibold text-stone-500">
                              {locale === 'ar' ? 'إتمام المدة' : 'Duration'}
                            </p>
                            <p className="mt-0.5 text-sm font-extrabold text-emerald-950">
                              {sc.avgDurationRatio}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-white p-2 border border-parchment-200">
                            <p className="text-[10px] font-semibold text-stone-500">
                              {locale === 'ar' ? 'ملاحظات/جلسة' : 'Notes/Sess'}
                            </p>
                            <p className="mt-0.5 text-sm font-extrabold text-emerald-950">
                              {sc.avgNotesPerSession}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-stone-700">
                          <span>★ {sc.ratingAvg.toFixed(1)}</span>
                          <span>
                            {locale === 'ar'
                              ? `مكتملة: ${sc.completedSessions}/${sc.totalSessions}`
                              : `Completed: ${sc.completedSessions}/${sc.totalSessions}`}
                          </span>
                          <span>
                            {locale === 'ar'
                              ? `إلغاء/رفض: ${sc.cancelledOrDeclined}`
                              : `Cancel/Decline: ${sc.cancelledOrDeclined}`}
                          </span>
                          {sc.openReportsCount > 0 && (
                            <span className="font-bold text-red-700">
                              {locale === 'ar'
                                ? `بلاغات مفتوحة: ${sc.openReportsCount}`
                                : `Open Reports: ${sc.openReportsCount}`}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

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
                      {tc.ijazahCertData && (
                        <a
                          href={tc.ijazahCertData}
                          download={tc.ijazahCertName || `ijazah-${tc.name}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-800/30 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 hover:bg-emerald-100"
                        >
                          <FileSearch aria-hidden="true" className="h-3 w-3" />
                          {locale === 'ar' ? 'شهادة الإجازة المرفقة' : 'View Ijazah Cert'}
                        </a>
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

          {/* STUDENTS TAB — Focused on Activity/Churn, Attendance Commitment, Academic Progress & Safety */}
          {activeTab === 'students' && (
            <div className="space-y-4">
              {/* Student Insights Strip + Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-parchment-300 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-900">
                    {locale === 'ar'
                      ? `نشط: ${overview.studentInsights.activeStudents}`
                      : `Active: ${overview.studentInsights.activeStudents}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-950">
                    {locale === 'ar'
                      ? `معرض للتسرب: ${overview.studentInsights.atRiskStudents}`
                      : `At Risk: ${overview.studentInsights.atRiskStudents}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-200 px-3 py-1 font-bold text-stone-700">
                    {locale === 'ar'
                      ? `متوقف: ${overview.studentInsights.inactiveStudents}`
                      : `Inactive: ${overview.studentInsights.inactiveStudents}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 font-bold text-indigo-950">
                    {locale === 'ar'
                      ? `متوسط الحضور: ${overview.studentInsights.avgAttendanceRate}%`
                      : `Avg Attendance: ${overview.studentInsights.avgAttendanceRate}%`}
                  </span>
                  {overview.studentInsights.flaggedSafetyStudents > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 font-bold text-red-900">
                      <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
                      {locale === 'ar'
                        ? `تنبيهات أمان: ${overview.studentInsights.flaggedSafetyStudents}`
                        : `Safety Alerts: ${overview.studentInsights.flaggedSafetyStudents}`}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1 rounded-xl bg-parchment-100 p-1">
                  {(
                    [
                      { id: 'ALL', ar: 'الكل', en: 'All' },
                      { id: 'ACTIVE', ar: 'نشط', en: 'Active' },
                      { id: 'AT_RISK', ar: 'معرض للتسرب', en: 'At Risk' },
                      { id: 'INACTIVE', ar: 'متوقف', en: 'Inactive' },
                      { id: 'SAFETY', ar: 'تنبيهات أمان', en: 'Safety' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStudentFilter(f.id)}
                      className={`min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        studentFilter === f.id
                          ? 'bg-emerald-800 text-white'
                          : 'text-stone-700 hover:bg-white'
                      }`}
                    >
                      {f[locale]}
                    </button>
                  ))}
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <p className="rounded-2xl border border-parchment-300 bg-white py-10 text-center text-xs font-semibold text-stone-500">
                  {locale === 'ar' ? 'لا يوجد طلاب مطابقون للتصفية الحالية.' : 'No students match this filter.'}
                </p>
              ) : (
                filteredStudents.map((st) => {
                  const actMeta = getStudentActivityMeta(st.activityStatus, locale);
                  const topErrMeta = st.topErrorCategory
                    ? getNoteCategoryMeta(st.topErrorCategory)
                    : null;
                  const approxPages =
                    st.avgAyahsPerSession > 0
                      ? Number((st.avgAyahsPerSession / 15).toFixed(1))
                      : 0;

                  return (
                    <div
                      key={st.id}
                      className={`rounded-2xl border bg-white p-4 shadow-sm ${
                        st.isSuspended
                          ? 'border-red-300 bg-red-50/30'
                          : st.activityStatus === 'AT_RISK'
                            ? 'border-amber-300'
                            : 'border-parchment-300'
                      }`}
                    >
                      {/* Header Row: Name + Activity Badge + Actions */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-emerald-950">{st.name}</p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${actMeta.cls}`}
                            >
                              {actMeta.label}
                            </span>
                            {st.isSuspended && (
                              <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                {locale === 'ar' ? 'حساب معلّق' : 'Suspended'}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-stone-600">
                            {st.email} •{' '}
                            {st.spokenLanguages
                              .map((l) => getLanguageLabel(l, locale))
                              .join(locale === 'ar' ? '، ' : ', ')}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === st.id}
                            onClick={() => handleToggleSuspend(st.id, !st.isSuspended, st.name)}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                              st.isSuspended
                                ? 'bg-emerald-800 text-white hover:bg-emerald-900'
                                : 'border border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100'
                            }`}
                          >
                            <Ban aria-hidden="true" className="h-3.5 w-3.5" />
                            {st.isSuspended
                              ? locale === 'ar'
                                ? 'إعادة تفعيل'
                                : 'Reactivate'
                              : locale === 'ar'
                                ? 'تعليق الحساب'
                                : 'Suspend'}
                          </button>

                          <button
                            type="button"
                            disabled={busyId === st.id}
                            aria-label={locale === 'ar' ? `حذف ${st.name}` : `Delete ${st.name}`}
                            onClick={() => handleDeleteUser(st.id, st.name)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            {locale === 'ar' ? 'حذف' : 'Delete'}
                          </button>
                        </div>
                      </div>

                      {/* 3 Primary Indicators: Activity, Attendance Commitment, Academic Progress */}
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {/* 1. Activity & Churn */}
                        <div className="rounded-xl border border-parchment-200 bg-parchment-50/70 p-3">
                          <p className="text-[10px] font-bold text-stone-500">
                            {locale === 'ar' ? 'حالة النشاط والانتظام' : 'Activity & Cadence'}
                          </p>
                          <p className="mt-1 text-xs font-extrabold text-emerald-950">
                            {st.lastSessionAt
                              ? st.daysSinceLastSession === 0
                                ? locale === 'ar'
                                  ? 'آخر جلسة: اليوم'
                                  : 'Last session: Today'
                                : locale === 'ar'
                                  ? `آخر جلسة: قبل ${st.daysSinceLastSession} يوم`
                                  : `Last session: ${st.daysSinceLastSession}d ago`
                              : locale === 'ar'
                                ? 'لم يبدأ جلسات بعد'
                                : 'No sessions yet'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-stone-600">
                            {locale === 'ar'
                              ? `${st.weeklyAvgSessions} جلسة/أسبوع • ${st.uniqueTeachersCount} معلم`
                              : `${st.weeklyAvgSessions} sess/wk • ${st.uniqueTeachersCount} teachers`}
                          </p>
                        </div>

                        {/* 2. Attendance Commitment */}
                        <div className="rounded-xl border border-parchment-200 bg-parchment-50/70 p-3">
                          <p className="text-[10px] font-bold text-stone-500">
                            {locale === 'ar' ? 'معدل الالتزام بالحضور' : 'Attendance Rate'}
                          </p>
                          <p className="mt-1 text-xs font-extrabold text-emerald-950">
                            {st.attendanceRate}%{' '}
                            <span className="font-semibold text-stone-600">
                              ({st.completedSessions}{' '}
                              {locale === 'ar' ? 'مكتملة' : 'done'} / {st.cancelledSessions}{' '}
                              {locale === 'ar' ? 'ملغاة' : 'cancel'})
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-stone-600">
                            {st.lateCancellations > 0
                              ? locale === 'ar'
                                ? `⚠ إلغاء متأخر: ${st.lateCancellations}`
                                : `⚠ Late cancels: ${st.lateCancellations}`
                              : locale === 'ar'
                                ? 'لا توجد إلغاءات متأخرة'
                                : 'No late cancellations'}
                          </p>
                        </div>

                        {/* 3. Academic Progress */}
                        <div className="rounded-xl border border-parchment-200 bg-parchment-50/70 p-3">
                          <p className="text-[10px] font-bold text-stone-500">
                            {locale === 'ar' ? 'متوسط الإنجاز والتقدم' : 'Academic Progress'}
                          </p>
                          <p className="mt-1 text-xs font-extrabold text-emerald-950">
                            {st.avgAyahsPerSession > 0
                              ? locale === 'ar'
                                ? `~${st.avgAyahsPerSession} آية/جلسة (~${approxPages} وجه)`
                                : `~${st.avgAyahsPerSession} ayahs/sess (~${approxPages} pg)`
                              : locale === 'ar'
                                ? 'بانتظار إكمال أول جلسة'
                                : 'Awaiting first completed lesson'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-stone-600">
                            {topErrMeta
                              ? locale === 'ar'
                                ? `أكثر نقطة تركيز: ${topErrMeta.ar} (${st.errorBreakdown[st.topErrorCategory!]})`
                                : `Top focus area: ${topErrMeta.en} (${st.errorBreakdown[st.topErrorCategory!]})`
                              : locale === 'ar'
                                ? `${st.totalMinutesCompleted} دقيقة تلاوة إجمالاً`
                                : `${st.totalMinutesCompleted} total minutes`}
                          </p>
                        </div>
                      </div>

                      {/* Safety, Fairness & Churn Alerts (Shown only when relevant) */}
                      {(st.frequentTeacherSwitcher ||
                        st.suspiciousRater ||
                        st.teacherReportsCount > 0 ||
                        st.blockedByTeachersCount > 0 ||
                        st.avgRatingGiven !== null) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                          {st.avgRatingGiven !== null && (
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-bold ${
                                st.suspiciousRater
                                  ? 'bg-red-100 text-red-900'
                                  : 'bg-parchment-100 text-stone-700'
                              }`}
                            >
                              {st.suspiciousRater
                                ? locale === 'ar'
                                  ? `⚠ تقييمات منخفضة متكررة (متوسط ★${st.avgRatingGiven} من ${st.reviewsGivenCount})`
                                  : `⚠ Frequent low ratings (avg ★${st.avgRatingGiven})`
                                : locale === 'ar'
                                  ? `متوسط تقييماته للمعلمين: ★${st.avgRatingGiven} (${st.reviewsGivenCount})`
                                  : `Avg rating given: ★${st.avgRatingGiven} (${st.reviewsGivenCount})`}
                            </span>
                          )}
                          {st.frequentTeacherSwitcher && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-950">
                              {locale === 'ar'
                                ? `⚠ تغيير متكرر للمعلمين (${st.uniqueTeachersCount}) — يحتاج توجيهاً`
                                : `⚠ Frequent teacher switcher (${st.uniqueTeachersCount})`}
                            </span>
                          )}
                          {st.teacherReportsCount > 0 && (
                            <button
                              type="button"
                              aria-expanded={expandedStudentReportsId === st.id}
                              onClick={() =>
                                setExpandedStudentReportsId((curr) =>
                                  curr === st.id ? null : st.id,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-bold text-red-900 underline decoration-red-400 underline-offset-2 transition hover:bg-red-200"
                            >
                              {locale === 'ar'
                                ? `بلاغات من المعلمين: ${st.teacherReportsCount} (عرض التفاصيل)`
                                : `Teacher reports: ${st.teacherReportsCount} (View)`}
                            </button>
                          )}
                          {st.blockedByTeachersCount > 0 && (
                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-bold text-red-900">
                              {locale === 'ar'
                                ? `محظور لدى ${st.blockedByTeachersCount} معلم`
                                : `Blocked by ${st.blockedByTeachersCount} teacher(s)`}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Expandable Teacher Reports Details directly inside the Student card */}
                      {expandedStudentReportsId === st.id && st.teacherReports.length > 0 && (
                        <div className="mt-3 space-y-2 rounded-xl border border-red-200 bg-red-50/50 p-3 text-xs">
                          <p className="font-bold text-red-900">
                            {locale === 'ar'
                              ? 'تفاصيل بلاغات المعلمين (باستثناء الأعطال التقنية):'
                              : 'Teacher Reports Details (excluding technical issues):'}
                          </p>
                          {st.teacherReports.map((rep) => {
                            const repSt = getReportStatusMeta(rep.status, locale);
                            return (
                              <div
                                key={rep.id}
                                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-red-200/70 bg-white p-2.5"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-emerald-950">
                                      {rep.teacherName}
                                    </span>
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                                      {getReportReasonLabel(rep.reason, locale)}
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${repSt.cls}`}
                                    >
                                      {repSt.label}
                                    </span>
                                  </div>
                                  {rep.details && (
                                    <p className="text-[11px] text-stone-700">{rep.details}</p>
                                  )}
                                  <p className="text-[10px] text-stone-500">
                                    {new Date(rep.createdAt).toLocaleString(
                                      locale === 'ar' ? 'ar-SA' : 'en-US',
                                      { dateStyle: 'medium', timeStyle: 'short' },
                                    )}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={loadingAudit}
                                  onClick={() => openSessionAudit(rep.sessionId)}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-800 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-900 hover:bg-emerald-50"
                                >
                                  <FileSearch aria-hidden="true" className="h-3.5 w-3.5" />
                                  {locale === 'ar' ? 'فحص الجلسة' : 'Audit'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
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

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={loadingAudit}
                        onClick={() => openSessionAudit(s.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-800 bg-white px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50"
                      >
                        <FileSearch aria-hidden="true" className="h-4 w-4" />
                        {locale === 'ar' ? 'فحص السجل' : 'Audit'}
                      </button>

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

      {/* Level-1 QA: Session Text Audit Modal */}
      {auditModal && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuditModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-audit-dialog-title"
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-parchment-300 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-parchment-200 pb-4">
              <div>
                <h2 id="session-audit-dialog-title" className="text-lg font-bold text-emerald-950">
                  {locale === 'ar' ? 'فحص سجل الجلسة (ضبط الجودة)' : 'Session Quality Audit'}
                </h2>
                <p className="mt-0.5 text-xs text-stone-600">
                  {auditModal.session.student?.name} ← {auditModal.session.teacher?.name} •{' '}
                  {locale === 'ar'
                    ? `سورة ${getSurahMeta(auditModal.session.surahNumber).nameAr}`
                    : `Surah ${getSurahMeta(auditModal.session.surahNumber).nameEn}`}
                </p>
              </div>
              <button
                type="button"
                aria-label={locale === 'ar' ? 'إغلاق' : 'Close'}
                onClick={() => setAuditModal(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 hover:bg-parchment-100"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {/* Timing & Flags Summary */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-parchment-200 bg-parchment-50 p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-stone-600">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5 text-emerald-800" />
                  {locale === 'ar' ? 'المدة الفعلية / المحجوزة' : 'Actual / Booked'}
                </p>
                <p className="mt-1 text-sm font-extrabold text-emerald-950">
                  {auditModal.actualMinutes !== null
                    ? `${auditModal.actualMinutes} / ${auditModal.session.durationMinutes} ${t(locale, 'minutes')}`
                    : `— / ${auditModal.session.durationMinutes} ${t(locale, 'minutes')}`}
                </p>
              </div>

              <div className="rounded-xl border border-parchment-200 bg-parchment-50 p-3">
                <p className="text-[11px] font-semibold text-stone-600">
                  {locale === 'ar' ? 'الالتزام بالموعد' : 'Punctuality'}
                </p>
                <p className="mt-1 text-sm font-extrabold text-emerald-950">
                  {auditModal.lateMinutes === null
                    ? locale === 'ar'
                      ? 'جلسة فورية'
                      : 'Instant Call'
                    : auditModal.lateMinutes === 0
                      ? locale === 'ar'
                        ? 'في الوقت تماماً'
                        : 'On Time'
                      : locale === 'ar'
                        ? `تأخر ${auditModal.lateMinutes} د`
                        : `${auditModal.lateMinutes}m late`}
                </p>
              </div>

              <div className="rounded-xl border border-parchment-200 bg-parchment-50 p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-stone-600">
                  <Star aria-hidden="true" className="h-3.5 w-3.5 text-amber-500" />
                  {locale === 'ar' ? 'تقييم الطالب' : 'Student Rating'}
                </p>
                <p className="mt-1 text-sm font-extrabold text-emerald-950">
                  {auditModal.session.review
                    ? `★ ${auditModal.session.review.rating} / 5`
                    : locale === 'ar'
                      ? 'لا يوجد تقييم'
                      : 'No rating'}
                </p>
              </div>
            </div>

            {auditModal.flags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {auditModal.flags.map((f) => {
                  const fm = getQualityAlertMeta(f, locale);
                  return (
                    <span
                      key={f}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${fm.cls}`}
                    >
                      {fm.label}
                    </span>
                  );
                })}
              </div>
            )}

            {/* Teacher Summary & Review Comment */}
            {(auditModal.session.teacherSummary || auditModal.session.review?.comment) && (
              <div className="mt-4 space-y-2 rounded-2xl border border-emerald-800/15 bg-emerald-50/50 p-3.5 text-xs">
                {auditModal.session.teacherSummary && (
                  <p className="text-emerald-950">
                    <span className="font-bold">{t(locale, 'summary')}: </span>
                    {auditModal.session.teacherSummary}
                  </p>
                )}
                {auditModal.session.nextHomework && (
                  <p className="text-emerald-900">
                    <span className="font-bold">{t(locale, 'nextHomework')}: </span>
                    {auditModal.session.nextHomework}
                  </p>
                )}
                {auditModal.session.review?.comment && (
                  <p className="text-stone-800">
                    <span className="font-bold">
                      {locale === 'ar' ? 'تعليق الطالب: ' : 'Student Review: '}
                    </span>
                    {auditModal.session.review.comment}
                  </p>
                )}
              </div>
            )}

            {/* Ayah Notes Log */}
            <div className="mt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                <NotebookPen aria-hidden="true" className="h-4 w-4 text-emerald-800" />
                {locale === 'ar'
                  ? `ملاحظات المعلم على الآيات (${auditModal.session.notes?.length ?? 0})`
                  : `Teacher Ayah Notes (${auditModal.session.notes?.length ?? 0})`}
              </h3>
              {(auditModal.session.notes?.length ?? 0) === 0 ? (
                <p className="mt-2 rounded-xl bg-parchment-50 p-3 text-xs text-stone-500">
                  {locale === 'ar' ? 'لم تُدوّن ملاحظات في هذه الجلسة.' : 'No notes recorded.'}
                </p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {auditModal.session.notes?.map((n) => {
                    const meta = getNoteCategoryMeta(n.category);
                    return (
                      <div
                        key={n.id}
                        className="rounded-xl border border-parchment-200 bg-white px-3 py-2 text-xs"
                      >
                        <span
                          className="me-2 rounded px-1.5 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: meta.bg, color: meta.color }}
                        >
                          {meta[locale]} • {t(locale, 'ayah')} {n.ayahNumber}
                        </span>
                        <span className="text-stone-800">{n.text}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Persisted Chat Log */}
            <div className="mt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                <MessageSquare aria-hidden="true" className="h-4 w-4 text-emerald-800" />
                {locale === 'ar'
                  ? `سجل المحادثة النصية (${auditModal.chatMessages.length})`
                  : `Session Text Chat Log (${auditModal.chatMessages.length})`}
              </h3>
              {auditModal.chatMessages.length === 0 ? (
                <p className="mt-2 rounded-xl bg-parchment-50 p-3 text-xs text-stone-500">
                  {locale === 'ar'
                    ? 'لا توجد رسائل نصية مسجلة في هذه الجلسة.'
                    : 'No chat messages recorded in this session.'}
                </p>
              ) : (
                <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto rounded-xl bg-parchment-50 p-3">
                  {auditModal.chatMessages.map((m) => (
                    <div key={m.id} className="rounded-lg bg-white px-3 py-2 text-xs shadow-xs">
                      <span className="font-bold text-emerald-900">{m.senderName}: </span>
                      <span className="text-stone-800">{m.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p className="mt-4 text-[11px] text-stone-500">
              {locale === 'ar'
                ? 'يشمل فحص السجل: المواعيد، المدة الفعلية، ملاحظات الآيات، وسجل المحادثة النصية.'
                : 'Audit includes timing, actual duration, Ayah notes, and text chat log.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
