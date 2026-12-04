import type { BillingPlanDTO } from './types';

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
