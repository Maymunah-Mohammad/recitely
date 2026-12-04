import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { loginSchema, registerSchema, updateUserLanguagesSchema } from '@recitly/shared';
import { getBusyTeacherIds, prisma, serializeUser } from '../db';
import { requireAuth, signAuthToken } from '../auth';

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return res.status(400).json({
      error: firstIssue || 'Invalid input',
      details: parsed.error.flatten(),
    });
  }

  const data = parsed.data;
  const email = data.email.toLowerCase().trim();

  if (data.role === 'TEACHER' && (!data.spokenLanguages || data.spokenLanguages.length === 0)) {
    return res.status(400).json({
      error: 'يجب تحديد لغة واحدة على الأقل تقبلها من الطلاب قبل إنشاء وتفعيل صفحة المعلم',
    });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const userSpokenLanguages =
    data.spokenLanguages && data.spokenLanguages.length > 0
      ? data.spokenLanguages
      : [data.preferredLocale === 'en' ? 'en' : 'ar'];

  const user = await prisma.user.create({
    data: {
      name: data.name.trim(),
      email,
      passwordHash,
      role: data.role,
      gender: data.gender,
      preferredLocale: data.preferredLocale,
      spokenLanguagesJson: JSON.stringify(userSpokenLanguages),
      teacherProfile:
        data.role === 'TEACHER'
          ? {
              create: {
                country: data.country || 'السعودية',
                hasIjazah: data.hasIjazah ?? false,
                ijazahDetails: data.ijazahDetails || null,
                riwayatJson: JSON.stringify(data.riwayat?.length ? data.riwayat : ['HAFS']),
                specialtiesJson: JSON.stringify(
                  data.specialties?.length
                    ? data.specialties
                    : ['TILAWAH_CORRECTION', 'HIFZ_TASMEE'],
                ),
                spokenLanguagesJson: JSON.stringify(data.spokenLanguages),
                headlineAr: 'معلم قرآن كريم وتجويد',
                headlineEn: 'Quran & Tajweed Teacher',
                bioAr: data.bioAr || 'معلم قرآن كريم لتصحيح التلاوة والتسميع ومتابعة الحفظ.',
                bioEn:
                  data.bioEn ||
                  'Certified Quran teacher for recitation correction, Hifz, and Tajweed.',
                isOnline: false,
                availabilitySlots: {
                  create: [
                    { dayOfWeek: 0, startTime: '17:00', endTime: '21:00', timezone: 'Asia/Riyadh' },
                    { dayOfWeek: 2, startTime: '17:00', endTime: '21:00', timezone: 'Asia/Riyadh' },
                    { dayOfWeek: 4, startTime: '16:00', endTime: '20:00', timezone: 'Asia/Riyadh' },
                  ],
                },
              },
            }
          : undefined,
    },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
    },
  });

  const token = signAuthToken({
    userId: user.id,
    role: user.role as 'STUDENT' | 'TEACHER',
    email: user.email,
  });

  return res.status(201).json({ token, user: serializeUser(user) });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid credentials format' });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
    },
  });

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = signAuthToken({
    userId: user.id,
    role: user.role as 'STUDENT' | 'TEACHER' | 'ADMIN',
    email: user.email,
  });

  return res.json({ token, user: serializeUser(user) });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
    },
  });

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const busySet = user.role === 'TEACHER' ? await getBusyTeacherIds([user.id]) : new Set<string>();
  return res.json({ user: serializeUser(user, busySet.has(user.id)) });
});

authRouter.patch('/me/languages', requireAuth, async (req, res) => {
  const parsed = updateUserLanguagesSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'يجب اختيار لغة واحدة على الأقل',
      details: parsed.error.flatten(),
    });
  }

  const user = await prisma.user.update({
    where: { id: req.auth!.userId },
    data: { spokenLanguagesJson: JSON.stringify(parsed.data.spokenLanguages) },
    include: {
      teacherProfile: {
        include: { availabilitySlots: true },
      },
    },
  });

  const busySet = user.role === 'TEACHER' ? await getBusyTeacherIds([user.id]) : new Set<string>();
  return res.json({ user: serializeUser(user, busySet.has(user.id)) });
});
