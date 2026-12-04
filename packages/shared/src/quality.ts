import type {
  Locale,
  QualityAlertCode,
  ReportReason,
  ReportStatus,
  StudentActivityStatus,
} from './types';

export const REPORT_REASONS_LIST: Array<{
  code: ReportReason;
  ar: string;
  en: string;
}> = [
  {
    code: 'NO_SHOW_OR_LATE',
    ar: 'تأخر أو عدم حضور للجلسة',
    en: 'Late arrival or no-show',
  },
  {
    code: 'SHORT_SESSION',
    ar: 'انتهاء الجلسة قبل وقتها',
    en: 'Session ended too early',
  },
  {
    code: 'AUDIO_TECH_ISSUE',
    ar: 'مشكلة تقنية في الصوت أو الاتصال',
    en: 'Audio or connection problem',
  },
  {
    code: 'TEACHING_QUALITY',
    ar: 'ملاحظة على جودة التسميع أو التعليم',
    en: 'Teaching or recitation quality concern',
  },
  {
    code: 'INAPPROPRIATE_BEHAVIOR',
    ar: 'سلوك غير لائق',
    en: 'Inappropriate behavior',
  },
  {
    code: 'OTHER',
    ar: 'ملاحظة أخرى',
    en: 'Other issue',
  },
];

export function getReportReasonLabel(code: ReportReason | string, locale: Locale): string {
  const found = REPORT_REASONS_LIST.find((r) => r.code === code);
  return found ? found[locale] : code;
}

export function getReportStatusMeta(
  status: ReportStatus | string,
  locale: Locale,
): { label: string; cls: string } {
  if (status === 'OPEN') {
    return {
      label: locale === 'ar' ? 'بلاغ مفتوح' : 'Open',
      cls: 'bg-red-100 text-red-900',
    };
  }
  if (status === 'REVIEWING') {
    return {
      label: locale === 'ar' ? 'قيد المراجعة' : 'Reviewing',
      cls: 'bg-amber-100 text-amber-950',
    };
  }
  if (status === 'RESOLVED') {
    return {
      label: locale === 'ar' ? 'تم الحل' : 'Resolved',
      cls: 'bg-emerald-100 text-emerald-950',
    };
  }
  return {
    label: locale === 'ar' ? 'مغلق' : 'Dismissed',
    cls: 'bg-stone-200 text-stone-700',
  };
}

export function getQualityAlertMeta(
  code: QualityAlertCode,
  locale: Locale,
): { label: string; cls: string } {
  switch (code) {
    case 'OPEN_REPORT':
      return {
        label: locale === 'ar' ? 'بلاغ مفتوح' : 'Open Report',
        cls: 'bg-red-100 text-red-900',
      };
    case 'LOW_RATING':
      return {
        label: locale === 'ar' ? 'تقييم منخفض' : 'Low Rating',
        cls: 'bg-red-100 text-red-900',
      };
    case 'SHORT_SESSION':
      return {
        label: locale === 'ar' ? 'جلسة قصيرة جداً' : 'Ended Early',
        cls: 'bg-amber-100 text-amber-950',
      };
    case 'TEACHER_LATE':
      return {
        label: locale === 'ar' ? 'تأخر عن الموعد' : 'Late Join',
        cls: 'bg-amber-100 text-amber-950',
      };
    case 'NO_FEEDBACK':
      return {
        label: locale === 'ar' ? 'بدون ملاحظات أو ملخص' : 'No Notes / Summary',
        cls: 'bg-stone-200 text-stone-800',
      };
    case 'DECLINED_OR_CANCELLED':
      return {
        label: locale === 'ar' ? 'ملغاة أو مرفوضة' : 'Cancelled / Declined',
        cls: 'bg-stone-200 text-stone-800',
      };
  }
}

export function getStudentActivityMeta(
  status: StudentActivityStatus,
  locale: Locale,
): { label: string; cls: string } {
  switch (status) {
    case 'ACTIVE':
      return {
        label: locale === 'ar' ? 'نشط' : 'Active',
        cls: 'bg-emerald-100 text-emerald-900',
      };
    case 'AT_RISK':
      return {
        label: locale === 'ar' ? 'معرض للتسرب' : 'At Risk',
        cls: 'bg-amber-100 text-amber-950',
      };
    case 'INACTIVE':
      return {
        label: locale === 'ar' ? 'متوقف' : 'Inactive',
        cls: 'bg-stone-200 text-stone-700',
      };
    case 'NEW':
      return {
        label: locale === 'ar' ? 'جديد' : 'New',
        cls: 'bg-indigo-100 text-indigo-950',
      };
  }
}
