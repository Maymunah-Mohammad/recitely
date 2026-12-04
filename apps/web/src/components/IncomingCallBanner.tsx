'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PhoneIncoming, PhoneOff, Video, Mic } from 'lucide-react';
import { getSurahMeta, t } from '@recitly/shared';
import { useApp } from '@/lib/context';

export function IncomingCallBanner() {
  const { incomingCall, clearIncomingCall, api, locale, announce } = useApp();
  const [busy, setBusy] = useState(false);
  const acceptBtnRef = useRef<HTMLButtonElement | null>(null);
  const router = useRouter();

  // Auto-focus Accept button for blind/keyboard teachers when an instant call arrives
  useEffect(() => {
    if (incomingCall) {
      acceptBtnRef.current?.focus();
    }
  }, [incomingCall]);

  if (!incomingCall) return null;

  const surah = getSurahMeta(incomingCall.surahNumber);

  const handleAccept = async () => {
    setBusy(true);
    try {
      await api.acceptSession(incomingCall.id);
      clearIncomingCall();
      announce(
        locale === 'ar'
          ? 'تم قبول المكالمة، جاري الانتقال إلى غرفة التسميع'
          : 'Call accepted, entering live recitation room',
        'assertive',
      );
      router.push(`/session/${incomingCall.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDecline = async () => {
    setBusy(true);
    try {
      await api.declineSession(incomingCall.id);
      clearIncomingCall();
      announce(locale === 'ar' ? 'تم الاعتذار عن المكالمة' : 'Call declined');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="alertdialog"
      aria-labelledby="incoming-call-title"
      aria-describedby="incoming-call-desc"
      className="fixed bottom-6 start-6 z-50 w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl border-2 border-gold-400 bg-emerald-950 p-5 text-white shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/30 text-emerald-300 animate-pulse"
          >
            <PhoneIncoming className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold-400">
              {t(locale, 'incomingCall')}
            </p>
            <h2 id="incoming-call-title" className="text-base font-bold">
              {incomingCall.student?.name}
            </h2>
            <p
              id="incoming-call-desc"
              className="mt-0.5 flex items-center gap-1.5 text-xs text-white/90"
            >
              {incomingCall.mode === 'VIDEO' ? (
                <Video aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Mic aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              <span>
                {locale === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`} •{' '}
                {incomingCall.mode === 'VIDEO' ? t(locale, 'videoCall') : t(locale, 'audioOnly')}
              </span>
            </p>
          </div>
        </div>
      </div>

      {incomingCall.studentGoal && (
        <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs text-white">
          {incomingCall.studentGoal}
        </p>
      )}

      <div className="mt-4 flex items-center gap-3">
        <button
          ref={acceptBtnRef}
          type="button"
          disabled={busy}
          onClick={handleAccept}
          className="min-h-[48px] flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
        >
          {t(locale, 'acceptCall')}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={handleDecline}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-red-600/30 px-4 py-2.5 text-sm font-bold text-red-100 transition hover:bg-red-600/50 disabled:opacity-50"
        >
          <PhoneOff aria-hidden="true" className="h-4 w-4" />
          {t(locale, 'declineCall')}
        </button>
      </div>
    </div>
  );
}
