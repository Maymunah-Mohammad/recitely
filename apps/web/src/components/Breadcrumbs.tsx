'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Home } from 'lucide-react';
import { t } from '@recitly/shared';
import { useApp } from '@/lib/context';

interface CrumbItem {
  label: string;
  href?: string;
}

function BreadcrumbsInner() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const { locale, user } = useApp();
  const isAr = locale === 'ar';

  // Keep in sync when client-side tabs update query string via history.replaceState
  const [clientTab, setClientTab] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      if (typeof window === 'undefined') return;
      const sp = new URLSearchParams(window.location.search);
      setClientTab(sp.get('tab'));
    };
    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener('recitely:tabchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('recitely:tabchange', sync);
    };
  }, [pathname, searchParams]);

  const activeTab = clientTab ?? searchParams.get('tab');
  const authMode = searchParams.get('mode');
  const isStudentMode = pathname === '/student' || pathname.startsWith('/student/');
  const isTeacherMode = pathname === '/teacher' || pathname.startsWith('/teacher/');

  const homeLabel = isAr ? 'الرئيسية' : 'Home';
  const crumbs: CrumbItem[] = [{ label: homeLabel, href: '/' }];

  if (pathname === '/') {
    crumbs[0].href = undefined;
  } else if (pathname === '/teachers') {
    crumbs.push({ label: t(locale, 'discoverTeachers') });
  } else if (pathname.startsWith('/teachers/')) {
    if (user?.role === 'TEACHER') {
      crumbs.push({
        label: isAr ? 'صفحتي كطالب' : 'My Student Page',
        href: '/student',
      });
      crumbs.push({
        label: isAr ? 'تصفح المعلمين والحجز' : 'Browse Teachers',
        href: '/student?tab=teachers',
      });
    } else {
      crumbs.push({ label: t(locale, 'discoverTeachers'), href: '/teachers' });
    }
    crumbs.push({ label: isAr ? 'ملف المعلم' : 'Teacher Profile' });
  } else if (pathname === '/student') {
    const studentLabel = isAr ? 'صفحتي كطالب' : 'My Student Page';
    if (activeTab === 'teachers') {
      crumbs.push({ label: studentLabel, href: '/student' });
      crumbs.push({ label: isAr ? 'تصفح المعلمين والحجز' : 'Browse Teachers & Book' });
    } else if (activeTab === 'mushaf') {
      crumbs.push({ label: studentLabel, href: '/student' });
      crumbs.push({ label: isAr ? 'خريطة المصحف (114 سورة)' : 'Mushaf Map (114 Surahs)' });
    } else if (activeTab === 'billing') {
      crumbs.push({ label: studentLabel, href: '/student' });
      crumbs.push({ label: isAr ? 'الباقات وشحن الرصيد' : 'Plans & Top-Up' });
    } else {
      crumbs.push({ label: studentLabel });
    }
  } else if (pathname === '/teacher') {
    crumbs.push({ label: t(locale, 'teacherHub') });
  } else if (pathname === '/schedule') {
    crumbs.push({ label: t(locale, 'schedule') });
  } else if (pathname === '/dashboard') {
    crumbs.push({
      label:
        user?.role === 'TEACHER'
          ? isAr
            ? 'جلساتي كمعلم'
            : 'My Teaching Sessions'
          : t(locale, 'mySessions'),
    });
  } else if (pathname === '/billing') {
    crumbs.push({ label: isAr ? 'الباقات والرصيد' : 'Plans & Wallet' });
  } else if (pathname === '/support') {
    crumbs.push({ label: isAr ? 'المساعدة والدعم وخدمة العملاء' : 'Help & Customer Support' });
  } else if (pathname.startsWith('/session/')) {
    crumbs.push({ label: t(locale, 'mySessions'), href: '/dashboard' });
    crumbs.push({ label: isAr ? 'غرفة التسميع المباشرة' : 'Live Recitation Room' });
  } else if (pathname === '/admin') {
    crumbs.push({ label: t(locale, 'adminHub') });
  } else if (pathname === '/auth') {
    crumbs.push({
      label: authMode === 'register' ? t(locale, 'register') : t(locale, 'login'),
    });
  } else if (pathname === '/legal/terms') {
    crumbs.push({ label: isAr ? 'الشروط والأحكام' : 'Terms & Conditions' });
  } else if (pathname === '/legal/privacy') {
    crumbs.push({ label: isAr ? 'سياسة الخصوصية' : 'Privacy Policy' });
  } else if (pathname === '/legal/refund') {
    crumbs.push({ label: isAr ? 'سياسة الإلغاء والاسترداد' : 'Cancellation & Refund Policy' });
  } else {
    const clean = pathname.replace(/^\//, '');
    if (clean) crumbs.push({ label: clean });
  }

  const SepIcon = isAr ? ChevronLeft : ChevronRight;

  const wrapperCls = isStudentMode
    ? 'border-b border-gold-400/40 bg-[#FAF4E6]/90'
    : isTeacherMode
      ? 'border-b border-emerald-800/15 bg-emerald-50/70'
      : 'border-b border-parchment-200 bg-parchment-50/80';

  const linkCls = isStudentMode
    ? 'text-[#8A6D3B] hover:text-[#7A540E] hover:underline'
    : 'text-stone-600 hover:text-emerald-900 hover:underline';

  const currentCls = isStudentMode ? 'font-bold text-[#7A540E]' : 'font-bold text-emerald-950';

  return (
    <div className={wrapperCls}>
      <nav
        aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
        className="mx-auto max-w-7xl px-4 py-2 sm:px-6"
      >
        <ol className="flex flex-wrap items-center gap-1.5 text-xs">
          {crumbs.map((item, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === crumbs.length - 1;
            return (
              <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <SepIcon
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isStudentMode ? 'text-[#C89B3C]' : 'text-stone-400'
                    }`}
                  />
                )}
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className={`inline-flex items-center gap-1 transition ${linkCls}`}
                  >
                    {isFirst && <Home aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
                    <span>{item.label}</span>
                  </Link>
                ) : (
                  <span
                    aria-current="page"
                    className={`inline-flex items-center gap-1 ${currentCls}`}
                  >
                    {isFirst && <Home aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
                    <span>{item.label}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}

export function Breadcrumbs() {
  return (
    <Suspense fallback={null}>
      <BreadcrumbsInner />
    </Suspense>
  );
}
