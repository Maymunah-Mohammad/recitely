import { Router } from 'express';
import {
  LANGUAGES_LIST,
  type AdminOverviewDTO,
  type Gender,
  type LanguageCode,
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

adminRouter.get('/overview', async (_req, res) => {
  const [teachersRaw, studentsRaw, sessionsRaw, busySet] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'TEACHER' },
      include: { teacherProfile: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.findMany({
      where: { role: 'STUDENT' },
      include: { _count: { select: { studentSessions: true } } },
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

  const students = studentsRaw.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    gender: u.gender as Gender,
    spokenLanguages: parseLangs(u.spokenLanguagesJson, ['ar']),
    sessionsCount: u._count.studentSessions,
    createdAt: u.createdAt.toISOString(),
  }));

  const languageCoverage = LANGUAGES_LIST.map((lang) => ({
    code: lang.code,
    teacherCount: teachers.filter((t) => t.spokenLanguages.includes(lang.code)).length,
    studentCount: students.filter((s) => s.spokenLanguages.includes(lang.code)).length,
  }));

  const totalSessionsCount = await prisma.session.count();
  const activeSessionsCount = await prisma.session.count({
    where: { status: { in: ['ACTIVE', 'RINGING'] } },
  });
  const scheduledSessionsCount = await prisma.session.count({
    where: { status: 'SCHEDULED' },
  });
  const completedSessionsCount = await prisma.session.count({
    where: { status: 'COMPLETED' },
  });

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
    recentSessions: sessionsRaw.map(serializeSession),
  };

  return res.json(overview);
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
