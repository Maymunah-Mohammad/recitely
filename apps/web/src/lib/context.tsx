'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import {
  createRecitlyClient,
  type Locale,
  type SessionDTO,
  type UserDTO,
} from '@recitly/shared';

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const FONT_SCALE_STEPS = [0.9, 1, 1.15, 1.3] as const;
export type FontScaleStep = (typeof FONT_SCALE_STEPS)[number];

export interface UnsavedGuardConfig {
  isDirty: boolean;
  changesSummary: string[];
  onSave: () => Promise<void>;
  onDiscard?: () => void;
}

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  user: UserDTO | null;
  token: string | null;
  loadingAuth: boolean;
  setAuth: (token: string, user: UserDTO) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
  api: ReturnType<typeof createRecitlyClient>;
  socket: Socket | null;
  incomingCall: SessionDTO | null;
  clearIncomingCall: () => void;
  onlineOverrides: Record<string, boolean>;
  busyOverrides: Record<string, boolean>;
  announce: (message: string, politeness?: 'polite' | 'assertive') => void;
  fontScale: FontScaleStep;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  setUnsavedGuard: (config: UnsavedGuardConfig | null) => void;
  attemptAction: (action: () => void) => void;
}

type AnnouncementPoliteness = 'polite' | 'assertive';
type AnnouncementListener = (message: string, politeness: AnnouncementPoliteness) => void;
const announcementListeners = new Set<AnnouncementListener>();

export function announceToScreenReader(
  message: string,
  politeness: AnnouncementPoliteness = 'polite',
) {
  const clean = message.trim();
  if (!clean) return;
  announcementListeners.forEach((fn) => fn(clean, politeness));
}

function LiveAnnouncerRegions() {
  const [politeText, setPoliteText] = useState('');
  const [assertiveText, setAssertiveText] = useState('');

  useEffect(() => {
    const handler: AnnouncementListener = (clean, politeness) => {
      if (politeness === 'assertive') {
        setAssertiveText((prev) => (prev === clean ? `${clean}\u200B` : clean));
      } else {
        setPoliteText((prev) => (prev === clean ? `${clean}\u200B` : clean));
      }
    };
    announcementListeners.add(handler);
    return () => {
      announcementListeners.delete(handler);
    };
  }, []);

  return (
    <>
      {/* WCAG 4.1.3 Screen-Reader Live Regions for Blind Teachers & Students */}
      <div
        id="recitly-live-polite"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {politeText}
      </div>
      <div
        id="recitly-live-assertive"
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {assertiveText}
      </div>
    </>
  );
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>('ar');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserDTO | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [incomingCall, setIncomingCall] = useState<SessionDTO | null>(null);
  const [onlineOverrides, setOnlineOverrides] = useState<Record<string, boolean>>({});
  const [busyOverrides, setBusyOverrides] = useState<Record<string, boolean>>({});
  const [fontScale, setFontScaleState] = useState<FontScaleStep>(1);

  // Unsaved changes guard state
  const unsavedGuardRef = useRef<UnsavedGuardConfig | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [pendingChanges, setPendingChanges] = useState<string[]>([]);
  const [savingBeforeLeave, setSavingBeforeLeave] = useState(false);
  const saveModalBtnRef = useRef<HTMLButtonElement | null>(null);

  const setUnsavedGuard = useCallback((config: UnsavedGuardConfig | null) => {
    unsavedGuardRef.current = config;
  }, []);

  const attemptAction = useCallback((action: () => void) => {
    const guard = unsavedGuardRef.current;
    if (guard?.isDirty) {
      setPendingChanges(guard.changesSummary);
      setPendingAction(() => action);
      return;
    }
    action();
  }, []);

  // Protect against browser tab close / reload when there are unsaved edits
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (unsavedGuardRef.current?.isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Intercept internal link clicks when there are unsaved changes
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      const guard = unsavedGuardRef.current;
      if (!guard?.isDirty) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      const hrefAttr = anchor.getAttribute('href') || '';
      if (!hrefAttr || hrefAttr.startsWith('#') || hrefAttr.startsWith('mailto:') || hrefAttr.startsWith('tel:')) {
        return;
      }

      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        const currentFull = `${window.location.pathname}${window.location.search}`;
        const nextFull = `${dest.pathname}${dest.search}`;
        if (currentFull === nextFull) return;

        e.preventDefault();
        e.stopPropagation();
        setPendingChanges(guard.changesSummary);
        setPendingAction(() => () => router.push(nextFull));
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener('click', onDocumentClick, true);
    return () => document.removeEventListener('click', onDocumentClick, true);
  }, [router]);

  // Auto-focus primary Save button & support Escape = Go Back when modal opens
  useEffect(() => {
    if (!pendingAction) return;
    saveModalBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingBeforeLeave) {
        setPendingAction(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingAction, savingBeforeLeave]);

  const applyFontScale = useCallback((scale: FontScaleStep) => {
    setFontScaleState(scale);
    if (typeof document !== 'undefined') {
      document.documentElement.style.fontSize = `${Math.round(scale * 100)}%`;
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('recitly_font_scale', String(scale));
    }
  }, []);

  const zoomIn = useCallback(() => {
    const idx = FONT_SCALE_STEPS.indexOf(fontScale);
    if (idx < FONT_SCALE_STEPS.length - 1) {
      applyFontScale(FONT_SCALE_STEPS[idx + 1]);
    }
  }, [fontScale, applyFontScale]);

  const zoomOut = useCallback(() => {
    const idx = FONT_SCALE_STEPS.indexOf(fontScale);
    if (idx > 0) {
      applyFontScale(FONT_SCALE_STEPS[idx - 1]);
    }
  }, [fontScale, applyFontScale]);

  const resetZoom = useCallback(() => {
    applyFontScale(1);
  }, [applyFontScale]);

  const announce = useCallback((message: string, politeness: 'polite' | 'assertive' = 'polite') => {
    announceToScreenReader(message, politeness);
  }, []);

  const setLocale = useCallback((loc: Locale) => {
    setLocaleState(loc);
    if (typeof window !== 'undefined') {
      localStorage.setItem('recitly_locale', loc);
      document.documentElement.dir = loc === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = loc;
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'ar' ? 'en' : 'ar');
  }, [locale, setLocale]);

  const api = useMemo(
    () =>
      createRecitlyClient({
        baseUrl: API_URL,
        getToken: () =>
          token ?? (typeof window !== 'undefined' ? localStorage.getItem('recitly_token') : null),
      }),
    [token],
  );

  // Restore locale, font zoom & auth on mount
  useEffect(() => {
    const savedScale = Number(localStorage.getItem('recitly_font_scale'));
    if (FONT_SCALE_STEPS.includes(savedScale as FontScaleStep)) {
      applyFontScale(savedScale as FontScaleStep);
    }

    const savedLocale = localStorage.getItem('recitly_locale') as Locale | null;
    if (savedLocale === 'ar' || savedLocale === 'en') {
      setLocale(savedLocale);
    } else {
      document.documentElement.dir = 'rtl';
      document.documentElement.lang = 'ar';
    }

    const savedToken = localStorage.getItem('recitly_token');
    if (!savedToken) {
      setLoadingAuth(false);
      return;
    }
    setToken(savedToken);

    const bootClient = createRecitlyClient({
      baseUrl: API_URL,
      getToken: () => savedToken,
    });

    bootClient
      .me()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        localStorage.removeItem('recitly_token');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoadingAuth(false));
  }, [setLocale, applyFontScale]);

  // Manage Socket.io connection
  useEffect(() => {
    const s = io(API_URL, {
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
    });

    s.on(
      'teacher:status_changed',
      ({
        teacherId,
        isOnline,
        isInActiveSession,
      }: {
        teacherId: string;
        isOnline: boolean;
        isInActiveSession?: boolean;
      }) => {
        setOnlineOverrides((prev) => ({ ...prev, [teacherId]: isOnline }));
        if (typeof isInActiveSession === 'boolean') {
          setBusyOverrides((prev) => ({ ...prev, [teacherId]: isInActiveSession }));
        }
      },
    );

    s.on('call:incoming', ({ session }: { session: SessionDTO }) => {
      setIncomingCall(session);
      announce(
        locale === 'ar'
          ? `تنبيه عاجل: طلب تسميع فوري وارد من ${session.student?.name ?? 'طالب'}`
          : `Urgent: Incoming instant recitation call from ${session.student?.name ?? 'a student'}`,
        'assertive',
      );
    });

    s.on('session:updated', ({ session }: { session: SessionDTO }) => {
      setIncomingCall((current) =>
        current && current.id === session.id && session.status !== 'RINGING' ? null : current,
      );
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [token, announce, locale]);

  const setAuth = useCallback((newToken: string, newUser: UserDTO) => {
    localStorage.setItem('recitly_token', newToken);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const res = await api.me();
    setUser(res.user);
  }, [api, token]);

  const logout = useCallback(() => {
    localStorage.removeItem('recitly_token');
    setToken(null);
    setUser(null);
    setIncomingCall(null);
  }, []);

  const clearIncomingCall = useCallback(() => setIncomingCall(null), []);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        user,
        token,
        loadingAuth,
        setAuth,
        refreshUser,
        logout,
        api,
        socket,
        incomingCall,
        clearIncomingCall,
        onlineOverrides,
        busyOverrides,
        announce,
        fontScale,
        zoomIn,
        zoomOut,
        resetZoom,
        setUnsavedGuard,
        attemptAction,
      }}
    >
      {children}
      <LiveAnnouncerRegions />

      {/* Global Unsaved Changes Modal (Save / Back / Discard & Leave) */}
      {pendingAction && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingBeforeLeave) {
              setPendingAction(null);
            }
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="unsaved-dialog-title"
            className="w-full max-w-md rounded-3xl border border-parchment-300 bg-white p-6 shadow-2xl"
          >
            <h2 id="unsaved-dialog-title" className="text-lg font-bold text-emerald-950">
              {locale === 'ar'
                ? 'لديك تعديلات لم تُحفظ بعد!'
                : 'You have unsaved changes!'}
            </h2>
            <p className="mt-1.5 text-sm text-stone-700">
              {locale === 'ar'
                ? 'لقد قمت بالتعديلات التالية، هل تريد حفظها قبل مغادرة الصفحة؟'
                : 'You changed the items below. Would you like to save before leaving?'}
            </p>

            {pendingChanges.length > 0 && (
              <ul className="mt-3 space-y-1.5 rounded-2xl border border-gold-400/50 bg-gold-50 p-3.5 text-xs font-bold text-emerald-950">
                {pendingChanges.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-gold-600">
                      •
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <button
                ref={saveModalBtnRef}
                type="button"
                disabled={savingBeforeLeave}
                onClick={async () => {
                  const guard = unsavedGuardRef.current;
                  const nextAct = pendingAction;
                  setSavingBeforeLeave(true);
                  try {
                    if (guard?.onSave) {
                      await guard.onSave();
                    }
                    unsavedGuardRef.current = null;
                    setPendingAction(null);
                    announce(
                      locale === 'ar'
                        ? 'تم حفظ التعديلات بنجاح وجاري الانتقال'
                        : 'Changes saved successfully',
                      'polite',
                    );
                    nextAct();
                  } finally {
                    setSavingBeforeLeave(false);
                  }
                }}
                className="min-h-[46px] w-full rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-50"
              >
                {savingBeforeLeave
                  ? locale === 'ar'
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : locale === 'ar'
                    ? 'حفظ والمغادرة'
                    : 'Save & Leave'}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={savingBeforeLeave}
                  onClick={() => setPendingAction(null)}
                  className="min-h-[44px] rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2 text-xs font-bold text-emerald-950 transition hover:bg-parchment-200"
                >
                  {locale === 'ar' ? 'رجوع' : 'Go Back'}
                </button>
                <button
                  type="button"
                  disabled={savingBeforeLeave}
                  onClick={() => {
                    const nextAct = pendingAction;
                    unsavedGuardRef.current?.onDiscard?.();
                    unsavedGuardRef.current = null;
                    setPendingAction(null);
                    nextAct();
                  }}
                  className="min-h-[44px] rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-800 transition hover:bg-red-100"
                >
                  {locale === 'ar' ? 'تجاهل التغييرات والمغادرة' : 'Discard & Leave'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
