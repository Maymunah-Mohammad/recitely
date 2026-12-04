import type {
  BookingNoticeUnit,
  LanguageCode,
  Locale,
  NoteCategory,
  RiwayahCode,
  SessionDTO,
  SessionGoalStepDTO,
  SpecialtyCode,
  StudentMushafMapDTO,
  SurahMasteryItemDTO,
  TajweedRuleCode,
} from './types';

export interface SurahMeta {
  number: number;
  nameAr: string;
  nameEn: string;
  ayahCount: number;
}

export interface AyahItem {
  numberInSurah: number;
  text: string;
}

export const RIWAYAT_LIST: Array<{ code: RiwayahCode; ar: string; en: string }> = [
  { code: 'HAFS', ar: 'حفص عن عاصم', en: 'Hafs an Asim' },
  { code: 'WARSH', ar: 'ورش عن نافع', en: 'Warsh an Nafi' },
  { code: 'QALUN', ar: 'قالون عن نافع', en: 'Qalun an Nafi' },
  { code: 'SHUBAH', ar: 'شعبة عن عاصم', en: 'Shubah an Asim' },
  { code: 'DURI', ar: 'الدوري عن أبي عمرو', en: 'Al-Duri an Abi Amr' },
  { code: 'SUSI', ar: 'السوسي عن أبي عمرو', en: 'As-Susi an Abi Amr' },
  { code: 'KHALAF', ar: 'خلف عن حمزة', en: 'Khalaf an Hamzah' },
  { code: 'KHALLAD', ar: 'خلاد عن حمزة', en: 'Khallad an Hamzah' },
  { code: 'BAZZI', ar: 'البزي عن ابن كثير', en: 'Al-Bazzi an Ibn Kathir' },
  { code: 'QUNBUL', ar: 'قنبل عن ابن كثير', en: 'Qunbul an Ibn Kathir' },
];

export const COUNTRIES_LIST: Array<{ ar: string; en: string }> = [
  // Arab Countries
  { ar: 'السعودية', en: 'Saudi Arabia' },
  { ar: 'الإمارات', en: 'United Arab Emirates' },
  { ar: 'الكويت', en: 'Kuwait' },
  { ar: 'قطر', en: 'Qatar' },
  { ar: 'البحرين', en: 'Bahrain' },
  { ar: 'عُمان', en: 'Oman' },
  { ar: 'اليمن', en: 'Yemen' },
  { ar: 'مصر', en: 'Egypt' },
  { ar: 'الأردن', en: 'Jordan' },
  { ar: 'فلسطين', en: 'Palestine' },
  { ar: 'سوريا', en: 'Syria' },
  { ar: 'لبنان', en: 'Lebanon' },
  { ar: 'العراق', en: 'Iraq' },
  { ar: 'المغرب', en: 'Morocco' },
  { ar: 'الجزائر', en: 'Algeria' },
  { ar: 'تونس', en: 'Tunisia' },
  { ar: 'ليبيا', en: 'Libya' },
  { ar: 'السودان', en: 'Sudan' },
  { ar: 'موريتانيا', en: 'Mauritania' },
  { ar: 'الصومال', en: 'Somalia' },
  // Islamic & International Countries
  { ar: 'تركيا', en: 'Turkey' },
  { ar: 'باكستان', en: 'Pakistan' },
  { ar: 'الهند', en: 'India' },
  { ar: 'بنغلاديش', en: 'Bangladesh' },
  { ar: 'إندونيسيا', en: 'Indonesia' },
  { ar: 'ماليزيا', en: 'Malaysia' },
  { ar: 'نيجيريا', en: 'Nigeria' },
  { ar: 'السنغال', en: 'Senegal' },
  { ar: 'البوسنة والهرسك', en: 'Bosnia and Herzegovina' },
  { ar: 'ألبانيا', en: 'Albania' },
  { ar: 'المملكة المتحدة', en: 'United Kingdom' },
  { ar: 'الولايات المتحدة', en: 'United States' },
  { ar: 'كندا', en: 'Canada' },
  { ar: 'أستراليا', en: 'Australia' },
  { ar: 'فرنسا', en: 'France' },
  { ar: 'ألمانيا', en: 'Germany' },
  { ar: 'إسبانيا', en: 'Spain' },
  { ar: 'البرتغال', en: 'Portugal' },
  { ar: 'إيطاليا', en: 'Italy' },
  { ar: 'هولندا', en: 'Netherlands' },
  { ar: 'بلجيكا', en: 'Belgium' },
  { ar: 'السويد', en: 'Sweden' },
  { ar: 'النرويج', en: 'Norway' },
  { ar: 'روسيا', en: 'Russia' },
  { ar: 'اليونان', en: 'Greece' },
  { ar: 'اليابان', en: 'Japan' },
  { ar: 'الصين', en: 'China' },
  { ar: 'كوريا الجنوبية', en: 'South Korea' },
  { ar: 'البرازيل', en: 'Brazil' },
  { ar: 'جنوب أفريقيا', en: 'South Africa' },
  { ar: 'دولة أخرى', en: 'Other Country' },
];

export const SPECIALTIES_LIST: Array<{ code: SpecialtyCode; ar: string; en: string }> = [
  { code: 'TILAWAH_CORRECTION', ar: 'تحسين القراءة', en: 'Better Reading' },
  { code: 'HIFZ_TASMEE', ar: 'الحفظ والتسميع', en: 'Memorizing' },
  { code: 'TAJWEED', ar: 'تعلم التجويد', en: 'Tajweed Rules' },
  { code: 'IJAZAH', ar: 'شهادة الإجازة', en: 'Ijazah Certificate' },
  { code: 'KIDS', ar: 'تعليم الأطفال', en: 'Kids Lessons' },
  { code: 'BEGINNERS', ar: 'للمبتدئين', en: 'For Beginners' },
];

export const LANGUAGES_LIST: Array<{ code: LanguageCode; ar: string; en: string }> = [
  { code: 'ar', ar: 'العربية', en: 'Arabic' },
  { code: 'en', ar: 'الإنجليزية', en: 'English' },
  { code: 'fr', ar: 'الفرنسية', en: 'French' },
  { code: 'de', ar: 'الألمانية', en: 'German' },
  { code: 'es', ar: 'الإسبانية', en: 'Spanish' },
  { code: 'pt', ar: 'البرتغالية', en: 'Portuguese' },
  { code: 'ru', ar: 'الروسية', en: 'Russian' },
  { code: 'el', ar: 'اليونانية', en: 'Greek' },
  { code: 'ja', ar: 'اليابانية', en: 'Japanese' },
  { code: 'zh', ar: 'الصينية', en: 'Chinese' },
  { code: 'ko', ar: 'الكورية', en: 'Korean' },
  { code: 'ur', ar: 'الأردية', en: 'Urdu' },
  { code: 'tr', ar: 'التركية', en: 'Turkish' },
  { code: 'id', ar: 'الإندونيسية', en: 'Indonesian' },
  { code: 'ms', ar: 'الملايوية', en: 'Malay' },
];

export const TAJWEED_RULES_LIST: Array<{
  code: TajweedRuleCode;
  ar: string;
  en: string;
  color: string;
  bg: string;
}> = [
  { code: 'GHUNNAH', ar: 'الغنّة', en: 'Ghunnah', color: '#065F46', bg: '#D1FAE5' },
  { code: 'MADD_LAZIM', ar: 'المد اللازم والفرعي', en: 'Madd Lazim / Secondary', color: '#92400E', bg: '#FEF3C7' },
  { code: 'MADD_TABII', ar: 'المد الطبيعي', en: 'Natural Madd', color: '#B45309', bg: '#FFEDD5' },
  { code: 'QALQALAH', ar: 'القلقلة', en: 'Qalqalah', color: '#3730A3', bg: '#E0E7FF' },
  { code: 'IKHFA', ar: 'الإخفاء', en: 'Ikhfa', color: '#6B21A8', bg: '#F3E8FF' },
  { code: 'IDGHAM', ar: 'الإدغام', en: 'Idgham', color: '#155E75', bg: '#CFFAFE' },
  { code: 'IZHAR', ar: 'الإظهار', en: 'Izhar', color: '#1E40AF', bg: '#DBEAFE' },
  { code: 'TAFKHIM_TARQIQ', ar: 'التفخيم والترقيق', en: 'Heavy & Light Letters', color: '#9A3412', bg: '#FEE2E2' },
  { code: 'MAKHARIJ', ar: 'مخارج الحروف', en: 'Articulation Points', color: '#831843', bg: '#FCE7F3' },
  { code: 'WAQF_IBTIDA', ar: 'الوقف والابتداء', en: 'Stopping & Starting', color: '#3F6212', bg: '#ECFCCB' },
];

export function getTajweedRuleMeta(code: TajweedRuleCode | string) {
  return (
    TAJWEED_RULES_LIST.find((r) => r.code === code) ?? {
      code: 'GHUNNAH' as TajweedRuleCode,
      ar: String(code),
      en: String(code),
      color: '#065F46',
      bg: '#D1FAE5',
    }
  );
}

export const NOTE_CATEGORIES: Array<{
  code: NoteCategory;
  ar: string;
  en: string;
  color: string;
  bg: string;
}> = [
  { code: 'TAJWEED', ar: 'تجويد', en: 'Tajweed', color: '#8A4500', bg: '#FEF3C7' },
  { code: 'HIFZ', ar: 'حفظ', en: 'Memory', color: '#991B1B', bg: '#FEE2E2' },
  { code: 'TASHKEEL', ar: 'حركات وتشكيل', en: 'Vowels', color: '#5B21B6', bg: '#EDE9FE' },
  { code: 'GENERAL', ar: 'نصيحة عامة', en: 'Tip', color: '#0F5132', bg: '#DCFCE7' },
];

export const FREE_TRIAL_DURATION_MINUTES = 10;
export const MAX_FREE_TRIALS_PER_STUDENT = 2;

export const DAYS_OF_WEEK: Array<{ day: number; ar: string; en: string }> = [
  { day: 0, ar: 'الأحد', en: 'Sunday' },
  { day: 1, ar: 'الاثنين', en: 'Monday' },
  { day: 2, ar: 'الثلاثاء', en: 'Tuesday' },
  { day: 3, ar: 'الأربعاء', en: 'Wednesday' },
  { day: 4, ar: 'الخميس', en: 'Thursday' },
  { day: 5, ar: 'الجمعة', en: 'Friday' },
  { day: 6, ar: 'السبت', en: 'Saturday' },
];

export type CalendarSystem = 'hijri' | 'gregorian';

export const SESSION_GOAL_PRESETS: Array<{
  code: string;
  ar: string;
  en: string;
  baseMinutes: number;
  minutesPerWajh: number;
  requiresHiddenMushaf: boolean;
}> = [
  {
    code: 'NEW_HIFZ',
    ar: 'تسميع حفظ جديد',
    en: 'Recite New Memorization',
    baseMinutes: 5,
    minutesPerWajh: 9,
    requiresHiddenMushaf: true,
  },
  {
    code: 'REVISION',
    ar: 'مراجعة ما حفظته',
    en: 'Review What I Memorized',
    baseMinutes: 5,
    minutesPerWajh: 5,
    requiresHiddenMushaf: true,
  },
  {
    code: 'TILAWAH',
    ar: 'تحسين القراءة',
    en: 'Improve Reading',
    baseMinutes: 5,
    minutesPerWajh: 10,
    requiresHiddenMushaf: false,
  },
  {
    code: 'TAJWEED',
    ar: 'تعلم أحكام التجويد',
    en: 'Practice Tajweed Rules',
    baseMinutes: 7,
    minutesPerWajh: 8,
    requiresHiddenMushaf: false,
  },
  {
    code: 'MAKHARIJ',
    ar: 'نطق الحروف بشكل صحيح',
    en: 'Pronounce Letters Clearly',
    baseMinutes: 8,
    minutesPerWajh: 8,
    requiresHiddenMushaf: false,
  },
  {
    code: 'IJAZAH',
    ar: 'قراءة لشهادة الإجازة',
    en: 'Read for Ijazah Certificate',
    baseMinutes: 10,
    minutesPerWajh: 12,
    requiresHiddenMushaf: false,
  },
];

export function buildGoalStepsFromCodes(codes: string[]): SessionGoalStepDTO[] {
  const steps: SessionGoalStepDTO[] = [];
  for (const code of codes) {
    const preset = SESSION_GOAL_PRESETS.find((g) => g.code === code);
    if (preset && !steps.some((s) => s.code === preset.code)) {
      steps.push({
        code: preset.code,
        labelAr: preset.ar,
        labelEn: preset.en,
        requiresHiddenMushaf: preset.requiresHiddenMushaf,
        completed: false,
      });
    }
  }
  return steps;
}

export function parseGoalStepsFromText(studentGoal?: string | null): SessionGoalStepDTO[] {
  if (!studentGoal) return [];
  const lower = studentGoal.toLowerCase();
  const found: Array<{ index: number; preset: (typeof SESSION_GOAL_PRESETS)[number] }> = [];

  for (const preset of SESSION_GOAL_PRESETS) {
    const idxAr = studentGoal.indexOf(preset.ar);
    const idxEn = lower.indexOf(preset.en.toLowerCase());
    const idx = idxAr >= 0 ? idxAr : idxEn;
    if (idx >= 0) {
      found.push({ index: idx, preset });
    }
  }

  found.sort((a, b) => a.index - b.index);
  if (found.length > 0) {
    return found.map(({ preset }) => ({
      code: preset.code,
      labelAr: preset.ar,
      labelEn: preset.en,
      requiresHiddenMushaf: preset.requiresHiddenMushaf,
      completed: false,
    }));
  }

  return [
    {
      code: 'CUSTOM',
      labelAr: studentGoal,
      labelEn: studentGoal,
      requiresHiddenMushaf: isHifzRecitationGoal(studentGoal),
      completed: false,
    },
  ];
}

export function getActiveGoalStep(steps: SessionGoalStepDTO[]): SessionGoalStepDTO | null {
  if (!steps || steps.length === 0) return null;
  return steps.find((s) => !s.completed) ?? null;
}

export function shouldHideMushafForSteps(
  steps: SessionGoalStepDTO[] | undefined,
  fallbackStudentGoal?: string | null,
): boolean {
  if (steps && steps.length > 0) {
    const active = getActiveGoalStep(steps);
    if (active) return active.requiresHiddenMushaf;
    // All steps done -> show Mushaf for review/closing
    return false;
  }
  return isHifzRecitationGoal(fallbackStudentGoal);
}

export type RecitationUnit = 'AWJUH' | 'AYAHS';

/**
 * Estimates recommended session duration (15..90 min, rounded to nearest 5 min)
 * automatically from selected session goals and recitation amount (Awjuh/Pages or Ayahs).
 */
export function estimateSessionDuration(params: {
  goalCodes: string[];
  unit: RecitationUnit;
  quantity: number;
}): number {
  const { goalCodes, unit, quantity } = params;
  const matched = SESSION_GOAL_PRESETS.filter((g) => goalCodes.includes(g.code));
  const activeGoals = matched.length > 0 ? matched : [SESSION_GOAL_PRESETS[2]]; // default Tilawah

  // Use the most thorough pace among chosen goals, plus a small extra buffer for each additional goal
  const maxPerWajh = Math.max(...activeGoals.map((g) => g.minutesPerWajh));
  const maxBase = Math.max(...activeGoals.map((g) => g.baseMinutes));
  const multiGoalBonus = (activeGoals.length - 1) * 5;

  // Approximate 1 Wajh (Mushaf page) ≈ 10 medium ayahs
  const effectiveAwjuh =
    unit === 'AWJUH' ? Math.max(0.5, quantity) : Math.max(0.3, quantity / 10);

  const rawMinutes = maxBase + multiGoalBonus + effectiveAwjuh * maxPerWajh;
  const rounded = Math.ceil(rawMinutes / 5) * 5;
  return Math.max(15, Math.min(90, rounded));
}

/**
 * Determines whether a session should start in blind Hifz recitation mode
 * (verses hidden for the student unless revealed by the teacher) based on session goals.
 */
export function isHifzRecitationGoal(studentGoal?: string | null): boolean {
  if (!studentGoal) return false;
  const normalized = studentGoal.toLowerCase();
  const hifzKeywords = [
    'تسميع حفظ جديد',
    'مراجعة محفوظ سابق',
    'تسميع',
    'حفظ',
    'مراجعة',
    'new hifz',
    'hifz revision',
    'memorization',
  ];
  return hifzKeywords.some((kw) => normalized.includes(kw));
}

export interface FormattedCalendarDay {
  isoDate: string; // YYYY-MM-DD
  dayOfWeek: number;
  weekday: string;
  dayNumber: string;
  monthShort: string;
  fullLabel: string;
}

export function formatCalendarDay(
  date: Date,
  calendar: CalendarSystem,
  locale: Locale,
): FormattedCalendarDay {
  const isoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;

  const localeTag =
    calendar === 'hijri'
      ? locale === 'ar'
        ? 'ar-SA-u-ca-islamic-umalqura'
        : 'en-US-u-ca-islamic-umalqura'
      : locale === 'ar'
        ? 'ar-SA-u-ca-gregory'
        : 'en-US';

  const makeFormatter = (opts: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat(localeTag, opts);
    } catch {
      return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : 'en-US', opts);
    }
  };

  const weekday = makeFormatter({ weekday: 'short' }).format(date);
  const dayNumber = makeFormatter({ day: 'numeric' }).format(date);
  const monthShort = makeFormatter({ month: 'short' }).format(date);
  const fullLabel = makeFormatter({
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  return {
    isoDate,
    dayOfWeek: date.getDay(),
    weekday,
    dayNumber,
    monthShort,
    fullLabel,
  };
}

export function getUpcomingDates(count = 10): Date[] {
  const list: Date[] = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    list.push(d);
  }
  return list;
}

export function formatTimeSlotLabel(time24: string, locale: Locale): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr || 0);
  const period = h >= 12 ? (locale === 'ar' ? 'م' : 'PM') : locale === 'ar' ? 'ص' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function generateTimeSlotsForDay(
  availabilitySlots: Array<{ dayOfWeek: number; startTime: string; endTime: string }> | undefined,
  dayOfWeek: number,
): { times: string[]; isTeacherScheduledDay: boolean } {
  const matching = (availabilitySlots ?? []).filter((s) => s.dayOfWeek === dayOfWeek);
  if (matching.length === 0) {
    return {
      times: ['09:00', '11:00', '14:00', '16:00', '18:00', '20:00', '21:00'],
      isTeacherScheduledDay: false,
    };
  }

  const timesSet = new Set<string>();
  for (const slot of matching) {
    const [sh, sm] = slot.startTime.split(':').map(Number);
    const [eh, em] = slot.endTime.split(':').map(Number);
    let cur = sh * 60 + (sm || 0);
    const end = eh * 60 + (em || 0);
    while (cur < end && timesSet.size < 16) {
      const hh = String(Math.floor(cur / 60)).padStart(2, '0');
      const mm = String(cur % 60).padStart(2, '0');
      timesSet.add(`${hh}:${mm}`);
      cur += 60;
    }
  }

  return {
    times: Array.from(timesSet).sort(),
    isTeacherScheduledDay: true,
  };
}

export const BOOKING_NOTICE_UNITS: Array<{
  code: BookingNoticeUnit;
  ar: string;
  en: string;
}> = [
  { code: 'MINUTES', ar: 'دقيقة', en: 'Minutes' },
  { code: 'HOURS', ar: 'ساعة', en: 'Hours' },
  { code: 'DAYS', ar: 'يوم', en: 'Days' },
];

export function getBookingNoticeMinutes(
  value: number | undefined,
  unit: BookingNoticeUnit | undefined,
): number {
  const safeVal = Math.max(0, Number(value ?? 0));
  if (safeVal === 0) return 0;
  switch (unit) {
    case 'DAYS':
      return safeVal * 24 * 60;
    case 'HOURS':
      return safeVal * 60;
    case 'MINUTES':
    default:
      return safeVal;
  }
}

export function formatBookingNotice(
  value: number | undefined,
  unit: BookingNoticeUnit | undefined,
  locale: Locale,
): string {
  const v = Math.max(0, Number(value ?? 0));
  const u: BookingNoticeUnit = unit ?? 'HOURS';

  if (v === 0) {
    return locale === 'ar' ? 'بدون مهلة مسبقة (حجز فوري)' : 'No advance notice required';
  }

  if (locale === 'en') {
    const singular = u === 'DAYS' ? 'day' : u === 'HOURS' ? 'hour' : 'minute';
    const plural = u === 'DAYS' ? 'days' : u === 'HOURS' ? 'hours' : 'minutes';
    return `${v} ${v === 1 ? singular : plural}`;
  }

  if (u === 'DAYS') {
    if (v === 1) return 'يوم واحد';
    if (v === 2) return 'يومين';
    if (v <= 10) return `${v} أيام`;
    return `${v} يوماً`;
  }
  if (u === 'HOURS') {
    if (v === 1) return 'ساعة واحدة';
    if (v === 2) return 'ساعتين';
    if (v <= 10) return `${v} ساعات`;
    return `${v} ساعة`;
  }
  if (v === 1) return 'دقيقة واحدة';
  if (v === 2) return 'دقيقتين';
  if (v <= 10) return `${v} دقائق`;
  return `${v} دقيقة`;
}

export function isTimeSlotEligible(
  dateObj: Date,
  time24: string,
  minNoticeMinutes: number,
  nowMs = Date.now(),
): boolean {
  const [hh, mm] = time24.split(':').map(Number);
  const slotDate = new Date(dateObj);
  slotDate.setHours(hh || 0, mm || 0, 0, 0);
  const minAllowedMs = nowMs + Math.max(0, minNoticeMinutes) * 60_000;
  return slotDate.getTime() >= minAllowedMs;
}

export interface SessionAccessState {
  canJoin: boolean;
  reason: 'READY' | 'TOO_EARLY' | 'ENDED';
  minutesUntilOpen: number;
}

/**
 * Scheduled session rooms only open 5 minutes before scheduledAt.
 * Active, ringing, or instant sessions are immediately joinable.
 */
export function getSessionAccessState(
  session: {
    type?: string;
    status: string;
    scheduledAt?: string | null;
    durationMinutes?: number;
  },
  nowMs = Date.now(),
): SessionAccessState {
  if (
    session.status === 'COMPLETED' ||
    session.status === 'CANCELLED' ||
    session.status === 'DECLINED'
  ) {
    return { canJoin: false, reason: 'ENDED', minutesUntilOpen: 0 };
  }

  if (session.status === 'ACTIVE' || session.status === 'RINGING' || session.type === 'INSTANT') {
    return { canJoin: true, reason: 'READY', minutesUntilOpen: 0 };
  }

  if (session.status === 'SCHEDULED' && session.scheduledAt) {
    const startMs = new Date(session.scheduledAt).getTime();
    const openWindowMs = startMs - 5 * 60_000; // Opens 5 minutes before lesson time
    if (nowMs < openWindowMs) {
      const minutesUntilOpen = Math.max(1, Math.ceil((startMs - nowMs) / 60_000));
      return { canJoin: false, reason: 'TOO_EARLY', minutesUntilOpen };
    }
  }

  return { canJoin: true, reason: 'READY', minutesUntilOpen: 0 };
}

export function formatMinutesRemaining(totalMinutes: number, locale: Locale): string {
  const mins = Math.max(1, Math.round(totalMinutes));
  const days = Math.floor(mins / (60 * 24));
  const hours = Math.floor((mins % (60 * 24)) / 60);
  const remMins = mins % 60;

  if (locale === 'en') {
    if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
    if (hours > 0) return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
    return `${remMins}m`;
  }

  if (days > 0) {
    const dStr = days === 1 ? 'يوم' : days === 2 ? 'يومين' : `${days} أيام`;
    return hours > 0 ? `${dStr} و${hours} س` : dStr;
  }
  if (hours > 0) {
    const hStr = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : `${hours} ساعات`;
    return remMins > 0 ? `${hStr} و${remMins} د` : hStr;
  }
  return `${remMins} دقيقة`;
}

export function getRiwayahLabel(code: RiwayahCode, locale: Locale): string {
  const found = RIWAYAT_LIST.find((r) => r.code === code);
  return found ? found[locale] : code;
}

export function getSpecialtyLabel(code: SpecialtyCode, locale: Locale): string {
  const found = SPECIALTIES_LIST.find((s) => s.code === code);
  return found ? found[locale] : code;
}

export function getLanguageLabel(code: LanguageCode, locale: Locale): string {
  const found = LANGUAGES_LIST.find((l) => l.code === code);
  return found ? found[locale] : code;
}

/**
 * Checks whether a student and teacher share at least one accepted language.
 * If the teacher has not configured accepted languages yet, nobody can register.
 */
export function hasCommonLanguage(
  studentLanguages: LanguageCode[] | undefined,
  teacherAcceptedLanguages: LanguageCode[] | undefined,
): { compatible: boolean; commonLanguages: LanguageCode[] } {
  const tLangs = teacherAcceptedLanguages ?? [];
  if (tLangs.length === 0) {
    return { compatible: false, commonLanguages: [] };
  }
  const sLangs = studentLanguages ?? [];
  if (sLangs.length === 0) {
    return { compatible: true, commonLanguages: [] };
  }
  const commonLanguages = sLangs.filter((lang) => tLangs.includes(lang));
  return {
    compatible: commonLanguages.length > 0,
    commonLanguages,
  };
}

export function getNoteCategoryMeta(code: NoteCategory) {
  return NOTE_CATEGORIES.find((c) => c.code === code) ?? NOTE_CATEGORIES[3];
}

export const SURAHS: SurahMeta[] = [
  { number: 1, nameAr: 'الفاتحة', nameEn: 'Al-Fatihah', ayahCount: 7 },
  { number: 2, nameAr: 'البقرة', nameEn: 'Al-Baqarah', ayahCount: 286 },
  { number: 3, nameAr: 'آل عمران', nameEn: 'Ali Imran', ayahCount: 200 },
  { number: 4, nameAr: 'النساء', nameEn: 'An-Nisa', ayahCount: 176 },
  { number: 5, nameAr: 'المائدة', nameEn: 'Al-Maidah', ayahCount: 120 },
  { number: 6, nameAr: 'الأنعام', nameEn: 'Al-Anam', ayahCount: 165 },
  { number: 7, nameAr: 'الأعراف', nameEn: 'Al-Araf', ayahCount: 206 },
  { number: 8, nameAr: 'الأنفال', nameEn: 'Al-Anfal', ayahCount: 75 },
  { number: 9, nameAr: 'التوبة', nameEn: 'At-Tawbah', ayahCount: 129 },
  { number: 10, nameAr: 'يونس', nameEn: 'Yunus', ayahCount: 109 },
  { number: 11, nameAr: 'هود', nameEn: 'Hud', ayahCount: 123 },
  { number: 12, nameAr: 'يوسف', nameEn: 'Yusuf', ayahCount: 111 },
  { number: 13, nameAr: 'الرعد', nameEn: 'Ar-Rad', ayahCount: 43 },
  { number: 14, nameAr: 'إبراهيم', nameEn: 'Ibrahim', ayahCount: 52 },
  { number: 15, nameAr: 'الحجر', nameEn: 'Al-Hijr', ayahCount: 99 },
  { number: 16, nameAr: 'النحل', nameEn: 'An-Nahl', ayahCount: 128 },
  { number: 17, nameAr: 'الإسراء', nameEn: 'Al-Isra', ayahCount: 111 },
  { number: 18, nameAr: 'الكهف', nameEn: 'Al-Kahf', ayahCount: 110 },
  { number: 19, nameAr: 'مريم', nameEn: 'Maryam', ayahCount: 98 },
  { number: 20, nameAr: 'طه', nameEn: 'Ta-Ha', ayahCount: 135 },
  { number: 21, nameAr: 'الأنبياء', nameEn: 'Al-Anbiya', ayahCount: 112 },
  { number: 22, nameAr: 'الحج', nameEn: 'Al-Hajj', ayahCount: 78 },
  { number: 23, nameAr: 'المؤمنون', nameEn: 'Al-Muminun', ayahCount: 118 },
  { number: 24, nameAr: 'النور', nameEn: 'An-Nur', ayahCount: 64 },
  { number: 25, nameAr: 'الفرقان', nameEn: 'Al-Furqan', ayahCount: 77 },
  { number: 26, nameAr: 'الشعراء', nameEn: 'Ash-Shuara', ayahCount: 227 },
  { number: 27, nameAr: 'النمل', nameEn: 'An-Naml', ayahCount: 93 },
  { number: 28, nameAr: 'القصص', nameEn: 'Al-Qasas', ayahCount: 88 },
  { number: 29, nameAr: 'العنكبوت', nameEn: 'Al-Ankabut', ayahCount: 69 },
  { number: 30, nameAr: 'الروم', nameEn: 'Ar-Rum', ayahCount: 60 },
  { number: 31, nameAr: 'لقمان', nameEn: 'Luqman', ayahCount: 34 },
  { number: 32, nameAr: 'السجدة', nameEn: 'As-Sajdah', ayahCount: 30 },
  { number: 33, nameAr: 'الأحزاب', nameEn: 'Al-Ahzab', ayahCount: 73 },
  { number: 34, nameAr: 'سبأ', nameEn: 'Saba', ayahCount: 54 },
  { number: 35, nameAr: 'فاطر', nameEn: 'Fatir', ayahCount: 45 },
  { number: 36, nameAr: 'يس', nameEn: 'Ya-Sin', ayahCount: 83 },
  { number: 37, nameAr: 'الصافات', nameEn: 'As-Saffat', ayahCount: 182 },
  { number: 38, nameAr: 'ص', nameEn: 'Sad', ayahCount: 88 },
  { number: 39, nameAr: 'الزمر', nameEn: 'Az-Zumar', ayahCount: 75 },
  { number: 40, nameAr: 'غافر', nameEn: 'Ghafir', ayahCount: 85 },
  { number: 41, nameAr: 'فصلت', nameEn: 'Fussilat', ayahCount: 54 },
  { number: 42, nameAr: 'الشورى', nameEn: 'Ash-Shura', ayahCount: 53 },
  { number: 43, nameAr: 'الزخرف', nameEn: 'Az-Zukhruf', ayahCount: 89 },
  { number: 44, nameAr: 'الدخان', nameEn: 'Ad-Dukhan', ayahCount: 59 },
  { number: 45, nameAr: 'الجاثية', nameEn: 'Al-Jathiyah', ayahCount: 37 },
  { number: 46, nameAr: 'الأحقاف', nameEn: 'Al-Ahqaf', ayahCount: 35 },
  { number: 47, nameAr: 'محمد', nameEn: 'Muhammad', ayahCount: 38 },
  { number: 48, nameAr: 'الفتح', nameEn: 'Al-Fath', ayahCount: 29 },
  { number: 49, nameAr: 'الحجرات', nameEn: 'Al-Hujurat', ayahCount: 18 },
  { number: 50, nameAr: 'ق', nameEn: 'Qaf', ayahCount: 45 },
  { number: 51, nameAr: 'الذاريات', nameEn: 'Adh-Dhariyat', ayahCount: 60 },
  { number: 52, nameAr: 'الطور', nameEn: 'At-Tur', ayahCount: 49 },
  { number: 53, nameAr: 'النجم', nameEn: 'An-Najm', ayahCount: 62 },
  { number: 54, nameAr: 'القمر', nameEn: 'Al-Qamar', ayahCount: 55 },
  { number: 55, nameAr: 'الرحمن', nameEn: 'Ar-Rahman', ayahCount: 78 },
  { number: 56, nameAr: 'الواقعة', nameEn: 'Al-Waqiah', ayahCount: 96 },
  { number: 57, nameAr: 'الحديد', nameEn: 'Al-Hadid', ayahCount: 29 },
  { number: 58, nameAr: 'المجادلة', nameEn: 'Al-Mujadila', ayahCount: 22 },
  { number: 59, nameAr: 'الحشر', nameEn: 'Al-Hashr', ayahCount: 24 },
  { number: 60, nameAr: 'الممتحنة', nameEn: 'Al-Mumtahanah', ayahCount: 13 },
  { number: 61, nameAr: 'الصف', nameEn: 'As-Saf', ayahCount: 14 },
  { number: 62, nameAr: 'الجمعة', nameEn: 'Al-Jumuah', ayahCount: 11 },
  { number: 63, nameAr: 'المنافقون', nameEn: 'Al-Munafiqun', ayahCount: 11 },
  { number: 64, nameAr: 'التغابن', nameEn: 'At-Taghabun', ayahCount: 18 },
  { number: 65, nameAr: 'الطلاق', nameEn: 'At-Talaq', ayahCount: 12 },
  { number: 66, nameAr: 'التحريم', nameEn: 'At-Tahrim', ayahCount: 12 },
  { number: 67, nameAr: 'الملك', nameEn: 'Al-Mulk', ayahCount: 30 },
  { number: 68, nameAr: 'القلم', nameEn: 'Al-Qalam', ayahCount: 52 },
  { number: 69, nameAr: 'الحاقة', nameEn: 'Al-Haqqah', ayahCount: 52 },
  { number: 70, nameAr: 'المعارج', nameEn: 'Al-Maarij', ayahCount: 44 },
  { number: 71, nameAr: 'نوح', nameEn: 'Nuh', ayahCount: 28 },
  { number: 72, nameAr: 'الجن', nameEn: 'Al-Jinn', ayahCount: 28 },
  { number: 73, nameAr: 'المزمل', nameEn: 'Al-Muzzammil', ayahCount: 20 },
  { number: 74, nameAr: 'المدثر', nameEn: 'Al-Muddaththir', ayahCount: 56 },
  { number: 75, nameAr: 'القيامة', nameEn: 'Al-Qiyamah', ayahCount: 40 },
  { number: 76, nameAr: 'الإنسان', nameEn: 'Al-Insan', ayahCount: 31 },
  { number: 77, nameAr: 'المرسلات', nameEn: 'Al-Mursalat', ayahCount: 50 },
  { number: 78, nameAr: 'النبأ', nameEn: 'An-Naba', ayahCount: 40 },
  { number: 79, nameAr: 'النازعات', nameEn: 'An-Naziat', ayahCount: 46 },
  { number: 80, nameAr: 'عبس', nameEn: 'Abasa', ayahCount: 42 },
  { number: 81, nameAr: 'التكوير', nameEn: 'At-Takwir', ayahCount: 29 },
  { number: 82, nameAr: 'الانفطار', nameEn: 'Al-Infitar', ayahCount: 19 },
  { number: 83, nameAr: 'المطففين', nameEn: 'Al-Mutaffifin', ayahCount: 36 },
  { number: 84, nameAr: 'الانشقاق', nameEn: 'Al-Inshiqaq', ayahCount: 25 },
  { number: 85, nameAr: 'البروج', nameEn: 'Al-Buruj', ayahCount: 22 },
  { number: 86, nameAr: 'الطارق', nameEn: 'At-Tariq', ayahCount: 17 },
  { number: 87, nameAr: 'الأعلى', nameEn: 'Al-Ala', ayahCount: 19 },
  { number: 88, nameAr: 'الغاشية', nameEn: 'Al-Ghashiyah', ayahCount: 26 },
  { number: 89, nameAr: 'الفجر', nameEn: 'Al-Fajr', ayahCount: 30 },
  { number: 90, nameAr: 'البلد', nameEn: 'Al-Balad', ayahCount: 20 },
  { number: 91, nameAr: 'الشمس', nameEn: 'Ash-Shams', ayahCount: 15 },
  { number: 92, nameAr: 'الليل', nameEn: 'Al-Layl', ayahCount: 21 },
  { number: 93, nameAr: 'الضحى', nameEn: 'Ad-Duha', ayahCount: 11 },
  { number: 94, nameAr: 'الشرح', nameEn: 'Ash-Sharh', ayahCount: 8 },
  { number: 95, nameAr: 'التين', nameEn: 'At-Tin', ayahCount: 8 },
  { number: 96, nameAr: 'العلق', nameEn: 'Al-Alaq', ayahCount: 19 },
  { number: 97, nameAr: 'القدر', nameEn: 'Al-Qadr', ayahCount: 5 },
  { number: 98, nameAr: 'البينة', nameEn: 'Al-Bayyinah', ayahCount: 8 },
  { number: 99, nameAr: 'الزلزلة', nameEn: 'Az-Zalzalah', ayahCount: 8 },
  { number: 100, nameAr: 'العاديات', nameEn: 'Al-Adiyat', ayahCount: 11 },
  { number: 101, nameAr: 'القارعة', nameEn: 'Al-Qariah', ayahCount: 11 },
  { number: 102, nameAr: 'التكاثر', nameEn: 'At-Takathur', ayahCount: 8 },
  { number: 103, nameAr: 'العصر', nameEn: 'Al-Asr', ayahCount: 3 },
  { number: 104, nameAr: 'الهمزة', nameEn: 'Al-Humazah', ayahCount: 9 },
  { number: 105, nameAr: 'الفيل', nameEn: 'Al-Fil', ayahCount: 5 },
  { number: 106, nameAr: 'قريش', nameEn: 'Quraysh', ayahCount: 4 },
  { number: 107, nameAr: 'الماعون', nameEn: 'Al-Maun', ayahCount: 7 },
  { number: 108, nameAr: 'الكوثر', nameEn: 'Al-Kawthar', ayahCount: 3 },
  { number: 109, nameAr: 'الكافرون', nameEn: 'Al-Kafirun', ayahCount: 6 },
  { number: 110, nameAr: 'النصر', nameEn: 'An-Nasr', ayahCount: 3 },
  { number: 111, nameAr: 'المسد', nameEn: 'Al-Masad', ayahCount: 5 },
  { number: 112, nameAr: 'الإخلاص', nameEn: 'Al-Ikhlas', ayahCount: 4 },
  { number: 113, nameAr: 'الفلق', nameEn: 'Al-Falaq', ayahCount: 5 },
  { number: 114, nameAr: 'الناس', nameEn: 'An-Nas', ayahCount: 6 },
];

export const BUILTIN_SURAH_VERSES: Record<number, AyahItem[]> = {
  1: [
    { numberInSurah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
    { numberInSurah: 2, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
    { numberInSurah: 3, text: 'الرَّحْمَٰنِ الرَّحِيمِ' },
    { numberInSurah: 4, text: 'مَالِكِ يَوْمِ الدِّينِ' },
    { numberInSurah: 5, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
    { numberInSurah: 6, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
    {
      numberInSurah: 7,
      text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    },
  ],
  93: [
    { numberInSurah: 1, text: 'وَالضُّحَىٰ' },
    { numberInSurah: 2, text: 'وَاللَّيْلِ إِذَا سَجَىٰ' },
    { numberInSurah: 3, text: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ' },
    { numberInSurah: 4, text: 'وَلَلْآخِرَةُ خَيْرٌ لَكَ مِنَ الْأُولَىٰ' },
    { numberInSurah: 5, text: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ' },
    { numberInSurah: 6, text: 'أَلَمْ يَجِدْكَ يَتِيمًا فَآوَىٰ' },
    { numberInSurah: 7, text: 'وَوَجَدَكَ ضَالًّا فَهَدَىٰ' },
    { numberInSurah: 8, text: 'وَوَجَدَكَ عَائِلًا فَأَغْنَىٰ' },
    { numberInSurah: 9, text: 'فَأَمَّا الْيَتِيمَ فَلَا تَقْهَرْ' },
    { numberInSurah: 10, text: 'وَأَمَّا السَّائِلَ فَلَا تَنْهَرْ' },
    { numberInSurah: 11, text: 'وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ' },
  ],
  94: [
    { numberInSurah: 1, text: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ' },
    { numberInSurah: 2, text: 'وَوَضَعْنَا عَنْكَ وِزْرَكَ' },
    { numberInSurah: 3, text: 'الَّذِي أَنْقَضَ ظَهْرَكَ' },
    { numberInSurah: 4, text: 'وَرَفَعْنَا لَكَ ذِكْرَكَ' },
    { numberInSurah: 5, text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا' },
    { numberInSurah: 6, text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا' },
    { numberInSurah: 7, text: 'فَإِذَا فَرَغْتَ فَانْصَبْ' },
    { numberInSurah: 8, text: 'وَإِلَىٰ رَبِّكَ فَارْغَبْ' },
  ],
  97: [
    { numberInSurah: 1, text: 'إِنَّا أَنْزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ' },
    { numberInSurah: 2, text: 'وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ' },
    { numberInSurah: 3, text: 'لَيْلَةُ الْقَدْرِ خَيْرٌ مِنْ أَلْفِ شَهْرٍ' },
    {
      numberInSurah: 4,
      text: 'تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا بِإِذْنِ رَبِّهِمْ مِنْ كُلِّ أَمْرٍ',
    },
    { numberInSurah: 5, text: 'سَلَامٌ هِيَ حَتَّىٰ مَطْلَعِ الْفَجْرِ' },
  ],
  103: [
    { numberInSurah: 1, text: 'وَالْعَصْرِ' },
    { numberInSurah: 2, text: 'إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ' },
    {
      numberInSurah: 3,
      text: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ',
    },
  ],
  108: [
    { numberInSurah: 1, text: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ' },
    { numberInSurah: 2, text: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ' },
    { numberInSurah: 3, text: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ' },
  ],
  109: [
    { numberInSurah: 1, text: 'قُلْ يَا أَيُّهَا الْكَافِرُونَ' },
    { numberInSurah: 2, text: 'لَا أَعْبُدُ مَا تَعْبُدُونَ' },
    { numberInSurah: 3, text: 'وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ' },
    { numberInSurah: 4, text: 'وَلَا أَنَا عَابِدٌ مَا عَبَدْتُمْ' },
    { numberInSurah: 5, text: 'وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ' },
    { numberInSurah: 6, text: 'لَكُمْ دِينُكُمْ وَلِيَ دِينِ' },
  ],
  110: [
    { numberInSurah: 1, text: 'إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ' },
    { numberInSurah: 2, text: 'وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا' },
    { numberInSurah: 3, text: 'فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ إِنَّهُ كَانَ تَوَّابًا' },
  ],
  112: [
    { numberInSurah: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ' },
    { numberInSurah: 2, text: 'اللَّهُ الصَّمَدُ' },
    { numberInSurah: 3, text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ' },
    { numberInSurah: 4, text: 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ' },
  ],
  113: [
    { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ' },
    { numberInSurah: 2, text: 'مِنْ شَرِّ مَا خَلَقَ' },
    { numberInSurah: 3, text: 'وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ' },
    { numberInSurah: 4, text: 'وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ' },
    { numberInSurah: 5, text: 'وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ' },
  ],
  114: [
    { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ' },
    { numberInSurah: 2, text: 'مَلِكِ النَّاسِ' },
    { numberInSurah: 3, text: 'إِلَٰهِ النَّاسِ' },
    { numberInSurah: 4, text: 'مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ' },
    { numberInSurah: 5, text: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ' },
    { numberInSurah: 6, text: 'مِنَ الْجِنَّةِ وَالنَّاسِ' },
  ],
};

export function getSurahMeta(surahNumber: number): SurahMeta {
  return SURAHS.find((s) => s.number === surahNumber) ?? SURAHS[0];
}

// Standard Madinah Mushaf mapping: which Surahs appear in each Juz (1..30)
export const JUZ_SURAH_RANGES: Array<{ juz: number; fromSurah: number; toSurah: number }> = [
  { juz: 1, fromSurah: 1, toSurah: 2 },
  { juz: 2, fromSurah: 2, toSurah: 2 },
  { juz: 3, fromSurah: 2, toSurah: 3 },
  { juz: 4, fromSurah: 3, toSurah: 4 },
  { juz: 5, fromSurah: 4, toSurah: 4 },
  { juz: 6, fromSurah: 4, toSurah: 5 },
  { juz: 7, fromSurah: 5, toSurah: 6 },
  { juz: 8, fromSurah: 6, toSurah: 7 },
  { juz: 9, fromSurah: 7, toSurah: 8 },
  { juz: 10, fromSurah: 8, toSurah: 9 },
  { juz: 11, fromSurah: 9, toSurah: 11 },
  { juz: 12, fromSurah: 11, toSurah: 12 },
  { juz: 13, fromSurah: 12, toSurah: 14 },
  { juz: 14, fromSurah: 15, toSurah: 16 },
  { juz: 15, fromSurah: 17, toSurah: 18 },
  { juz: 16, fromSurah: 18, toSurah: 20 },
  { juz: 17, fromSurah: 21, toSurah: 22 },
  { juz: 18, fromSurah: 23, toSurah: 25 },
  { juz: 19, fromSurah: 25, toSurah: 27 },
  { juz: 20, fromSurah: 27, toSurah: 29 },
  { juz: 21, fromSurah: 29, toSurah: 33 },
  { juz: 22, fromSurah: 33, toSurah: 36 },
  { juz: 23, fromSurah: 36, toSurah: 39 },
  { juz: 24, fromSurah: 39, toSurah: 41 },
  { juz: 25, fromSurah: 41, toSurah: 45 },
  { juz: 26, fromSurah: 46, toSurah: 51 },
  { juz: 27, fromSurah: 51, toSurah: 57 },
  { juz: 28, fromSurah: 58, toSurah: 66 },
  { juz: 29, fromSurah: 67, toSurah: 77 },
  { juz: 30, fromSurah: 78, toSurah: 114 },
];

export function getJuzNumbersForSurah(surahNumber: number): number[] {
  const result: number[] = [];
  for (const item of JUZ_SURAH_RANGES) {
    if (surahNumber >= item.fromSurah && surahNumber <= item.toSurah) {
      result.push(item.juz);
    }
  }
  return result.length > 0 ? result : [1];
}

const RIWAYAH_KEYWORDS: Array<{ code: RiwayahCode; keywords: string[] }> = [
  { code: 'WARSH', keywords: ['ورش', 'warsh'] },
  { code: 'QALUN', keywords: ['قالون', 'qalun'] },
  { code: 'SHUBAH', keywords: ['شعبة', 'شعبه', 'shubah'] },
  { code: 'DURI', keywords: ['الدوري', 'duri'] },
  { code: 'SUSI', keywords: ['السوسي', 'susi'] },
  { code: 'KHALAF', keywords: ['خلف', 'khalaf'] },
  { code: 'KHALLAD', keywords: ['خلاد', 'khallad'] },
  { code: 'BAZZI', keywords: ['البزي', 'bazzi'] },
  { code: 'QUNBUL', keywords: ['قنبل', 'qunbul'] },
  { code: 'HAFS', keywords: ['حفص', 'hafs'] },
];

function detectSessionRiwayat(s: SessionDTO): RiwayahCode[] {
  const goalLower = (s.studentGoal ?? '').toLowerCase();
  const matched: RiwayahCode[] = [];
  for (const rk of RIWAYAH_KEYWORDS) {
    if (rk.keywords.some((kw) => goalLower.includes(kw))) {
      matched.push(rk.code);
    }
  }
  if (matched.length > 0) return matched;
  const primaryRiwayah = s.teacher?.teacherProfile?.riwayat?.[0] ?? 'HAFS';
  return [primaryRiwayah];
}

export function buildStudentMushafMap(
  sessions: SessionDTO[],
  selectedRiwayah: RiwayahCode = 'HAFS',
): StudentMushafMapDTO {
  const completed = sessions.filter((s) => s.status === 'COMPLETED');
  const bySurahAll = new Map<number, SessionDTO[]>();
  const allRiwayat = new Set<RiwayahCode>();
  const riwayahSurahSets = new Map<RiwayahCode, Set<number>>();

  for (const s of completed) {
    const list = bySurahAll.get(s.surahNumber) ?? [];
    list.push(s);
    bySurahAll.set(s.surahNumber, list);

    const sessionRiwayat = detectSessionRiwayat(s);
    for (const r of sessionRiwayat) {
      allRiwayat.add(r);
      const sSet = riwayahSurahSets.get(r) ?? new Set<number>();
      sSet.add(s.surahNumber);
      riwayahSurahSets.set(r, sSet);
    }
  }

  const riwayahSurahCounts: Partial<Record<RiwayahCode, number>> = {};
  for (const [r, set] of riwayahSurahSets.entries()) {
    riwayahSurahCounts[r] = set.size;
  }

  let surahsStarted = 0;
  let surahsHifz = 0;
  let surahsTilawahOrTajweed = 0;
  let surahsIjazahTrack = 0;
  let totalAyahsCovered = 0;
  const totalMushafAyahs = SURAHS.reduce((sum, s) => sum + s.ayahCount, 0);

  const surahs: SurahMasteryItemDTO[] = SURAHS.map((meta) => {
    const allSurahSessions = bySurahAll.get(meta.number) ?? [];
    const juzNumbers = getJuzNumbersForSurah(meta.number);

    // Collect all Riwayat this Surah has ever been recited in (for cross-Riwayah awareness)
    const surahRiwayatSet = new Set<RiwayahCode>();
    for (const s of allSurahSessions) {
      for (const r of detectSessionRiwayat(s)) {
        surahRiwayatSet.add(r);
      }
    }
    const riwayat = Array.from(surahRiwayatSet);

    // Filter sessions strictly to the currently selected Riwayah so each Riwayah has independent mastery tracks
    const list = allSurahSessions.filter((s) => detectSessionRiwayat(s).includes(selectedRiwayah));

    if (list.length === 0) {
      return {
        surahNumber: meta.number,
        nameAr: meta.nameAr,
        nameEn: meta.nameEn,
        ayahCount: meta.ayahCount,
        juzNumbers,
        selectedRiwayah,
        sessionsCount: 0,
        totalMinutes: 0,
        ayahsCovered: 0,
        coveragePercent: 0,
        masteryPercent: 0,
        completedTracksCount: 0,
        tracks: {
          hifz: false,
          revision: false,
          tilawah: false,
          tajweed: false,
          ijazah: false,
        },
        riwayat,
        certifiedTeacherSessions: 0,
        tajweedRulesPracticed: [],
        lastSessionAt: null,
        teachers: [],
        recentSessions: [],
      };
    }

    const coveredAyahSet = new Set<number>();
    const trackAyahSets = {
      hifz: new Set<number>(),
      revision: new Set<number>(),
      tilawah: new Set<number>(),
      tajweed: new Set<number>(),
      ijazah: new Set<number>(),
    };
    const tracks = {
      hifz: false,
      revision: false,
      tilawah: false,
      tajweed: false,
      ijazah: false,
    };
    const teacherSet = new Set<string>();
    const tajweedTotals = new Map<TajweedRuleCode, number>();
    let totalMinutes = 0;
    let certifiedTeacherSessions = 0;

    const sorted = [...list].sort(
      (a, b) =>
        new Date(b.endedAt ?? b.createdAt).getTime() - new Date(a.endedAt ?? a.createdAt).getTime(),
    );

    for (const s of sorted) {
      totalMinutes += s.durationMinutes || 0;
      const from = Math.max(1, Math.min(meta.ayahCount, s.ayahFrom || 1));
      const to = Math.max(from, Math.min(meta.ayahCount, s.ayahTo || from));
      for (let a = from; a <= to; a++) {
        coveredAyahSet.add(a);
      }

      if (s.teacher?.name) teacherSet.add(s.teacher.name);
      const teacherHasIjazah = Boolean(s.teacher?.teacherProfile?.hasIjazah);
      if (teacherHasIjazah) certifiedTeacherSessions += 1;

      const stepCodes = new Set((s.goalSteps ?? []).map((st) => st.code));
      const goalLower = (s.studentGoal ?? '').toLowerCase();
      const noteCats = new Set((s.notes ?? []).map((n) => n.category));

      const sessionTracks = {
        hifz:
          stepCodes.has('NEW_HIFZ') ||
          goalLower.includes('حفظ') ||
          goalLower.includes('تسميع') ||
          goalLower.includes('hifz') ||
          goalLower.includes('memoriz') ||
          noteCats.has('HIFZ'),
        revision:
          stepCodes.has('REVISION') ||
          goalLower.includes('مراجعة') ||
          goalLower.includes('revision') ||
          goalLower.includes('review'),
        tilawah:
          stepCodes.has('TILAWAH') ||
          goalLower.includes('تلاوة') ||
          goalLower.includes('قراءة') ||
          goalLower.includes('tilawah') ||
          goalLower.includes('reading'),
        tajweed:
          stepCodes.has('TAJWEED') ||
          stepCodes.has('MAKHARIJ') ||
          goalLower.includes('تجويد') ||
          goalLower.includes('مخارج') ||
          goalLower.includes('tajweed') ||
          noteCats.has('TAJWEED') ||
          (s.tajweedErrors?.length ?? 0) > 0,
        ijazah:
          stepCodes.has('IJAZAH') ||
          goalLower.includes('إجازة') ||
          goalLower.includes('اجازة') ||
          goalLower.includes('ijazah'),
      };

      if (
        !sessionTracks.hifz &&
        !sessionTracks.revision &&
        !sessionTracks.tilawah &&
        !sessionTracks.tajweed &&
        !sessionTracks.ijazah
      ) {
        sessionTracks.tilawah = true;
      }

      (['hifz', 'revision', 'tilawah', 'tajweed', 'ijazah'] as const).forEach((key) => {
        if (sessionTracks[key]) {
          tracks[key] = true;
          for (let a = from; a <= to; a++) {
            trackAyahSets[key].add(a);
          }
        }
      });

      for (const err of s.tajweedErrors ?? []) {
        tajweedTotals.set(err.ruleCode, (tajweedTotals.get(err.ruleCode) ?? 0) + err.count);
      }
    }

    const ayahsCovered = coveredAyahSet.size;
    const coveragePercent = Math.min(100, Math.round((ayahsCovered / meta.ayahCount) * 100));

    // Honest Mastery %: Each of the 5 mastery tracks contributes up to 20% weighted by ayahs covered in that track
    const rawMastery = (
      ['hifz', 'revision', 'tilawah', 'tajweed', 'ijazah'] as const
    ).reduce((acc, key) => acc + (trackAyahSets[key].size / meta.ayahCount) * 20, 0);
    const masteryPercent = Math.min(100, Math.max(1, Math.round(rawMastery)));
    const completedTracksCount = (
      ['hifz', 'revision', 'tilawah', 'tajweed', 'ijazah'] as const
    ).filter((key) => tracks[key]).length;

    surahsStarted += 1;
    if (tracks.hifz || tracks.revision) surahsHifz += 1;
    if (tracks.tilawah || tracks.tajweed) surahsTilawahOrTajweed += 1;
    if (tracks.ijazah) surahsIjazahTrack += 1;
    totalAyahsCovered += ayahsCovered;

    const tajweedRulesPracticed = Array.from(tajweedTotals.entries())
      .map(([ruleCode, count]) => ({ ruleCode, count }))
      .sort((a, b) => b.count - a.count);

    return {
      surahNumber: meta.number,
      nameAr: meta.nameAr,
      nameEn: meta.nameEn,
      ayahCount: meta.ayahCount,
      juzNumbers,
      selectedRiwayah,
      sessionsCount: sorted.length,
      totalMinutes,
      ayahsCovered,
      coveragePercent,
      masteryPercent,
      completedTracksCount,
      tracks,
      riwayat,
      certifiedTeacherSessions,
      tajweedRulesPracticed,
      lastSessionAt: sorted[0]?.endedAt ?? sorted[0]?.createdAt ?? null,
      teachers: Array.from(teacherSet),
      recentSessions: sorted.slice(0, 5).map((s) => ({
        id: s.id,
        date: s.endedAt ?? s.createdAt,
        teacherName: s.teacher?.name ?? '',
        teacherHasIjazah: Boolean(s.teacher?.teacherProfile?.hasIjazah),
        ayahFrom: s.ayahFrom || 1,
        ayahTo: s.ayahTo ?? s.ayahFrom ?? 1,
        summary: s.teacherSummary ?? null,
      })),
    };
  });

  return {
    selectedRiwayah,
    surahsStarted,
    surahsHifz,
    surahsTilawahOrTajweed,
    surahsIjazahTrack,
    uniqueRiwayat: Array.from(allRiwayat),
    riwayahSurahCounts,
    totalAyahsCovered,
    totalMushafAyahs,
    surahs,
  };
}

export async function loadSurahAyahs(surahNumber: number): Promise<AyahItem[]> {
  if (BUILTIN_SURAH_VERSES[surahNumber]) {
    return BUILTIN_SURAH_VERSES[surahNumber];
  }
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`);
    if (res.ok) {
      const json = (await res.json()) as {
        data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
      };
      if (json.data?.ayahs?.length) {
        return json.data.ayahs.map((a) => ({
          numberInSurah: a.numberInSurah,
          text: a.text,
        }));
      }
    }
  } catch {
    // Offline fallback handled below
  }
  return [];
}
