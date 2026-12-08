'use client';

import React from 'react';

const PAYMENT_LOGOS = [
  {
    src: '/payments/mada.svg',
    alt: 'مدى (mada)',
    compactClass: 'h-[15px] w-auto',
    regularClass: 'h-[18px] w-auto',
  },
  {
    src: '/payments/apple-pay.svg',
    alt: 'Apple Pay',
    compactClass: 'h-[17px] w-auto',
    regularClass: 'h-[21px] w-auto',
  },
  {
    src: '/payments/stc-bank.svg',
    alt: 'STC Bank',
    compactClass: 'h-[15px] w-auto',
    regularClass: 'h-[18px] w-auto',
  },
  {
    src: '/payments/visa.svg',
    alt: 'Visa',
    compactClass: 'h-[13px] w-auto',
    regularClass: 'h-[16px] w-auto',
  },
  {
    src: '/payments/mastercard.svg',
    alt: 'Mastercard',
    compactClass: 'h-[20px] w-auto',
    regularClass: 'h-[25px] w-auto',
  },
] as const;

const PAYOUT_LOGOS = [
  {
    src: '/payments/paypal.svg',
    alt: 'PayPal',
    compactClass: 'h-[15px] w-auto',
    regularClass: 'h-[18px] w-auto',
  },
  {
    src: '/payments/wise.svg',
    alt: 'Wise',
    compactClass: 'h-[19px] w-auto',
    regularClass: 'h-[23px] w-auto',
  },
  {
    src: '/payments/payoneer.svg',
    alt: 'Payoneer',
    compactClass: 'h-[20px] w-auto',
    regularClass: 'h-[24px] w-auto',
  },
] as const;

export function PaymentLogos({
  compact = false,
  includePayouts = true,
}: {
  compact?: boolean;
  includePayouts?: boolean;
}) {
  const cardCls = compact
    ? 'inline-flex h-8 items-center justify-center rounded-lg border border-parchment-300 bg-white px-2.5 shadow-sm'
    : 'inline-flex h-10 items-center justify-center rounded-xl border border-parchment-300 bg-white px-3.5 shadow-sm';

  return (
    <div
      role="list"
      aria-label={
        includePayouts
          ? 'طرق الدفع وسحب الأرباح المعتمدة: مدى، Apple Pay، STC Bank، Visa، Mastercard، سريع، PayPal، Wise، Payoneer'
          : 'طرق الدفع المعتمدة: مدى، Apple Pay، STC Bank، Visa، Mastercard'
      }
      className="flex flex-wrap items-center gap-2"
    >
      {PAYMENT_LOGOS.map((logo) => (
        <span key={logo.src} role="listitem" title={logo.alt} className={cardCls}>
          <img
            src={logo.src}
            alt={logo.alt}
            loading="lazy"
            decoding="async"
            className={`object-contain select-none ${compact ? logo.compactClass : logo.regularClass}`}
          />
        </span>
      ))}

      {includePayouts && (
        <>
          <span
            aria-hidden="true"
            className={`mx-0.5 hidden w-px bg-parchment-300 sm:inline-block ${compact ? 'h-5' : 'h-6'}`}
          />

          {/* Saudi Instant Bank Transfer (SARIE / سريع) */}
          <span
            role="listitem"
            title="التحويل البنكي المحلي (سريع — SARIE)"
            className={cardCls}
          >
            <span className="inline-flex items-center gap-1 select-none" dir="rtl">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'}
                fill="none"
              >
                <path
                  d="M11.5 2L4 11h5.5L8.5 18 16 9h-5.5L11.5 2z"
                  fill="#00847F"
                />
              </svg>
              <span
                className={`font-extrabold tracking-tight text-[#006B68] ${
                  compact ? 'text-xs' : 'text-sm'
                }`}
              >
                سريع
              </span>
              <span
                className={`font-bold uppercase tracking-wider text-[#00A39A] ${
                  compact ? 'text-[9px]' : 'text-[10px]'
                }`}
              >
                sarie
              </span>
            </span>
          </span>

          {PAYOUT_LOGOS.map((logo) => (
            <span key={logo.src} role="listitem" title={logo.alt} className={cardCls}>
              <img
                src={logo.src}
                alt={logo.alt}
                loading="lazy"
                decoding="async"
                className={`object-contain select-none ${compact ? logo.compactClass : logo.regularClass}`}
              />
            </span>
          ))}
        </>
      )}
    </div>
  );
}
