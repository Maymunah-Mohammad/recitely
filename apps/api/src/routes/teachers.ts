import { Router } from 'express';
import { availabilitySlotsSchema, updateTeacherProfileSchema } from '@recitly/shared';
import { getBusyTeacherIds, prisma, serializeTeacherCard, serializeUser } from '../db';
import { requireAuth, requireTeacher } from '../auth';
import { emitTeacherStatusChanged } from '../realtime';

export const teachersRouter = Router();

teachersRouter.get('/', async (req, res) => {
  const { search, gender, hasIjazah, riwayah, specialty, language, onlineOnly } = req.query as Record<
    string,
    string | undefined
  >;

  const parseCsv = (val?: string) =>
    val
      ? val
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      : [];

  const genderList = parseCsv(gender).filter((g) => g === 'MALE' || g === 'FEMALE');
  const riwayahList = parseCsv(riwayah);
  const specialtyList = parseCsv(specialty);
  const languageList = parseCsv(language);

  const users = await prisma.user.findMany({
    where: {
      role: 'TEACHER',
      ...(genderList.length > 0 ? { gender: { in: genderList } } : {}),
      teacherProfile: {
        is: {
          ...(hasIjazah === 'true' ? { hasIjazah: true } : {}),
          ...(onlineOnly === 'true' ? { isOnline: true } : {}),
        },
      },
    },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
      reviewsReceived: {
        take: 3,
        orderBy: { createdAt: 'desc' },
        include: { student: { select: { name: true } } },
      },
    },
    orderBy: [{ teacherProfile: { isOnline: 'desc' } }, { teacherProfile: { ratingAvg: 'desc' } }],
  });

  const busySet = await getBusyTeacherIds(users.map((u) => u.id));

  let cards = users
    .filter((u): u is typeof u & { teacherProfile: NonNullable<typeof u.teacherProfile> } => Boolean(u.teacherProfile))
    .map((u) => serializeTeacherCard(u, busySet.has(u.id)))
    .filter((t) => t.profile.spokenLanguages.length > 0);

  if (riwayahList.length > 0) {
    cards = cards.filter((t) => riwayahList.some((r) => t.profile.riwayat.includes(r as never)));
  }
  if (specialtyList.length > 0) {
    cards = cards.filter((t) =>
      specialtyList.some((s) => t.profile.specialties.includes(s as never)),
    );
  }
  if (languageList.length > 0) {
    cards = cards.filter((t) =>
      languageList.some((l) => t.profile.spokenLanguages.includes(l as never)),
    );
  }
  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    cards = cards.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.profile.bioAr.toLowerCase().includes(q) ||
        t.profile.bioEn.toLowerCase().includes(q) ||
        t.profile.headlineAr.toLowerCase().includes(q) ||
        t.profile.headlineEn.toLowerCase().includes(q) ||
        t.profile.country.toLowerCase().includes(q) ||
        (t.profile.ijazahDetails ?? '').toLowerCase().includes(q),
    );
  }

  return res.json({ teachers: cards });
});

teachersRouter.get('/:id', async (req, res) => {
  const user = await prisma.user.findFirst({
    where: { id: req.params.id, role: 'TEACHER', teacherProfile: { isNot: null } },
    include: {
      teacherProfile: {
        include: { availabilitySlots: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] } },
      },
      reviewsReceived: {
        take: 15,
        orderBy: { createdAt: 'desc' },
        include: { student: { select: { name: true } } },
      },
    },
  });

  if (!user || !user.teacherProfile) {
    return res.status(404).json({ error: 'Teacher not found' });
  }

  const busySet = await getBusyTeacherIds([user.id]);
  return res.json({
    teacher: serializeTeacherCard({ ...user, teacherProfile: user.teacherProfile }, busySet.has(user.id)),
  });
});

teachersRouter.patch('/me/online', requireAuth, requireTeacher, async (req, res) => {
  const isOnline = Boolean(req.body?.isOnline);
  const existingProfile = await prisma.teacherProfile.findUnique({
    where: { userId: req.auth!.userId },
  });
  if (!existingProfile) {
    return res.status(404).json({ error: 'Teacher profile not found' });
  }

  if (isOnline) {
    let acceptedLangs: string[] = [];
    try {
      const parsed = JSON.parse(existingProfile.spokenLanguagesJson || '[]');
      if (Array.isArray(parsed)) acceptedLangs = parsed;
    } catch {
      acceptedLangs = [];
    }
    if (acceptedLangs.length === 0) {
      return res.status(400).json({
        error: 'يجب تحديد لغة واحدة على الأقل تقبلها من الطلاب قبل تفعيل صفحة المعلم',
      });
    }
  }

  const updated = await prisma.teacherProfile.update({
    where: { userId: req.auth!.userId },
    data: { isOnline },
  });

  const busySet = await getBusyTeacherIds([req.auth!.userId]);
  emitTeacherStatusChanged(req.auth!.userId, updated.isOnline, busySet.has(req.auth!.userId));
  return res.json({ isOnline: updated.isOnline });
});

teachersRouter.patch('/me/profile', requireAuth, requireTeacher, async (req, res) => {
  const parsed = updateTeacherProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid profile update', details: parsed.error.flatten() });
  }

  const d = parsed.data;
  const existingProfile = await prisma.teacherProfile.findUnique({
    where: { userId: req.auth!.userId },
  });
  if (!existingProfile) {
    return res.status(404).json({ error: 'Teacher profile not found' });
  }

  const nextHasIjazah = d.hasIjazah ?? existingProfile.hasIjazah;
  if (!nextHasIjazah && d.specialties?.includes('IJAZAH')) {
    return res.status(400).json({
      error: 'خدمة «شهادة الإجازة» متاحة فقط للمعلم المجاز',
    });
  }

  const nextIjazahRiwayat = nextHasIjazah
    ? d.ijazahRiwayat ?? JSON.parse(existingProfile.ijazahRiwayatJson || '[]')
    : [];

  // Combine certified Riwayat + taught Riwayat cleanly so `riwayat` always includes all Riwayat the teacher can teach
  const baseRiwayat = d.riwayat ?? JSON.parse(existingProfile.riwayatJson || '["HAFS"]');
  const mergedRiwayat = Array.from(new Set([...nextIjazahRiwayat, ...baseRiwayat]));

  let nextSpecialties = d.specialties;
  if (!nextHasIjazah) {
    const curSpecs =
      nextSpecialties ?? JSON.parse(existingProfile.specialtiesJson || '["TILAWAH_CORRECTION"]');
    nextSpecialties = curSpecs.filter((s: string) => s !== 'IJAZAH');
    if (nextSpecialties && nextSpecialties.length === 0) {
      nextSpecialties = ['TILAWAH_CORRECTION'];
    }
  }

  await prisma.teacherProfile.update({
    where: { userId: req.auth!.userId },
    data: {
      ...(d.headlineAr !== undefined ? { headlineAr: d.headlineAr } : {}),
      ...(d.headlineEn !== undefined ? { headlineEn: d.headlineEn } : {}),
      ...(d.bioAr !== undefined ? { bioAr: d.bioAr } : {}),
      ...(d.bioEn !== undefined ? { bioEn: d.bioEn } : {}),
      ...(d.country !== undefined ? { country: d.country } : {}),
      ...(d.yearsExperience !== undefined ? { yearsExperience: d.yearsExperience } : {}),
      ...(d.hasIjazah !== undefined ? { hasIjazah: d.hasIjazah } : {}),
      ...(d.ijazahDetails !== undefined ? { ijazahDetails: d.ijazahDetails } : {}),
      ...(d.ijazahCertName !== undefined ? { ijazahCertName: d.ijazahCertName } : {}),
      ...(d.ijazahCertData !== undefined ? { ijazahCertData: d.ijazahCertData } : {}),
      ijazahRiwayatJson: JSON.stringify(nextIjazahRiwayat),
      ...(d.riwayat || d.ijazahRiwayat ? { riwayatJson: JSON.stringify(mergedRiwayat) } : {}),
      ...(nextSpecialties ? { specialtiesJson: JSON.stringify(nextSpecialties) } : {}),
      ...(d.spokenLanguages ? { spokenLanguagesJson: JSON.stringify(d.spokenLanguages) } : {}),
      ...(d.acceptsFreeTrial !== undefined ? { acceptsFreeTrial: d.acceptsFreeTrial } : {}),
      ...(d.payoutMethod !== undefined ? { payoutMethod: d.payoutMethod } : {}),
      ...(d.payoutDetails !== undefined
        ? { payoutDetailsJson: d.payoutDetails ? JSON.stringify(d.payoutDetails) : null }
        : {}),
      ...(d.bookingNoticeValue !== undefined ? { bookingNoticeValue: d.bookingNoticeValue } : {}),
      ...(d.bookingNoticeUnit !== undefined ? { bookingNoticeUnit: d.bookingNoticeUnit } : {}),
    },
  });

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.auth!.userId },
    include: { teacherProfile: { include: { availabilitySlots: true } } },
  });

  return res.json({ user: serializeUser(user) });
});

teachersRouter.put('/me/availability', requireAuth, requireTeacher, async (req, res) => {
  const parsed = availabilitySlotsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid schedule slots', details: parsed.error.flatten() });
  }

  const profile = await prisma.teacherProfile.findUnique({
    where: { userId: req.auth!.userId },
  });
  if (!profile) {
    return res.status(404).json({ error: 'Teacher profile not found' });
  }

  await prisma.$transaction([
    prisma.availabilitySlot.deleteMany({ where: { teacherProfileId: profile.id } }),
    prisma.availabilitySlot.createMany({
      data: parsed.data.slots.map((s) => ({
        teacherProfileId: profile.id,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        timezone: s.timezone || 'Asia/Riyadh',
      })),
    }),
  ]);

  const slots = await prisma.availabilitySlot.findMany({
    where: { teacherProfileId: profile.id },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });

  return res.json({ slots });
});
