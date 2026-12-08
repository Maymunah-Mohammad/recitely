'use client';

import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Globe2, Landmark, Save } from 'lucide-react';
import {
  TEACHER_PAYOUT_METHODS,
  type TeacherPayoutDetailsDTO,
  type TeacherPayoutMethod,
} from '@recitly/shared';
import { useApp } from '@/lib/context';

export function TeacherPayoutSettingsCard() {
  const { locale, user, api, refreshUser, announce } = useApp();
  const isAr = locale === 'ar';

  const savedMethod = user?.teacherProfile?.payoutMethod ?? null;
  const savedDetails = user?.teacherProfile?.payoutDetails ?? null;

  const [method, setMethod] = useState<TeacherPayoutMethod>(savedMethod ?? 'SAUDI_SARIE');
  const [provider, setProvider] = useState<'WISE' | 'PAYONEER'>(
    savedDetails?.provider ?? 'WISE',
  );
  const [accountName, setAccountName] = useState(savedDetails?.accountName ?? '');
  const [email, setEmail] = useState(savedDetails?.email ?? '');
  const [bankName, setBankName] = useState(savedDetails?.bankName ?? '');
  const [iban, setIban] = useState(savedDetails?.iban ?? '');
  const [country, setCountry] = useState(savedDetails?.country ?? '');

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (savedMethod) setMethod(savedMethod);
    if (savedDetails) {
      if (savedDetails.provider) setProvider(savedDetails.provider);
      setAccountName(savedDetails.accountName ?? '');
      setEmail(savedDetails.email ?? '');
      setBankName(savedDetails.bankName ?? '');
      setIban(savedDetails.iban ?? '');
      setCountry(savedDetails.country ?? '');
    }
  }, [savedMethod, savedDetails]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    const trimmedName = accountName.trim();
    const trimmedEmail = email.trim();
    const trimmedBank = bankName.trim();
    const trimmedIban = iban.trim().replace(/\s+/g, '').toUpperCase();
    const trimmedCountry = country.trim();

    if (!trimmedName) {
      setError(
        isAr
          ? 'يرجى كتابة الاسم الكامل لصاحب الحساب.'
          : 'Please enter the account holder full name.',
      );
      return;
    }

    if (method === 'PAYPAL') {
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError(
          isAr
            ? 'يرجى إدخال بريد إلكتروني صحيح لحساب PayPal.'
            : 'Please enter a valid PayPal email address.',
        );
        return;
      }
    } else if (method === 'SAUDI_SARIE') {
      if (!trimmedBank) {
        setError(
          isAr ? 'يرجى كتابة اسم البنك السعودي.' : 'Please enter your Saudi bank name.',
        );
        return;
      }
      if (!trimmedIban || !trimmedIban.startsWith('SA') || trimmedIban.length < 20) {
        setError(
          isAr
            ? 'يرجى إدخال رقم آيبان سعودي صحيح يبدأ بـ SA (24 خانة).'
            : 'Please enter a valid Saudi IBAN starting with SA (24 characters).',
        );
        return;
      }
    } else if (method === 'WISE_PAYONEER') {
      if (!trimmedBank && !trimmedEmail) {
        setError(
          isAr
            ? 'يرجى إدخال بيانات البنك المحلي أو بريد حساب Wise / Payoneer.'
            : 'Please enter your local bank details or Wise/Payoneer email.',
        );
        return;
      }
      if (!trimmedIban && !trimmedEmail) {
        setError(
          isAr
            ? 'يرجى إدخال رقم الحساب / IBAN أو البريد الإلكتروني لحساب Wise / Payoneer.'
            : 'Please enter your IBAN/account number or Wise/Payoneer email.',
        );
        return;
      }
    }

    const details: TeacherPayoutDetailsDTO =
      method === 'PAYPAL'
        ? { accountName: trimmedName, email: trimmedEmail }
        : method === 'SAUDI_SARIE'
          ? {
              accountName: trimmedName,
              bankName: trimmedBank,
              iban: trimmedIban,
              country: 'السعودية',
            }
          : {
              provider,
              accountName: trimmedName,
              email: trimmedEmail || undefined,
              bankName: trimmedBank || undefined,
              iban: trimmedIban || undefined,
              country: trimmedCountry || undefined,
            };

    setSaving(true);
    try {
      await api.updateTeacherProfile({
        payoutMethod: method,
        payoutDetails: details,
      });
      await refreshUser();
      setSavedNotice(true);
      announce(
        isAr ? 'تم حفظ طريقة استلام الأرباح بنجاح' : 'Payout method saved successfully',
        'polite',
      );
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? 'تعذّر حفظ البيانات' : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const renderMethodIcon = (code: TeacherPayoutMethod) => {
    if (code === 'SAUDI_SARIE') return <Landmark aria-hidden="true" className="h-5 w-5" />;
    if (code === 'PAYPAL') return <Globe2 aria-hidden="true" className="h-5 w-5" />;
    return <Building2 aria-hidden="true" className="h-5 w-5" />;
  };

  return (
    <section
      aria-label={isAr ? 'طرق استلام الأرباح والمستحقات' : 'Teacher Payout Methods'}
      className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm lg:col-span-12"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-emerald-950">
            <Landmark aria-hidden="true" className="h-5 w-5 text-emerald-800" />
            {isAr ? 'طريقة استلام الأرباح والمستحقات' : 'How You Receive Your Earnings'}
          </h2>
          <p className="mt-1 text-xs text-stone-700">
            {isAr
              ? 'اختر وسيلة التحويل الأنسب لبلدك ليتم تحويل مستحقاتك عليها بسهولة وبعملة بلدك.'
              : 'Choose the payout method that best fits your country so we can transfer your earnings smoothly.'}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            savedMethod
              ? 'bg-emerald-50 text-emerald-900'
              : 'bg-amber-100 text-amber-950'
          }`}
        >
          {savedMethod
            ? isAr
              ? 'تم إعداد طريقة الاستلام ✓'
              : 'Payout Method Saved ✓'
            : isAr
              ? 'يرجى تحديد طريقة الاستلام'
              : 'Select Payout Method'}
        </span>
      </div>

      {/* 3 Payout Method Cards */}
      <div
        role="radiogroup"
        aria-label={isAr ? 'اختر طريقة استلام الأرباح' : 'Choose payout method'}
        className="mt-4 grid gap-3 md:grid-cols-3"
      >
        {TEACHER_PAYOUT_METHODS.map((opt) => {
          const selected = method === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                setMethod(opt.code);
                setError(null);
                setSavedNotice(false);
              }}
              className={`flex flex-col justify-between rounded-2xl border-2 p-4 text-start transition ${
                selected
                  ? 'border-emerald-800 bg-emerald-50/70 shadow-sm'
                  : 'border-parchment-300 bg-parchment-50/50 hover:border-emerald-700/40 hover:bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      selected
                        ? 'bg-emerald-800 text-gold-400'
                        : 'bg-white text-emerald-900 border border-parchment-300'
                    }`}
                  >
                    {renderMethodIcon(opt.code)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      selected
                        ? 'bg-emerald-800 text-white'
                        : 'bg-gold-50 text-gold-600'
                    }`}
                  >
                    {isAr ? opt.badgeAr : opt.badgeEn}
                  </span>
                </div>
                <p className="mt-3 text-sm font-extrabold text-emerald-950">
                  {isAr ? opt.titleAr : opt.titleEn}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {opt.code === 'SAUDI_SARIE' && (
                    <span className="inline-flex h-7 items-center gap-1 rounded-lg border border-parchment-300 bg-white px-2.5 shadow-sm" dir="rtl">
                      <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none">
                        <path d="M11.5 2L4 11h5.5L8.5 18 16 9h-5.5L11.5 2z" fill="#00847F" />
                      </svg>
                      <span className="text-xs font-extrabold text-[#006B68]">سريع</span>
                      <span className="text-[9px] font-bold uppercase text-[#00A39A]">sarie</span>
                    </span>
                  )}
                  {opt.code === 'PAYPAL' && (
                    <span className="inline-flex h-7 items-center rounded-lg border border-parchment-300 bg-white px-2.5 shadow-sm">
                      <img src="/payments/paypal.svg" alt="PayPal" className="h-[15px] w-auto object-contain" />
                    </span>
                  )}
                  {opt.code === 'WISE_PAYONEER' && (
                    <>
                      <span className="inline-flex h-7 items-center rounded-lg border border-parchment-300 bg-white px-2.5 shadow-sm">
                        <img src="/payments/wise.svg" alt="Wise" className="h-[18px] w-auto object-contain" />
                      </span>
                      <span className="inline-flex h-7 items-center rounded-lg border border-parchment-300 bg-white px-2.5 shadow-sm">
                        <img src="/payments/payoneer.svg" alt="Payoneer" className="h-[19px] w-auto object-contain" />
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-stone-700">
                  {isAr ? opt.regionAr : opt.regionEn}
                </p>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                    selected
                      ? 'border-emerald-800 bg-emerald-800 text-white'
                      : 'border-stone-400 bg-white'
                  }`}
                >
                  {selected ? '✓' : ''}
                </span>
                <span>
                  {selected
                    ? isAr
                      ? 'محددة حالياً'
                      : 'Selected'
                    : isAr
                      ? 'اختر هذه الطريقة'
                      : 'Select this method'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tailored Form Fields for Selected Payout Method */}
      <form
        onSubmit={handleSave}
        className="mt-5 rounded-2xl border border-parchment-300 bg-parchment-50/60 p-4 sm:p-5"
      >
        {method === 'WISE_PAYONEER' && (
          <div className="mb-4">
            <span className="mb-1.5 block text-xs font-bold text-emerald-950">
              {isAr ? 'اختر المزوّد المفضّل *' : 'Preferred Provider *'}
            </span>
            <div className="inline-flex gap-2">
              {(['WISE', 'PAYONEER'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={provider === p}
                  onClick={() => setProvider(p)}
                  className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-extrabold transition ${
                    provider === p
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'border border-parchment-300 bg-white text-emerald-950 hover:bg-emerald-50'
                  }`}
                >
                  {p === 'WISE' ? 'Wise' : 'Payoneer'}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="payout-account-name"
              className="mb-1 block text-xs font-bold text-emerald-950"
            >
              {isAr ? 'الاسم الكامل لصاحب الحساب *' : 'Account Holder Full Name *'}
            </label>
            <input
              id="payout-account-name"
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder={isAr ? 'مثال: عبد الله محمد العتيبي' : 'e.g. Abdullah Mohammed'}
              className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700"
            />
          </div>

          {method === 'PAYPAL' && (
            <div>
              <label
                htmlFor="payout-paypal-email"
                className="mb-1 block text-xs font-bold text-emerald-950"
              >
                {isAr ? 'البريد الإلكتروني لحساب PayPal *' : 'PayPal Account Email *'}
              </label>
              <input
                id="payout-paypal-email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700"
              />
            </div>
          )}

          {method === 'SAUDI_SARIE' && (
            <>
              <div>
                <label
                  htmlFor="payout-saudi-bank"
                  className="mb-1 block text-xs font-bold text-emerald-950"
                >
                  {isAr ? 'اسم البنك السعودي *' : 'Saudi Bank Name *'}
                </label>
                <input
                  id="payout-saudi-bank"
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder={
                    isAr ? 'مصرف الراجحي، البنك الأهلي، الإنماء، الرياض...' : 'Al Rajhi, SNB, Alinma...'
                  }
                  className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="payout-saudi-iban"
                  className="mb-1 block text-xs font-bold text-emerald-950"
                >
                  {isAr ? 'رقم الآيبان السعودي (IBAN) *' : 'Saudi IBAN *'}
                </label>
                <input
                  id="payout-saudi-iban"
                  type="text"
                  dir="ltr"
                  value={iban}
                  onChange={(e) => setIban(e.target.value)}
                  placeholder="SA03 8000 0000 6080 1016 7519"
                  className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2 font-mono text-sm text-emerald-950 focus:border-emerald-700"
                />
              </div>
            </>
          )}

          {method === 'WISE_PAYONEER' && (
            <>
              <div>
                <label
                  htmlFor="payout-intl-email"
                  className="mb-1 block text-xs font-bold text-emerald-950"
                >
                  {isAr
                    ? `البريد الإلكتروني لحساب ${provider === 'WISE' ? 'Wise' : 'Payoneer'}`
                    : `${provider === 'WISE' ? 'Wise' : 'Payoneer'} Account Email`}
                </label>
                <input
                  id="payout-intl-email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700"
                />
              </div>
              <div>
                <label
                  htmlFor="payout-intl-country"
                  className="mb-1 block text-xs font-bold text-emerald-950"
                >
                  {isAr ? 'الدولة والعملة المحلية' : 'Country & Local Currency'}
                </label>
                <input
                  id="payout-intl-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder={
                    isAr ? 'مثال: مصر (EGP)، باكستان (PKR)، تونس، الجزائر' : 'e.g. Egypt (EGP), Pakistan (PKR)'
                  }
                  className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700"
                />
              </div>
              <div>
                <label
                  htmlFor="payout-intl-bank"
                  className="mb-1 block text-xs font-bold text-emerald-950"
                >
                  {isAr ? 'اسم البنك المحلي' : 'Local Bank Name'}
                </label>
                <input
                  id="payout-intl-bank"
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder={isAr ? 'مثال: البنك الأهلي المصري، HBL، بنك مصر...' : 'e.g. NBE, HBL, Banque Misr'}
                  className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="payout-intl-iban"
                  className="mb-1 block text-xs font-bold text-emerald-950"
                >
                  {isAr ? 'رقم الحساب البنكي / IBAN / SWIFT' : 'Bank Account Number / IBAN / SWIFT'}
                </label>
                <input
                  id="payout-intl-iban"
                  type="text"
                  dir="ltr"
                  value={iban}
                  onChange={(e) => setIban(e.target.value)}
                  placeholder="EG38 0019 0005 0000 0000 2631 8000 2"
                  className="min-h-[44px] w-full rounded-xl border border-parchment-300 bg-white px-3.5 py-2 font-mono text-sm text-emerald-950 focus:border-emerald-700"
                />
              </div>
            </>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs font-bold text-red-700">
            {error}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-50"
          >
            <Save aria-hidden="true" className="h-3.5 w-3.5" />
            {saving
              ? '...'
              : isAr
                ? 'حفظ طريقة استلام الأرباح'
                : 'Save Payout Method'}
          </button>

          {savedNotice && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800"
            >
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              {isAr ? 'تم حفظ بيانات استلام الأرباح بنجاح' : 'Payout details saved'}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
