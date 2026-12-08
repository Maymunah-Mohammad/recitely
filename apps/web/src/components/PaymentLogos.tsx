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

export function PaymentLogos({ compact = false }: { compact?: boolean }) {
  const cardCls = compact
    ? 'inline-flex h-8 items-center justify-center rounded-lg border border-parchment-300 bg-white px-2.5 shadow-sm'
    : 'inline-flex h-10 items-center justify-center rounded-xl border border-parchment-300 bg-white px-3.5 shadow-sm';

  return (
    <div
      role="list"
      aria-label="طرق الدفع المعتمدة: مدى، Apple Pay، STC Bank، Visa، Mastercard"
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
    </div>
  );
}
