'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Calendar,
  CalendarDays,
  ChevronDown,
  Globe,
  GraduationCap,
  Headphones,
  Home,
  LogOut,
  Menu,
  PhoneOff,
  Radio,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { t } from '@recitly/shared';
import { useApp } from '@/lib/context';
import { AccessibilityMenu } from '@/components/AccessibilityMenu';
import { BrandName } from '@/components/BrandName';

export function Navbar() {
  const { locale, toggleLocale, user, logout, onlineOverrides, announce, attemptAction } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const closeDrawerBtnRef = useRef<HTMLButtonElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const isTeacherOnline =
    user?.role === 'TEACHER'
      ? onlineOverrides[user.id] !== undefined
        ? onlineOverrides[user.id]
        : Boolean(user.teacherProfile?.isOnline)
      : false;

  const isActive = (href: string) =>
    pathname === href || (href !== '/' && pathname?.startsWith(href));

  // Auto-close mobile burger drawer & user menu when navigating to another page
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  // Close user dropdown on outside click or Escape
  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [userMenuOpen]);

  // Close drawer on Escape & lock background scroll while open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    closeDrawerBtnRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const navLinkClass = (href: string) =>
    `inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition ${
      isActive(href)
        ? 'bg-emerald-800 text-white shadow-sm'
        : 'text-emerald-950/85 hover:bg-emerald-800/10 hover:text-emerald-900'
    }`;

  const drawerLinkClass = (href: string) =>
    `flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
      isActive(href)
        ? 'bg-emerald-800 text-white shadow-sm'
        : 'text-emerald-950 hover:bg-parchment-200/80'
    }`;

  const handleSignOut = () => {
    setMobileMenuOpen(false);
    attemptAction(() => {
      logout();
      announce(locale === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Signed out successfully');
      router.push('/');
    });
  };

  const renderTeacherStatusIndicator = (active: boolean) =>
    isTeacherOnline ? (
      <span
        title={locale === 'ar' ? 'استقبال المكالمات مفتوح' : 'Accepting calls'}
        aria-label={locale === 'ar' ? 'استقبال المكالمات مفتوح' : 'Accepting calls'}
        className="h-2.5 w-2.5 shrink-0 rounded-full bg-green-400 animate-pulse"
      />
    ) : (
      <PhoneOff
        aria-label={locale === 'ar' ? 'استقبال المكالمات مغلق' : 'Calls off'}
        className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-stone-300' : 'text-stone-500'}`}
      />
    );

  return (
    <>
      <header
        role="banner"
        className={`sticky top-0 z-40 backdrop-blur-md transition-colors ${
          isActive('/student')
            ? 'border-b-2 border-gold-500 bg-gold-50/95'
            : user?.role === 'TEACHER' && isActive('/teacher')
              ? 'border-b-2 border-emerald-800 bg-emerald-50/90'
              : 'border-b border-parchment-300/90 bg-parchment-50/95'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Brand */}
          <Link
            href="/"
            aria-label={locale === 'ar' ? 'الصفحة الرئيسية — اتلُ • Recitely' : 'اتلُ • Recitely Home'}
            className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-1"
          >
            <img
              src="/logo-mark.png"
              alt=""
              aria-hidden="true"
              className="h-11 w-11 shrink-0 rounded-xl object-contain mix-blend-multiply"
            />
            <div className="leading-tight">
              <BrandName size="lg" />
              <p className="hidden text-xs text-stone-600 sm:block">
                {t(locale, 'brandTagline')}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation (lg+) */}
          <nav
            aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Primary Navigation'}
            className="hidden items-center gap-1 lg:flex"
          >
            <Link
              href="/"
              aria-current={isActive('/') ? 'page' : undefined}
              className={navLinkClass('/')}
            >
              <Home aria-hidden="true" className="h-4 w-4" />
              {locale === 'ar' ? 'الرئيسية' : 'Home'}
            </Link>
            {user?.role !== 'TEACHER' && (
              <Link
                href="/teachers"
                aria-current={isActive('/teachers') ? 'page' : undefined}
                className={navLinkClass('/teachers')}
              >
                <Users aria-hidden="true" className="h-4 w-4" />
                {t(locale, 'discoverTeachers')}
              </Link>
            )}
            {user && (
              <Link
                href="/schedule"
                aria-current={isActive('/schedule') ? 'page' : undefined}
                className={navLinkClass('/schedule')}
              >
                <CalendarDays aria-hidden="true" className="h-4 w-4" />
                {t(locale, 'schedule')}
              </Link>
            )}
            {user && (
              <Link
                href="/dashboard"
                aria-current={isActive('/dashboard') ? 'page' : undefined}
                className={navLinkClass('/dashboard')}
              >
                <Calendar aria-hidden="true" className="h-4 w-4" />
                {t(locale, 'mySessions')}
              </Link>
            )}
            {user?.role !== 'TEACHER' && (
              <Link
                href="/billing"
                aria-current={isActive('/billing') ? 'page' : undefined}
                className={navLinkClass('/billing')}
              >
                <Wallet aria-hidden="true" className="h-4 w-4" />
                <span>
                  {user && user.role === 'STUDENT'
                    ? locale === 'ar'
                      ? `الباقات (${user.minuteBalance ?? 0} د)`
                      : `Plans (${user.minuteBalance ?? 0}m)`
                    : locale === 'ar'
                      ? 'الباقات'
                      : 'Plans'}
                </span>
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                aria-current={isActive('/admin') ? 'page' : undefined}
                className={navLinkClass('/admin')}
              >
                <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                {t(locale, 'adminHub')}
              </Link>
            )}
          </nav>

          {/* Desktop Utility & Auth Controls (lg+) */}
          <div className="hidden items-center gap-2 lg:flex">
            <AccessibilityMenu />
            <button
              type="button"
              onClick={() => {
                const nextLoc = locale === 'ar' ? 'en' : 'ar';
                toggleLocale();
                announce(
                  nextLoc === 'ar'
                    ? 'تم تبديل لغة الواجهة إلى العربية'
                    : 'Interface language switched to English',
                );
              }}
              aria-label={
                locale === 'ar'
                  ? 'تبديل اللغة إلى الإنجليزية'
                  : 'Switch language to Arabic'
              }
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-parchment-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-950 transition hover:border-emerald-800/40 hover:bg-parchment-100"
            >
              <Globe aria-hidden="true" className="h-4 w-4 text-emerald-800" />
              <span>{locale === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {user ? (
              <div ref={userMenuRef} className="relative flex items-center gap-1.5">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                    isActive('/student')
                      ? 'border-gold-500 bg-gold-50 text-[#5F410A] shadow-sm'
                      : userMenuOpen || isActive('/teacher')
                        ? 'border-emerald-800 bg-emerald-50 text-emerald-950 shadow-sm'
                        : 'border-parchment-300 bg-white text-emerald-950 hover:border-emerald-700'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isActive('/student')
                        ? 'bg-[#9A6E14]/20 text-[#7A540E]'
                        : 'bg-emerald-800/15 text-emerald-900'
                    }`}
                  >
                    {user.name.charAt(0)}
                    {user.role === 'TEACHER' && (
                      <span
                        className={`absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border border-white ${
                          isTeacherOnline ? 'bg-green-500' : 'bg-stone-400'
                        }`}
                      />
                    )}
                  </span>
                  <span className="max-w-[130px] truncate">{user.name}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 text-stone-500 transition-transform ${
                      userMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    aria-label={locale === 'ar' ? 'قائمة الحساب' : 'Account menu'}
                    className="absolute end-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-parchment-300 bg-white p-1.5 shadow-xl"
                  >
                    <div className="border-b border-parchment-200 px-3 py-2.5">
                      <p className="truncate text-sm font-bold text-emerald-950">{user.name}</p>
                      <p className="truncate text-[11px] text-stone-500">{user.email}</p>
                    </div>

                    <div className="py-1">
                      {user.role === 'TEACHER' &&
                        (isActive('/student') ? (
                          <Link
                            role="menuitem"
                            href="/teacher"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex min-h-[42px] items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950 transition hover:bg-emerald-800 hover:text-white"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Radio aria-hidden="true" className="h-4 w-4" />
                              {locale === 'ar' ? 'صفحة المعلم' : 'Teacher Page'}
                            </span>
                            {renderTeacherStatusIndicator(false)}
                          </Link>
                        ) : (
                          <>
                            <Link
                              role="menuitem"
                              href="/teacher"
                              onClick={() => setUserMenuOpen(false)}
                              className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                                isActive('/teacher')
                                  ? 'bg-emerald-800 text-white'
                                  : 'text-emerald-950 hover:bg-emerald-50'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2">
                                <Settings aria-hidden="true" className="h-4 w-4" />
                                {t(locale, 'teacherHub')}
                              </span>
                              {renderTeacherStatusIndicator(isActive('/teacher'))}
                            </Link>

                            <Link
                              role="menuitem"
                              href="/student"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#7A540E] transition hover:bg-gold-50"
                            >
                              <span className="inline-flex items-center gap-2">
                                <GraduationCap aria-hidden="true" className="h-4 w-4 text-[#9A6E14]" />
                                {locale === 'ar' ? 'صفحتي كطالب' : 'My Student Page'}
                              </span>
                              <span className="rounded-full border border-gold-400/60 bg-gold-50 px-2 py-0.5 text-[10px] font-extrabold text-[#7A540E]">
                                {user.minuteBalance ?? 0} {locale === 'ar' ? 'د' : 'm'}
                              </span>
                            </Link>
                          </>
                        ))}

                      <Link
                        role="menuitem"
                        href="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className={`flex min-h-[42px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                          isActive('/dashboard')
                            ? 'bg-emerald-800 text-white'
                            : 'text-emerald-950 hover:bg-parchment-100'
                        }`}
                      >
                        <Calendar aria-hidden="true" className="h-4 w-4" />
                        {t(locale, 'mySessions')}
                      </Link>

                      <Link
                        role="menuitem"
                        href="/schedule"
                        onClick={() => setUserMenuOpen(false)}
                        className={`flex min-h-[42px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                          isActive('/schedule')
                            ? 'bg-emerald-800 text-white'
                            : 'text-emerald-950 hover:bg-parchment-100'
                        }`}
                      >
                        <CalendarDays aria-hidden="true" className="h-4 w-4" />
                        {t(locale, 'schedule')}
                      </Link>

                      {user.role !== 'TEACHER' && (
                        <Link
                          role="menuitem"
                          href="/billing"
                          onClick={() => setUserMenuOpen(false)}
                          className={`flex min-h-[42px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                            isActive('/billing')
                              ? 'bg-emerald-800 text-white'
                              : 'text-emerald-950 hover:bg-parchment-100'
                          }`}
                        >
                          <Wallet aria-hidden="true" className="h-4 w-4" />
                          {locale === 'ar' ? 'الباقات والرصيد' : 'Plans & Wallet'}
                        </Link>
                      )}

                      {user.role === 'ADMIN' && (
                        <Link
                          role="menuitem"
                          href="/admin"
                          onClick={() => setUserMenuOpen(false)}
                          className={`flex min-h-[42px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                            isActive('/admin')
                              ? 'bg-emerald-800 text-white'
                              : 'text-emerald-950 hover:bg-parchment-100'
                          }`}
                        >
                          <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                          {t(locale, 'adminHub')}
                        </Link>
                      )}

                      <Link
                        role="menuitem"
                        href="/support"
                        onClick={() => setUserMenuOpen(false)}
                        className={`flex min-h-[42px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                          isActive('/support')
                            ? 'bg-emerald-800 text-white'
                            : 'text-emerald-950 hover:bg-parchment-100'
                        }`}
                      >
                        <Headphones aria-hidden="true" className="h-4 w-4" />
                        {locale === 'ar' ? 'المساعدة والدعم' : 'Help & Support'}
                      </Link>
                    </div>

                    <div className="border-t border-parchment-200 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setUserMenuOpen(false);
                          handleSignOut();
                        }}
                        className="flex min-h-[42px] w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-50"
                      >
                        <LogOut aria-hidden="true" className="h-4 w-4" />
                        {t(locale, 'logout')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth"
                className="inline-flex min-h-[44px] items-center rounded-full bg-emerald-800 px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
              >
                {locale === 'ar' ? 'الدخول' : 'Sign In'}
              </Link>
            )}
          </div>

          {/* Mobile & Tablet Header Controls (< lg): Quick Sign In (if logged out) + Burger Menu Button */}
          <div className="flex items-center gap-2 lg:hidden">
            {!user && (
              <Link
                href="/auth"
                className="inline-flex min-h-[44px] items-center rounded-full bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-sm"
              >
                {locale === 'ar' ? 'الدخول' : 'Sign In'}
              </Link>
            )}

            <button
              type="button"
              aria-label={
                mobileMenuOpen
                  ? locale === 'ar'
                    ? 'إغلاق القائمة'
                    : 'Close menu'
                  : locale === 'ar'
                    ? 'فتح القائمة'
                    : 'Open menu'
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-burger-drawer"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-parchment-300 bg-white text-emerald-950 shadow-sm transition hover:bg-parchment-100"
            >
              {mobileMenuOpen ? (
                <X aria-hidden="true" className="h-5 w-5" />
              ) : (
                <Menu aria-hidden="true" className="h-5 w-5" />
              )}
              {user?.role === 'TEACHER' && !mobileMenuOpen && (
                <span
                  aria-hidden="true"
                  className={`absolute -top-1 -end-1 h-3 w-3 rounded-full border-2 border-white ${
                    isTeacherOnline ? 'bg-green-500' : 'bg-stone-400'
                  }`}
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Burger Slide-Over Drawer (< md) */}
      {mobileMenuOpen && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs lg:hidden"
        >
          <div
            id="mobile-burger-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={locale === 'ar' ? 'قائمة التنقل' : 'Navigation Menu'}
            className="flex h-full w-[84%] max-w-xs flex-col justify-between overflow-y-auto bg-parchment-50 p-5 shadow-2xl"
          >
            <div>
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-parchment-300 pb-4">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/logo-mark.png"
                    alt=""
                    aria-hidden="true"
                    className="h-9 w-9 rounded-xl object-contain mix-blend-multiply"
                  />
                  <BrandName size="lg" />
                </div>
                <button
                  ref={closeDrawerBtnRef}
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={locale === 'ar' ? 'إغلاق القائمة' : 'Close menu'}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-parchment-300 bg-white text-emerald-950 hover:bg-parchment-100"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>

              {/* User Summary Card inside Drawer */}
              {user && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-parchment-300 bg-white p-3.5">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-sm font-bold text-gold-400"
                  >
                    {user.name.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-emerald-950">{user.name}</p>
                    <p className="truncate text-xs text-stone-600">{user.email}</p>
                  </div>
                </div>
              )}

              {/* Drawer Navigation Links */}
              <nav
                aria-label={locale === 'ar' ? 'روابط القائمة الجانبية' : 'Drawer Navigation'}
                className="mt-4 space-y-1.5"
              >
                <Link
                  href="/"
                  aria-current={isActive('/') ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={drawerLinkClass('/')}
                >
                  <span className="flex items-center gap-3">
                    <Home aria-hidden="true" className="h-4 w-4" />
                    {locale === 'ar' ? 'الرئيسية' : 'Home'}
                  </span>
                </Link>

                {user?.role !== 'TEACHER' && (
                  <Link
                    href="/teachers"
                    aria-current={isActive('/teachers') ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={drawerLinkClass('/teachers')}
                  >
                    <span className="flex items-center gap-3">
                      <Users aria-hidden="true" className="h-4 w-4" />
                      {t(locale, 'discoverTeachers')}
                    </span>
                  </Link>
                )}

                {user && (
                  <Link
                    href="/schedule"
                    aria-current={isActive('/schedule') ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={drawerLinkClass('/schedule')}
                  >
                    <span className="flex items-center gap-3">
                      <CalendarDays aria-hidden="true" className="h-4 w-4" />
                      {t(locale, 'schedule')}
                    </span>
                  </Link>
                )}

                {user && (
                  <Link
                    href="/dashboard"
                    aria-current={isActive('/dashboard') ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={drawerLinkClass('/dashboard')}
                  >
                    <span className="flex items-center gap-3">
                      <Calendar aria-hidden="true" className="h-4 w-4" />
                      {t(locale, 'mySessions')}
                    </span>
                  </Link>
                )}

                {user?.role !== 'TEACHER' && (
                  <Link
                    href="/billing"
                    aria-current={isActive('/billing') ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={drawerLinkClass('/billing')}
                  >
                    <span className="flex items-center gap-3">
                      <Wallet aria-hidden="true" className="h-4 w-4" />
                      {user && user.role === 'STUDENT'
                        ? locale === 'ar'
                          ? `الباقات (${user.minuteBalance ?? 0} د)`
                          : `Plans (${user.minuteBalance ?? 0}m)`
                        : locale === 'ar'
                          ? 'الباقات'
                          : 'Plans'}
                    </span>
                  </Link>
                )}

                {user?.role === 'TEACHER' &&
                  (isActive('/student') ? (
                    <Link
                      href="/teacher"
                      onClick={() => setMobileMenuOpen(false)}
                      className={drawerLinkClass('/teacher')}
                    >
                      <span className="flex items-center gap-3">
                        <Radio aria-hidden="true" className="h-4 w-4" />
                        {locale === 'ar' ? 'صفحة المعلم' : 'Teacher Page'}
                      </span>
                      {renderTeacherStatusIndicator(false)}
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/teacher"
                        aria-current={isActive('/teacher') ? 'page' : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={drawerLinkClass('/teacher')}
                      >
                        <span className="flex items-center gap-3">
                          <Settings aria-hidden="true" className="h-4 w-4" />
                          {t(locale, 'teacherHub')}
                        </span>
                        {renderTeacherStatusIndicator(isActive('/teacher'))}
                      </Link>

                      <Link
                        href="/student"
                        onClick={() => setMobileMenuOpen(false)}
                        className={drawerLinkClass('/student')}
                      >
                        <span className="flex items-center gap-3">
                          <GraduationCap aria-hidden="true" className="h-4 w-4" />
                          {locale === 'ar' ? 'صفحتي كطالب' : 'My Student Page'}
                        </span>
                        <span className="rounded-full bg-gold-50 px-2 py-0.5 text-[10px] font-extrabold text-gold-600">
                          {user.minuteBalance ?? 0} {locale === 'ar' ? 'د' : 'm'}
                        </span>
                      </Link>
                    </>
                  ))}

                {user?.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    aria-current={isActive('/admin') ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={drawerLinkClass('/admin')}
                  >
                    <span className="flex items-center gap-3">
                      <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                      {t(locale, 'adminHub')}
                    </span>
                  </Link>
                )}

                <Link
                  href="/support"
                  aria-current={isActive('/support') ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={drawerLinkClass('/support')}
                >
                  <span className="flex items-center gap-3">
                    <Headphones aria-hidden="true" className="h-4 w-4" />
                    {locale === 'ar' ? 'المساعدة والدعم' : 'Help & Support'}
                  </span>
                </Link>
              </nav>
            </div>

            {/* Drawer Footer: Text Zoom + Language + Sign Out / Sign In */}
            <div className="mt-6 space-y-3 border-t border-parchment-300 pt-4">
              <div className="flex items-center justify-between gap-2">
                <AccessibilityMenu />
                <button
                  type="button"
                  onClick={() => {
                    const nextLoc = locale === 'ar' ? 'en' : 'ar';
                    toggleLocale();
                    announce(
                      nextLoc === 'ar'
                        ? 'تم تبديل لغة الواجهة إلى العربية'
                        : 'Interface language switched to English',
                    );
                  }}
                  aria-label={
                    locale === 'ar'
                      ? 'تبديل اللغة إلى الإنجليزية'
                      : 'Switch language to Arabic'
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-parchment-300 bg-white px-4 py-2 text-xs font-bold text-emerald-950"
                >
                  <Globe aria-hidden="true" className="h-4 w-4 text-emerald-800" />
                  <span>{locale === 'ar' ? 'EN' : 'عربي'}</span>
                </button>
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-800 transition hover:bg-red-100"
                >
                  <LogOut aria-hidden="true" className="h-4 w-4" />
                  {t(locale, 'logout')}
                </button>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-sm"
                >
                  {locale === 'ar' ? 'الدخول' : 'Sign In'}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
