import { Router } from 'express';
import jwt from 'jsonwebtoken';
import {
  buildGoalStepsFromCodes,
  completeSessionSchema,
  createNoteSchema,
  createReviewSchema,
  createSessionReportSchema,
  createSessionSchema,
  formatBookingNotice,
  FREE_TRIAL_DURATION_MINUTES,
  getBookingNoticeMinutes,
  getLanguageLabel,
  getSessionAccessState,
  hasCommonLanguage,
  MAX_FREE_TRIALS_PER_STUDENT,
  parseGoalStepsFromText,
  shouldHideMushafForSteps,
  updateNoteSchema,
  updateSessionGoalsSchema,
  type BookingNoticeUnit,
  type LanguageCode,
  type SessionTajweedEntryDTO,
  type StudentTajweedMapDTO,
  type TajweedRuleCode,
  type TajweedTopRuleDTO,
  type TajweedWeeklyPointDTO,
} from '@recitly/shared';
import { getBusyTeacherIds, prisma, serializeNote, serializeSession } from '../db';
import { requireAuth } from '../auth';
import {
  emitIncomingCall,
  emitMushafSync,
  emitSessionNoteAdded,
  emitSessionNoteDeleted,
  emitSessionNoteUpdated,
  emitSessionUpdated,
  emitTeacherStatusChanged,
} from '../realtime';

async function syncTeacherBusyBroadcast(teacherId: string) {
  const [profile, busySet] = await Promise.all([
    prisma.teacherProfile.findUnique({ where: { userId: teacherId } }),
    getBusyTeacherIds([teacherId]),
  ]);
  if (profile) {
    emitTeacherStatusChanged(teacherId, profile.isOnline, busySet.has(teacherId));
  }
}

export const sessionsRouter = Router();

const sessionInclude = {
  student: { select: { id: true, name: true, gender: true, avatarUrl: true } },
  teacher: {
    select: {
      id: true,
      name: true,
      gender: true,
      avatarUrl: true,
      teacherProfile: { include: { availabilitySlots: true } },
    },
  },
  notes: { orderBy: { createdAt: 'asc' as const } },
  review: true,
};

sessionsRouter.get('/', requireAuth, async (req, res) => {
  const userId = req.auth!.userId;
  const sessions = await prisma.session.findMany({
    where: {
      OR: [{ studentId: userId }, { teacherId: userId }],
    },
    include: sessionInclude,
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return res.json({ sessions: sessions.map(serializeSession) });
});

// Personal Tajweed Error Map: Top 3 Tajweed rules + Weekly improvement trend for the logged-in student
sessionsRouter.get('/my-tajweed-map', requireAuth, async (req, res) => {
  const userId = req.auth!.userId;
  const completed = await prisma.session.findMany({
    where: {
      studentId: userId,
      status: 'COMPLETED',
    },
    select: {
      id: true,
      endedAt: true,
      createdAt: true,
      tajweedErrorsJson: true,
    },
    orderBy: { createdAt: 'asc' },
    take: 200,
  });

  const parseEntries = (raw: string | null | undefined): SessionTajweedEntryDTO[] => {
    if (!raw) return [];
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? (arr as SessionTajweedEntryDTO[]) : [];
    } catch {
      return [];
    }
  };

  const sessionsWithErrors = completed.map((s) => ({
    date: s.endedAt ?? s.createdAt,
    entries: parseEntries(s.tajweedErrorsJson),
  }));

  const totals = new Map<TajweedRuleCode, number>();
  let totalErrorsRecorded = 0;
  for (const s of sessionsWithErrors) {
    for (const entry of s.entries) {
      if (!entry?.ruleCode || !entry.count) continue;
      totals.set(entry.ruleCode, (totals.get(entry.ruleCode) ?? 0) + entry.count);
      totalErrorsRecorded += entry.count;
    }
  }

  const allRulesSummary = Array.from(totals.entries())
    .map(([ruleCode, totalCount]) => ({ ruleCode, totalCount }))
    .sort((a, b) => b.totalCount - a.totalCount);

  const topRuleCodes = allRulesSummary.slice(0, 3).map((r) => r.ruleCode);

  // Build last 4 weekly buckets ending today
  const now = new Date();
  const WEEK_MS = 7 * 86_400_000;
  const numWeeks = 4;
  const weeklyTrend: TajweedWeeklyPointDTO[] = [];

  for (let i = numWeeks - 1; i >= 0; i--) {
    const bucketEnd = now.getTime() - i * WEEK_MS;
    const bucketStart = bucketEnd - WEEK_MS;
    const bucketSessions = sessionsWithErrors.filter((s) => {
      const t = s.date.getTime();
      return t > bucketStart && t <= bucketEnd;
    });

    const countsByRule: Record<string, number> = {};
    for (const code of topRuleCodes) countsByRule[code] = 0;

    let bucketTotal = 0;
    for (const s of bucketSessions) {
      for (const e of s.entries) {
        bucketTotal += e.count;
        if (e.ruleCode in countsByRule) {
          countsByRule[e.ruleCode] += e.count;
        }
      }
    }

    const weekLabelAr =
      i === 0
        ? 'هذا الأسبوع'
        : i === 1
          ? 'الأسبوع الماضي'
          : i === 2
            ? 'قبل أسبوعين'
            : `قبل ${i} أسابيع`;
    const weekLabelEn =
      i === 0 ? 'This Week' : i === 1 ? 'Last Week' : `${i}w Ago`;

    weeklyTrend.push({
      weekKey: `w-${numWeeks - i}`,
      weekLabelAr,
      weekLabelEn,
      sessionsCount: bucketSessions.length,
      countsByRule,
      totalErrors: bucketTotal,
    });
  }

  // Compute Top 3 rules trend (compare first 2 weeks vs recent 2 weeks)
  const topThreeRules: TajweedTopRuleDTO[] = topRuleCodes.map((ruleCode) => {
    const totalCount = totals.get(ruleCode) ?? 0;
    const earlierCount =
      (weeklyTrend[0]?.countsByRule[ruleCode] ?? 0) +
      (weeklyTrend[1]?.countsByRule[ruleCode] ?? 0);
    const recentCount =
      (weeklyTrend[2]?.countsByRule[ruleCode] ?? 0) +
      (weeklyTrend[3]?.countsByRule[ruleCode] ?? 0);

    let trend: 'IMPROVING' | 'STABLE' | 'NEEDS_FOCUS' = 'STABLE';
    let improvementPercent = 0;

    if (earlierCount > 0) {
      const delta = earlierCount - recentCount;
      improvementPercent = Math.round((delta / earlierCount) * 100);
      if (delta > 0) trend = 'IMPROVING';
      else if (delta < 0) trend = 'NEEDS_FOCUS';
    } else if (recentCount > 0) {
      trend = 'NEEDS_FOCUS';
    }

    return {
      ruleCode,
      totalCount,
      recentCount,
      earlierCount,
      trend,
      improvementPercent,
    };
  });

  const payload: StudentTajweedMapDTO = {
    totalSessionsAnalyzed: sessionsWithErrors.filter((s) => s.entries.length > 0).length,
    totalErrorsRecorded,
    topThreeRules,
    weeklyTrend,
    allRulesSummary,
  };

  return res.json(payload);
});

sessionsRouter.get('/:id', requireAuth, async (req, res) => {
  const session = await prisma.session.findUnique({
    where: { id: req.params.id },
    include: sessionInclude,
  });

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  if (session.studentId !== req.auth!.userId && session.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Not authorized to access this session' });
  }

  return res.json({ session: serializeSession(session) });
});

sessionsRouter.post('/', requireAuth, async (req, res) => {
  const parsed = createSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid session payload', details: parsed.error.flatten() });
  }

  const d = parsed.data;
  if (d.teacherId === req.auth!.userId) {
    return res.status(400).json({ error: 'Cannot start a session with yourself' });
  }

  const teacher = await prisma.user.findFirst({
    where: { id: d.teacherId, role: 'TEACHER', teacherProfile: { isNot: null } },
    include: { teacherProfile: true },
  });

  if (!teacher || !teacher.teacherProfile) {
    return res.status(404).json({ error: 'Teacher not found' });
  }

  // Enforce suspension, teacher-block, and accepted student languages compatibility
  const [studentUser, existingBlock] = await Promise.all([
    prisma.user.findUnique({
      where: { id: req.auth!.userId },
      select: { spokenLanguagesJson: true, isSuspended: true },
    }),
    prisma.teacherBlockedStudent.findUnique({
      where: {
        teacherId_studentId: {
          teacherId: teacher.id,
          studentId: req.auth!.userId,
        },
      },
    }),
  ]);
  if (studentUser?.isSuspended) {
    return res.status(403).json({
      error: 'تم تعليق حسابك مؤقتاً من قِبل الإدارة ولا يمكنك حجز جلسات حالياً',
    });
  }
  if (existingBlock) {
    return res.status(403).json({
      error: 'عذراً، لا يمكنك حجز أو بدء جلسة مع هذا المعلم حالياً',
    });
  }
  const parseLangs = (raw: string | null | undefined, fallback: LanguageCode[]): LanguageCode[] => {
    try {
      const arr = JSON.parse(raw || '[]');
      return Array.isArray(arr) ? (arr as LanguageCode[]) : fallback;
    } catch {
      return fallback;
    }
  };
  const teacherAcceptedLangs = parseLangs(teacher.teacherProfile.spokenLanguagesJson, []);
  const studentSpokenLangs = parseLangs(studentUser?.spokenLanguagesJson, ['ar']);

  if (teacherAcceptedLangs.length === 0) {
    return res.status(400).json({
      error: 'صفحة هذا المعلم غير مفعّلة بعد لأن اللغات المقبولة من الطلاب غير محددة',
    });
  }

  const langCheck = hasCommonLanguage(studentSpokenLangs, teacherAcceptedLangs);
  if (!langCheck.compatible) {
    const acceptedAr = teacherAcceptedLangs.map((l) => getLanguageLabel(l, 'ar')).join('، ');
    return res.status(403).json({
      error: `لا يمكنك التسجيل مع هذا المعلم لأن لغاتك لا تطابق اللغات التي يقبلها المعلم (يقبل: ${acceptedAr})`,
    });
  }

  if (d.type === 'INSTANT' && !teacher.teacherProfile.isOnline) {
    return res.status(409).json({ error: 'المعلم غير متصل حالياً، يمكنك حجز موعد لاحق' });
  }

  if (d.type === 'INSTANT') {
    const busySet = await getBusyTeacherIds([teacher.id]);
    if (busySet.has(teacher.id)) {
      return res.status(409).json({
        error: 'المعلم في جلسة حالية الآن، يمكنك حجز موعد لاحق',
      });
    }
  }

  if (d.type === 'SCHEDULED' && !d.scheduledAt) {
    return res.status(400).json({ error: 'scheduledAt is required for scheduled sessions' });
  }

  if (d.type === 'SCHEDULED' && d.scheduledAt) {
    const noticeValue = teacher.teacherProfile.bookingNoticeValue ?? 2;
    const noticeUnit = (teacher.teacherProfile.bookingNoticeUnit || 'HOURS') as BookingNoticeUnit;
    const noticeMinutes = getBookingNoticeMinutes(noticeValue, noticeUnit);
    if (noticeMinutes > 0) {
      const requestedMs = new Date(d.scheduledAt).getTime();
      const minAllowedMs = Date.now() + noticeMinutes * 60_000 - 60_000; // 1 min clock tolerance
      if (requestedMs < minAllowedMs) {
        return res.status(400).json({
          error: `يجب الحجز قبل الموعد بـ ${formatBookingNotice(noticeValue, noticeUnit, 'ar')} على الأقل`,
        });
      }
    }
  }

  // Enforce 10-minute Free Trial rules (max 2 trials per student, 1 per teacher, teacher opt-in)
  const isFreeTrial = Boolean(d.isFreeTrial);
  if (isFreeTrial) {
    if (!teacher.teacherProfile.acceptsFreeTrial) {
      return res.status(400).json({
        error: 'هذا المعلم لا يستقبل جلسات تجريبية مجانية حالياً',
      });
    }
    const priorTrials = await prisma.session.findMany({
      where: {
        studentId: req.auth!.userId,
        isFreeTrial: true,
        status: { notIn: ['CANCELLED', 'DECLINED'] },
      },
      select: { teacherId: true },
    });
    if (priorTrials.some((t) => t.teacherId === teacher.id)) {
      return res.status(403).json({
        error: 'لقد استفدت بالفعل من الجلسة التجريبية المجانية مع هذا المعلم سابقاً',
      });
    }
    if (priorTrials.length >= MAX_FREE_TRIALS_PER_STUDENT) {
      return res.status(403).json({
        error: `لقد استنفدت تجاربك المجانية (${MAX_FREE_TRIALS_PER_STUDENT} تجارب كحد أقصى لكل حساب)`,
      });
    }
  }

  const finalDurationMinutes = isFreeTrial ? FREE_TRIAL_DURATION_MINUTES : d.durationMinutes;

  const goalSteps =
    d.goalCodes && d.goalCodes.length > 0
      ? buildGoalStepsFromCodes(d.goalCodes)
      : parseGoalStepsFromText(d.studentGoal);

  const session = await prisma.session.create({
    data: {
      type: d.type,
      mode: d.mode,
      isFreeTrial,
      status: d.type === 'INSTANT' ? 'RINGING' : 'SCHEDULED',
      studentId: req.auth!.userId,
      teacherId: teacher.id,
      scheduledAt: d.scheduledAt ? new Date(d.scheduledAt) : null,
      durationMinutes: finalDurationMinutes,
      surahNumber: d.surahNumber,
      ayahFrom: d.ayahFrom,
      ayahTo: d.ayahTo ?? null,
      studentGoal: d.studentGoal || null,
      goalStepsJson: goalSteps.length > 0 ? JSON.stringify(goalSteps) : null,
    },
    include: sessionInclude,
  });

  const dto = serializeSession(session);
  if (d.type === 'INSTANT') {
    emitIncomingCall(teacher.id, dto);
    await syncTeacherBusyBroadcast(teacher.id);
  }
  emitSessionUpdated(dto);

  return res.status(201).json({ session: dto });
});

sessionsRouter.post('/:id/accept', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Only the assigned teacher can accept this call' });
  }

  const session = await prisma.session.update({
    where: { id: existing.id },
    data: {
      status: 'ACTIVE',
      startedAt: existing.startedAt ?? new Date(),
      teacherJoinedAt: existing.teacherJoinedAt ?? new Date(),
    },
    include: sessionInclude,
  });

  const dto = serializeSession(session);
  emitSessionUpdated(dto);
  await syncTeacherBusyBroadcast(existing.teacherId);
  return res.json({ session: dto });
});

sessionsRouter.post('/:id/decline', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Only the assigned teacher can decline this call' });
  }

  const session = await prisma.session.update({
    where: { id: existing.id },
    data: { status: 'DECLINED', endedAt: new Date() },
    include: sessionInclude,
  });

  const dto = serializeSession(session);
  emitSessionUpdated(dto);
  await syncTeacherBusyBroadcast(existing.teacherId);
  return res.json({ session: dto });
});

sessionsRouter.post('/:id/start', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.studentId !== req.auth!.userId && existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const access = getSessionAccessState({
    type: existing.type,
    status: existing.status,
    scheduledAt: existing.scheduledAt ? existing.scheduledAt.toISOString() : null,
    durationMinutes: existing.durationMinutes,
  });
  if (!access.canJoin && access.reason === 'TOO_EARLY') {
    return res.status(400).json({
      error: 'لم يحن وقت الجلسة بعد، تفتح الغرفة قبل الموعد بـ 5 دقائق',
    });
  }

  const now = new Date();
  const isTeacherStarting = existing.teacherId === req.auth!.userId;
  const session = await prisma.session.update({
    where: { id: existing.id },
    data: {
      status: 'ACTIVE',
      startedAt: existing.startedAt ?? now,
      ...(isTeacherStarting && !existing.teacherJoinedAt ? { teacherJoinedAt: now } : {}),
      ...(!isTeacherStarting && !existing.studentJoinedAt ? { studentJoinedAt: now } : {}),
    },
    include: sessionInclude,
  });

  const dto = serializeSession(session);
  emitSessionUpdated(dto);
  await syncTeacherBusyBroadcast(existing.teacherId);
  return res.json({ session: dto });
});

sessionsRouter.post('/:id/cancel', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.studentId !== req.auth!.userId && existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const now = new Date();
  const session = await prisma.session.update({
    where: { id: existing.id },
    data: {
      status: 'CANCELLED',
      endedAt: now,
      cancelledAt: now,
      cancelledById: req.auth!.userId,
    },
    include: sessionInclude,
  });

  const dto = serializeSession(session);
  emitSessionUpdated(dto);
  await syncTeacherBusyBroadcast(existing.teacherId);
  return res.json({ session: dto });
});

sessionsRouter.post('/:id/complete', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.studentId !== req.auth!.userId && existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const parsed = completeSessionSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid completion data' });
  }

  const d = parsed.data;
  const session = await prisma.session.update({
    where: { id: existing.id },
    data: {
      status: 'COMPLETED',
      endedAt: new Date(),
      ...(d.surahNumber !== undefined ? { surahNumber: d.surahNumber } : {}),
      ...(d.ayahFrom !== undefined ? { ayahFrom: d.ayahFrom } : {}),
      ...(d.ayahTo !== undefined ? { ayahTo: d.ayahTo } : {}),
      ...(d.teacherSummary !== undefined ? { teacherSummary: d.teacherSummary } : {}),
      ...(d.nextHomework !== undefined ? { nextHomework: d.nextHomework } : {}),
      ...(d.tajweedErrors !== undefined
        ? { tajweedErrorsJson: JSON.stringify(d.tajweedErrors) }
        : {}),
    },
    include: sessionInclude,
  });

  if (existing.status !== 'COMPLETED') {
    await prisma.teacherProfile.updateMany({
      where: { userId: existing.teacherId },
      data: { totalSessions: { increment: 1 } },
    });

    // Automatic Wallet Minute Deduction + Teacher Earning Credit (Free Trials are 0 cost!)
    if (!existing.isFreeTrial && existing.durationMinutes > 0) {
      const minutesToBill = existing.durationMinutes;
      const [studentUser, teacherProf] = await Promise.all([
        prisma.user.findUnique({ where: { id: existing.studentId } }),
        prisma.teacherProfile.findUnique({ where: { userId: existing.teacherId } }),
      ]);

      if (studentUser) {
        const deducted = Math.min(studentUser.minuteBalance, minutesToBill);
        const nextBalance = Math.max(0, studentUser.minuteBalance - deducted);
        if (deducted > 0) {
          await prisma.$transaction([
            prisma.user.update({
              where: { id: studentUser.id },
              data: { minuteBalance: nextBalance },
            }),
            prisma.session.update({
              where: { id: existing.id },
              data: { minutesBilled: deducted },
            }),
            prisma.minuteLedgerEntry.create({
              data: {
                userId: studentUser.id,
                deltaMinutes: -deducted,
                balanceAfter: nextBalance,
                reason: 'SESSION_DEBIT',
                referenceId: existing.id,
                note: `خصم جلسة (${deducted} دقيقة)`,
              },
            }),
          ]);
        }
      }

      const ratePerMin = teacherProf?.ratePerMinuteHalala ?? 150;
      const amountHalala = minutesToBill * ratePerMin;
      await prisma.teacherEarning.upsert({
        where: { sessionId: existing.id },
        create: {
          teacherId: existing.teacherId,
          sessionId: existing.id,
          minutesEarned: minutesToBill,
          amountHalala,
          currency: 'SAR',
          status: 'PENDING',
        },
        update: {},
      });
    }
  }

  const dto = serializeSession(session);
  emitSessionUpdated(dto);
  await syncTeacherBusyBroadcast(existing.teacherId);
  return res.json({ session: dto });
});

// Production LiveKit Cloud Media Token (with graceful WebRTC P2P fallback when keys aren't set)
sessionsRouter.post('/:id/media-token', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({
    where: { id: req.params.id },
    include: {
      student: { select: { id: true, name: true } },
      teacher: { select: { id: true, name: true } },
    },
  });
  if (!existing) return res.status(404).json({ error: 'Session not found' });

  const userId = req.auth!.userId;
  if (existing.studentId !== userId && existing.teacherId !== userId) {
    return res.status(403).json({ error: 'Not authorized for this session' });
  }

  const livekitUrl = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!livekitUrl || !apiKey || !apiSecret) {
    return res.json({
      provider: 'webrtc-p2p',
      recordingReady: false,
    });
  }

  const participantName =
    userId === existing.teacherId ? existing.teacher.name : existing.student.name;
  const roomName = `recitly-session-${existing.id}`;

  // Standards-compliant LiveKit Access Token (JWT HS256)
  const token = jwt.sign(
    {
      name: participantName,
      video: {
        roomJoin: true,
        room: roomName,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
      },
      metadata: JSON.stringify({
        role: userId === existing.teacherId ? 'TEACHER' : 'STUDENT',
        sessionId: existing.id,
        qaAudioRecordingReady: true,
      }),
    },
    apiSecret,
    {
      algorithm: 'HS256',
      issuer: apiKey,
      subject: userId,
      expiresIn: '2h',
    },
  );

  return res.json({
    provider: 'livekit',
    url: livekitUrl,
    token,
    roomName,
    recordingReady: true,
  });
});

sessionsRouter.patch('/:id/goals', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Only the teacher can mark session goals complete' });
  }

  const parsed = updateSessionGoalsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid goal steps', details: parsed.error.flatten() });
  }

  const session = await prisma.session.update({
    where: { id: existing.id },
    data: {
      goalStepsJson: JSON.stringify(parsed.data.goalSteps),
    },
    include: sessionInclude,
  });

  const hideAyahsForStudent = shouldHideMushafForSteps(
    parsed.data.goalSteps,
    session.studentGoal,
  );

  const dto = serializeSession(session);
  emitSessionUpdated(dto);
  emitMushafSync({
    sessionId: session.id,
    surahNumber: session.surahNumber,
    activeAyah: session.ayahFrom || 1,
    hideAyahsForStudent,
    revealedAyahs: [],
  });

  return res.json({ session: dto, hideAyahsForStudent });
});

sessionsRouter.post('/:id/notes', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.studentId !== req.auth!.userId && existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const parsed = createNoteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid note payload', details: parsed.error.flatten() });
  }

  const note = await prisma.sessionNote.create({
    data: {
      sessionId: existing.id,
      authorId: req.auth!.userId,
      surahNumber: parsed.data.surahNumber,
      ayahNumber: parsed.data.ayahNumber,
      category: parsed.data.category,
      text: parsed.data.text.trim(),
    },
  });

  const dto = serializeNote(note);
  emitSessionNoteAdded(existing.id, dto);
  return res.status(201).json({ note: dto });
});

sessionsRouter.patch('/:id/notes/:noteId', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });

  const note = await prisma.sessionNote.findFirst({
    where: { id: req.params.noteId, sessionId: existing.id },
  });
  if (!note) return res.status(404).json({ error: 'Note not found' });

  if (existing.teacherId !== req.auth!.userId && note.authorId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Only the teacher can edit this note' });
  }

  const parsed = updateNoteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid note update', details: parsed.error.flatten() });
  }

  const updated = await prisma.sessionNote.update({
    where: { id: note.id },
    data: {
      ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
      ...(parsed.data.text !== undefined ? { text: parsed.data.text.trim() } : {}),
    },
  });

  const dto = serializeNote(updated);
  emitSessionNoteUpdated(existing.id, dto);
  return res.json({ note: dto });
});

sessionsRouter.delete('/:id/notes/:noteId', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });

  const note = await prisma.sessionNote.findFirst({
    where: { id: req.params.noteId, sessionId: existing.id },
  });
  if (!note) return res.status(404).json({ error: 'Note not found' });

  if (existing.teacherId !== req.auth!.userId && note.authorId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Only the teacher can delete this note' });
  }

  await prisma.sessionNote.delete({ where: { id: note.id } });
  emitSessionNoteDeleted(existing.id, note.id);
  return res.json({ deleted: true, noteId: note.id });
});

sessionsRouter.post('/:id/review', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.studentId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Only the student can review this session' });
  }

  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid review data' });
  }

  const review = await prisma.review.upsert({
    where: { sessionId: existing.id },
    update: {
      rating: parsed.data.rating,
      comment: parsed.data.comment.trim(),
    },
    create: {
      sessionId: existing.id,
      studentId: existing.studentId,
      teacherId: existing.teacherId,
      rating: parsed.data.rating,
      comment: parsed.data.comment.trim(),
    },
  });

  const agg = await prisma.review.aggregate({
    where: { teacherId: existing.teacherId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await prisma.teacherProfile.updateMany({
    where: { userId: existing.teacherId },
    data: {
      ratingAvg: agg._avg.rating ?? 5.0,
      reviewCount: agg._count.rating,
    },
  });

  return res.status(201).json({
    review: {
      id: review.id,
      sessionId: review.sessionId,
      studentId: review.studentId,
      teacherId: review.teacherId,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString(),
    },
  });
});

// Level-1 QA: Submit a quality/issue report for a session (Student or Teacher)
sessionsRouter.post('/:id/report', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({
    where: { id: req.params.id },
    include: {
      student: { select: { id: true, name: true } },
      teacher: { select: { id: true, name: true } },
    },
  });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.studentId !== req.auth!.userId && existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Not authorized to report this session' });
  }

  const parsed = createSessionReportSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'بيانات البلاغ غير مكتملة', details: parsed.error.flatten() });
  }

  const reporterRole = existing.teacherId === req.auth!.userId ? 'TEACHER' : 'STUDENT';
  const reporterName =
    reporterRole === 'TEACHER' ? existing.teacher.name : existing.student.name;

  const created = await prisma.sessionReport.create({
    data: {
      sessionId: existing.id,
      reporterId: req.auth!.userId,
      reporterRole,
      reason: parsed.data.reason,
      details: parsed.data.details.trim(),
      status: 'OPEN',
    },
  });

  return res.status(201).json({
    report: {
      id: created.id,
      sessionId: created.sessionId,
      reporterId: created.reporterId,
      reporterName,
      reporterRole: created.reporterRole as 'STUDENT' | 'TEACHER',
      reason: created.reason,
      details: created.details,
      status: created.status,
      adminNotes: created.adminNotes,
      resolvedAt: created.resolvedAt ? created.resolvedAt.toISOString() : null,
      createdAt: created.createdAt.toISOString(),
      sessionSummary: {
        surahNumber: existing.surahNumber,
        studentName: existing.student.name,
        teacherName: existing.teacher.name,
        scheduledAt: existing.scheduledAt ? existing.scheduledAt.toISOString() : null,
        status: existing.status,
      },
    },
  });
});

// Teacher Safety: Instantly block a student from future sessions + notify Admin QA
sessionsRouter.post('/:id/block-student', requireAuth, async (req, res) => {
  const existing = await prisma.session.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Session not found' });
  if (existing.teacherId !== req.auth!.userId) {
    return res.status(403).json({ error: 'Only the session teacher can block this student' });
  }

  const reason =
    typeof req.body?.reason === 'string' && req.body.reason.trim()
      ? req.body.reason.trim().slice(0, 500)
      : 'حظر فوري من المعلم بسبب سلوك غير مناسب أثناء الجلسة';

  await prisma.teacherBlockedStudent.upsert({
    where: {
      teacherId_studentId: {
        teacherId: existing.teacherId,
        studentId: existing.studentId,
      },
    },
    update: { reason },
    create: {
      teacherId: existing.teacherId,
      studentId: existing.studentId,
      reason,
    },
  });

  // Also log a behavioral report for Admin visibility
  await prisma.sessionReport.create({
    data: {
      sessionId: existing.id,
      reporterId: existing.teacherId,
      reporterRole: 'TEACHER',
      reason: 'INAPPROPRIATE_BEHAVIOR',
      details: `[حظر فوري من المعلم] ${reason}`,
      status: 'OPEN',
    },
  });

  const now = new Date();
  const shouldCancel =
    existing.status === 'ACTIVE' ||
    existing.status === 'RINGING' ||
    existing.status === 'SCHEDULED';

  const updated = shouldCancel
    ? await prisma.session.update({
        where: { id: existing.id },
        data: {
          status: 'CANCELLED',
          endedAt: now,
          cancelledAt: now,
          cancelledById: existing.teacherId,
        },
        include: sessionInclude,
      })
    : await prisma.session.findUniqueOrThrow({
        where: { id: existing.id },
        include: sessionInclude,
      });

  const dto = serializeSession(updated);
  emitSessionUpdated(dto);
  await syncTeacherBusyBroadcast(existing.teacherId);
  return res.json({ blocked: true, session: dto });
});
