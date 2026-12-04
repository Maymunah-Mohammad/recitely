'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookOpen, CalendarDays, Globe, LogOut, PhoneOff, Radio, Calendar, ShieldCheck, Users } from 'lucide-react';
import { t } from '@recitly/shared';
import { useApp } from '@/lib/context';
import { AccessibilityMenu } from '@/components/AccessibilityMenu';

export function Navbar() {
  const { locale, toggleLocale, user, logout, onlineOverrides, announce, attemptAction } = useApp();
  const pathname = usePathname();
  const router = useRouter();

  const isTeacherOnline =
    user?.role === 'TEACHER'
      ? onlineOverrides[user.id] !== undefined
        ? onlineOverrides[user.id]
        : Boolean(user.teacherProfile?.isOnline)
      : false;

  const isActive = (href: string) =>
    pathname === href || (href !== '/' && pathname?.startsWith(href));

  const navLinkClass = (href: string) =>
    `inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition ${
      isActive(href)
        ? 'bg-emerald-800 text-white shadow-sm'
        : 'text-emerald-950/85 hover:bg-emerald-800/10 hover:text-emerald-900'
    }`;

  return (
    <header
      role="banner"
      className="sticky top-0 z-40 border-b border-parchment-300/90 bg-parchment-50/95 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link
          href="/"
          aria-label={locale === 'ar' ? 'الصفحة الرئيسية — Recitly' : 'Recitly Home'}
          className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-1"
        >
          <div
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800 text-gold-400 shadow-sm"
          >
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-bold tracking-tight text-emerald-950">Recitly</span>
              <span className="rounded-md border border-gold-400/50 bg-gold-50 px-1.5 py-0.5 text-[11px] font-bold text-gold-600">
                {locale === 'ar' ? 'تلاوة مباشرة' : 'LIVE QURAN'}
              </span>
            </div>
            <p className="hidden text-xs text-stone-600 sm:block">
              {t(locale, 'brandTagline')}
            </p>
          </div>
        </Link>

        <nav
          aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="hidden items-center gap-1.5 md:flex"
        >
          <Link
            href="/teachers"
            aria-current={isActive('/teachers') ? 'page' : undefined}
            className={navLinkClass('/teachers')}
          >
            <Users aria-hidden="true" className="h-4 w-4" />
            {t(locale, 'discoverTeachers')}
          </Link>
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
          {user?.role === 'TEACHER' && (
            <Link
              href="/teacher"
              aria-current={isActive('/teacher') ? 'page' : undefined}
              className={navLinkClass('/teacher')}
            >
              <Radio aria-hidden="true" className="h-4 w-4" />
              {t(locale, 'teacherHub')}
              {isTeacherOnline ? (
                <span
                  title={locale === 'ar' ? 'استقبال المكالمات مفتوح' : 'Accepting calls'}
                  aria-label={locale === 'ar' ? 'استقبال المكالمات مفتوح' : 'Accepting calls'}
                  className="h-2.5 w-2.5 rounded-full bg-green-400 animate-pulse"
                />
              ) : (
                <PhoneOff
                  aria-label={locale === 'ar' ? 'استقبال المكالمات مغلق' : 'Calls off'}
                  className={`h-3.5 w-3.5 ${
                    isActive('/teacher') ? 'text-stone-300' : 'text-stone-500'
                  }`}
                />
              )}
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

        <div className="flex items-center gap-2">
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
            <div className="flex items-center gap-2">
              <Link
                href={
                  user.role === 'ADMIN'
                    ? '/admin'
                    : user.role === 'TEACHER'
                      ? '/teacher'
                      : '/dashboard'
                }
                aria-label={
                  locale === 'ar'
                    ? `حسابي: ${user.name}`
                    : `My account: ${user.name}`
                }
                className="flex min-h-[44px] items-center gap-2 rounded-full border border-parchment-300 bg-white px-3.5 py-2 text-sm font-semibold text-emerald-950 hover:border-emerald-700"
              >
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-800/15 text-xs font-bold text-emerald-900"
                >
                  {user.name.charAt(0)}
                </span>
                <span className="hidden max-w-[130px] truncate sm:inline">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  attemptAction(() => {
                    logout();
                    announce(
                      locale === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Signed out successfully',
                    );
                    router.push('/');
                  });
                }}
                aria-label={t(locale, 'logout')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-stone-700 transition hover:bg-red-50 hover:text-red-700"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
              </button>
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
      </div>

      {/* Mobile quick nav with BBC 44px+ touch targets */}
      <nav
        aria-label={locale === 'ar' ? 'التنقل السريع للجوال' : 'Mobile Navigation'}
        className="flex items-center justify-around gap-1 border-t border-parchment-200 px-2 py-1.5 md:hidden"
      >
        <Link
          href="/teachers"
          aria-current={isActive('/teachers') ? 'page' : undefined}
          className={navLinkClass('/teachers')}
        >
          <Users aria-hidden="true" className="h-4 w-4" />
          {t(locale, 'discoverTeachers')}
        </Link>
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
        {user?.role === 'TEACHER' && (
          <Link
            href="/teacher"
            aria-current={isActive('/teacher') ? 'page' : undefined}
            className={navLinkClass('/teacher')}
          >
            <Radio aria-hidden="true" className="h-4 w-4" />
            {t(locale, 'teacherHub')}
            {isTeacherOnline ? (
              <span
                title={locale === 'ar' ? 'استقبال المكالمات مفتوح' : 'Accepting calls'}
                aria-label={locale === 'ar' ? 'استقبال المكالمات مفتوح' : 'Accepting calls'}
                className="h-2.5 w-2.5 rounded-full bg-green-400 animate-pulse"
              />
            ) : (
              <PhoneOff
                aria-label={locale === 'ar' ? 'استقبال المكالمات مغلق' : 'Calls off'}
                className={`h-3.5 w-3.5 ${
                  isActive('/teacher') ? 'text-stone-300' : 'text-stone-500'
                }`}
              />
            )}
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
    </header>
  );
}
