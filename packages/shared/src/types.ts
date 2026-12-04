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
  | 'KHALAF';

export type SpecialtyCode =
  | 'TILAWAH_CORRECTION'
  | 'HIFZ_TASMEE'
  | 'TAJWEED'
  | 'IJAZAH'
  | 'KIDS'
  | 'BEGINNERS';

export type LanguageCode = 'ar' | 'en' | 'fr' | 'es' | 'pt' | 'ru' | 'el' | 'ur' | 'tr' | 'id' | 'ms';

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
  riwayat: RiwayahCode[];
  specialties: SpecialtyCode[];
  spokenLanguages: LanguageCode[];
  isActivated?: boolean;
  isOnline: boolean;
  isInActiveSession?: boolean;
  isVerified: boolean;
  ratingAvg: number;
  reviewCount: number;
  totalSessions: number;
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
  authProvider?: 'LOCAL' | 'GOOGLE' | 'APPLE';
  onboardingCompleted?: boolean;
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

export interface AdminStudentItemDTO {
  id: string;
  name: string;
  email: string;
  gender: Gender;
  spokenLanguages: LanguageCode[];
  sessionsCount: number;
  createdAt: string;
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
  recentSessions: SessionDTO[];
}
