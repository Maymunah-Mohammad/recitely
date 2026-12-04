import type {
  AdminOverviewDTO,
  AdminSessionAuditDTO,
  AuthResponseDTO,
  AvailabilitySlotDTO,
  LanguageCode,
  NoteCategory,
  ReportReason,
  ReportStatus,
  ReviewDTO,
  SessionDTO,
  SessionGoalStepDTO,
  SessionMode,
  SessionNoteDTO,
  SessionReportDTO,
  SessionTajweedEntryDTO,
  SessionType,
  StudentTajweedMapDTO,
  TeacherCardDTO,
  TeacherFilterParams,
  UserDTO,
} from './types';

export interface RecitlyClientConfig {
  baseUrl: string;
  getToken: () => Promise<string | null> | string | null;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function createRecitlyClient(config: RecitlyClientConfig) {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const token = await config.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init?.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${config.baseUrl}${path}`, {
      ...init,
      headers,
    });

    const text = await res.text();
    const data = text ? JSON.parse(text) : null;

    if (!res.ok) {
      throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
    }

    return data as T;
  }

  return {
    // Auth
    register(payload: Record<string, unknown>) {
      return request<AuthResponseDTO>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    login(email: string, password: string) {
      return request<AuthResponseDTO>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    },
    me() {
      return request<{ user: UserDTO }>('/api/auth/me');
    },
    updateMyLanguages(spokenLanguages: LanguageCode[]) {
      return request<{ user: UserDTO }>('/api/auth/me/languages', {
        method: 'PATCH',
        body: JSON.stringify({ spokenLanguages }),
      });
    },
    getAuthProviders() {
      return request<{ google: boolean; apple: boolean }>('/api/auth/providers');
    },
    completeOAuthOnboarding(payload: Record<string, unknown>) {
      return request<AuthResponseDTO>('/api/auth/complete-onboarding', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    // Teachers
    listTeachers(filters: TeacherFilterParams = {}) {
      const params = new URLSearchParams();
      const appendFilter = (key: string, val: string | string[] | undefined) => {
        if (!val) return;
        if (Array.isArray(val)) {
          if (val.length > 0) params.set(key, val.join(','));
        } else {
          params.set(key, val);
        }
      };
      if (filters.search) params.set('search', filters.search);
      appendFilter('gender', filters.gender);
      if (filters.hasIjazah) params.set('hasIjazah', 'true');
      appendFilter('riwayah', filters.riwayah);
      appendFilter('specialty', filters.specialty);
      appendFilter('language', filters.language);
      if (filters.onlineOnly) params.set('onlineOnly', 'true');
      const qs = params.toString();
      return request<{ teachers: TeacherCardDTO[] }>(`/api/teachers${qs ? `?${qs}` : ''}`);
    },
    getTeacher(teacherUserId: string) {
      return request<{ teacher: TeacherCardDTO }>(`/api/teachers/${teacherUserId}`);
    },
    toggleTeacherOnline(isOnline: boolean) {
      return request<{ isOnline: boolean }>('/api/teachers/me/online', {
        method: 'PATCH',
        body: JSON.stringify({ isOnline }),
      });
    },
    updateTeacherProfile(payload: Record<string, unknown>) {
      return request<{ user: UserDTO }>('/api/teachers/me/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    updateAvailability(slots: AvailabilitySlotDTO[]) {
      return request<{ slots: AvailabilitySlotDTO[] }>('/api/teachers/me/availability', {
        method: 'PUT',
        body: JSON.stringify({ slots }),
      });
    },

    // Sessions
    listMySessions() {
      return request<{ sessions: SessionDTO[] }>('/api/sessions');
    },
    getMyTajweedMap() {
      return request<StudentTajweedMapDTO>('/api/sessions/my-tajweed-map');
    },
    getSession(sessionId: string) {
      return request<{ session: SessionDTO }>(`/api/sessions/${sessionId}`);
    },
    createSession(payload: {
      teacherId: string;
      type: SessionType;
      mode: SessionMode;
      isFreeTrial?: boolean;
      scheduledAt?: string;
      durationMinutes?: number;
      surahNumber?: number;
      ayahFrom?: number;
      ayahTo?: number;
      studentGoal?: string;
      goalCodes?: string[];
    }) {
      return request<{ session: SessionDTO }>('/api/sessions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    updateSessionGoals(sessionId: string, goalSteps: SessionGoalStepDTO[]) {
      return request<{ session: SessionDTO; hideAyahsForStudent: boolean }>(
        `/api/sessions/${sessionId}/goals`,
        {
          method: 'PATCH',
          body: JSON.stringify({ goalSteps }),
        },
      );
    },
    acceptSession(sessionId: string) {
      return request<{ session: SessionDTO }>(`/api/sessions/${sessionId}/accept`, {
        method: 'POST',
      });
    },
    declineSession(sessionId: string) {
      return request<{ session: SessionDTO }>(`/api/sessions/${sessionId}/decline`, {
        method: 'POST',
      });
    },
    startSession(sessionId: string) {
      return request<{ session: SessionDTO }>(`/api/sessions/${sessionId}/start`, {
        method: 'POST',
      });
    },
    cancelSession(sessionId: string) {
      return request<{ session: SessionDTO }>(`/api/sessions/${sessionId}/cancel`, {
        method: 'POST',
      });
    },
    completeSession(
      sessionId: string,
      payload: {
        surahNumber?: number;
        ayahFrom?: number;
        ayahTo?: number;
        teacherSummary?: string;
        nextHomework?: string;
        tajweedErrors?: SessionTajweedEntryDTO[];
      },
    ) {
      return request<{ session: SessionDTO }>(`/api/sessions/${sessionId}/complete`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    addSessionNote(
      sessionId: string,
      payload: {
        surahNumber: number;
        ayahNumber: number;
        category: NoteCategory;
        text: string;
      },
    ) {
      return request<{ note: SessionNoteDTO }>(`/api/sessions/${sessionId}/notes`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    updateSessionNote(
      sessionId: string,
      noteId: string,
      payload: {
        category?: NoteCategory;
        text?: string;
      },
    ) {
      return request<{ note: SessionNoteDTO }>(`/api/sessions/${sessionId}/notes/${noteId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    deleteSessionNote(sessionId: string, noteId: string) {
      return request<{ deleted: boolean; noteId: string }>(
        `/api/sessions/${sessionId}/notes/${noteId}`,
        {
          method: 'DELETE',
        },
      );
    },
    submitReview(sessionId: string, payload: { rating: number; comment: string }) {
      return request<{ review: ReviewDTO }>(`/api/sessions/${sessionId}/review`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    reportSessionIssue(sessionId: string, payload: { reason: ReportReason; details?: string }) {
      return request<{ report: SessionReportDTO }>(`/api/sessions/${sessionId}/report`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    blockStudentFromSession(sessionId: string, reason?: string) {
      return request<{ blocked: boolean; session: SessionDTO }>(
        `/api/sessions/${sessionId}/block-student`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: reason ?? '' }),
        },
      );
    },

    // Admin
    getAdminOverview() {
      return request<AdminOverviewDTO>('/api/admin/overview');
    },
    adminGetSessionAudit(sessionId: string) {
      return request<AdminSessionAuditDTO>(`/api/admin/sessions/${sessionId}/audit`);
    },
    adminUpdateReport(
      reportId: string,
      payload: { status: ReportStatus; adminNotes?: string },
    ) {
      return request<{ report: SessionReportDTO }>(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    adminSetTeacherVerified(teacherUserId: string, isVerified: boolean) {
      return request<{ isVerified: boolean }>(`/api/admin/teachers/${teacherUserId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ isVerified }),
      });
    },
    adminSetTeacherOnline(teacherUserId: string, isOnline: boolean) {
      return request<{ isOnline: boolean }>(`/api/admin/teachers/${teacherUserId}/online`, {
        method: 'PATCH',
        body: JSON.stringify({ isOnline }),
      });
    },
    adminCancelSession(sessionId: string) {
      return request<{ session: SessionDTO }>(`/api/admin/sessions/${sessionId}/cancel`, {
        method: 'POST',
      });
    },
    adminDeleteUser(userId: string) {
      return request<{ deleted: boolean }>(`/api/admin/users/${userId}`, {
        method: 'DELETE',
      });
    },
    adminSetUserSuspended(userId: string, isSuspended: boolean) {
      return request<{ isSuspended: boolean }>(`/api/admin/users/${userId}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({ isSuspended }),
      });
    },
  };
}
