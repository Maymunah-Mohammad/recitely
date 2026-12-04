import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProvider } from '@/lib/context';
import { Navbar } from '@/components/Navbar';
import { IncomingCallBanner } from '@/components/IncomingCallBanner';

export const metadata: Metadata = {
  title: 'Recitly — Live 1-on-1 Quran Recitation & Tajweed',
  description:
    'Cambly-style 1-on-1 live Quran recitation, Hifz tasmee, and Tajweed correction with certified teachers.',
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
          <main id="main-content" tabIndex={-1} className="focus:outline-none">
            {children}
          </main>
          <footer
            role="contentinfo"
            className="mt-12 border-t border-parchment-300 bg-white/80 py-6 text-center text-xs text-stone-700"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <p className="font-semibold text-emerald-950">
                Recitly — اقرأ وسمّع القرآن مباشرة مع معلمك
              </p>
              <p className="mt-1 text-stone-600">
                موقع سهل وواضح للجميع، ويدعم المكفوفين وضعاف البصر من المعلمين والطلاب.
              </p>
            </div>
          </footer>
          <IncomingCallBanner />
        </AppProvider>
      </body>
    </html>
  );
}
