'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CheckCircle2,
  Headphones,
  HelpCircle,
  MessageCircle,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '@/lib/context';

const SUPPORT_WHATSAPP = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || '966500000000').replace(
  /[^\d]/g,
  '',
);

export function SupportFloatingWidget() {
  const { locale, user, api, announce } = useApp();
  const pathname = usePathname() || '/';
  const isAr = locale === 'ar';

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentRef, setSentRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Keep the live recitation room 100% distraction-free
  if (pathname.startsWith('/session/')) return null;

  const whatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(
    isAr
      ? 'السلام عليكم فريق خدمة عملاء اتلُ • Recitely، أحتاج مساعدة:'
      : 'Assalamu Alaikum Recitely Customer Service, I need help:',
  )}`;

  const handleQuickSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentRef(null);
    if (name.trim().length < 2 || !email.trim().includes('@') || message.trim().length < 5) {
      setError(
        isAr
          ? 'يرجى كتابة الاسم والبريد الإلكتروني ورسالتك.'
          : 'Please enter your name, email, and message.',
      );
      return;
    }
    setSending(true);
    try {
      const res = await api.createSupportTicket({
        name: name.trim(),
        email: email.trim(),
        category: 'GENERAL',
        subject: isAr ? 'محادثة سريعة من نافذة الدعم' : 'Quick Support Chat Message',
        message: message.trim(),
      });
      setSentRef(res.ticket.id.slice(-6).toUpperCase());
      setMessage('');
      announce(isAr ? 'تم إرسال رسالتك لخدمة العملاء' : 'Support message sent', 'polite');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذّر الإرسال، حاول مرة أخرى.'
            : 'Failed to send, please try again.',
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 end-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label={isAr ? 'التحدث مع خدمة العملاء' : 'Customer Service Chat'}
          className="w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-parchment-300 bg-white shadow-2xl"
        >
          {/* Panel Header */}
          <div className="flex items-center justify-between gap-2 bg-emerald-950 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-gold-400">
                <Headphones aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-extrabold">
                  {isAr ? 'خدمة العملاء والدعم' : 'Customer Support'}
                </p>
                <p className="text-[10px] text-emerald-200">
                  {isAr ? 'متواجدون لمساعدتك طوال الأسبوع' : 'Here to help 7 days a week'}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label={isAr ? 'إغلاق نافذة الدعم' : 'Close support dialog'}
              onClick={() => setOpen(false)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3 p-4">
            {/* Direct WhatsApp + Full Help Center Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#25D366]/40 bg-[#25D366]/10 px-3 py-2 text-xs font-extrabold text-[#128C7E] transition hover:bg-[#25D366]/20"
              >
                <MessageCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{isAr ? 'واتساب مباشر' : 'WhatsApp'}</span>
              </a>

              <Link
                href="/support"
                onClick={() => setOpen(false)}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-gold-400/70 bg-gold-50 px-3 py-2 text-xs font-extrabold text-[#7A540E] transition hover:bg-[#F5E8C8]"
              >
                <HelpCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{isAr ? 'مركز المساعدة' : 'Help Center'}</span>
              </Link>
            </div>

            {/* Quick Live Message Form */}
            <form onSubmit={handleQuickSend} className="space-y-2 border-t border-parchment-200 pt-3">
              <p className="text-[11px] font-extrabold text-emerald-950">
                {isAr ? 'أرسل رسالة سريعة لخدمة العملاء:' : 'Send a quick message:'}
              </p>

              {sentRef && (
                <div
                  role="status"
                  className="flex items-center gap-1.5 rounded-xl border border-emerald-400 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-900"
                >
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    {isAr
                      ? `تم الإرسال! رقم التذكرة #${sentRef}`
                      : `Sent! Ticket #${sentRef}`}
                  </span>
                </div>
              )}

              {!user && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? 'الاسم' : 'Name'}
                    className="min-h-[38px] w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-1.5 text-xs text-emerald-950 focus:border-emerald-700 focus:bg-white"
                  />
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="min-h-[38px] w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-1.5 text-xs text-emerald-950 focus:border-emerald-700 focus:bg-white"
                  />
                </div>
              )}

              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={isAr ? 'اكتب استفسارك هنا...' : 'Write your question here...'}
                className="w-full rounded-xl border border-parchment-300 bg-parchment-50 p-2.5 text-xs text-emerald-950 focus:border-emerald-700 focus:bg-white"
              />

              {error && (
                <p role="alert" className="text-[11px] font-bold text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
              >
                <Send aria-hidden="true" className="h-3.5 w-3.5" />
                {sending ? '...' : isAr ? 'إرسال لخدمة العملاء' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        aria-expanded={open}
        aria-label={isAr ? 'المساعدة والدعم والتحدث مع خدمة العملاء' : 'Help & Customer Support'}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-gold-400 bg-emerald-950 px-4 py-2.5 text-xs font-extrabold text-white shadow-xl transition hover:scale-[1.02] hover:bg-emerald-900"
      >
        <Headphones aria-hidden="true" className="h-4 w-4 text-gold-400" />
        <span>{isAr ? 'المساعدة والدعم' : 'Help & Support'}</span>
      </button>
    </div>
  );
}
