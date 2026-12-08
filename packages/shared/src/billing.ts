import type { BillingPlanDTO, TeacherPayoutMethod } from './types';

export interface TeacherPayoutMethodMeta {
  code: TeacherPayoutMethod;
  titleAr: string;
  titleEn: string;
  regionAr: string;
  regionEn: string;
  badgeAr: string;
  badgeEn: string;
}

export const TEACHER_PAYOUT_METHODS: TeacherPayoutMethodMeta[] = [
  {
    code: 'SAUDI_SARIE',
    titleAr: 'التحويل البنكي المحلي (سريع)',
    titleEn: 'Local Bank Transfer (SARIE)',
    regionAr: 'للمعلمين داخل السعودية — تحويل مباشر إلى حسابك البنكي المحلي عبر نظام سريع (IBAN).',
    regionEn: 'For teachers inside Saudi Arabia — direct local transfer via SARIE (Saudi IBAN).',
    badgeAr: 'داخل السعودية',
    badgeEn: 'Saudi Arabia',
  },
  {
    code: 'PAYPAL',
    titleAr: 'PayPal',
    titleEn: 'PayPal',
    regionAr: 'لمن هم في الخليج، الأردن، المغرب، أمريكا، وأوروبا.',
    regionEn: 'For teachers in the Gulf, Jordan, Morocco, US, and Europe.',
    badgeAr: 'الخليج • الأردن • المغرب • أمريكا وأوروبا',
    badgeEn: 'Gulf • Jordan • Morocco • US & Europe',
  },
  {
    code: 'WISE_PAYONEER',
    titleAr: 'Wise أو Payoneer (تحويل بنكي دولي/محلي)',
    titleEn: 'Wise or Payoneer (International / Local Bank)',
    regionAr:
      'يحل مشكلة باكستان، مصر، تونس، والجزائر؛ حيث يستلم المعلم أمواله مباشرة في حسابه البنكي المحلي بعملة بلده.',
    regionEn:
      'Solves payouts for Pakistan, Egypt, Tunisia, and Algeria — receive funds directly in your local bank account in your local currency.',
    badgeAr: 'مصر • باكستان • تونس • الجزائر ودولي',
    badgeEn: 'Egypt • Pakistan • Tunisia • Algeria & Global',
  },
];

export function getPayoutMethodMeta(code: TeacherPayoutMethod): TeacherPayoutMethodMeta {
  return TEACHER_PAYOUT_METHODS.find((m) => m.code === code) ?? TEACHER_PAYOUT_METHODS[0];
}

export const BILLING_PLANS: BillingPlanDTO[] = [
  // Monthly Minute Subscriptions (Cambly-style)
  {
    code: 'PLAN_60_MONTHLY',
    type: 'SUBSCRIPTION',
    minutes: 60,
    priceSarHalala: 9900,
    priceUsdCents: 2600,
    nameAr: 'باقة البداية الشهرية',
    nameEn: 'Starter Monthly',
    descAr: '60 دقيقة شهرياً — مثالية للمراجعة الأسبوعية وتصحيح التلاوة (3 جلسات × 20 د)',
    descEn: '60 minutes / month — ideal for weekly revision and Tilawah correction',
    badgeAr: null,
    badgeEn: null,
  },
  {
    code: 'PLAN_150_MONTHLY',
    type: 'SUBSCRIPTION',
    minutes: 150,
    priceSarHalala: 21900,
    priceUsdCents: 5800,
    nameAr: 'باقة الإتقان الشهرية',
    nameEn: 'Mastery Monthly',
    descAr: '150 دقيقة شهرياً — الأنسب للحفظ المنتظم وإتقان التجويد (جلستان أسبوعياً)',
    descEn: '150 minutes / month — best for consistent Hifz and Tajweed progress',
    badgeAr: 'الأكثر اختياراً',
    badgeEn: 'Most Popular',
  },
  {
    code: 'PLAN_300_MONTHLY',
    type: 'SUBSCRIPTION',
    minutes: 300,
    priceSarHalala: 39900,
    priceUsdCents: 10600,
    nameAr: 'باقة الحفّاظ وختمة الإجازة',
    nameEn: 'Hifz & Ijazah Monthly',
    descAr: '300 دقيقة شهرياً — مسار مكثّف للحفظ اليومي أو ختمة الإجازة السندية',
    descEn: '300 minutes / month — intensive track for daily Hifz or Ijazah Khatmah',
    badgeAr: 'أفضل قيمة للدقيقة',
    badgeEn: 'Best Value',
  },
  // No-Expiry Top-Up Minute Packs
  {
    code: 'TOPUP_30',
    type: 'TOPUP',
    minutes: 30,
    priceSarHalala: 5900,
    priceUsdCents: 1600,
    nameAr: 'شحن إضافي — 30 دقيقة',
    nameEn: 'Top-Up — 30 Minutes',
    descAr: 'دقائق إضافية بصلاحية مفتوحة لا تنتهي، تُضاف فوراً إلى رصيدك',
    descEn: 'Extra minutes that never expire, added immediately to your wallet',
    badgeAr: null,
    badgeEn: null,
  },
  {
    code: 'TOPUP_60',
    type: 'TOPUP',
    minutes: 60,
    priceSarHalala: 10900,
    priceUsdCents: 2900,
    nameAr: 'شحن إضافي — 60 دقيقة',
    nameEn: 'Top-Up — 60 Minutes',
    descAr: 'ساعة كاملة من التسميع المباشر بصلاحية مفتوحة بدون التزام شهري',
    descEn: 'Full hour of live recitation with no expiry and no monthly commitment',
    badgeAr: null,
    badgeEn: null,
  },
  {
    code: 'TOPUP_120',
    type: 'TOPUP',
    minutes: 120,
    priceSarHalala: 19900,
    priceUsdCents: 5300,
    nameAr: 'شحن إضافي — 120 دقيقة',
    nameEn: 'Top-Up — 120 Minutes',
    descAr: 'ساعتان بصلاحية مفتوحة — مثالية للاستعداد للاختبارات أو مراجعة الأجزاء',
    descEn: 'Two full hours with no expiry — great for intensive revision',
    badgeAr: 'توفير 16%',
    badgeEn: 'Save 16%',
  },
];

export function getBillingPlan(code: string): BillingPlanDTO | undefined {
  return BILLING_PLANS.find((p) => p.code === code);
}

export function formatMoney(amountMinor: number, currency: 'SAR' | 'USD', locale: 'ar' | 'en'): string {
  const major = (amountMinor / 100).toFixed(amountMinor % 100 === 0 ? 0 : 2);
  if (currency === 'SAR') {
    return locale === 'ar' ? `${major} ر.س` : `SAR ${major}`;
  }
  return `$${major}`;
}
