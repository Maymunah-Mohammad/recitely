'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BookOpen, CheckCircle2, FileText, Sparkles, Upload, X } from 'lucide-react';
import {
  COUNTRIES_LIST,
  createRecitlyClient,
  LANGUAGES_LIST,
  RIWAYAT_LIST,
  SPECIALTIES_LIST,
  t,
  type Gender,
  type LanguageCode,
  type RiwayahCode,
  type Role,
  type SpecialtyCode,
  type UserDTO,
} from '@recitly/shared';
import { API_URL, useApp } from '@/lib/context';
import { BrandName } from '@/components/BrandName';

function GoogleLogoSvg() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AppleLogoSvg() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

function HuaweiLogoSvg() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current">
      <path d="M12 2.5c-.9 0-1.8 2.6-1.5 5.3.2 1.8.8 3.3 1.5 4.4.7-1.1 1.3-2.6 1.5-4.4.3-2.7-.6-5.3-1.5-5.3zm-5.4 2c-.8.4-.7 3.1.4 5.4.8 1.6 1.9 2.8 3 3.5-.3-1.2-.8-2.8-1.6-4.5-1.1-2.3-1-4.8-1.8-4.4zm10.8 0c-.8-.4-.7 2.1-1.8 4.4-.8 1.7-1.3 3.3-1.6 4.5 1.1-.7 2.2-1.9 3-3.5 1.1-2.3 1.2-5 .4-5.4zM3.2 9.4c-.5.7.9 3 3 4.4 1.4 1 3 1.5 4.2 1.6-.9-.9-2.1-2-3.4-3-2-1.5-3.3-3.7-3.8-3zm17.6 0c-.5-.7-1.8 1.5-3.8 3-1.3 1-2.5 2.1-3.4 3 1.2-.1 2.8-.6 4.2-1.6 2.1-1.4 3.5-3.7 3-4.4zM2.6 15.8c0 .8 2.4 1.9 4.9 2 1.7.1 3.2-.2 4.2-.8-1.3-.2-2.9-.5-4.6-.7-2.5-.4-4.5-1.3-4.5-.5zm18.8 0c0-.8-2 .1-4.5.5-1.7.2-3.3.5-4.6.7 1 .6 2.5.9 4.2.8 2.5-.1 4.9-1.2 4.9-2z" />
    </svg>
  );
}

function AuthFormInner() {
  const params = useSearchParams();
  const initialMode = params.get('mode') === 'register' ? 'register' : 'login';
  const initialRole = params.get('role') === 'TEACHER' ? 'TEACHER' : 'STUDENT';

  const { locale, api, setAuth } = useApp();
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<Role>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [country, setCountry] = useState('');
  const [hasIjazah, setHasIjazah] = useState(false);
  const [ijazahCertName, setIjazahCertName] = useState<string | null>(null);
  const [ijazahCertData, setIjazahCertData] = useState<string | null>(null);
  const [ijazahRiwayat, setIjazahRiwayat] = useState<RiwayahCode[]>([]);
  const [riwayat, setRiwayat] = useState<RiwayahCode[]>(['HAFS']);
  const [specialties, setSpecialties] = useState<SpecialtyCode[]>([
    'TILAWAH_CORRECTION',
    'HIFZ_TASMEE',
  ]);
  // Teachers must explicitly choose accepted student languages before activating their page
  const [teacherAcceptedLanguages, setTeacherAcceptedLanguages] = useState<LanguageCode[]>([]);
  const [studentLanguages, setStudentLanguages] = useState<LanguageCode[]>([locale]);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Forgot Password / Reset Password state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(params.get('reset_token'));
  const [newPassword, setNewPassword] = useState('');
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  // OAuth providers & first-time onboarding state
  const [providers, setProviders] = useState<{
    google: boolean;
    apple: boolean;
    huawei: boolean;
  }>({
    google: true,
    apple: false,
    huawei: false,
  });
  const [onboardingUser, setOnboardingUser] = useState<UserDTO | null>(null);
  const [oauthBusy, setOauthBusy] = useState(false);

  const routeAfterLogin = (u: UserDTO) => {
    router.push(
      u.role === 'ADMIN' ? '/admin' : u.role === 'TEACHER' ? '/teacher' : '/teachers',
    );
  };

  // Fetch enabled OAuth providers
  useEffect(() => {
    api
      .getAuthProviders()
      .then((res) => setProviders(res))
      .catch(() => {
        // Keep safe defaults
      });
  }, [api]);

  // Handle OAuth callback query params (?oauth_token=... or ?oauth_error=...)
  useEffect(() => {
    const oauthError = params.get('oauth_error');
    const oauthToken = params.get('oauth_token');
    const needsOnboarding = params.get('needs_onboarding') === '1';

    if (oauthError) {
      setError(oauthError);
      window.history.replaceState({}, '', '/auth');
      return;
    }

    if (oauthToken) {
      setOauthBusy(true);
      setError(null);
      const client = createRecitlyClient({
        baseUrl: API_URL,
        getToken: () => oauthToken,
      });

      client
        .me()
        .then((res) => {
          setAuth(oauthToken, res.user);
          window.history.replaceState({}, '', '/auth');
          if (needsOnboarding || res.user.onboardingCompleted === false) {
            setOnboardingUser(res.user);
            setRole(res.user.role === 'TEACHER' ? 'TEACHER' : 'STUDENT');
            setGender('');
            setStudentLanguages(
              res.user.spokenLanguages?.length ? res.user.spokenLanguages : [locale],
            );
          } else {
            routeAfterLogin(res.user);
          }
        })
        .catch(() => {
          setError(
            locale === 'ar'
              ? 'تعذّر إكمال تسجيل الدخول، يرجى المحاولة مرة أخرى.'
              : 'Could not complete sign-in. Please try again.',
          );
          window.history.replaceState({}, '', '/auth');
        })
        .finally(() => setOauthBusy(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const toggleItem = <T,>(list: T[], item: T, setter: (v: T[]) => void, allowEmpty = false) => {
    if (list.includes(item)) {
      if (allowEmpty || list.length > 1) setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleIjazahFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError(
        locale === 'ar'
          ? 'حجم ملف شهادة الإجازة يجب ألا يتجاوز 5 ميجابايت.'
          : 'Ijazah certificate file must be 5MB or smaller.',
      );
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIjazahCertName(file.name);
        setIjazahCertData(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGoogleSignIn = () => {
    setError(null);
    setInfoNotice(null);
    const webOrigin = encodeURIComponent(window.location.origin);
    window.location.href = `${API_URL}/api/auth/google?webOrigin=${webOrigin}`;
  };

  const handleAppleSignIn = () => {
    setError(null);
    if (!providers.apple) {
      setInfoNotice(
        locale === 'ar'
          ? 'زر الدخول بحساب Apple جاهز ومربوط — سيتم تفعيله فور إضافة مفاتيح Apple Developer.'
          : 'Sign in with Apple is wired and ready — it activates as soon as Apple Developer keys are added.',
      );
      return;
    }
    const webOrigin = encodeURIComponent(window.location.origin);
    window.location.href = `${API_URL}/api/auth/apple?webOrigin=${webOrigin}`;
  };

  const handleHuaweiSignIn = () => {
    setError(null);
    if (!providers.huawei) {
      setInfoNotice(
        locale === 'ar'
          ? 'الدخول بحساب Huawei (Account Kit OAuth 2.0) مربوط وجاهز — أضف HUAWEI_CLIENT_ID و HUAWEI_CLIENT_SECRET من AppGallery Connect لتفعيله.'
          : 'Huawei ID OAuth 2.0 is wired and ready — add HUAWEI_CLIENT_ID and HUAWEI_CLIENT_SECRET from AppGallery Connect to activate.',
      );
      return;
    }
    const webOrigin = encodeURIComponent(window.location.origin);
    window.location.href = `${API_URL}/api/auth/huawei?webOrigin=${webOrigin}`;
  };

  const handleToggleHasIjazah = (checked: boolean) => {
    setHasIjazah(checked);
    if (!checked) {
      setIjazahCertName(null);
      setIjazahCertData(null);
      setIjazahRiwayat([]);
      setSpecialties((prev) => {
        const filtered = prev.filter((s) => s !== 'IJAZAH');
        return filtered.length > 0 ? filtered : ['TILAWAH_CORRECTION'];
      });
    } else if (ijazahRiwayat.length === 0) {
      setIjazahRiwayat(['HAFS']);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);
    setDevResetToken(null);
    setBusy(true);
    try {
      const res = await api.forgotPassword(email);
      setInfoNotice(
        res.message ||
          (locale === 'ar'
            ? 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك.'
            : 'Password reset link sent to your email.'),
      );
      if (res.devResetToken) {
        setDevResetToken(res.devResetToken);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request password reset');
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetToken) return;
    setError(null);
    setInfoNotice(null);
    setBusy(true);
    try {
      const res = await api.resetPassword(resetToken, newPassword);
      setResetToken(null);
      setForgotMode(false);
      setNewPassword('');
      setDevResetToken(null);
      window.history.replaceState({}, '', '/auth');
      setInfoNotice(
        res.message ||
          (locale === 'ar'
            ? 'تم تحديث كلمة المرور بنجاح — سجّل دخولك الآن.'
            : 'Password updated — you can sign in now.'),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!gender) {
      setError(locale === 'ar' ? 'الرجاء تحديد الحالة.' : 'Please select your status.');
      return;
    }

    if (role === 'TEACHER' && !country) {
      setError(locale === 'ar' ? 'الرجاء اختيار الدولة.' : 'Please select your country.');
      return;
    }

    if (role === 'TEACHER' && hasIjazah && !ijazahCertData) {
      setError(
        locale === 'ar'
          ? 'يجب إرفاق شهادة الإجازة عند اختيار «معلم مجاز».'
          : 'Please attach your Ijazah certificate when selecting Ijazah Certified.',
      );
      return;
    }

    if (role === 'TEACHER' && hasIjazah && ijazahRiwayat.length === 0) {
      setError(
        locale === 'ar'
          ? 'يجب تحديد رواية واحدة على الأقل مجاز فيها.'
          : 'Please pick at least one Riwayah you hold an Ijazah in.',
      );
      return;
    }

    if (role === 'TEACHER' && teacherAcceptedLanguages.length === 0) {
      setError(
        locale === 'ar'
          ? 'يجب اختيار لغة واحدة على الأقل تقبلها من الطلاب قبل تفعيل صفحة المعلم.'
          : 'Please pick at least one student language you accept before activating your teacher page.',
      );
      return;
    }

    if (role === 'STUDENT' && studentLanguages.length === 0) {
      setError(
        locale === 'ar'
          ? 'يجب اختيار لغة واحدة على الأقل تتحدثها.'
          : 'Please pick at least one language you speak.',
      );
      return;
    }

    setBusy(true);
    try {
      const mergedRiwayat = Array.from(
        new Set([...(hasIjazah ? ijazahRiwayat : []), ...riwayat]),
      );
      const res = await api.completeOAuthOnboarding({
        role: role === 'TEACHER' ? 'TEACHER' : 'STUDENT',
        gender,
        spokenLanguages: role === 'TEACHER' ? teacherAcceptedLanguages : studentLanguages,
        ...(role === 'TEACHER'
          ? {
              country,
              hasIjazah,
              ijazahCertName: hasIjazah ? ijazahCertName || undefined : undefined,
              ijazahCertData: hasIjazah ? ijazahCertData || undefined : undefined,
              ijazahRiwayat: hasIjazah ? ijazahRiwayat : [],
              riwayat: mergedRiwayat.length ? mergedRiwayat : ['HAFS'],
              specialties: specialties.filter((s) => hasIjazah || s !== 'IJAZAH'),
            }
          : {}),
      });
      setAuth(res.token, res.user);
      routeAfterLogin(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save account details');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);

    if (mode === 'register' && !gender) {
      setError(locale === 'ar' ? 'الرجاء تحديد الحالة.' : 'Please select your status.');
      return;
    }

    if (mode === 'register' && role === 'TEACHER' && !country) {
      setError(locale === 'ar' ? 'الرجاء اختيار الدولة.' : 'Please select your country.');
      return;
    }

    if (mode === 'register' && role === 'TEACHER' && hasIjazah && !ijazahCertData) {
      setError(
        locale === 'ar'
          ? 'يجب إرفاق شهادة الإجازة عند اختيار «معلم مجاز».'
          : 'Please attach your Ijazah certificate when selecting Ijazah Certified.',
      );
      return;
    }

    if (mode === 'register' && role === 'TEACHER' && hasIjazah && ijazahRiwayat.length === 0) {
      setError(
        locale === 'ar'
          ? 'يجب تحديد رواية واحدة على الأقل مجاز فيها.'
          : 'Please pick at least one Riwayah you hold an Ijazah in.',
      );
      return;
    }

    if (mode === 'register' && role === 'TEACHER' && teacherAcceptedLanguages.length === 0) {
      setError(
        locale === 'ar'
          ? 'يجب اختيار لغة واحدة على الأقل تقبلها من الطلاب قبل إنشاء وتفعيل صفحة المعلم.'
          : 'Please pick at least one student language you accept before creating your teacher page.',
      );
      return;
    }

    if (mode === 'register' && role === 'STUDENT' && studentLanguages.length === 0) {
      setError(
        locale === 'ar'
          ? 'يجب اختيار لغة واحدة على الأقل تتحدثها.'
          : 'Please pick at least one language you speak.',
      );
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await api.login(email, password);
        setAuth(res.token, res.user);
        routeAfterLogin(res.user);
      } else {
        const mergedRiwayat = Array.from(
          new Set([...(hasIjazah ? ijazahRiwayat : []), ...riwayat]),
        );
        const res = await api.register({
          name,
          email,
          password,
          role,
          gender,
          preferredLocale: locale,
          spokenLanguages: role === 'TEACHER' ? teacherAcceptedLanguages : studentLanguages,
          ...(role === 'TEACHER'
            ? {
                country,
                hasIjazah,
                ijazahCertName: hasIjazah ? ijazahCertName || undefined : undefined,
                ijazahCertData: hasIjazah ? ijazahCertData || undefined : undefined,
                ijazahRiwayat: hasIjazah ? ijazahRiwayat : [],
                riwayat: mergedRiwayat.length ? mergedRiwayat : ['HAFS'],
                specialties: specialties.filter((s) => hasIjazah || s !== 'IJAZAH'),
              }
            : {}),
        });
        setAuth(res.token, res.user);
        routeAfterLogin(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const quickLogin = async (demoEmail: string) => {
    setBusy(true);
    setError(null);
    setInfoNotice(null);
    try {
      const res = await api.login(demoEmail, 'password123');
      setAuth(res.token, res.user);
      routeAfterLogin(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setBusy(false);
    }
  };

  // First-time onboarding view for new Google/Apple users
  if (onboardingUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-md sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-800 text-gold-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="mt-3 text-2xl font-bold text-emerald-950">
              {locale === 'ar' ? 'أكمل بيانات حسابك' : 'Complete Your Account'}
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              {locale === 'ar'
                ? `مرحباً ${onboardingUser.name}! اختر نوع حسابك ولغاتك للمتابعة.`
                : `Welcome ${onboardingUser.name}! Pick your account type and languages to continue.`}
            </p>
          </div>

          <form onSubmit={handleCompleteOnboarding} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">
                {locale === 'ar' ? 'نوع الحساب' : 'Account Type'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['STUDENT', 'TEACHER'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                      role === r
                        ? 'border-emerald-800 bg-emerald-800 text-white'
                        : 'border-parchment-300 bg-parchment-50 text-emerald-950'
                    }`}
                  >
                    {r === 'STUDENT'
                      ? locale === 'ar'
                        ? 'طالب / طالبة'
                        : 'Student'
                      : locale === 'ar'
                        ? 'معلم / معلمة قرآن'
                        : 'Quran Teacher'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="onboard-gender" className="mb-1 block text-xs font-bold text-stone-700">
                {locale === 'ar' ? 'الحالة *' : 'Status *'}
              </label>
              <select
                id="onboard-gender"
                required
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender | '')}
                className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-700"
              >
                <option value="">
                  {locale === 'ar' ? 'الرجاء التحديد' : 'Please select'}
                </option>
                <option value="MALE">
                  {role === 'TEACHER' ? t(locale, 'male') : t(locale, 'studentMale')}
                </option>
                <option value="FEMALE">
                  {role === 'TEACHER' ? t(locale, 'female') : t(locale, 'studentFemale')}
                </option>
              </select>
            </div>

            {role === 'STUDENT' ? (
              <div className="space-y-2.5 rounded-2xl border border-parchment-300 bg-parchment-50 p-4">
                <p className="text-xs font-bold text-emerald-950">
                  {locale === 'ar' ? 'اللغات التي تتحدثها *' : 'Languages You Speak *'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGES_LIST.map((l) => {
                    const active = studentLanguages.includes(l.code);
                    return (
                      <button
                        key={l.code}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleItem(studentLanguages, l.code, setStudentLanguages, true)}
                        className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'bg-emerald-800 text-white shadow-sm'
                            : 'border border-parchment-300 bg-white text-stone-700 hover:bg-parchment-100'
                        }`}
                      >
                        {active ? '✓ ' : ''}
                        {l[locale]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-gold-400/60 bg-gold-50/70 p-4">
                <p className="text-xs font-bold text-emerald-950">
                  {locale === 'ar'
                    ? 'اللغات التي تقبلها من الطلاب * (مطلوب قبل تفعيل صفحة المعلم)'
                    : 'Student Languages You Accept * (Required)'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGES_LIST.map((l) => {
                    const active = teacherAcceptedLanguages.includes(l.code);
                    return (
                      <button
                        key={l.code}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          toggleItem(
                            teacherAcceptedLanguages,
                            l.code,
                            setTeacherAcceptedLanguages,
                            true,
                          )
                        }
                        className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'bg-emerald-800 text-white shadow-sm'
                            : 'border border-parchment-300 bg-white text-stone-700 hover:bg-parchment-100'
                        }`}
                      >
                        {active ? '✓ ' : ''}
                        {l[locale]}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="onboard-country"
                      className="mb-1 block text-xs font-bold text-stone-700"
                    >
                      {locale === 'ar' ? 'الدولة *' : 'Country *'}
                    </label>
                    <select
                      id="onboard-country"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3 py-2 text-sm focus:border-emerald-700"
                    >
                      <option value="">
                        {locale === 'ar' ? 'الرجاء التحديد' : 'Please select'}
                      </option>
                      {COUNTRIES_LIST.map((c) => (
                        <option key={c.ar} value={c.ar}>
                          {c[locale]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2 self-end rounded-xl border border-parchment-300 bg-white px-3 py-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={hasIjazah}
                      onChange={(e) => handleToggleHasIjazah(e.target.checked)}
                      className="h-4 w-4 accent-emerald-800"
                    />
                    {t(locale, 'ijazahCertified')}
                  </label>
                </div>

                {hasIjazah && (
                  <div className="space-y-2.5 rounded-xl border border-emerald-800/20 bg-white p-3">
                    <div>
                      <p className="mb-1.5 text-xs font-bold text-emerald-950">
                        {locale === 'ar'
                          ? 'الروايات المُجاز فيها * (مطلوب)'
                          : 'Ijazah-Certified Riwayat * (Required)'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {RIWAYAT_LIST.map((r) => {
                          const active = ijazahRiwayat.includes(r.code);
                          return (
                            <button
                              key={r.code}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleItem(ijazahRiwayat, r.code, setIjazahRiwayat, true)}
                              className={`min-h-[34px] rounded-full px-2.5 py-1 text-xs font-bold transition ${
                                active
                                  ? 'bg-emerald-800 text-white'
                                  : 'border border-parchment-300 bg-parchment-50 text-stone-700 hover:bg-emerald-50'
                              }`}
                            >
                              {active ? '✓ ' : ''}
                              {r[locale]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-bold text-emerald-950">
                        {locale === 'ar'
                          ? 'مرفق شهادة الإجازة * (مطلوب — PDF أو صورة)'
                          : 'Ijazah Certificate Attachment * (Required — PDF or Image)'}
                      </p>
                      {ijazahCertName ? (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950">
                          <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                            <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-800" />
                            <span className="truncate">{ijazahCertName}</span>
                          </span>
                          <button
                            type="button"
                            aria-label={locale === 'ar' ? 'إزالة الملف' : 'Remove file'}
                            onClick={() => {
                              setIjazahCertName(null);
                              setIjazahCertData(null);
                            }}
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-red-700 hover:bg-red-50"
                          >
                            <X aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-700/50 bg-emerald-50/40 px-3 py-2.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-50">
                          <Upload aria-hidden="true" className="h-4 w-4" />
                          <span>
                            {locale === 'ar'
                              ? 'اضغط لإرفاق شهادة الإجازة (PDF / JPG / PNG)'
                              : 'Click to upload Ijazah certificate (PDF / JPG / PNG)'}
                          </span>
                          <input
                            type="file"
                            accept="application/pdf,image/*"
                            onChange={handleIjazahFileChange}
                            className="sr-only"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <p className="mb-1 text-xs font-bold text-stone-700">
                    {hasIjazah
                      ? locale === 'ar'
                        ? 'روايات غير مُجاز فيها (تدرّسها أيضاً — اختياري)'
                        : 'Non-Certified Riwayat You Also Teach (Optional)'
                      : `${t(locale, 'filterRiwayah')} (${RIWAYAT_LIST.length})`}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {RIWAYAT_LIST.filter((r) => !hasIjazah || !ijazahRiwayat.includes(r.code)).map((r) => (
                      <button
                        key={r.code}
                        type="button"
                        aria-pressed={riwayat.includes(r.code)}
                        onClick={() => toggleItem(riwayat, r.code, setRiwayat, hasIjazah)}
                        className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold transition ${
                          riwayat.includes(r.code)
                            ? 'bg-emerald-800 text-white'
                            : 'border border-parchment-300 bg-white text-stone-700 hover:bg-parchment-100'
                        }`}
                      >
                        {r[locale]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="min-h-[48px] w-full rounded-xl bg-emerald-800 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-50"
            >
              {busy
                ? '...'
                : locale === 'ar'
                  ? 'حفظ والمتابعة'
                  : 'Save & Continue'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Password Reset Screen (?reset_token=...)
  if (resetToken) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-md sm:p-8">
          <h1 className="text-xl font-extrabold text-emerald-950">
            {locale === 'ar' ? 'تعيين كلمة مرور جديدة' : 'Set a New Password'}
          </h1>
          <p className="mt-1 text-xs text-stone-600">
            {locale === 'ar'
              ? 'أدخل كلمة المرور الجديدة (6 أحرف على الأقل).'
              : 'Enter your new password (minimum 6 characters).'}
          </p>
          <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-new-password" className="mb-1 block text-xs font-bold text-stone-700">
                {locale === 'ar' ? 'كلمة المرور الجديدة' : 'New Password'}
              </label>
              <input
                id="reset-new-password"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-[44px] w-full rounded-xl border border-parchment-300 px-3.5 py-2.5 text-sm focus:border-emerald-700"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              {busy ? '...' : locale === 'ar' ? 'حفظ كلمة المرور الجديدة' : 'Save New Password'}
            </button>
            <button
              type="button"
              onClick={() => {
                setResetToken(null);
                window.history.replaceState({}, '', '/auth');
              }}
              className="w-full text-center text-xs font-bold text-stone-600 hover:underline"
            >
              {locale === 'ar' ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Forgot Password Screen
  if (forgotMode) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-md sm:p-8">
          <h1 className="text-xl font-extrabold text-emerald-950">
            {locale === 'ar' ? 'استعادة كلمة المرور' : 'Reset Your Password'}
          </h1>
          <p className="mt-1 text-xs text-stone-600">
            {locale === 'ar'
              ? 'أدخل بريدك الإلكتروني المسجّل وسنرسل لك رابطاً آمناً لإعادة تعيين كلمة المرور.'
              : 'Enter your registered email and we will send you a secure reset link.'}
          </p>
          <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="mb-1 block text-xs font-bold text-stone-700">
                {locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="min-h-[44px] w-full rounded-xl border border-parchment-300 px-3.5 py-2.5 text-sm focus:border-emerald-700"
              />
            </div>
            {infoNotice && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-bold text-emerald-950">
                <p>{infoNotice}</p>
                {devResetToken && (
                  <button
                    type="button"
                    onClick={() => setResetToken(devResetToken)}
                    className="mt-2 inline-flex rounded-lg bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900"
                  >
                    {locale === 'ar'
                      ? 'فتح رابط إعادة التعيين الآن (وضع التجربة)'
                      : 'Open Reset Link Now (Dev Mode)'}
                  </button>
                )}
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              {busy ? '...' : locale === 'ar' ? 'إرسال رابط الاستعادة' : 'Send Reset Link'}
            </button>
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError(null);
              }}
              className="w-full text-center text-xs font-bold text-stone-600 hover:underline"
            >
              {locale === 'ar' ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-md sm:p-8">
        <div className="flex flex-col items-center text-center">
          <img
            src="/logo-full.png"
            alt={locale === 'ar' ? 'شعار اتلُ • Recitely' : 'اتلُ • Recitely Logo'}
            className="h-36 w-36 object-contain mix-blend-multiply"
          />
          <h1 className="mt-2 text-2xl font-bold text-emerald-950">
            {locale === 'ar' ? (
              <>
                الدخول إلى <BrandName size="xl" />
              </>
            ) : (
              <>
                Sign In to <BrandName size="xl" />
              </>
            )}
          </h1>
          <p className="mt-1 text-sm text-stone-500">{t(locale, 'brandTagline')}</p>
        </div>

        {/* Social Sign-In Buttons (Google & Apple) */}
        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            disabled={busy || oauthBusy}
            onClick={handleGoogleSignIn}
            aria-label={locale === 'ar' ? 'المتابعة بحساب Google' : 'Continue with Google'}
            className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-bold text-stone-800 shadow-sm transition hover:border-stone-400 hover:bg-stone-50 disabled:opacity-50"
          >
            <GoogleLogoSvg />
            <span>
              {oauthBusy
                ? locale === 'ar'
                  ? 'جاري التحقق من الحساب...'
                  : 'Signing you in...'
                : locale === 'ar'
                  ? 'المتابعة بحساب Google'
                  : 'Continue with Google'}
            </span>
          </button>

          {providers.apple && (
            <button
              type="button"
              disabled={busy || oauthBusy}
              onClick={handleAppleSignIn}
              aria-label={locale === 'ar' ? 'المتابعة بحساب Apple' : 'Continue with Apple'}
              className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-stone-950 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-stone-800 disabled:opacity-50"
            >
              <AppleLogoSvg />
              <span>
                {locale === 'ar' ? 'المتابعة بحساب Apple' : 'Continue with Apple'}
              </span>
            </button>
          )}

          {/* Huawei ID Sign-In (AppGallery / Huawei Account Kit OAuth 2.0) */}
          <button
            type="button"
            disabled={busy || oauthBusy}
            onClick={handleHuaweiSignIn}
            aria-label={locale === 'ar' ? 'المتابعة بحساب Huawei' : 'Continue with Huawei ID'}
            className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-[#CE0E2D] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#B10B26] disabled:opacity-50"
          >
            <HuaweiLogoSvg />
            <span>
              {locale === 'ar' ? 'المتابعة بحساب Huawei' : 'Continue with Huawei ID'}
            </span>
          </button>

          {infoNotice && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950"
            >
              <p>{infoNotice}</p>
              {devResetToken && (
                <button
                  type="button"
                  onClick={() => setResetToken(devResetToken)}
                  className="mt-2 inline-flex rounded-lg bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900"
                >
                  {locale === 'ar'
                    ? 'فتح رابط إعادة التعيين الآن (وضع التجربة)'
                    : 'Open Reset Link Now (Dev Mode)'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3" role="separator">
          <div className="h-px flex-1 bg-parchment-300" />
          <span className="text-xs font-bold text-stone-500">
            {locale === 'ar' ? 'أو بالبريد الإلكتروني وكلمة المرور' : 'Or with Email & Password'}
          </span>
          <div className="h-px flex-1 bg-parchment-300" />
        </div>

        {/* Mode Tabs */}
        <div
          role="tablist"
          aria-label={locale === 'ar' ? 'طريقة الدخول' : 'Authentication Mode'}
          className="grid grid-cols-2 rounded-xl bg-parchment-200 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => setMode('login')}
            className={`min-h-[44px] rounded-lg py-2 text-sm font-bold transition ${
              mode === 'login' ? 'bg-white text-emerald-950 shadow-sm' : 'text-stone-700'
            }`}
          >
            {t(locale, 'login')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => setMode('register')}
            className={`min-h-[44px] rounded-lg py-2 text-sm font-bold transition ${
              mode === 'register' ? 'bg-white text-emerald-950 shadow-sm' : 'text-stone-700'
            }`}
          >
            {t(locale, 'register')}
          </button>
        </div>

        {/* Quick Demo Accounts */}
        <div className="mt-5 rounded-2xl border border-emerald-800/15 bg-emerald-50/70 p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
            <Sparkles aria-hidden="true" className="h-4 w-4 text-gold-600" />
            {t(locale, 'quickDemoAccounts')}
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => quickLogin('student@recitly.app')}
              className="min-h-[44px] rounded-xl border border-emerald-800/30 bg-white px-3 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-800 hover:text-white"
            >
              {t(locale, 'demoStudent')} (سارة)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => quickLogin('teacher@recitly.app')}
              className="min-h-[44px] rounded-xl border border-gold-400/60 bg-gold-50 px-3 py-2 text-xs font-bold text-emerald-950 transition hover:bg-gold-600 hover:text-white"
            >
              {t(locale, 'demoTeacher')} (الشيخ عبد الرحمن)
            </button>
          </div>
        </div>

        <form method="post" onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-600">
                  {locale === 'ar' ? 'نوع الحساب' : 'Account Type'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['STUDENT', 'TEACHER'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                        role === r
                          ? 'border-emerald-800 bg-emerald-800 text-white'
                          : 'border-parchment-300 bg-parchment-50 text-emerald-950'
                      }`}
                    >
                      {r === 'STUDENT'
                        ? locale === 'ar'
                          ? 'طالب / طالبة'
                          : 'Student'
                        : locale === 'ar'
                          ? 'معلم / معلمة قرآن'
                          : 'Quran Teacher'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-xs font-bold text-stone-700">
                    {locale === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    id="auth-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={locale === 'ar' ? 'مثال: محمد العبدالله' : 'e.g., Omar Hassan'}
                    className="min-h-[44px] w-full rounded-xl border border-parchment-300 px-3.5 py-2.5 text-sm focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label htmlFor="auth-gender" className="mb-1 block text-xs font-bold text-stone-700">
                    {locale === 'ar' ? 'الحالة *' : 'Status *'}
                  </label>
                  <select
                    id="auth-gender"
                    required
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender | '')}
                    className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-700"
                  >
                    <option value="">
                      {locale === 'ar' ? 'الرجاء التحديد' : 'Please select'}
                    </option>
                    <option value="MALE">
                      {role === 'TEACHER' ? t(locale, 'male') : t(locale, 'studentMale')}
                    </option>
                    <option value="FEMALE">
                      {role === 'TEACHER' ? t(locale, 'female') : t(locale, 'studentFemale')}
                    </option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-bold text-stone-700">
              {locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="min-h-[44px] w-full rounded-xl border border-parchment-300 px-3.5 py-2.5 text-sm focus:border-emerald-700"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="auth-password" className="block text-xs font-bold text-stone-700">
                {locale === 'ar' ? 'كلمة المرور' : 'Password'}
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setError(null);
                    setInfoNotice(null);
                  }}
                  className="text-xs font-bold text-emerald-800 hover:underline"
                >
                  {locale === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
                </button>
              )}
            </div>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="min-h-[44px] w-full rounded-xl border border-parchment-300 px-3.5 py-2.5 text-sm focus:border-emerald-700"
            />
          </div>

          {mode === 'register' && role === 'STUDENT' && (
            <div className="space-y-2.5 rounded-2xl border border-parchment-300 bg-parchment-50 p-4">
              <p className="text-xs font-bold text-emerald-950">
                {locale === 'ar' ? 'اللغات التي تتحدثها *' : 'Languages You Speak *'}
              </p>
              <p className="text-[11px] text-stone-700">
                {locale === 'ar'
                  ? 'اختر اللغات التي يمكنك التواصل بها مع المعلم. ستتمكن من التسجيل فقط عند المعلمين الذين يقبلون لغتك.'
                  : 'Pick the languages you speak. You can register with teachers who accept at least one of your languages.'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {LANGUAGES_LIST.map((l) => {
                  const active = studentLanguages.includes(l.code);
                  return (
                    <button
                      key={l.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleItem(studentLanguages, l.code, setStudentLanguages, true)}
                      className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-emerald-800 text-white shadow-sm'
                          : 'border border-parchment-300 bg-white text-stone-700 hover:bg-parchment-100'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {l[locale]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'register' && role === 'TEACHER' && (
            <div className="space-y-3 rounded-2xl border border-parchment-300 bg-parchment-50 p-4">
              <p className="text-xs font-bold text-emerald-900">
                {locale === 'ar' ? 'بيانات المعلم القرآني' : 'Quran Teacher Credentials'}
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="auth-country"
                    className="mb-1 block text-xs font-bold text-stone-700"
                  >
                    {locale === 'ar' ? 'الدولة *' : 'Country *'}
                  </label>
                  <select
                    id="auth-country"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3 py-2 text-sm focus:border-emerald-700"
                  >
                    <option value="">
                      {locale === 'ar' ? 'الرجاء التحديد' : 'Please select'}
                    </option>
                    {COUNTRIES_LIST.map((c) => (
                      <option key={c.ar} value={c.ar}>
                        {c[locale]}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 self-end rounded-xl border border-parchment-300 bg-white px-3 py-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={hasIjazah}
                    onChange={(e) => handleToggleHasIjazah(e.target.checked)}
                    className="h-4 w-4 accent-emerald-800"
                  />
                  {t(locale, 'ijazahCertified')}
                </label>
              </div>

              {hasIjazah && (
                <div className="space-y-3 rounded-xl border border-emerald-800/20 bg-white p-3.5">
                  <div>
                    <p className="mb-1.5 text-xs font-bold text-emerald-950">
                      {locale === 'ar'
                        ? 'الروايات المُجاز فيها * (اختر الروايات التي تحمل فيها إجازة بسند)'
                        : 'Ijazah-Certified Riwayat * (Select Riwayat you hold an Ijazah in)'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {RIWAYAT_LIST.map((r) => {
                        const active = ijazahRiwayat.includes(r.code);
                        return (
                          <button
                            key={r.code}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleItem(ijazahRiwayat, r.code, setIjazahRiwayat, true)}
                            className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-bold transition ${
                              active
                                ? 'bg-emerald-800 text-white shadow-xs'
                                : 'border border-parchment-300 bg-parchment-50 text-stone-700 hover:bg-emerald-50'
                            }`}
                          >
                            {active ? '✓ ' : ''}
                            {r[locale]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-bold text-emerald-950">
                      {locale === 'ar'
                        ? 'مرفق شهادة الإجازة * (مطلوب — PDF أو صورة بحد أقصى 5MB)'
                        : 'Ijazah Certificate Attachment * (Required — PDF or Image, max 5MB)'}
                    </p>
                    {ijazahCertName ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950">
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                          <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-800" />
                          <span className="truncate">{ijazahCertName}</span>
                        </span>
                        <button
                          type="button"
                          aria-label={locale === 'ar' ? 'إزالة شهادة الإجازة' : 'Remove certificate'}
                          onClick={() => {
                            setIjazahCertName(null);
                            setIjazahCertData(null);
                          }}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-red-700 hover:bg-red-50"
                        >
                          <X aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-700/50 bg-emerald-50/40 px-3 py-2.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-50">
                        <Upload aria-hidden="true" className="h-4 w-4" />
                        <span>
                          {locale === 'ar'
                            ? 'اضغط لإرفاق شهادة الإجازة (PDF / JPG / PNG)'
                            : 'Click to upload Ijazah certificate (PDF / JPG / PNG)'}
                        </span>
                        <input
                          id="auth-ijazah-cert"
                          type="file"
                          accept="application/pdf,image/*"
                          onChange={handleIjazahFileChange}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1.5 text-xs font-bold text-stone-700">
                  {hasIjazah
                    ? locale === 'ar'
                      ? 'روايات غير مُجاز فيها (تدرّسها أيضاً — اختياري)'
                      : 'Non-Certified Riwayat You Also Teach (Optional)'
                    : `${t(locale, 'filterRiwayah')} (${RIWAYAT_LIST.length})`}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {RIWAYAT_LIST.filter((r) => !hasIjazah || !ijazahRiwayat.includes(r.code)).map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      aria-pressed={riwayat.includes(r.code)}
                      onClick={() => toggleItem(riwayat, r.code, setRiwayat, hasIjazah)}
                      className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold transition ${
                        riwayat.includes(r.code)
                          ? 'bg-emerald-800 text-white'
                          : 'border border-parchment-300 bg-white text-stone-700 hover:bg-parchment-100'
                      }`}
                    >
                      {r[locale]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1 text-xs font-bold text-stone-700">
                  {t(locale, 'filterSpecialty')}
                  {!hasIjazah && (
                    <span className="ms-1.5 text-[10px] font-medium text-stone-500">
                      ({locale === 'ar' ? 'خيار شهادة الإجازة متاح فقط للمعلم المجاز' : 'Ijazah specialty requires certification'})
                    </span>
                  )}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SPECIALTIES_LIST.filter((s) => hasIjazah || s.code !== 'IJAZAH').map((s) => (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => toggleItem(specialties, s.code, setSpecialties)}
                      className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold ${
                        specialties.includes(s.code)
                          ? 'bg-emerald-800 text-white'
                          : 'border border-parchment-300 bg-white text-stone-700'
                      }`}
                    >
                      {s[locale]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-gold-400/60 bg-gold-50/70 p-3">
                <p className="text-xs font-bold text-emerald-950">
                  {locale === 'ar'
                    ? 'اللغات التي تقبلها من الطلاب * (مطلوب قبل تفعيل صفحة المعلم)'
                    : 'Student Languages You Accept * (Required to Activate Teacher Page)'}
                </p>
                <p className="mt-1 text-[11px] text-stone-700">
                  {locale === 'ar'
                    ? 'لن يتمكن الطالب من التسجيل عندك إلا إذا كان يتحدث لغة واحدة على الأقل من اللغات التي تختارها هنا.'
                    : 'Only students who speak at least one language selected here will be able to register with you.'}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {LANGUAGES_LIST.map((l) => {
                    const active = teacherAcceptedLanguages.includes(l.code);
                    return (
                      <button
                        key={l.code}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          toggleItem(
                            teacherAcceptedLanguages,
                            l.code,
                            setTeacherAcceptedLanguages,
                            true,
                          )
                        }
                        className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'bg-emerald-800 text-white shadow-sm'
                            : 'border border-parchment-300 bg-white text-stone-700 hover:bg-parchment-100'
                        }`}
                      >
                        {active ? '✓ ' : ''}
                        {l[locale]}
                      </button>
                    );
                  })}
                </div>
                {teacherAcceptedLanguages.length === 0 && (
                  <p className="mt-2 text-[11px] font-bold text-amber-900">
                    {locale === 'ar'
                      ? '⚠ اختر لغة واحدة على الأقل للمتابعة وإنشاء صفحة المعلم.'
                      : '⚠ Pick at least one language to continue.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-[48px] w-full rounded-xl bg-emerald-800 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-50"
          >
            {busy ? '...' : mode === 'login' ? t(locale, 'login') : t(locale, 'register')}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-stone-500">...</div>}>
      <AuthFormInner />
    </Suspense>
  );
}
