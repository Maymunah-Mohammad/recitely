export type Role = 'STUDENT' | 'TEACHER' | 'ADMIN';
export type Gender = 'MALE' | 'FEMALE';
export type Locale = 'ar' | 'en';

export type RiwayahCode =
  | 'HAFS'
  | 'WARSH'
  | 'QALUN'
  | 'SHUBAH'
  | 'DURI'
  | 'SUSI'
  | 'KHALAF'
  | 'KHALLAD'
  | 'BAZZI'
  | 'QUNBUL';

export type SpecialtyCode =
  | 'TILAWAH_CORRECTION'
  | 'HIFZ_TASMEE'
  | 'TAJWEED'
  | 'IJAZAH'
  | 'KIDS'
  | 'BEGINNERS';

export type LanguageCode =
  | 'ar'
  | 'en'
  | 'fr'
  | 'de'
  | 'es'
  | 'pt'
  | 'ru'
  | 'el'
  | 'ja'
  | 'zh'
  | 'ko'
  | 'ur'
  | 'tr'
  | 'id'
  | 'ms';

export type TajweedRuleCode =
  | 'GHUNNAH'
  | 'MADD_LAZIM'
  | 'MADD_TABII'
  | 'QALQALAH'
  | 'IKHFA'
  | 'IDGHAM'
  | 'IZHAR'
  | 'TAFKHIM_TARQIQ'
  | 'MAKHARIJ'
  | 'WAQF_IBTIDA';

export interface SessionTajweedEntryDTO {
  ruleCode: TajweedRuleCode;
  count: number;
}

export interface TajweedTopRuleDTO {
  ruleCode: TajweedRuleCode;
  totalCount: number;
  recentCount: number;
  earlierCount: number;
  trend: 'IMPROVING' | 'STABLE' | 'NEEDS_FOCUS';
  improvementPercent: number;
}

export interface TajweedWeeklyPointDTO {
  weekKey: string;
  weekLabelAr: string;
  weekLabelEn: string;
  sessionsCount: number;
  countsByRule: Record<string, number>;
  totalErrors: number;
}

export interface StudentTajweedMapDTO {
  totalSessionsAnalyzed: number;
  totalErrorsRecorded: number;
  topThreeRules: TajweedTopRuleDTO[];
  weeklyTrend: TajweedWeeklyPointDTO[];
  allRulesSummary: Array<{ ruleCode: TajweedRuleCode; totalCount: number }>;
}

export type SessionType = 'INSTANT' | 'SCHEDULED';
export type SessionMode = 'AUDIO' | 'VIDEO';
export type SessionStatus =
  | 'RINGING'
  | 'SCHEDULED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DECLINED';

export type NoteCategory = 'HIFZ' | 'TAJWEED' | 'TASHKEEL' | 'GENERAL';
export type BookingNoticeUnit = 'MINUTES' | 'HOURS' | 'DAYS';
export type TeacherPayoutMethod = 'SAUDI_SARIE' | 'PAYPAL' | 'WISE_PAYONEER';

export interface TeacherPayoutDetailsDTO {
  provider?: 'WISE' | 'PAYONEER';
  accountName?: string;
  email?: string;
  bankName?: string;
  iban?: string;
  country?: string;
}

export type ReportReason =
  | 'NO_SHOW_OR_LATE'
  | 'SHORT_SESSION'
  | 'AUDIO_TECH_ISSUE'
  | 'TEACHING_QUALITY'
  | 'INAPPROPRIATE_BEHAVIOR'
  | 'OTHER';

export type ReportStatus = 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED';

export type QualityAlertCode =
  | 'OPEN_REPORT'
  | 'LOW_RATING'
  | 'SHORT_SESSION'
  | 'TEACHER_LATE'
  | 'NO_FEEDBACK'
  | 'DECLINED_OR_CANCELLED';

export interface SessionReportDTO {
  id: string;
  sessionId: string;
  reporterId: string;
  reporterName?: string;
  reporterRole: 'STUDENT' | 'TEACHER';
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  adminNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
  sessionSummary?: {
    surahNumber: number;
    studentName: string;
    teacherName: string;
    scheduledAt: string | null;
    status: SessionStatus;
  };
}

export interface AdminQualityAlertDTO {
  sessionId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  surahNumber: number;
  status: SessionStatus;
  bookedMinutes: number;
  actualMinutes: number | null;
  lateMinutes: number | null;
  notesCount: number;
  rating: number | null;
  flags: QualityAlertCode[];
  severity: 'HIGH' | 'MEDIUM';
  createdAt: string;
}

export interface AdminTeacherQualityDTO {
  teacherId: string;
  name: string;
  email: string;
  totalSessions: number;
  completedSessions: number;
  cancelledOrDeclined: number;
  onTimeRate: number; // 0..100
  avgDurationRatio: number; // 0..100 (% of booked minutes)
  avgNotesPerSession: number;
  lowRatingsCount: number;
  openReportsCount: number;
  ratingAvg: number;
  qualityScore: number; // 0..100
  standing: 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION';
}

export interface AdminSessionAuditDTO {
  session: SessionDTO;
  teacherJoinedAt: string | null;
  studentJoinedAt: string | null;
  actualMinutes: number | null;
  lateMinutes: number | null;
  flags: QualityAlertCode[];
  chatMessages: SessionChatMessage[];
  reports: SessionReportDTO[];
}

export interface AvailabilitySlotDTO {
  id?: string;
  dayOfWeek: number; // 0 (Sunday) .. 6 (Saturday)
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  timezone: string;
}

export interface TeacherProfileDTO {
  id: string;
  userId: string;
  bioAr: string;
  bioEn: string;
  headlineAr: string;
  headlineEn: string;
  country: string;
  yearsExperience: number;
  hasIjazah: boolean;
  ijazahDetails: string | null;
  ijazahCertName?: string | null;
  ijazahRiwayat: RiwayahCode[];
  riwayat: RiwayahCode[];
  specialties: SpecialtyCode[];
  spokenLanguages: LanguageCode[];
  isActivated?: boolean;
  isOnline: boolean;
  acceptsFreeTrial?: boolean;
  isInActiveSession?: boolean;
  isVerified: boolean;
  ratingAvg: number;
  reviewCount: number;
  totalSessions: number;
  ratePerMinuteHalala?: number;
  payoutMethod?: TeacherPayoutMethod | null;
  payoutDetails?: TeacherPayoutDetailsDTO | null;
  bookingNoticeValue: number;
  bookingNoticeUnit: BookingNoticeUnit;
  availabilitySlots?: AvailabilitySlotDTO[];
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: Role;
  gender: Gender;
  preferredLocale: Locale;
  spokenLanguages: LanguageCode[];
  authProvider?: 'LOCAL' | 'GOOGLE' | 'APPLE' | 'HUAWEI';
  onboardingCompleted?: boolean;
  emailVerified?: boolean;
  minuteBalance?: number;
  activePlanCode?: string | null;
  planRenewsAt?: string | null;
  freeTrialsRemaining?: number;
  freeTrialTeacherIds?: string[];
  avatarUrl: string | null;
  teacherProfile?: TeacherProfileDTO | null;
}

export interface TeacherCardDTO {
  id: string; // userId
  name: string;
  gender: Gender;
  avatarUrl: string | null;
  profile: TeacherProfileDTO;
  reviews?: ReviewDTO[];
}

export interface SessionNoteDTO {
  id: string;
  sessionId: string;
  authorId: string;
  surahNumber: number;
  ayahNumber: number;
  category: NoteCategory;
  text: string;
  createdAt: string;
}

export interface ReviewDTO {
  id: string;
  sessionId: string;
  studentId: string;
  studentName?: string;
  teacherId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SessionGoalStepDTO {
  code: string;
  labelAr: string;
  labelEn: string;
  requiresHiddenMushaf: boolean;
  completed: boolean;
}

export interface SessionDTO {
  id: string;
  type: SessionType;
  mode: SessionMode;
  isFreeTrial?: boolean;
  status: SessionStatus;
  studentId: string;
  teacherId: string;
  student?: {
    id: string;
    name: string;
    gender: Gender;
    avatarUrl: string | null;
  };
  teacher?: {
    id: string;
    name: string;
    gender: Gender;
    avatarUrl: string | null;
    teacherProfile?: TeacherProfileDTO | null;
  };
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  durationMinutes: number;
  surahNumber: number;
  ayahFrom: number;
  ayahTo: number | null;
  studentGoal: string | null;
  goalSteps: SessionGoalStepDTO[];
  teacherSummary: string | null;
  nextHomework: string | null;
  tajweedErrors?: SessionTajweedEntryDTO[];
  notes?: SessionNoteDTO[];
  review?: ReviewDTO | null;
  createdAt: string;
}

export interface TeacherFilterParams {
  search?: string;
  gender?: Gender | Gender[] | '';
  hasIjazah?: boolean;
  riwayah?: RiwayahCode | RiwayahCode[] | '';
  specialty?: SpecialtyCode | SpecialtyCode[] | '';
  language?: LanguageCode | LanguageCode[] | '';
  onlineOnly?: boolean;
}

export interface AuthResponseDTO {
  token: string;
  user: UserDTO;
}

export interface MushafSyncState {
  sessionId: string;
  surahNumber: number;
  activeAyah: number;
  hideAyahsForStudent?: boolean;
  revealedAyahs?: number[];
}

export interface SessionChatMessage {
  id: string;
  sessionId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface AdminLanguageCoverageDTO {
  code: LanguageCode;
  teacherCount: number;
  studentCount: number;
}

export interface AdminTeacherItemDTO {
  id: string;
  name: string;
  email: string;
  gender: Gender;
  country: string;
  hasIjazah: boolean;
  ijazahCertName: string | null;
  ijazahCertData: string | null;
  isVerified: boolean;
  isOnline: boolean;
  isInActiveSession: boolean;
  isActivated: boolean;
  spokenLanguages: LanguageCode[];
  ratingAvg: number;
  reviewCount: number;
  totalSessions: number;
  createdAt: string;
}

export type StudentActivityStatus = 'ACTIVE' | 'AT_RISK' | 'INACTIVE' | 'NEW';

export interface AdminStudentItemDTO {
  id: string;
  name: string;
  email: string;
  gender: Gender;
  spokenLanguages: LanguageCode[];
  sessionsCount: number;
  isSuspended: boolean;
  // 1. Activity & Churn Prevention
  activityStatus: StudentActivityStatus;
  lastSessionAt: string | null;
  daysSinceLastSession: number | null;
  uniqueTeachersCount: number;
  frequentTeacherSwitcher: boolean;
  // 2. Academic Progress
  completedSessions: number;
  totalMinutesCompleted: number;
  avgAyahsPerSession: number;
  weeklyAvgSessions: number;
  topErrorCategory: NoteCategory | null;
  errorBreakdown: Record<NoteCategory, number>;
  // 3. Safety & Fairness (Protecting Teachers)
  attendanceRate: number; // 0..100
  cancelledSessions: number;
  lateCancellations: number;
  reviewsGivenCount: number;
  avgRatingGiven: number | null;
  lowRatingsGivenCount: number;
  suspiciousRater: boolean;
  teacherReportsCount: number;
  teacherReports: Array<{
    id: string;
    sessionId: string;
    teacherName: string;
    reason: ReportReason;
    details: string;
    status: ReportStatus;
    createdAt: string;
  }>;
  blockedByTeachersCount: number;
  createdAt: string;
}

export interface AdminStudentInsightsSummaryDTO {
  activeStudents: number;
  atRiskStudents: number;
  inactiveStudents: number;
  newStudents: number;
  avgAttendanceRate: number;
  flaggedSafetyStudents: number;
}

export interface SurahMasterySessionSnippetDTO {
  id: string;
  date: string;
  teacherName: string;
  teacherHasIjazah: boolean;
  ayahFrom: number;
  ayahTo: number;
  summary: string | null;
}

export interface SurahMasteryItemDTO {
  surahNumber: number;
  nameAr: string;
  nameEn: string;
  ayahCount: number;
  juzNumbers: number[];
  selectedRiwayah: RiwayahCode;
  sessionsCount: number;
  totalMinutes: number;
  ayahsCovered: number;
  coveragePercent: number;
  masteryPercent: number;
  completedTracksCount: number;
  tracks: {
    hifz: boolean;
    revision: boolean;
    tilawah: boolean;
    tajweed: boolean;
    ijazah: boolean;
  };
  riwayat: RiwayahCode[];
  certifiedTeacherSessions: number;
  tajweedRulesPracticed: SessionTajweedEntryDTO[];
  lastSessionAt: string | null;
  teachers: string[];
  recentSessions: SurahMasterySessionSnippetDTO[];
}

export interface StudentMushafMapDTO {
  selectedRiwayah: RiwayahCode;
  surahsStarted: number;
  surahsHifz: number;
  surahsTilawahOrTajweed: number;
  surahsIjazahTrack: number;
  uniqueRiwayat: RiwayahCode[];
  riwayahSurahCounts: Partial<Record<RiwayahCode, number>>;
  totalAyahsCovered: number;
  totalMushafAyahs: number;
  surahs: SurahMasteryItemDTO[];
}

export type PaymentGateway = 'MOYASAR' | 'SANDBOX';
export type BillingPlanType = 'SUBSCRIPTION' | 'TOPUP';

export interface BillingPlanDTO {
  code: string;
  type: BillingPlanType;
  minutes: number;
  priceSarHalala: number;
  priceUsdCents: number;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  badgeAr: string | null;
  badgeEn: string | null;
}

export interface PaymentTransactionDTO {
  id: string;
  gateway: PaymentGateway;
  planCode: string;
  planType: BillingPlanType;
  minutesGranted: number;
  amountMinor: number;
  currency: 'SAR' | 'USD';
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  externalId: string | null;
  checkoutUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface MinuteLedgerEntryDTO {
  id: string;
  deltaMinutes: number;
  balanceAfter: number;
  reason: string;
  referenceId: string | null;
  note: string | null;
  createdAt: string;
}

export interface StudentWalletDTO {
  minuteBalance: number;
  activePlanCode: string | null;
  planRenewsAt: string | null;
  freeTrialsRemaining: number;
  gateways: {
    moyasar: boolean;
    sandbox: boolean;
  };
  plans: BillingPlanDTO[];
  transactions: PaymentTransactionDTO[];
  ledger: MinuteLedgerEntryDTO[];
}

export interface TeacherEarningItemDTO {
  id: string;
  teacherId: string;
  teacherName?: string;
  sessionId: string;
  surahNumber?: number;
  studentName?: string;
  minutesEarned: number;
  amountHalala: number;
  currency: 'SAR';
  status: 'PENDING' | 'PAID';
  paidAt: string | null;
  payoutRef: string | null;
  payoutMethod?: TeacherPayoutMethod | null;
  payoutDetails?: TeacherPayoutDetailsDTO | null;
  createdAt: string;
}

export interface TeacherEarningsSummaryDTO {
  ratePerMinuteHalala: number;
  totalMinutesEarned: number;
  pendingAmountHalala: number;
  paidAmountHalala: number;
  totalAmountHalala: number;
  earnings: TeacherEarningItemDTO[];
}

export type SupportCategory =
  | 'BOOKING'
  | 'BILLING'
  | 'PAYOUT'
  | 'TECHNICAL'
  | 'TEACHER_APPLY'
  | 'GENERAL';

export type SupportTicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface SupportTicketDTO {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN' | 'VISITOR';
  category: SupportCategory;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaTokenResponseDTO {
  provider: 'livekit' | 'webrtc-p2p';
  url?: string;
  token?: string;
  roomName?: string;
  recordingReady?: boolean;
}

export interface AdminOverviewDTO {
  stats: {
    totalTeachers: number;
    onlineTeachers: number;
    busyTeachers: number;
    verifiedTeachers: number;
    totalStudents: number;
    totalSessions: number;
    activeSessions: number;
    scheduledSessions: number;
    completedSessions: number;
  };
  languageCoverage: AdminLanguageCoverageDTO[];
  teachers: AdminTeacherItemDTO[];
  students: AdminStudentItemDTO[];
  studentInsights: AdminStudentInsightsSummaryDTO;
  recentSessions: SessionDTO[];
  quality: {
    openReportsCount: number;
    flaggedSessionsCount: number;
    lowRatingCount: number;
    avgOnTimeRate: number;
    reports: SessionReportDTO[];
    alerts: AdminQualityAlertDTO[];
    teacherScorecards: AdminTeacherQualityDTO[];
  };
  billing?: {
    totalRevenueSarHalala: number;
    totalRevenueUsdCents: number;
    paidTransactionsCount: number;
    pendingPayoutsHalala: number;
    paidPayoutsHalala: number;
    recentTransactions: Array<PaymentTransactionDTO & { userName?: string; userEmail?: string }>;
    teacherEarnings: TeacherEarningItemDTO[];
  };
}
