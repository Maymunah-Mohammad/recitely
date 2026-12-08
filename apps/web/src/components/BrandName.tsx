import React from 'react';

type BrandSize = 'sm' | 'md' | 'lg' | 'xl';

const AR_SIZE_CLASSES: Record<BrandSize, string> = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
  xl: 'text-3xl',
};

const EN_SIZE_CLASSES: Record<BrandSize, string> = {
  sm: 'text-sm',
  md: 'text-sm',
  lg: 'text-[17px]',
  xl: 'text-xl',
};

const DOT_SIZE_CLASSES: Record<BrandSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
  xl: 'text-lg',
};

export function BrandName({
  size = 'md',
  onDark = false,
  className = '',
}: {
  size?: BrandSize;
  onDark?: boolean;
  className?: string;
}) {
  const colorCls = onDark ? 'text-gold-400' : 'text-[#B2831D]';

  return (
    <span
      className={`inline-flex items-baseline gap-1.5 font-bold ${colorCls} ${className}`}
    >
      <span className={`font-quran leading-none font-bold ${AR_SIZE_CLASSES[size]}`}>
        اتلُ
      </span>
      <span aria-hidden="true" className={`opacity-80 ${DOT_SIZE_CLASSES[size]}`}>
        •
      </span>
      <span className={`font-sans tracking-tight font-extrabold ${EN_SIZE_CLASSES[size]}`}>
        Recitely
      </span>
    </span>
  );
}
