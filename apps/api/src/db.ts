import { PrismaClient } from '@prisma/client';
import {
  MAX_FREE_TRIALS_PER_STUDENT,
  parseGoalStepsFromText,
  type AvailabilitySlotDTO,
  type BookingNoticeUnit,
  type Gender,
  type LanguageCode,
  type Locale,
  type NoteCategory,
  type ReviewDTO,
  type RiwayahCode,
  type Role,
  type SessionDTO,
  type SessionGoalStepDTO,
  type SessionMode,
  type SessionNoteDTO,
  type SessionStatus,
  type SessionTajweedEntryDTO,
  type SessionType,
  type SpecialtyCode,
  type TeacherCardDTO,
  type TeacherPayoutDetailsDTO,
  type TeacherPayoutMethod,
  type TeacherProfileDTO,
  type UserDTO,
} from '@recitly/shared';

export const prisma = new PrismaClient();

export async function getUserFreeTrialState(userId: string): Promise<{
  freeTrialsRemaining: number;
  freeTrialTeacherIds: string[];
}> {
  const used = await prisma.session.findMany({
    where: {
      studentId: userId,
      isFreeTrial: true,
      status: { notIn: ['CANCELLED', 'DECLINED'] },
    },
    select: { teacherId: true },
  });
  return {
    freeTrialsRemaining: Math.max(0, MAX_FREE_TRIALS_PER_STUDENT - used.length),
    freeTrialTeacherIds: used.map((u) => u.teacherId),
  };
}

export async function getBusyTeacherIds(teacherIds?: string[]): Promise<Set<string>> {
  const active = await prisma.session.findMany({
    where: {
      status: { in: ['ACTIVE', 'RINGING'] },
      ...(teacherIds ? { teacherId: { in: teacherIds } } : {}),
    },
    select: { teacherId: true },
  });
  return new Set(active.map((s) => s.teacherId));
}

function parseJsonArray<T extends string>(raw: string | null | undefined, fallback: T[]): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function serializeTeacherProfile(
  profile: {
    id: string;
    userId: string;
    headlineAr: string;
    headlineEn: string;
    bioAr: string;
    bioEn: string;
    country: string;
    yearsExperience: number;
    hasIjazah: boolean;
    ijazahDetails: string | null;
    ijazahCertName?: string | null;
    ijazahRiwayatJson?: string;
    riwayatJson: string;
    specialtiesJson: string;
    spokenLanguagesJson: string;
    isOnline: boolean;
    acceptsFreeTrial?: boolean;
    isVerified: boolean;
    ratingAvg: number;
    reviewCount: number;
    totalSessions: number;
    ratePerMinuteHalala?: number;
    payoutMethod?: string | null;
    payoutDetailsJson?: string | null;
    bookingNoticeValue: number;
    bookingNoticeUnit: string;
    availabilitySlots?: Array<{
      id: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      timezone: string;
    }>;
  },
  isInActiveSession = false,
  includePrivatePayout = false,
): TeacherProfileDTO {
  let parsedPayoutDetails: TeacherPayoutDetailsDTO | null = null;
  if (includePrivatePayout && profile.payoutDetailsJson) {
    try {
      const obj = JSON.parse(profile.payoutDetailsJson);
      if (obj && typeof obj === 'object') {
        parsedPayoutDetails = obj as TeacherPayoutDetailsDTO;
      }
    } catch {
      parsedPayoutDetails = null;
    }
  }
  const parsedPayoutMethod: TeacherPayoutMethod | null =
    includePrivatePayout &&
    (profile.payoutMethod === 'SAUDI_SARIE' ||
      profile.payoutMethod === 'PAYPAL' ||
      profile.payoutMethod === 'WISE_PAYONEER')
      ? profile.payoutMethod
      : null;
  const spokenLanguages = parseJsonArray<LanguageCode>(profile.spokenLanguagesJson, []);
  const riwayat = parseJsonArray<RiwayahCode>(profile.riwayatJson, ['HAFS']);
  const rawIjazahRiwayat = parseJsonArray<RiwayahCode>(profile.ijazahRiwayatJson, []);
  const ijazahRiwayat = profile.hasIjazah
    ? rawIjazahRiwayat.length > 0
      ? rawIjazahRiwayat
      : riwayat.slice(0, 1)
    : [];
  const rawSpecialties = parseJsonArray<SpecialtyCode>(profile.specialtiesJson, ['TILAWAH_CORRECTION']);
  const specialties = profile.hasIjazah
    ? rawSpecialties
    : rawSpecialties.filter((s) => s !== 'IJAZAH');
  return {
    id: profile.id,
    userId: profile.userId,
    headlineAr: profile.headlineAr,
    headlineEn: profile.headlineEn,
    bioAr: profile.bioAr,
    bioEn: profile.bioEn,
    country: profile.country,
    yearsExperience: profile.yearsExperience,
    hasIjazah: profile.hasIjazah,
    ijazahDetails: profile.ijazahDetails,
    ijazahCertName: profile.ijazahCertName ?? null,
    ijazahRiwayat,
    riwayat,
    specialties,
    spokenLanguages,
    isActivated: spokenLanguages.length > 0,
    isOnline: profile.isOnline,
    acceptsFreeTrial: profile.acceptsFreeTrial ?? true,
    isInActiveSession,
    isVerified: profile.isVerified,
    ratingAvg: Number(profile.ratingAvg.toFixed(2)),
    reviewCount: profile.reviewCount,
    totalSessions: profile.totalSessions,
    ratePerMinuteHalala: profile.ratePerMinuteHalala ?? 150,
    ...(includePrivatePayout
      ? {
          payoutMethod: parsedPayoutMethod,
          payoutDetails: parsedPayoutDetails,
        }
      : {}),
    bookingNoticeValue: profile.bookingNoticeValue ?? 2,
    bookingNoticeUnit: (profile.bookingNoticeUnit === 'MINUTES' ||
    profile.bookingNoticeUnit === 'DAYS'
      ? profile.bookingNoticeUnit
      : 'HOURS') as BookingNoticeUnit,
    availabilitySlots: profile.availabilitySlots?.map(
      (s): AvailabilitySlotDTO => ({
        id: s.id,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        timezone: s.timezone,
      }),
    ),
  };
}

export function serializeUser(
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    gender: string;
    preferredLocale: string;
    spokenLanguagesJson?: string;
    authProvider?: string;
    onboardingCompleted?: boolean;
    emailVerified?: boolean;
    minuteBalance?: number;
    activePlanCode?: string | null;
    planRenewsAt?: Date | null;
    avatarUrl: string | null;
    teacherProfile?: Parameters<typeof serializeTeacherProfile>[0] | null;
  },
  isInActiveSession = false,
  trialState?: { freeTrialsRemaining: number; freeTrialTeacherIds: string[] },
): UserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
    gender: user.gender as Gender,
    preferredLocale: (user.preferredLocale === 'en' ? 'en' : 'ar') as Locale,
    spokenLanguages: parseJsonArray<LanguageCode>(user.spokenLanguagesJson, ['ar']),
    authProvider:
      user.authProvider === 'GOOGLE' ||
      user.authProvider === 'APPLE' ||
      user.authProvider === 'HUAWEI'
        ? user.authProvider
        : 'LOCAL',
    onboardingCompleted: user.onboardingCompleted ?? true,
    emailVerified: user.emailVerified ?? false,
    minuteBalance: user.minuteBalance ?? 0,
    activePlanCode: user.activePlanCode ?? null,
    planRenewsAt: user.planRenewsAt ? user.planRenewsAt.toISOString() : null,
    freeTrialsRemaining: trialState?.freeTrialsRemaining ?? MAX_FREE_TRIALS_PER_STUDENT,
    freeTrialTeacherIds: trialState?.freeTrialTeacherIds ?? [],
    avatarUrl: user.avatarUrl,
    teacherProfile: user.teacherProfile
      ? serializeTeacherProfile(user.teacherProfile, isInActiveSession, true)
      : null,
  };
}

export function serializeTeacherCard(
  user: {
    id: string;
    name: string;
    gender: string;
    avatarUrl: string | null;
    teacherProfile: Parameters<typeof serializeTeacherProfile>[0];
    reviewsReceived?: Array<{
      id: string;
      sessionId: string;
      studentId: string;
      teacherId: string;
      rating: number;
      comment: string;
      createdAt: Date;
      student?: { name: string };
    }>;
  },
  isInActiveSession = false,
): TeacherCardDTO {
  return {
    id: user.id,
    name: user.name,
    gender: user.gender as Gender,
    avatarUrl: user.avatarUrl,
    profile: serializeTeacherProfile(user.teacherProfile, isInActiveSession),
    reviews: user.reviewsReceived?.map(
      (r): ReviewDTO => ({
        id: r.id,
        sessionId: r.sessionId,
        studentId: r.studentId,
        studentName: r.student?.name,
        teacherId: r.teacherId,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
      }),
    ),
  };
}

export function serializeNote(note: {
  id: string;
  sessionId: string;
  authorId: string;
  surahNumber: number;
  ayahNumber: number;
  category: string;
  text: string;
  createdAt: Date;
}): SessionNoteDTO {
  return {
    id: note.id,
    sessionId: note.sessionId,
    authorId: note.authorId,
    surahNumber: note.surahNumber,
    ayahNumber: note.ayahNumber,
    category: note.category as NoteCategory,
    text: note.text,
    createdAt: note.createdAt.toISOString(),
  };
}

export function serializeSession(session: {
  id: string;
  type: string;
  mode: string;
  isFreeTrial?: boolean;
  status: string;
  studentId: string;
  teacherId: string;
  scheduledAt: Date | null;
  startedAt: Date | null;
  endedAt: Date | null;
  durationMinutes: number;
  surahNumber: number;
  ayahFrom: number;
  ayahTo: number | null;
  studentGoal: string | null;
  goalStepsJson?: string | null;
  teacherSummary: string | null;
  nextHomework: string | null;
  tajweedErrorsJson?: string | null;
  createdAt: Date;
  student?: { id: string; name: string; gender: string; avatarUrl: string | null };
  teacher?: {
    id: string;
    name: string;
    gender: string;
    avatarUrl: string | null;
    teacherProfile?: Parameters<typeof serializeTeacherProfile>[0] | null;
  };
  notes?: Parameters<typeof serializeNote>[0][];
  review?: {
    id: string;
    sessionId: string;
    studentId: string;
    teacherId: string;
    rating: number;
    comment: string;
    createdAt: Date;
  } | null;
}): SessionDTO {
  return {
    id: session.id,
    type: session.type as SessionType,
    mode: session.mode as SessionMode,
    isFreeTrial: Boolean(session.isFreeTrial),
    status: session.status as SessionStatus,
    studentId: session.studentId,
    teacherId: session.teacherId,
    student: session.student
      ? {
          id: session.student.id,
          name: session.student.name,
          gender: session.student.gender as Gender,
          avatarUrl: session.student.avatarUrl,
        }
      : undefined,
    teacher: session.teacher
      ? {
          id: session.teacher.id,
          name: session.teacher.name,
          gender: session.teacher.gender as Gender,
          avatarUrl: session.teacher.avatarUrl,
          teacherProfile: session.teacher.teacherProfile
            ? serializeTeacherProfile(session.teacher.teacherProfile)
            : null,
        }
      : undefined,
    scheduledAt: session.scheduledAt ? session.scheduledAt.toISOString() : null,
    startedAt: session.startedAt ? session.startedAt.toISOString() : null,
    endedAt: session.endedAt ? session.endedAt.toISOString() : null,
    durationMinutes: session.durationMinutes,
    surahNumber: session.surahNumber,
    ayahFrom: session.ayahFrom,
    ayahTo: session.ayahTo,
    studentGoal: session.studentGoal,
    goalSteps: (() => {
      if (session.goalStepsJson) {
        try {
          const parsed = JSON.parse(session.goalStepsJson);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed as SessionGoalStepDTO[];
          }
        } catch {
          // fallback below
        }
      }
      return parseGoalStepsFromText(session.studentGoal);
    })(),
    teacherSummary: session.teacherSummary,
    nextHomework: session.nextHomework,
    tajweedErrors: (() => {
      if (!session.tajweedErrorsJson) return [];
      try {
        const parsed = JSON.parse(session.tajweedErrorsJson);
        return Array.isArray(parsed) ? (parsed as SessionTajweedEntryDTO[]) : [];
      } catch {
        return [];
      }
    })(),
    notes: session.notes?.map(serializeNote),
    review: session.review
      ? {
          id: session.review.id,
          sessionId: session.review.sessionId,
          studentId: session.review.studentId,
          teacherId: session.review.teacherId,
          rating: session.review.rating,
          comment: session.review.comment,
          createdAt: session.review.createdAt.toISOString(),
        }
      : null,
    createdAt: session.createdAt.toISOString(),
  };
}
