'use client';

import React from 'react';
import { FONT_SCALE_STEPS, useApp } from '@/lib/context';

/**
 * Clean, minimal Text Zoom In / Zoom Out control (A- / A+).
 * High contrast, screen-reader landmarks, and live announcements are built into the design by default.
 */
export function AccessibilityMenu() {
  const { locale, fontScale, zoomIn, zoomOut, resetZoom, announce } = useApp();

  const atMin = fontScale <= FONT_SCALE_STEPS[0];
  const atMax = fontScale >= FONT_SCALE_STEPS[FONT_SCALE_STEPS.length - 1];
  const percent = Math.round(fontScale * 100);

  return (
    <div
      role="group"
      aria-label={locale === 'ar' ? 'تكبير وتصغير الخط' : 'Text zoom controls'}
      className="inline-flex items-center overflow-hidden rounded-full border border-parchment-300 bg-white"
    >
      <button
        type="button"
        disabled={atMin}
        onClick={() => {
          zoomOut();
          const idx = FONT_SCALE_STEPS.indexOf(fontScale);
          if (idx > 0) {
            const nextPct = Math.round(FONT_SCALE_STEPS[idx - 1] * 100);
            announce(
              locale === 'ar'
                ? `تم تصغير الخط إلى ${nextPct} بالمئة`
                : `Text zoomed out to ${nextPct} percent`,
            );
          }
        }}
        aria-label={locale === 'ar' ? 'تصغير الخط' : 'Zoom out text'}
        className="inline-flex min-h-[44px] min-w-[40px] items-center justify-center px-2.5 text-xs font-extrabold text-emerald-950 transition hover:bg-parchment-100 disabled:cursor-not-allowed disabled:opacity-35"
      >
        A-
      </button>

      <button
        type="button"
        onClick={() => {
          resetZoom();
          announce(
            locale === 'ar'
              ? 'تمت إعادة حجم الخط إلى 100 بالمئة'
              : 'Text size reset to 100 percent',
          );
        }}
        aria-label={
          locale === 'ar'
            ? `حجم الخط الحالي ${percent} بالمئة، اضغط لإعادة الحجم الافتراضي`
            : `Current text size ${percent} percent, click to reset`
        }
        className="inline-flex min-h-[44px] items-center justify-center border-x border-parchment-200 px-2 text-[11px] font-bold text-emerald-900 transition hover:bg-parchment-100"
      >
        {percent}%
      </button>

      <button
        type="button"
        disabled={atMax}
        onClick={() => {
          zoomIn();
          const idx = FONT_SCALE_STEPS.indexOf(fontScale);
          if (idx < FONT_SCALE_STEPS.length - 1) {
            const nextPct = Math.round(FONT_SCALE_STEPS[idx + 1] * 100);
            announce(
              locale === 'ar'
                ? `تم تكبير الخط إلى ${nextPct} بالمئة`
                : `Text zoomed in to ${nextPct} percent`,
            );
          }
        }}
        aria-label={locale === 'ar' ? 'تكبير الخط' : 'Zoom in text'}
        className="inline-flex min-h-[44px] min-w-[40px] items-center justify-center px-2.5 text-sm font-extrabold text-emerald-950 transition hover:bg-parchment-100 disabled:cursor-not-allowed disabled:opacity-35"
      >
        A+
      </button>
    </div>
  );
}
