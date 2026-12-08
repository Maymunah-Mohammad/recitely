import type { SupportCategory, SupportTicketStatus } from './types';

export interface SupportCategoryMeta {
  code: SupportCategory;
  ar: string;
  en: string;
}

export const SUPPORT_CATEGORIES: SupportCategoryMeta[] = [
  { code: 'BOOKING', ar: 'الحجوزات والجلسات', en: 'Bookings & Sessions' },
  { code: 'BILLING', ar: 'الباقات والدفع', en: 'Plans & Payments' },
  { code: 'PAYOUT', ar: 'سحب أرباح المعلمين', en: 'Teacher Payouts' },
  { code: 'TECHNICAL', ar: 'مشكلة صوت أو تقنية', en: 'Audio / Technical Issue' },
  { code: 'TEACHER_APPLY', ar: 'التسجيل كمعلم أو معلمة', en: 'Joining as a Teacher' },
  { code: 'GENERAL', ar: 'استفسار عام', en: 'General Inquiry' },
];

export function getSupportCategoryMeta(code: SupportCategory): SupportCategoryMeta {
  return SUPPORT_CATEGORIES.find((c) => c.code === code) ?? SUPPORT_CATEGORIES[SUPPORT_CATEGORIES.length - 1];
}

export function getSupportStatusMeta(status: SupportTicketStatus): {
  ar: string;
  en: string;
  bg: string;
  color: string;
} {
  if (status === 'RESOLVED') {
    return { ar: 'تم الحل', en: 'Resolved', bg: '#DCFCE7', color: '#166534' };
  }
  if (status === 'IN_PROGRESS') {
    return { ar: 'قيد المعالجة', en: 'In Progress', bg: '#FEF3C7', color: '#92400E' };
  }
  return { ar: 'مفتوحة', en: 'Open', bg: '#DBEAFE', color: '#1E40AF' };
}
