import { z } from 'zod';

export const roleEnum = z.enum(['STUDENT', 'TEACHER']);
export const genderEnum = z.enum(['MALE', 'FEMALE']);
export const localeEnum = z.enum(['ar', 'en']);

export const riwayahEnum = z.enum([
  'HAFS',
  'WARSH',
  'QALUN',
  'SHUBAH',
  'DURI',
  'SUSI',
  'KHALAF',
  'KHALLAD',
  'BAZZI',
  'QUNBUL',
]);

export const specialtyEnum = z.enum([
  'TILAWAH_CORRECTION',
  'HIFZ_TASMEE',
  'TAJWEED',
  'IJAZAH',
  'KIDS',
  'BEGINNERS',
]);

export const languageEnum = z.enum([
  'ar',
  'en',
  'fr',
  'de',
  'es',
  'pt',
  'ru',
  'el',
  'ja',
  'zh',
  'ko',
  'ur',
  'tr',
  'id',
  'ms',
]);

export const tajweedRuleEnum = z.enum([
  'GHUNNAH',
  'MADD_LAZIM',
  'MADD_TABII',
  'QALQALAH',
  'IKHFA',
  'IDGHAM',
  'IZHAR',
  'TAFKHIM_TARQIQ',
  'MAKHARIJ',
  'WAQF_IBTIDA',
]);

export const sessionTajweedEntrySchema = z.object({
  ruleCode: tajweedRuleEnum,
  count: z.number().int().min(1).max(20).default(1),
});

export const sessionTypeEnum = z.enum(['INSTANT', 'SCHEDULED']);
export const sessionModeEnum = z.enum(['AUDIO', 'VIDEO']);
export const noteCategoryEnum = z.enum(['HIFZ', 'TAJWEED', 'TASHKEEL', 'GENERAL']);
export const bookingNoticeUnitEnum = z.enum(['MINUTES', 'HOURS', 'DAYS']);

export const registerSchema = z
  .object({
    name: z.string().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(6).max(100),
    role: roleEnum.default('STUDENT'),
    gender: genderEnum.default('MALE'),
    preferredLocale: localeEnum.default('ar'),
    // Languages spoken by student, or accepted student languages for teacher (required for teacher)
    spokenLanguages: z.array(languageEnum).optional(),
    // Optional teacher onboarding fields
    country: z.string().max(60).optional(),
    hasIjazah: z.boolean().optional(),
    ijazahDetails: z.string().max(300).optional(),
    ijazahCertName: z.string().max(200).optional(),
    ijazahCertData: z.string().max(8_000_000).optional(),
    ijazahRiwayat: z.array(riwayahEnum).optional(),
    riwayat: z.array(riwayahEnum).optional(),
    specialties: z.array(specialtyEnum).optional(),
    bioAr: z.string().max(600).optional(),
    bioEn: z.string().max(600).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'TEACHER' && (!data.spokenLanguages || data.spokenLanguages.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['spokenLanguages'],
        message: 'يجب تحديد لغة واحدة على الأقل تقبلها من الطلاب قبل إنشاء وتفعيل صفحة المعلم',
      });
    }
    if (data.role === 'TEACHER' && (!data.country || !data.country.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['country'],
        message: 'الرجاء اختيار الدولة',
      });
    }
    if (data.role === 'TEACHER' && data.hasIjazah && !data.ijazahCertData) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ijazahCertData'],
        message: 'يجب إرفاق شهادة الإجازة عند اختيار «معلم مجاز»',
      });
    }
    if (
      data.role === 'TEACHER' &&
      data.hasIjazah &&
      (!data.ijazahRiwayat || data.ijazahRiwayat.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ijazahRiwayat'],
        message: 'يجب تحديد رواية واحدة على الأقل مجاز فيها',
      });
    }
    if (
      data.role === 'TEACHER' &&
      !data.hasIjazah &&
      data.specialties?.includes('IJAZAH')
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['specialties'],
        message: 'خدمة «شهادة الإجازة» متاحة فقط للمعلم المجاز',
      });
    }
  });

export const updateUserLanguagesSchema = z.object({
  spokenLanguages: z.array(languageEnum).min(1),
});

export const completeOAuthOnboardingSchema = z
  .object({
    role: roleEnum,
    gender: genderEnum,
    spokenLanguages: z.array(languageEnum).min(1),
    country: z.string().max(60).optional(),
    hasIjazah: z.boolean().optional(),
    ijazahDetails: z.string().max(300).optional(),
    ijazahCertName: z.string().max(200).optional(),
    ijazahCertData: z.string().max(8_000_000).optional(),
    ijazahRiwayat: z.array(riwayahEnum).optional(),
    riwayat: z.array(riwayahEnum).optional(),
    specialties: z.array(specialtyEnum).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'TEACHER' && data.spokenLanguages.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['spokenLanguages'],
        message: 'يجب تحديد لغة واحدة على الأقل تقبلها من الطلاب قبل تفعيل صفحة المعلم',
      });
    }
    if (data.role === 'TEACHER' && (!data.country || !data.country.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['country'],
        message: 'الرجاء اختيار الدولة',
      });
    }
    if (data.role === 'TEACHER' && data.hasIjazah && !data.ijazahCertData) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ijazahCertData'],
        message: 'يجب إرفاق شهادة الإجازة عند اختيار «معلم مجاز»',
      });
    }
    if (
      data.role === 'TEACHER' &&
      data.hasIjazah &&
      (!data.ijazahRiwayat || data.ijazahRiwayat.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ijazahRiwayat'],
        message: 'يجب تحديد رواية واحدة على الأقل مجاز فيها',
      });
    }
    if (
      data.role === 'TEACHER' &&
      !data.hasIjazah &&
      data.specialties?.includes('IJAZAH')
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['specialties'],
        message: 'خدمة «شهادة الإجازة» متاحة فقط للمعلم المجاز',
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(6).max(100),
});

export const createCheckoutSchema = z.object({
  planCode: z.string().min(1),
  gateway: z.enum(['MOYASAR', 'SANDBOX']).default('MOYASAR'),
  currency: z.enum(['SAR', 'USD']).optional(),
  returnUrl: z.string().url().optional(),
});

export const teacherPayoutMethodEnum = z.enum(['SAUDI_SARIE', 'PAYPAL', 'WISE_PAYONEER']);

export const teacherPayoutDetailsSchema = z.object({
  provider: z.enum(['WISE', 'PAYONEER']).optional(),
  accountName: z.string().trim().max(120).optional(),
  email: z.string().trim().max(160).optional(),
  bankName: z.string().trim().max(120).optional(),
  iban: z.string().trim().max(64).optional(),
  country: z.string().trim().max(80).optional(),
});

export const updateTeacherProfileSchema = z.object({
  headlineAr: z.string().max(140).optional(),
  headlineEn: z.string().max(140).optional(),
  bioAr: z.string().max(800).optional(),
  bioEn: z.string().max(800).optional(),
  country: z.string().max(60).optional(),
  yearsExperience: z.number().int().min(0).max(60).optional(),
  hasIjazah: z.boolean().optional(),
  ijazahDetails: z.string().max(300).nullable().optional(),
  ijazahCertName: z.string().max(200).nullable().optional(),
  ijazahCertData: z.string().max(8_000_000).nullable().optional(),
  ijazahRiwayat: z.array(riwayahEnum).optional(),
  riwayat: z.array(riwayahEnum).min(1).optional(),
  specialties: z.array(specialtyEnum).min(1).optional(),
  spokenLanguages: z.array(languageEnum).min(1).optional(),
  acceptsFreeTrial: z.boolean().optional(),
  payoutMethod: teacherPayoutMethodEnum.nullable().optional(),
  payoutDetails: teacherPayoutDetailsSchema.nullable().optional(),
  bookingNoticeValue: z.number().int().min(0).max(365).optional(),
  bookingNoticeUnit: bookingNoticeUnitEnum.optional(),
});

export const availabilitySlotsSchema = z.object({
  slots: z.array(
    z.object({
      dayOfWeek: z.number().int().min(0).max(6),
      startTime: z.string().regex(/^\d{2}:\d{2}$/),
      endTime: z.string().regex(/^\d{2}:\d{2}$/),
      timezone: z.string().default('Asia/Riyadh'),
    }),
  ),
});

export const sessionGoalStepSchema = z.object({
  code: z.string().min(1),
  labelAr: z.string().min(1),
  labelEn: z.string().min(1),
  requiresHiddenMushaf: z.boolean(),
  completed: z.boolean(),
});

export const createSessionSchema = z.object({
  teacherId: z.string().min(1),
  type: sessionTypeEnum,
  mode: sessionModeEnum.default('AUDIO'),
  isFreeTrial: z.boolean().optional().default(false),
  scheduledAt: z.string().datetime().optional(),
  durationMinutes: z.number().int().min(10).max(90).default(20),
  surahNumber: z.number().int().min(1).max(114).default(1),
  ayahFrom: z.number().int().min(1).default(1),
  ayahTo: z.number().int().min(1).optional(),
  studentGoal: z.string().max(300).optional(),
  goalCodes: z.array(z.string()).optional(),
});

export const updateSessionGoalsSchema = z.object({
  goalSteps: z.array(sessionGoalStepSchema),
});

export const createNoteSchema = z.object({
  surahNumber: z.number().int().min(1).max(114),
  ayahNumber: z.number().int().min(1),
  category: noteCategoryEnum,
  text: z.string().min(1).max(400),
});

export const updateNoteSchema = z
  .object({
    category: noteCategoryEnum.optional(),
    text: z.string().min(1).max(400).optional(),
  })
  .refine((d) => d.category !== undefined || d.text !== undefined, {
    message: 'Nothing to update',
  });

export const completeSessionSchema = z.object({
  surahNumber: z.number().int().min(1).max(114).optional(),
  ayahFrom: z.number().int().min(1).optional(),
  ayahTo: z.number().int().min(1).optional(),
  teacherSummary: z.string().max(1000).optional(),
  nextHomework: z.string().max(400).optional(),
  tajweedErrors: z.array(sessionTajweedEntrySchema).max(15).optional(),
});

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).default(''),
});

export const reportReasonEnum = z.enum([
  'NO_SHOW_OR_LATE',
  'SHORT_SESSION',
  'AUDIO_TECH_ISSUE',
  'TEACHING_QUALITY',
  'INAPPROPRIATE_BEHAVIOR',
  'OTHER',
]);

export const reportStatusEnum = z.enum(['OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED']);

export const createSessionReportSchema = z.object({
  reason: reportReasonEnum,
  details: z.string().max(1000).default(''),
});

export const updateSessionReportSchema = z.object({
  status: reportStatusEnum,
  adminNotes: z.string().max(1000).optional(),
});

export const supportCategoryEnum = z.enum([
  'BOOKING',
  'BILLING',
  'PAYOUT',
  'TECHNICAL',
  'TEACHER_APPLY',
  'GENERAL',
]);

export const supportTicketStatusEnum = z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']);

export const createSupportTicketSchema = z.object({
  name: z.string().trim().min(2, 'الرجاء كتابة الاسم').max(100),
  email: z.string().trim().email('الرجاء إدخال بريد إلكتروني صحيح'),
  category: supportCategoryEnum.default('GENERAL'),
  subject: z.string().trim().min(3, 'الرجاء كتابة عنوان مختصر').max(140),
  message: z.string().trim().min(5, 'الرجاء كتابة تفاصيل رسالتك').max(2000),
});

export const replySupportTicketSchema = z.object({
  status: supportTicketStatusEnum,
  adminReply: z.string().trim().max(2000).optional(),
});
