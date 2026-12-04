'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import type { Locale } from '@recitly/shared';

export interface MultiSelectOption<T extends string> {
  value: T;
  label: string;
}

interface MultiSelectDropdownProps<T extends string> {
  id: string;
  label: string;
  allLabel: string;
  locale: Locale;
  options: Array<MultiSelectOption<T>>;
  selected: T[];
  onChange: (next: T[]) => void;
}

export function MultiSelectDropdown<T extends string>({
  id,
  label,
  allLabel,
  locale,
  options,
  selected,
  onChange,
}: MultiSelectDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const toggleValue = (val: T) => {
    if (selected.includes(val)) {
      onChange(selected.filter((x) => x !== val));
    } else {
      onChange([...selected, val]);
    }
  };

  const selectedLabels = options
    .filter((o) => selected.includes(o.value))
    .map((o) => o.label);

  const displaySummary =
    selectedLabels.length === 0
      ? label
      : selectedLabels.length === 1
        ? selectedLabels[0]
        : label;

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={
          selectedLabels.length > 0
            ? `${label} — ${selectedLabels.join(locale === 'ar' ? '، ' : ', ')}`
            : `${label}: ${allLabel}`
        }
        onClick={() => setOpen((o) => !o)}
        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start text-sm font-medium transition ${
          selected.length > 0
            ? 'border-emerald-700 bg-emerald-50/70 font-bold text-emerald-950'
            : 'border-parchment-300 bg-white text-emerald-950 hover:border-emerald-700/50'
        }`}
      >
        <span className="truncate">{displaySummary}</span>
        <span className="flex shrink-0 items-center gap-1">
          {selected.length > 0 && (
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-800 px-1.5 text-[11px] font-bold text-white">
              {selected.length}
            </span>
          )}
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 text-stone-600 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {open && (
        <div
          role="group"
          aria-label={label}
          className="absolute start-0 top-[calc(100%+6px)] z-30 w-full min-w-[220px] rounded-2xl border border-parchment-300 bg-white p-2 shadow-xl"
        >
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {options.map((opt) => {
              const checked = selected.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleValue(opt.value)}
                  className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs font-semibold transition ${
                    checked
                      ? 'bg-emerald-50 font-bold text-emerald-950'
                      : 'text-stone-700 hover:bg-parchment-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-emerald-800 bg-emerald-800 text-white'
                          : 'border-stone-400 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span>{opt.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-parchment-200 pt-2">
            {selected.length > 0 ? (
              <button
                type="button"
                onClick={() => onChange([])}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-red-700 hover:bg-red-50"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                {locale === 'ar' ? 'مسح' : 'Clear'}
              </button>
            ) : (
              <span className="px-2 text-[11px] text-stone-500">
                {locale === 'ar' ? 'يمكنك اختيار أكثر من خيار' : 'Pick multiple'}
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-[36px] rounded-lg bg-emerald-800 px-3.5 text-xs font-bold text-white hover:bg-emerald-900"
            >
              {locale === 'ar' ? 'تم' : 'Done'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
