'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BookOpen, Sparkles } from 'lucide-react';
import {
  LANGUAGES_LIST,
  RIWAYAT_LIST,
  SPECIALTIES_LIST,
  t,
  type Gender,
  type LanguageCode,
  type RiwayahCode,
  type Role,
  type SpecialtyCode,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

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
  const [gender, setGender] = useState<Gender>('MALE');
  const [country, setCountry] = useState('السعودية');
  const [hasIjazah, setHasIjazah] = useState(true);
  const [ijazahDetails, setIjazahDetails] = useState('');
  const [riwayat, setRiwayat] = useState<RiwayahCode[]>(['HAFS']);
  const [specialties, setSpecialties] = useState<SpecialtyCode[]>([
    'TILAWAH_CORRECTION',
    'HIFZ_TASMEE',
  ]);
  // Teachers must explicitly choose accepted student languages before activating their page
  const [teacherAcceptedLanguages, setTeacherAcceptedLanguages] = useState<LanguageCode[]>([]);
  const [studentLanguages, setStudentLanguages] = useState<LanguageCode[]>([locale]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggleItem = <T,>(list: T[], item: T, setter: (v: T[]) => void, allowEmpty = false) => {
    if (list.includes(item)) {
      if (allowEmpty || list.length > 1) setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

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
        router.push(
          res.user.role === 'ADMIN'
            ? '/admin'
            : res.user.role === 'TEACHER'
              ? '/teacher'
              : '/teachers',
        );
      } else {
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
                ijazahDetails: ijazahDetails || undefined,
                riwayat,
                specialties,
              }
            : {}),
        });
        setAuth(res.token, res.user);
        router.push(res.user.role === 'TEACHER' ? '/teacher' : '/teachers');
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
    try {
      const res = await api.login(demoEmail, 'password123');
      setAuth(res.token, res.user);
      router.push(res.user.role === 'TEACHER' ? '/teacher' : '/teachers');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-md sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-800 text-gold-400">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-emerald-950">
            {locale === 'ar' ? 'الدخول' : 'Sign In'}
          </h1>
          <p className="mt-1 text-sm text-stone-500">{t(locale, 'brandTagline')}</p>
        </div>

        {/* Mode Tabs */}
        <div
          role="tablist"
          aria-label={locale === 'ar' ? 'طريقة الدخول' : 'Authentication Mode'}
          className="mt-6 grid grid-cols-2 rounded-xl bg-parchment-200 p-1"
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
                    {locale === 'ar' ? 'الحالة' : 'Status'}
                  </label>
                  <select
                    id="auth-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-700"
                  >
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
            <label htmlFor="auth-password" className="mb-1 block text-xs font-bold text-stone-700">
              {locale === 'ar' ? 'كلمة المرور' : 'Password'}
            </label>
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
                {locale === 'ar'
                  ? 'اللغات التي تتحدثها *'
                  : 'Languages You Speak *'}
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
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    {locale === 'ar' ? 'الدولة' : 'Country'}
                  </label>
                  <input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-parchment-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 self-end rounded-xl border border-parchment-300 bg-white px-3 py-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={hasIjazah}
                    onChange={(e) => setHasIjazah(e.target.checked)}
                    className="h-4 w-4 accent-emerald-800"
                  />
                  {t(locale, 'ijazahCertified')}
                </label>
              </div>

              {hasIjazah && (
                <input
                  value={ijazahDetails}
                  onChange={(e) => setIjazahDetails(e.target.value)}
                  placeholder={
                    locale === 'ar'
                      ? 'تفاصيل الإجازة (مثال: إجازة بحفص عن عاصم)'
                      : 'Ijazah details (e.g., Connected Ijazah in Hafs)'
                  }
                  className="w-full rounded-xl border border-parchment-300 bg-white px-3 py-2 text-sm"
                />
              )}

              <div>
                <p className="mb-1 text-xs font-medium text-stone-600">{t(locale, 'filterRiwayah')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {RIWAYAT_LIST.slice(0, 5).map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => toggleItem(riwayat, r.code, setRiwayat)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        riwayat.includes(r.code)
                          ? 'bg-emerald-800 text-white'
                          : 'bg-white border border-parchment-300 text-stone-600'
                      }`}
                    >
                      {r[locale]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1 text-xs font-medium text-stone-600">{t(locale, 'filterSpecialty')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {SPECIALTIES_LIST.map((s) => (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => toggleItem(specialties, s.code, setSpecialties)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        specialties.includes(s.code)
                          ? 'bg-emerald-800 text-white'
                          : 'bg-white border border-parchment-300 text-stone-600'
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
