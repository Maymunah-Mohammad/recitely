import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { io, type Socket } from 'socket.io-client';
import {
  createRecitlyClient,
  type Locale,
  type SessionDTO,
  type UserDTO,
} from '@recitly/shared';

function getDefaultApiUrl(): string {
  const configured =
    process.env.EXPO_PUBLIC_API_URL ||
    (Constants.expoConfig?.extra?.apiUrl as string | undefined);
  if (configured && configured !== 'http://localhost:4000') return configured;
  if (Platform.OS === 'android') return 'http://10.0.2.2:4000';
  return 'http://localhost:4000';
}

interface MobileContextValue {
  apiUrl: string;
  setApiUrl: (url: string) => void;
  locale: Locale;
  toggleLocale: () => void;
  user: UserDTO | null;
  token: string | null;
  loadingAuth: boolean;
  setAuth: (token: string, user: UserDTO) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  api: ReturnType<typeof createRecitlyClient>;
  socket: Socket | null;
  incomingCall: SessionDTO | null;
  clearIncomingCall: () => void;
  onlineOverrides: Record<string, boolean>;
  busyOverrides: Record<string, boolean>;
  announce: (message: string) => void;
}

const MobileContext = createContext<MobileContextValue | null>(null);

export function MobileAppProvider({ children }: { children: React.ReactNode }) {
  const [apiUrl, setApiUrlState] = useState<string>(getDefaultApiUrl);
  const [locale, setLocale] = useState<Locale>('ar');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserDTO | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [incomingCall, setIncomingCall] = useState<SessionDTO | null>(null);
  const [onlineOverrides, setOnlineOverrides] = useState<Record<string, boolean>>({});
  const [busyOverrides, setBusyOverrides] = useState<Record<string, boolean>>({});

  const announce = useCallback((message: string) => {
    if (!message.trim()) return;
    AccessibilityInfo.announceForAccessibility(message);
  }, []);

  const api = useMemo(
    () =>
      createRecitlyClient({
        baseUrl: apiUrl,
        getToken: async () => token ?? (await AsyncStorage.getItem('recitly_token')),
      }),
    [apiUrl, token],
  );

  useEffect(() => {
    (async () => {
      try {
        const [savedLocale, savedUrl, savedToken] = await Promise.all([
          AsyncStorage.getItem('recitly_locale'),
          AsyncStorage.getItem('recitly_api_url'),
          AsyncStorage.getItem('recitly_token'),
        ]);
        if (savedLocale === 'ar' || savedLocale === 'en') setLocale(savedLocale);
        const resolvedUrl = savedUrl || getDefaultApiUrl();
        if (savedUrl) setApiUrlState(savedUrl);

        if (savedToken) {
          setToken(savedToken);
          const client = createRecitlyClient({
            baseUrl: resolvedUrl,
            getToken: () => savedToken,
          });
          const res = await client.me();
          setUser(res.user);
        }
      } catch {
        await AsyncStorage.removeItem('recitly_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoadingAuth(false);
      }
    })();
  }, []);

  useEffect(() => {
    const s = io(apiUrl, {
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
          : `Urgent: Incoming recitation request from ${session.student?.name ?? 'a student'}`,
      );
    });

    s.on('session:updated', ({ session }: { session: SessionDTO }) => {
      setIncomingCall((curr) =>
        curr && curr.id === session.id && session.status !== 'RINGING' ? null : curr,
      );
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [apiUrl, token, announce, locale]);

  const setApiUrl = useCallback((url: string) => {
    const clean = url.trim().replace(/\/+$/, '');
    setApiUrlState(clean);
    AsyncStorage.setItem('recitly_api_url', clean);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next: Locale = prev === 'ar' ? 'en' : 'ar';
      AsyncStorage.setItem('recitly_locale', next);
      return next;
    });
  }, []);

  const setAuth = useCallback(async (newToken: string, newUser: UserDTO) => {
    await AsyncStorage.setItem('recitly_token', newToken);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const res = await api.me();
    setUser(res.user);
  }, [api, token]);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem('recitly_token');
    setToken(null);
    setUser(null);
    setIncomingCall(null);
  }, []);

  const clearIncomingCall = useCallback(() => setIncomingCall(null), []);

  return (
    <MobileContext.Provider
      value={{
        apiUrl,
        setApiUrl,
        locale,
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
      }}
    >
      {children}
    </MobileContext.Provider>
  );
}

export function useMobileApp() {
  const ctx = useContext(MobileContext);
  if (!ctx) throw new Error('useMobileApp must be used inside MobileAppProvider');
  return ctx;
}
