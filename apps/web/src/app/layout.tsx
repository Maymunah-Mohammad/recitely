import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';
import { AppProvider } from '@/lib/context';
import { Navbar } from '@/components/Navbar';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { IncomingCallBanner } from '@/components/IncomingCallBanner';
import { TeacherAlertsBanner } from '@/components/TeacherAlertsBanner';
import { SupportFloatingWidget } from '@/components/SupportFloatingWidget';
import { PaymentLogos } from '@/components/PaymentLogos';
import { BrandName } from '@/components/BrandName';

export const metadata: Metadata = {
  title: 'اتلُ • Recitely — تلاوة وتسميع القرآن مباشرة مع معلم مجاز',
  description:
    'منصة اتلُ • Recitely لتسميع القرآن وتصحيح التلاوة والتجويد مباشرة 1-on-1 مع معلمين ومعلمات مجازين — Live 1-on-1 Quran recitation, Hifz, and Tajweed.',
};

// WCAG 1.4.4 & BBC Mobile: NEVER disable user scaling / pinch-to-zoom!
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <style>{`
          :root {
            --font-ibm-arabic: 'IBM Plex Sans Arabic', system-ui, -apple-system, sans-serif;
            --font-amiri: 'Amiri', 'Traditional Arabic', serif;
          }
        `}</style>
      </head>
      <body className="min-h-screen bg-parchment-100 font-sans text-emerald-950 antialiased">
        <AppProvider>
          <a href="#main-content" className="skip-link">
            تخطي إلى المحتوى الرئيسي / Skip to main content
          </a>
          <Navbar />
          <Breadcrumbs />
          <TeacherAlertsBanner />
          <main id="main-content" tabIndex={-1} className="focus:outline-none">
            {children}
          </main>
          <footer
            role="contentinfo"
            className="mt-12 border-t border-parchment-300 bg-white/85 py-7 text-center text-xs text-stone-700"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex items-center justify-center gap-2">
                <img
                  src="/logo-mark.png"
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-8 object-contain mix-blend-multiply"
                />
                <p className="flex flex-wrap items-center justify-center gap-1.5 font-bold text-emerald-950">
                  <BrandName size="md" />
                  <span>— اقرأ وسمّع القرآن مباشرة مع معلمك</span>
                </p>
              </div>
              <p className="mt-1 text-stone-600">
                موقع سهل وواضح للجميع، ويدعم المكفوفين وضعاف البصر من المعلمين والطلاب.
              </p>
              <nav
                aria-label="الروابط القانونية والباقات"
                className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 font-semibold text-emerald-900"
              >
                <Link href="/billing" className="hover:underline">
                  الباقات ورصيد الدقائق
                </Link>
                <span aria-hidden="true" className="text-stone-300">•</span>
                <Link href="/support" className="hover:underline">
                  المساعدة والدعم وخدمة العملاء
                </Link>
                <span aria-hidden="true" className="text-stone-300">•</span>
                <Link href="/legal/terms" className="hover:underline">
                  الشروط والأحكام
                </Link>
                <span aria-hidden="true" className="text-stone-300">•</span>
                <Link href="/legal/privacy" className="hover:underline">
                  سياسة الخصوصية
                </Link>
                <span aria-hidden="true" className="text-stone-300">•</span>
                <Link href="/legal/refund" className="hover:underline">
                  سياسة الإلغاء والاسترداد
                </Link>
              </nav>
              <div className="mt-3 flex justify-center">
                <PaymentLogos compact />
              </div>
            </div>
          </footer>
          <IncomingCallBanner />
          <SupportFloatingWidget />
        </AppProvider>
      </body>
    </html>
  );
}
