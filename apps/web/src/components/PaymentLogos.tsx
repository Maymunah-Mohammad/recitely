'use client';

import React from 'react';

export function PaymentLogos({ compact = false }: { compact?: boolean }) {
  const cardCls = compact
    ? 'inline-flex h-8 items-center justify-center rounded-lg border border-parchment-300 bg-white px-2.5 shadow-2xs'
    : 'inline-flex h-10 items-center justify-center rounded-xl border border-parchment-300 bg-white px-3.5 shadow-xs';

  return (
    <div
      role="list"
      aria-label="طرق الدفع المعتمدة: مدى، Apple Pay، STC Pay، Visa، Mastercard"
      className="flex flex-wrap items-center gap-2"
    >
      {/* mada — Official Green (#77BC1F) & Blue (#009ADE) */}
      <span role="listitem" title="مدى (mada)" className={cardCls}>
        <svg
          aria-label="mada"
          viewBox="0 0 84 26"
          className={compact ? 'h-4 w-auto' : 'h-5 w-auto'}
        >
          <rect x="2" y="5" width="14" height="5.5" rx="2.5" fill="#77BC1F" />
          <rect x="2" y="14.5" width="14" height="5.5" rx="2.5" fill="#009ADE" />
          <text
            x="22"
            y="18.5"
            fill="#1D2939"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="16"
            letterSpacing="-0.5"
          >
            mada
          </text>
        </svg>
      </span>

      {/* Apple Pay — Official Black (#000000) */}
      <span role="listitem" title="Apple Pay" className={cardCls}>
        <svg
          aria-label="Apple Pay"
          viewBox="0 0 74 26"
          className={compact ? 'h-4 w-auto' : 'h-5 w-auto'}
        >
          <path
            fill="#000000"
            d="M14.7 6.3c.7-.9 1.2-2.1 1.1-3.3-1 .1-2.3.7-3 1.6-.6.7-1.2 2-1.1 3.1 1.2.1 2.3-.5 3-1.4zm1 1.7c-1.7-.1-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.3 2.6 1.3-.1 1.8-.9 3.4-.9 1.6 0 2.1.9 3.4.8 1.4 0 2.3-1.3 3.2-2.5 1-1.5 1.4-2.9 1.5-3-.1 0-2.8-1.1-2.8-4.3 0-2.7 2.2-4 2.3-4.1-1.3-1.9-3.2-2.1-3.9-2.2z"
          />
          <text
            x="25"
            y="19"
            fill="#000000"
            fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
            fontWeight="600"
            fontSize="16"
            letterSpacing="-0.4"
          >
            Pay
          </text>
        </svg>
      </span>

      {/* stc pay — Official STC Purple (#4F008C) & Coral (#FF375E) */}
      <span role="listitem" title="STC Pay" className={cardCls}>
        <svg
          aria-label="stc pay"
          viewBox="0 0 88 26"
          className={compact ? 'h-4 w-auto' : 'h-5 w-auto'}
        >
          <text
            x="3"
            y="19"
            fill="#4F008C"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="17"
            letterSpacing="-0.6"
          >
            stc
          </text>
          <text
            x="34"
            y="19"
            fill="#FF375E"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="800"
            fontSize="16"
            letterSpacing="-0.3"
          >
            pay
          </text>
        </svg>
      </span>

      {/* VISA — Official Deep Navy (#1A1F71) & Gold Accent (#F7B600) */}
      <span role="listitem" title="Visa" className={cardCls}>
        <svg
          aria-label="Visa"
          viewBox="0 0 68 24"
          className={compact ? 'h-4 w-auto' : 'h-5 w-auto'}
        >
          <polygon points="4,5 12,5 10,9 5,9" fill="#F7B600" />
          <text
            x="9"
            y="19"
            fill="#1A1F71"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="19"
            letterSpacing="0.5"
          >
            VISA
          </text>
        </svg>
      </span>

      {/* Mastercard — Official Red (#EB001B), Amber (#F79E1B) & Orange (#FF5F00) */}
      <span role="listitem" title="Mastercard" className={cardCls}>
        <svg
          aria-label="Mastercard"
          viewBox="0 0 46 28"
          className={compact ? 'h-5 w-auto' : 'h-6 w-auto'}
        >
          <circle cx="17" cy="14" r="10.5" fill="#EB001B" />
          <circle cx="29" cy="14" r="10.5" fill="#F79E1B" />
          <path
            d="M23 5.75a10.48 10.48 0 0 0 0 16.5 10.48 10.48 0 0 0 0-16.5z"
            fill="#FF5F00"
          />
        </svg>
      </span>
    </div>
  );
}
