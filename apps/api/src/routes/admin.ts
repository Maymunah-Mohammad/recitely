import { Router } from 'express';
import {
  LANGUAGES_LIST,
  updateSessionReportSchema,
  type AdminOverviewDTO,
  type AdminQualityAlertDTO,
  type AdminSessionAuditDTO,
  type AdminStudentInsightsSummaryDTO,
  type AdminStudentItemDTO,
  type AdminTeacherQualityDTO,
  type Gender,
  type LanguageCode,
  type NoteCategory,
  type QualityAlertCode,
  type ReportReason,
  type ReportStatus,
  type SessionReportDTO,
  type SessionStatus,
  type StudentActivityStatus,
} from '@recitly/shared';
import { getBusyTeacherIds, prisma, serializeSession } from '../db';
import { requireAdmin, requireAuth } from '../auth';
import { emitSessionUpdated, emitTeacherStatusChanged } from '../realtime';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

function parseLangs(raw: string | null | undefined, fallback: LanguageCode[]): LanguageCode[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LanguageCode[]) : fallback;
  } catch {
    return fallback;
  }
}

function computeSessionMetrics(s: {
  type: string;
  status: string;
  scheduledAt: Date | null;
  startedAt: Date | null;
  endedAt: Date | null;
  teacherJoinedAt: Date | null;
  durationMinutes: number;
  teacherSummary: string | null;
  notes: Array<{ id: string }>;
  review: { rating: number } | null;
  reports?: Array<{ status: string }>;
}): {
  actualMinutes: number | null;
  lateMinutes: number | null;
  flags: QualityAlertCode[];
} {
  let actualMinutes: number | null = null;
  if (s.startedAt && s.endedAt) {
    const diff = Math.round((s.endedAt.getTime() - s.startedAt.getTime()) / 60_000);
    actualMinutes = Math.max(0, diff);
  }

  let lateMinutes: number | null = null;
  if (s.type === 'SCHEDULED' && s.scheduledAt) {
    const joinRef = s.teacherJoinedAt ?? s.startedAt;
    if (joinRef) {
      const diff = Math.round((joinRef.getTime() - s.scheduledAt.getTime()) / 60_000);
      lateMinutes = diff > 0 ? diff : 0;
    }
  }

  const flags: QualityAlertCode[] = [];
  const hasOpenReport = (s.reports ?? []).some(
    (r) => r.status === 'OPEN' || r.status === 'REVIEWING',
  );
  if (hasOpenReport) flags.push('OPEN_REPORT');

  if (s.review && s.review.rating <= 3) {
    flags.push('LOW_RATING');
  }

  if (
    s.status === 'COMPLETED' &&
    actualMinutes !== null &&
    s.durationMinutes >= 15 &&
    actualMinutes < Math.round(s.durationMinutes * 0.5)
  ) {
    flags.push('SHORT_SESSION');
  }

  if (lateMinutes !== null && lateMinutes >= 5) {
    flags.push('TEACHER_LATE');
  }

  if (s.status === 'COMPLETED' && s.notes.length === 0 && !s.teacherSummary?.trim()) {
    flags.push('NO_FEEDBACK');
  }

  if (s.status === 'DECLINED' || s.status === 'CANCELLED') {
    flags.push('DECLINED_OR_CANCELLED');
  }

  return { actualMinutes, lateMinutes, flags };
}

adminRouter.get('/overview', async (_req, res) => {
  const [teachersRaw, studentsRaw, sessionsRaw, allSessionsForQa, reportsRaw, busySet] =
    await Promise.all([
      prisma.user.findMany({
        where: { role: 'TEACHER' },
        include: { teacherProfile: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: { role: 'STUDENT' },
        include: {
          studentSessions: {
            include: {
              teacher: { select: { name: true } },
              notes: { select: { category: true } },
              reports: {
                select: {
                  id: true,
                  sessionId: true,
                  reporterRole: true,
                  reason: true,
                  details: true,
                  status: true,
                  createdAt: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          reviewsGiven: { select: { rating: true } },
          blockedByList: { select: { id: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.session.findMany({
        include: {
          student: { select: { id: true, name: true, gender: true, avatarUrl: true } },
          teacher: {
            select: {
              id: true,
              name: true,
              gender: true,
              avatarUrl: true,
              teacherProfile: true,
            },
          },
          notes: true,
          review: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 60,
      }),
      prisma.session.findMany({
        include: {
          student: { select: { id: true, name: true } },
          teacher: { select: { id: true, name: true } },
          notes: { select: { id: true } },
          review: { select: { rating: true } },
          reports: { select: { id: true, status: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 300,
      }),
      prisma.sessionReport.findMany({
        include: {
          reporter: { select: { id: true, name: true } },
          session: {
            include: {
              student: { select: { name: true } },
              teacher: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      getBusyTeacherIds(),
    ]);

  const teachers = teachersRaw.map((u) => {
    const p = u.teacherProfile;
    const spokenLanguages = parseLangs(p?.spokenLanguagesJson, []);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      gender: u.gender as Gender,
      country: p?.country ?? '—',
      hasIjazah: Boolean(p?.hasIjazah),
      ijazahCertName: p?.ijazahCertName ?? null,
      ijazahCertData: p?.ijazahCertData ?? null,
      isVerified: Boolean(p?.isVerified),
      isOnline: Boolean(p?.isOnline),
      isInActiveSession: busySet.has(u.id),
      isActivated: spokenLanguages.length > 0,
      spokenLanguages,
      ratingAvg: Number((p?.ratingAvg ?? 5).toFixed(2)),
      reviewCount: p?.reviewCount ?? 0,
      totalSessions: p?.totalSessions ?? 0,
      createdAt: u.createdAt.toISOString(),
    };
  });

  const nowMs = Date.now();
  const students: AdminStudentItemDTO[] = studentsRaw.map((u) => {
    const sList = u.studentSessions;
    const completed = sList.filter((s) => s.status === 'COMPLETED');
    const cancelledByStudent = sList.filter(
      (s) => s.status === 'CANCELLED' && (!s.cancelledById || s.cancelledById === u.id),
    );
    const lateCancellations = cancelledByStudent.filter((s) => {
      if (!s.scheduledAt) return false;
      const cancelTime = (s.cancelledAt ?? s.endedAt ?? s.updatedAt).getTime();
      const diffHours = (s.scheduledAt.getTime() - cancelTime) / 3_600_000;
      return diffHours <= 2; // cancelled within 2 hours of scheduled time (or after)
    }).length;

    const totalAccounted = completed.length + cancelledByStudent.length;
    const attendanceRate =
      totalAccounted > 0 ? Math.round((completed.length / totalAccounted) * 100) : 100;

    // Academic Progress: avg ayahs per completed session & recurring error categories
    const ayahsCounts = completed.map((s) => {
      if (s.ayahTo && s.ayahTo >= s.ayahFrom) {
        return s.ayahTo - s.ayahFrom + 1;
      }
      return 7; // sensible baseline when ayahTo wasn't specified
    });
    const avgAyahsPerSession =
      ayahsCounts.length > 0
        ? Math.round(ayahsCounts.reduce((a, b) => a + b, 0) / ayahsCounts.length)
        : 0;
    const totalMinutesCompleted = completed.reduce((acc, s) => acc + s.durationMinutes, 0);

    const errorBreakdown: Record<NoteCategory, number> = {
      HIFZ: 0,
      TAJWEED: 0,
      TASHKEEL: 0,
      GENERAL: 0,
    };
    for (const s of sList) {
      for (const n of s.notes) {
        const cat = n.category as NoteCategory;
        if (cat in errorBreakdown) errorBreakdown[cat] += 1;
      }
    }
    const sortedCats = (Object.entries(errorBreakdown) as Array<[NoteCategory, number]>).sort(
      (a, b) => b[1] - a[1],
    );
    const topErrorCategory = sortedCats[0] && sortedCats[0][1] > 0 ? sortedCats[0][0] : null;

    // Weekly cadence over last 4 weeks
    const weeksSinceJoin = Math.max(
      1,
      Math.min(4, (nowMs - u.createdAt.getTime()) / (7 * 86_400_000)),
    );
    const recentCompleted = completed.filter(
      (s) => nowMs - s.createdAt.getTime() <= 28 * 86_400_000,
    ).length;
    const weeklyAvgSessions = Number((recentCompleted / weeksSinceJoin).toFixed(1));

    // Activity & Churn status
    const hasUpcoming = sList.some(
      (s) => s.status === 'SCHEDULED' || s.status === 'ACTIVE' || s.status === 'RINGING',
    );
    const latestSession = sList[0] ?? null;
    const lastSessionDate = latestSession
      ? latestSession.endedAt ?? latestSession.startedAt ?? latestSession.createdAt
      : null;
    const daysSinceLastSession = lastSessionDate
      ? Math.max(0, Math.floor((nowMs - lastSessionDate.getTime()) / 86_400_000))
      : null;
    const daysSinceJoined = Math.max(0, Math.floor((nowMs - u.createdAt.getTime()) / 86_400_000));

    let activityStatus: StudentActivityStatus = 'INACTIVE';
    if (hasUpcoming || (daysSinceLastSession !== null && daysSinceLastSession < 10)) {
      activityStatus = 'ACTIVE';
    } else if (daysSinceLastSession !== null && daysSinceLastSession <= 21) {
      activityStatus = 'AT_RISK';
    } else if (sList.length === 0 && daysSinceJoined <= 7) {
      activityStatus = 'NEW';
    } else {
      activityStatus = 'INACTIVE';
    }

    // Teacher switching frequency (last 14 days)
    const uniqueTeachersAll = new Set(sList.map((s) => s.teacherId)).size;
    const recentTeachers14d = new Set(
      sList
        .filter((s) => nowMs - s.createdAt.getTime() <= 14 * 86_400_000)
        .map((s) => s.teacherId),
    ).size;
    const frequentTeacherSwitcher = recentTeachers14d >= 4;

    // Rating behavior & Safety
    const reviewsGiven = u.reviewsGiven;
    const reviewsGivenCount = reviewsGiven.length;
    const avgRatingGiven =
      reviewsGivenCount > 0
        ? Number(
            (reviewsGiven.reduce((acc, r) => acc + r.rating, 0) / reviewsGivenCount).toFixed(1),
          )
        : null;
    const lowRatingsGivenCount = reviewsGiven.filter((r) => r.rating <= 2).length;
    const suspiciousRater =
      lowRatingsGivenCount >= 2 && avgRatingGiven !== null && avgRatingGiven <= 2.5;

    // Exclude purely technical audio/network issues from student safety alerts
    const teacherReports = sList.flatMap((s) =>
      s.reports
        .filter((r) => r.reporterRole === 'TEACHER' && r.reason !== 'AUDIO_TECH_ISSUE')
        .map((r) => ({
          id: r.id,
          sessionId: r.sessionId,
          teacherName: s.teacher.name,
          reason: r.reason as ReportReason,
          details: r.details,
          status: r.status as ReportStatus,
          createdAt: r.createdAt.toISOString(),
        })),
    );
    const teacherReportsCount = teacherReports.length;
    const blockedByTeachersCount = u.blockedByList.length;

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      gender: u.gender as Gender,
      spokenLanguages: parseLangs(u.spokenLanguagesJson, ['ar']),
      sessionsCount: sList.length,
      isSuspended: Boolean(u.isSuspended),
      activityStatus,
      lastSessionAt: lastSessionDate ? lastSessionDate.toISOString() : null,
      daysSinceLastSession,
      uniqueTeachersCount: uniqueTeachersAll,
      frequentTeacherSwitcher,
      completedSessions: completed.length,
      totalMinutesCompleted,
      avgAyahsPerSession,
      weeklyAvgSessions,
      topErrorCategory,
      errorBreakdown,
      attendanceRate,
      cancelledSessions: cancelledByStudent.length,
      lateCancellations,
      reviewsGivenCount,
      avgRatingGiven,
      lowRatingsGivenCount,
      suspiciousRater,
      teacherReportsCount,
      teacherReports,
      blockedByTeachersCount,
      createdAt: u.createdAt.toISOString(),
    };
  });

  const studentInsights: AdminStudentInsightsSummaryDTO = {
    activeStudents: students.filter((s) => s.activityStatus === 'ACTIVE').length,
    atRiskStudents: students.filter((s) => s.activityStatus === 'AT_RISK').length,
    inactiveStudents: students.filter((s) => s.activityStatus === 'INACTIVE').length,
    newStudents: students.filter((s) => s.activityStatus === 'NEW').length,
    avgAttendanceRate:
      students.length > 0
        ? Math.round(students.reduce((acc, s) => acc + s.attendanceRate, 0) / students.length)
        : 100,
    flaggedSafetyStudents: students.filter(
      (s) =>
        s.teacherReportsCount > 0 ||
        s.blockedByTeachersCount > 0 ||
        s.suspiciousRater ||
        s.lateCancellations >= 2 ||
        s.isSuspended,
    ).length,
  };

  const languageCoverage = LANGUAGES_LIST.map((lang) => ({
    code: lang.code,
    teacherCount: teachers.filter((t) => t.spokenLanguages.includes(lang.code)).length,
    studentCount: students.filter((s) => s.spokenLanguages.includes(lang.code)).length,
  }));

  const [totalSessionsCount, activeSessionsCount, scheduledSessionsCount, completedSessionsCount] =
    await Promise.all([
      prisma.session.count(),
      prisma.session.count({ where: { status: { in: ['ACTIVE', 'RINGING'] } } }),
      prisma.session.count({ where: { status: 'SCHEDULED' } }),
      prisma.session.count({ where: { status: 'COMPLETED' } }),
    ]);

  // Level-1 Quality Assurance Reports
  const reports: SessionReportDTO[] = reportsRaw.map((r) => ({
    id: r.id,
    sessionId: r.sessionId,
    reporterId: r.reporterId,
    reporterName: r.reporter.name,
    reporterRole: r.reporterRole as 'STUDENT' | 'TEACHER',
    reason: r.reason as ReportReason,
    details: r.details,
    status: r.status as ReportStatus,
    adminNotes: r.adminNotes ?? null,
    resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
    sessionSummary: {
      surahNumber: r.session.surahNumber,
      studentName: r.session.student.name,
      teacherName: r.session.teacher.name,
      scheduledAt: r.session.scheduledAt ? r.session.scheduledAt.toISOString() : null,
      status: r.session.status as SessionStatus,
    },
  }));

  // Automated Quality Alerts across recent sessions
  const alerts: AdminQualityAlertDTO[] = [];
  for (const s of allSessionsForQa) {
    const { actualMinutes, lateMinutes, flags } = computeSessionMetrics(s);
    if (flags.length === 0) continue;

    const severity: 'HIGH' | 'MEDIUM' =
      flags.includes('OPEN_REPORT') ||
      flags.includes('LOW_RATING') ||
      flags.includes('SHORT_SESSION') ||
      flags.includes('TEACHER_LATE')
        ? 'HIGH'
        : 'MEDIUM';

    alerts.push({
      sessionId: s.id,
      studentName: s.student.name,
      teacherId: s.teacher.id,
      teacherName: s.teacher.name,
      surahNumber: s.surahNumber,
      status: s.status as SessionStatus,
      bookedMinutes: s.durationMinutes,
      actualMinutes,
      lateMinutes,
      notesCount: s.notes.length,
      rating: s.review?.rating ?? null,
      flags,
      severity,
      createdAt: s.createdAt.toISOString(),
    });
  }

  alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'HIGH' ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });

  // Per-Teacher Quality Scorecards
  const teacherScorecards: AdminTeacherQualityDTO[] = teachers.map((tc) => {
    const tSessions = allSessionsForQa.filter((s) => s.teacherId === tc.id);
    const completed = tSessions.filter((s) => s.status === 'COMPLETED');
    const cancelledOrDeclined = tSessions.filter(
      (s) => s.status === 'DECLINED' || s.status === 'CANCELLED',
    ).length;

    const scheduledMeasured = tSessions.filter(
      (s) => s.type === 'SCHEDULED' && s.scheduledAt && (s.teacherJoinedAt || s.startedAt),
    );
    const onTimeCount = scheduledMeasured.filter((s) => {
      const { lateMinutes } = computeSessionMetrics(s);
      return (lateMinutes ?? 0) < 5;
    }).length;
    const onTimeRate =
      scheduledMeasured.length > 0
        ? Math.round((onTimeCount / scheduledMeasured.length) * 100)
        : 100;

    const durationRatios = completed
      .map((s) => {
        const { actualMinutes } = computeSessionMetrics(s);
        if (actualMinutes === null || s.durationMinutes <= 0) return null;
        return Math.min(120, Math.round((actualMinutes / s.durationMinutes) * 100));
      })
      .filter((v): v is number => v !== null);
    const avgDurationRatio =
      durationRatios.length > 0
        ? Math.round(durationRatios.reduce((acc, v) => acc + v, 0) / durationRatios.length)
        : 100;

    const totalNotes = completed.reduce((acc, s) => acc + s.notes.length, 0);
    const avgNotesPerSession =
      completed.length > 0 ? Number((totalNotes / completed.length).toFixed(1)) : 0;

    const lowRatingsCount = tSessions.filter((s) => s.review && s.review.rating <= 3).length;
    const openReportsCount = reports.filter(
      (r) =>
        (r.status === 'OPEN' || r.status === 'REVIEWING') &&
        tSessions.some((s) => s.id === r.sessionId),
    ).length;

    // Composite Quality Score (0..100)
    let score = 100;
    score -= openReportsCount * 15;
    score -= lowRatingsCount * 10;
    score -= Math.min(20, cancelledOrDeclined * 5);
    if (onTimeRate < 90) score -= Math.round((90 - onTimeRate) * 0.4);
    if (avgDurationRatio < 80) score -= Math.round((80 - avgDurationRatio) * 0.3);
    if (tc.ratingAvg < 4.5 && tc.reviewCount > 0) {
      score -= Math.round((4.5 - tc.ratingAvg) * 12);
    }
    const qualityScore = Math.max(0, Math.min(100, score));
    const standing: 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION' =
      qualityScore >= 85 && openReportsCount === 0
        ? 'EXCELLENT'
        : qualityScore >= 65
          ? 'GOOD'
          : 'NEEDS_ATTENTION';

    return {
      teacherId: tc.id,
      name: tc.name,
      email: tc.email,
      totalSessions: tSessions.length,
      completedSessions: completed.length,
      cancelledOrDeclined,
      onTimeRate,
      avgDurationRatio,
      avgNotesPerSession,
      lowRatingsCount,
      openReportsCount,
      ratingAvg: tc.ratingAvg,
      qualityScore,
      standing,
    };
  });

  teacherScorecards.sort((a, b) => a.qualityScore - b.qualityScore);

  const openReportsCount = reports.filter(
    (r) => r.status === 'OPEN' || r.status === 'REVIEWING',
  ).length;
  const lowRatingCount = allSessionsForQa.filter((s) => s.review && s.review.rating <= 3).length;
  const avgOnTimeRate =
    teacherScorecards.length > 0
      ? Math.round(
          teacherScorecards.reduce((acc, t) => acc + t.onTimeRate, 0) / teacherScorecards.length,
        )
      : 100;

  const [recentTransactionsRaw, teacherEarningsRaw] = await Promise.all([
    prisma.paymentTransaction.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.teacherEarning.findMany({
      include: {
        teacher: {
          select: {
            name: true,
            teacherProfile: {
              select: {
                payoutMethod: true,
                payoutDetailsJson: true,
              },
            },
          },
        },
        session: {
          select: {
            surahNumber: true,
            student: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
  ]);

  let totalRevenueSarHalala = 0;
  let totalRevenueUsdCents = 0;
  let paidTransactionsCount = 0;
  for (const tx of recentTransactionsRaw) {
    if (tx.status === 'PAID') {
      paidTransactionsCount += 1;
      if (tx.currency === 'USD') totalRevenueUsdCents += tx.amountMinor;
      else totalRevenueSarHalala += tx.amountMinor;
    }
  }

  let pendingPayoutsHalala = 0;
  let paidPayoutsHalala = 0;
  for (const e of teacherEarningsRaw) {
    if (e.status === 'PAID') paidPayoutsHalala += e.amountHalala;
    else pendingPayoutsHalala += e.amountHalala;
  }

  const overview: AdminOverviewDTO = {
    stats: {
      totalTeachers: teachers.length,
      onlineTeachers: teachers.filter((t) => t.isOnline).length,
      busyTeachers: teachers.filter((t) => t.isInActiveSession).length,
      verifiedTeachers: teachers.filter((t) => t.isVerified).length,
      totalStudents: students.length,
      totalSessions: totalSessionsCount,
      activeSessions: activeSessionsCount,
      scheduledSessions: scheduledSessionsCount,
      completedSessions: completedSessionsCount,
    },
    languageCoverage,
    teachers,
    students,
    studentInsights,
    recentSessions: sessionsRaw.map(serializeSession),
    quality: {
      openReportsCount,
      flaggedSessionsCount: alerts.length,
      lowRatingCount,
      avgOnTimeRate,
      reports,
      alerts: alerts.slice(0, 40),
      teacherScorecards,
    },
    billing: {
      totalRevenueSarHalala,
      totalRevenueUsdCents,
      paidTransactionsCount,
      pendingPayoutsHalala,
      paidPayoutsHalala,
      recentTransactions: recentTransactionsRaw.map((tx) => ({
        id: tx.id,
        gateway: (tx.gateway === 'MOYASAR' ? 'MOYASAR' : 'SANDBOX') as 'MOYASAR' | 'SANDBOX',
        planCode: tx.planCode,
        planType: tx.planType === 'TOPUP' ? ('TOPUP' as const) : ('SUBSCRIPTION' as const),
        minutesGranted: tx.minutesGranted,
        amountMinor: tx.amountMinor,
        currency: tx.currency === 'USD' ? ('USD' as const) : ('SAR' as const),
        status:
          tx.status === 'PAID' || tx.status === 'FAILED' || tx.status === 'REFUNDED'
            ? (tx.status as 'PAID' | 'FAILED' | 'REFUNDED')
            : ('PENDING' as const),
        externalId: tx.externalId,
        checkoutUrl: tx.checkoutUrl,
        paidAt: tx.paidAt ? tx.paidAt.toISOString() : null,
        createdAt: tx.createdAt.toISOString(),
        userName: tx.user?.name,
        userEmail: tx.user?.email,
      })),
      teacherEarnings: teacherEarningsRaw.map((e) => {
        const pm = e.teacher?.teacherProfile?.payoutMethod;
        const payoutMethod =
          pm === 'SAUDI_SARIE' || pm === 'PAYPAL' || pm === 'WISE_PAYONEER' ? pm : null;
        let payoutDetails = null;
        if (e.teacher?.teacherProfile?.payoutDetailsJson) {
          try {
            payoutDetails = JSON.parse(e.teacher.teacherProfile.payoutDetailsJson);
          } catch {
            payoutDetails = null;
          }
        }
        return {
          id: e.id,
          teacherId: e.teacherId,
          teacherName: e.teacher?.name,
          sessionId: e.sessionId,
          surahNumber: e.session?.surahNumber,
          studentName: e.session?.student?.name,
          minutesEarned: e.minutesEarned,
          amountHalala: e.amountHalala,
          currency: 'SAR' as const,
          status: e.status === 'PAID' ? ('PAID' as const) : ('PENDING' as const),
          paidAt: e.paidAt ? e.paidAt.toISOString() : null,
          payoutRef: e.payoutRef,
          payoutMethod,
          payoutDetails,
          createdAt: e.createdAt.toISOString(),
        };
      }),
    },
  };

  return res.json(overview);
});

// Level-1 QA: Update report status & admin notes
adminRouter.patch('/reports/:reportId', async (req, res) => {
  const parsed = updateSessionReportSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'بيانات تحديث البلاغ غير صالحة' });
  }

  const existing = await prisma.sessionReport.findUnique({
    where: { id: req.params.reportId },
  });
  if (!existing) {
    return res.status(404).json({ error: 'Report not found' });
  }

  const isClosed = parsed.data.status === 'RESOLVED' || parsed.data.status === 'DISMISSED';
  const updated = await prisma.sessionReport.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status,
      ...(parsed.data.adminNotes !== undefined
        ? { adminNotes: parsed.data.adminNotes.trim() || null }
        : {}),
      resolvedAt: isClosed ? new Date() : null,
    },
    include: {
      reporter: { select: { id: true, name: true } },
      session: {
        include: {
          student: { select: { name: true } },
          teacher: { select: { name: true } },
        },
      },
    },
  });

  const dto: SessionReportDTO = {
    id: updated.id,
    sessionId: updated.sessionId,
    reporterId: updated.reporterId,
    reporterName: updated.reporter.name,
    reporterRole: updated.reporterRole as 'STUDENT' | 'TEACHER',
    reason: updated.reason as ReportReason,
    details: updated.details,
    status: updated.status as ReportStatus,
    adminNotes: updated.adminNotes ?? null,
    resolvedAt: updated.resolvedAt ? updated.resolvedAt.toISOString() : null,
    createdAt: updated.createdAt.toISOString(),
    sessionSummary: {
      surahNumber: updated.session.surahNumber,
      studentName: updated.session.student.name,
      teacherName: updated.session.teacher.name,
      scheduledAt: updated.session.scheduledAt ? updated.session.scheduledAt.toISOString() : null,
      status: updated.session.status as SessionStatus,
    },
  };

  return res.json({ report: dto });
});

// Level-1 QA: Full text audit of a session (notes, chat messages, timing, reports — NO audio/video)
adminRouter.get('/sessions/:id/audit', async (req, res) => {
  const session = await prisma.session.findUnique({
    where: { id: req.params.id },
    include: {
      student: { select: { id: true, name: true, gender: true, avatarUrl: true } },
      teacher: {
        select: {
          id: true,
          name: true,
          gender: true,
          avatarUrl: true,
          teacherProfile: true,
        },
      },
      notes: { orderBy: { createdAt: 'asc' } },
      chatMessages: { orderBy: { createdAt: 'asc' } },
      reports: {
        include: { reporter: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      review: true,
    },
  });

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  const { actualMinutes, lateMinutes, flags } = computeSessionMetrics(session);

  const audit: AdminSessionAuditDTO = {
    session: serializeSession(session),
    teacherJoinedAt: session.teacherJoinedAt ? session.teacherJoinedAt.toISOString() : null,
    studentJoinedAt: session.studentJoinedAt ? session.studentJoinedAt.toISOString() : null,
    actualMinutes,
    lateMinutes,
    flags,
    chatMessages: session.chatMessages.map((m) => ({
      id: m.id,
      sessionId: m.sessionId,
      senderId: m.senderId,
      senderName: m.senderName,
      text: m.text,
      createdAt: m.createdAt.toISOString(),
    })),
    reports: session.reports.map((r) => ({
      id: r.id,
      sessionId: r.sessionId,
      reporterId: r.reporterId,
      reporterName: r.reporter.name,
      reporterRole: r.reporterRole as 'STUDENT' | 'TEACHER',
      reason: r.reason as ReportReason,
      details: r.details,
      status: r.status as ReportStatus,
      adminNotes: r.adminNotes ?? null,
      resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  return res.json(audit);
});

adminRouter.patch('/teachers/:id/verify', async (req, res) => {
  const isVerified = Boolean(req.body?.isVerified);
  const updated = await prisma.teacherProfile.update({
    where: { userId: req.params.id },
    data: { isVerified },
  });
  return res.json({ isVerified: updated.isVerified });
});

adminRouter.patch('/teachers/:id/online', async (req, res) => {
  const isOnline = Boolean(req.body?.isOnline);
  const updated = await prisma.teacherProfile.update({
    where: { userId: req.params.id },
    data: { isOnline },
  });
  const busySet = await getBusyTeacherIds([req.params.id]);
  emitTeacherStatusChanged(req.params.id, updated.isOnline, busySet.has(req.params.id));
  return res.json({ isOnline: updated.isOnline });
});

adminRouter.post('/sessions/:id/cancel', async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    return res.status(404).json({ error: 'Session not found' });
  }
  const updated = await prisma.session.update({
    where: { id: req.params.id },
    data: { status: 'CANCELLED', endedAt: new Date() },
    include: {
      student: { select: { id: true, name: true, gender: true, avatarUrl: true } },
      teacher: {
        select: {
          id: true,
          name: true,
          gender: true,
          avatarUrl: true,
          teacherProfile: true,
        },
      },
      notes: true,
      review: true,
    },
  });
  const dto = serializeSession(updated);
  emitSessionUpdated(dto);
  const [profile, busySet] = await Promise.all([
    prisma.teacherProfile.findUnique({ where: { userId: updated.teacherId } }),
    getBusyTeacherIds([updated.teacherId]),
  ]);
  if (profile) {
    emitTeacherStatusChanged(updated.teacherId, profile.isOnline, busySet.has(updated.teacherId));
  }
  return res.json({ session: dto });
});

adminRouter.patch('/users/:id/suspend', async (req, res) => {
  if (req.params.id === req.auth!.userId) {
    return res.status(400).json({ error: 'لا يمكنك تعليق حساب المدير الحالي' });
  }
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (target.role === 'ADMIN') {
    return res.status(403).json({ error: 'لا يمكن تعليق حساب مدير آخر' });
  }
  const isSuspended = Boolean(req.body?.isSuspended);
  const updated = await prisma.user.update({
    where: { id: req.params.id },
    data: { isSuspended },
  });
  return res.json({ isSuspended: updated.isSuspended });
});

adminRouter.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.auth!.userId) {
    return res.status(400).json({ error: 'لا يمكنك حذف حساب المدير الحالي' });
  }
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (target.role === 'ADMIN') {
    return res.status(403).json({ error: 'لا يمكن حذف حساب مدير آخر' });
  }
  await prisma.user.delete({ where: { id: req.params.id } });
  return res.json({ deleted: true });
});

// Admin: Mark a teacher earning entry as PAID (Bank Transfer / STC Bank payout settled)
adminRouter.patch('/earnings/:earningId/mark-paid', async (req, res) => {
  const existing = await prisma.teacherEarning.findUnique({
    where: { id: req.params.earningId },
  });
  if (!existing) return res.status(404).json({ error: 'Earning record not found' });

  const payoutRef = typeof req.body?.payoutRef === 'string' ? req.body.payoutRef.trim() : '';
  await prisma.teacherEarning.update({
    where: { id: existing.id },
    data: {
      status: 'PAID',
      paidAt: new Date(),
      payoutRef: payoutRef || `PAY-${Date.now().toString().slice(-6)}`,
    },
  });
  return res.json({ ok: true });
});

// Admin: Grant complimentary minutes to a student (support / refund / promo)
adminRouter.post('/users/:userId/grant-minutes', async (req, res) => {
  const minutes = Math.floor(Number(req.body?.minutes || 0));
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 2000) {
    return res.status(400).json({ error: 'عدد الدقائق يجب أن يكون بين 1 و 2000' });
  }
  const note =
    typeof req.body?.note === 'string' && req.body.note.trim()
      ? req.body.note.trim()
      : 'منحة دقائق من الإدارة';

  const target = await prisma.user.findUnique({ where: { id: req.params.userId } });
  if (!target) return res.status(404).json({ error: 'User not found' });

  const nextBalance = target.minuteBalance + minutes;
  await prisma.$transaction([
    prisma.user.update({
      where: { id: target.id },
      data: { minuteBalance: nextBalance },
    }),
    prisma.minuteLedgerEntry.create({
      data: {
        userId: target.id,
        deltaMinutes: minutes,
        balanceAfter: nextBalance,
        reason: 'ADMIN_GRANT',
        note,
      },
    }),
  ]);

  return res.json({ minuteBalance: nextBalance });
});
