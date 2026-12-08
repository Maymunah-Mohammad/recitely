'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Headphones,
  HelpCircle,
  Mail,
  MessageCircle,
  Search,
  Send,
  Ticket,
} from 'lucide-react';
import {
  getSupportCategoryMeta,
  getSupportStatusMeta,
  SUPPORT_CATEGORIES,
  type SupportCategory,
  type SupportTicketDTO,
} from '@recitly/shared';
import { useApp } from '@/lib/context';
import { BrandName } from '@/components/BrandName';

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@recitely.app';
const SUPPORT_WHATSAPP = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || '966500000000').replace(
  /[^\d]/g,
  '',
);

interface FaqItem {
  id: string;
  qAr: string;
  aAr: string;
  qEn: string;
  aEn: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'free-trial',
    qAr: 'كيف أحجز جلسة أو أستفيد من التجربة المجانية؟',
    aAr: 'لكل طالب جديد تجربتان مجانيتان (10 دقائق لكل تجربة مع معلم مختلف). اختر المعلم أو المعلمة من صفحة المعلمين واضغط «اتصل الآن» أو «احجز موعداً» وحدّد خيار التجربة المجانية بدون أي بطاقة بنكية.',
    qEn: 'How do I book a session or use my free trials?',
    aEn: 'Every new student receives 2 free 10-minute trial lessons with different teachers. Pick any teacher, tap Call Now or Book a Time, and toggle the Free Trial option with no card required.',
  },
  {
    id: 'payments',
    qAr: 'ما هي طرق الدفع المعتمدة داخل السعودية وخارجها؟',
    aAr: 'نقبل الدفع الإلكتروني الآمن عبر مدى، Apple Pay، STC Bank، وبطاقات Visa وMastercard الدولية من أي دولة في العالم عبر بوابة مُيسّر المرخّصة.',
    qEn: 'Which payment methods are supported inside and outside Saudi Arabia?',
    aEn: 'We accept mada, Apple Pay, STC Bank, and international Visa & Mastercard from anywhere in the world via our licensed payment gateway.',
  },
  {
    id: 'teacher-payouts',
    qAr: 'كيف يستلم المعلمون والمعلمات أرباحهم؟',
    aAr: 'ندعم 3 طرق مريحة لاستلام الأرباح من صفحة «إعدادات المعلم»: التحويل البنكي المحلي السريع (سريع) داخل السعودية، PayPal للخليج والأردن والمغرب وأمريكا وأوروبا، وWise أو Payoneer للتحويل المباشر إلى حسابك البنكي المحلي في مصر وباكستان وتونس والجزائر وبقية الدول.',
    qEn: 'How do teachers withdraw their earnings?',
    aEn: 'Teachers can configure their preferred payout method in Teacher Settings: Saudi SARIE local transfer, PayPal (Gulf, Jordan, Morocco, US, Europe), or Wise / Payoneer directly to local bank accounts in Egypt, Pakistan, Tunisia, Algeria, and worldwide.',
  },
  {
    id: 'audio-only',
    qAr: 'هل يمكنني التسميع بالصوت فقط بدون فتح الكاميرا؟',
    aAr: 'نعم بالتأكيد! عند كل اتصال فوري أو حجز موعد يمكنك اختيار «صوت فقط» مع عرض المصحف المشترك وملاحظات التجويد المباشرة على الشاشة.',
    qEn: 'Can I recite with voice only without turning on my camera?',
    aEn: 'Yes! On every instant call or scheduled booking you can select Voice Only while still following the shared interactive Mushaf and live Tajweed notes.',
  },
  {
    id: 'cancellation',
    qAr: 'ما هي سياسة الإلغاء واسترجاع رصيد الدقائق؟',
    aAr: 'يمكنك إلغاء أي جلسة مجدولة مجاناً قبل موعدها بساعتين على الأقل وتُعاد الدقائق تلقائياً إلى رصيدك. وإذا حدث أي عطل تقني أو تغيّب المعلم يتم تعويضك بالكامل بعد مراجعة خدمة العملاء.',
    qEn: 'What is the cancellation and minute refund policy?',
    aEn: 'You can cancel any scheduled lesson free of charge at least 2 hours before start time and your minutes return automatically to your wallet.',
  },
  {
    id: 'join-teacher',
    qAr: 'كيف أنضم كمعلم أو معلمة قرآن في المنصة؟',
    aAr: 'من صفحة «حساب جديد» اختر «معلم / معلمة»، ثم أكمل بياناتك (الدولة، الروايات، اللغات المقبولة من الطلاب، وشهادة الإجازة إن وُجدت). بعد تحديد اللغات المقبولة تُفعّل صفحتك فوراً لاستقبال الطلاب.',
    qEn: 'How do I join as a Quran teacher?',
    aEn: 'Select Teacher on the registration page, fill in your country, Riwayat, accepted student languages, and optional Ijazah certificate. Once your languages are saved, your teacher profile activates immediately.',
  },
];

export default function SupportPage() {
  const { locale, user, api, announce } = useApp();
  const isAr = locale === 'ar';

  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  // Ticket form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<SupportCategory>('GENERAL');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<SupportTicketDTO | null>(null);

  // User's past tickets
  const [myTickets, setMyTickets] = useState<SupportTicketDTO[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  const loadMyTickets = useCallback(async () => {
    if (!user) return;
    setLoadingTickets(true);
    try {
      const res = await api.listMySupportTickets();
      setMyTickets(res.tickets);
    } catch {
      // ignore
    } finally {
      setLoadingTickets(false);
    }
  }, [api, user]);

  useEffect(() => {
    loadMyTickets();
  }, [loadMyTickets]);

  const filteredFaq = FAQ_ITEMS.filter((item) => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.qAr.toLowerCase().includes(q) ||
      item.aAr.toLowerCase().includes(q) ||
      item.qEn.toLowerCase().includes(q) ||
      item.aEn.toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setCreatedTicket(null);

    if (name.trim().length < 2 || !email.trim().includes('@') || subject.trim().length < 3 || message.trim().length < 5) {
      setSubmitError(
        isAr
          ? 'يرجى تعبئة الاسم والبريد الإلكتروني وعنوان الاستفسار وتفاصيل الرسالة.'
          : 'Please complete your name, email, subject, and message details.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createSupportTicket({
        name: name.trim(),
        email: email.trim(),
        category,
        subject: subject.trim(),
        message: message.trim(),
      });
      setCreatedTicket(res.ticket);
      setSubject('');
      setMessage('');
      announce(
        isAr ? 'تم إرسال رسالتك إلى خدمة العملاء بنجاح' : 'Your support message has been sent',
        'polite',
      );
      if (user) {
        loadMyTickets();
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذّر إرسال الرسالة، يرجى المحاولة مرة أخرى.'
            : 'Could not send message, please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappGreeting = encodeURIComponent(
    isAr
      ? `السلام عليكم فريق خدمة عملاء اتلُ • Recitely، أحتاج مساعدة بخصوص:`
      : `Assalamu Alaikum Recitely Support team, I need help with:`,
  );
  const whatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP}?text=${whatsappGreeting}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="rounded-3xl border border-parchment-300 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-gold-400">
              <Headphones aria-hidden="true" className="h-3.5 w-3.5" />
              {isAr ? 'المساعدة والدعم وخدمة العملاء' : 'Help Center & Customer Support'}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              {isAr ? (
                <>
                  كيف نساعدك اليوم في <BrandName size="xl" onDark />؟
                </>
              ) : (
                <>
                  How can we help you on <BrandName size="xl" onDark />?
                </>
              )}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-emerald-100/90">
              {isAr
                ? 'فريق خدمة العملاء متواجد لمساعدة الطلاب والمعلمين في الحجوزات، المدفوعات، سحب الأرباح، وأي استفسار تقني.'
                : 'Our support team is here to assist students and teachers with bookings, payments, payouts, and technical questions.'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs">
            <p className="flex items-center gap-1.5 font-extrabold text-gold-400">
              <Clock aria-hidden="true" className="h-4 w-4" />
              {isAr ? 'متوسط سرعة الرد' : 'Average Response Time'}
            </p>
            <p className="mt-1 text-sm font-bold text-white">
              {isAr ? 'أقل من ساعتين • طوال الأسبوع' : 'Under 2 hours • 7 days a week'}
            </p>
          </div>
        </div>
      </div>

      {/* 3 Direct Customer Service Contact Channels */}
      <section
        aria-label={isAr ? 'قنوات التواصل مع خدمة العملاء' : 'Customer Service Channels'}
        className="mt-6 grid gap-4 md:grid-cols-3"
      >
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col justify-between rounded-2xl border border-emerald-800/25 bg-white p-5 shadow-sm transition hover:border-emerald-700 hover:shadow-md"
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#25D366]/15 text-[#128C7E]">
              <MessageCircle aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-emerald-950">
              {isAr ? 'تحدث معنا عبر واتساب' : 'Chat on WhatsApp'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              {isAr
                ? 'تواصل مباشر وسريع مع موظف خدمة العملاء للاستفسارات العاجلة والحجوزات.'
                : 'Direct live chat with a customer service specialist for urgent questions.'}
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#128C7E]">
            {isAr ? 'بدء محادثة واتساب ←' : 'Start WhatsApp Chat →'}
          </span>
        </a>

        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(isAr ? 'استفسار — اتلُ • Recitely' : 'Support Inquiry — Recitely')}`}
          className="flex flex-col justify-between rounded-2xl border border-parchment-300 bg-white p-5 shadow-sm transition hover:border-emerald-700 hover:shadow-md"
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
              <Mail aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-emerald-950">
              {isAr ? 'البريد الإلكتروني للدعم' : 'Support Email'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              {isAr
                ? 'للمعاملات المالية، توثيق شهادات الإجازة، أو الاستفسارات المفصّلة.'
                : 'For billing inquiries, Ijazah verification, or detailed requests.'}
            </p>
          </div>
          <span dir="ltr" className="mt-4 inline-block text-xs font-extrabold text-emerald-800">
            {SUPPORT_EMAIL}
          </span>
        </a>

        <a
          href="#support-ticket-form"
          className="flex flex-col justify-between rounded-2xl border border-gold-400/70 bg-gold-50/70 p-5 shadow-sm transition hover:border-[#B2831D] hover:shadow-md"
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#9A6E14] shadow-sm">
              <Ticket aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-emerald-950">
              {isAr ? 'فتح تذكرة دعم داخل الموقع' : 'Open a Support Ticket'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-700">
              {isAr
                ? 'أرسل رسالتك مباشرة وتابع رد خدمة العملاء وحالة الطلب من نفس الصفحة.'
                : 'Send your message right here and track customer service replies on this page.'}
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8A6112]">
            {isAr ? 'إرسال رسالة الآن ↓' : 'Send Message Now ↓'}
          </span>
        </a>
      </section>

      {/* Main Grid: FAQ + Live Support Ticket Form */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Interactive Searchable FAQ */}
        <section
          aria-label={isAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
          className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm lg:col-span-6"
        >
          <div className="flex items-center gap-2">
            <HelpCircle aria-hidden="true" className="h-5 w-5 text-emerald-800" />
            <h2 className="text-lg font-extrabold text-emerald-950">
              {isAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
            </h2>
          </div>

          <div className="relative mt-4">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500"
            />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder={isAr ? 'ابحث في الأسئلة الشائعة...' : 'Search FAQs...'}
              className="min-h-[42px] w-full rounded-xl border border-parchment-300 bg-parchment-50 py-2 pe-3 ps-10 text-xs text-emerald-950 placeholder:text-stone-500 focus:border-emerald-700 focus:bg-white"
            />
          </div>

          <div className="mt-4 space-y-2.5">
            {filteredFaq.length === 0 ? (
              <p className="rounded-xl bg-parchment-50 p-4 text-center text-xs text-stone-500">
                {isAr
                  ? 'لم نجد إجابة مطابقة — أرسل سؤالك لخدمة العملاء من النموذج المجاور.'
                  : 'No matching answer found — send your question via the support form.'}
              </p>
            ) : (
              filteredFaq.map((item) => {
                const open = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-parchment-200 bg-parchment-50/50"
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaqId(open ? null : item.id)}
                      className="flex min-h-[46px] w-full items-center justify-between gap-2 px-4 py-3 text-start text-xs font-bold text-emerald-950 hover:bg-parchment-100"
                    >
                      <span>{isAr ? item.qAr : item.qEn}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-stone-500 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="border-t border-parchment-200 bg-white px-4 py-3 text-xs leading-relaxed text-stone-700">
                        {isAr ? item.aAr : item.aEn}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-parchment-200 pt-4 text-xs font-semibold text-emerald-900">
            <Link href="/legal/refund" className="hover:underline">
              {isAr ? 'سياسة الإلغاء والاسترداد' : 'Refund Policy'}
            </Link>
            <span aria-hidden="true" className="text-stone-300">•</span>
            <Link href="/legal/terms" className="hover:underline">
              {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
            </Link>
            <span aria-hidden="true" className="text-stone-300">•</span>
            <Link href="/legal/privacy" className="hover:underline">
              {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
            </Link>
          </div>
        </section>

        {/* Live Customer Service Ticket Form */}
        <section
          id="support-ticket-form"
          aria-label={isAr ? 'التحدث مع خدمة العملاء' : 'Contact Customer Service'}
          className="rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm lg:col-span-6"
        >
          <div className="flex items-center gap-2">
            <Headphones aria-hidden="true" className="h-5 w-5 text-emerald-800" />
            <h2 className="text-lg font-extrabold text-emerald-950">
              {isAr ? 'تحدث مع خدمة العملاء' : 'Message Customer Service'}
            </h2>
          </div>
          <p className="mt-1 text-xs text-stone-600">
            {isAr
              ? 'اختر نوع الاستفسار واكتب رسالتك، وسيصلك رد فريق الدعم مباشرة.'
              : 'Pick a topic and write your message — our team will reply promptly.'}
          </p>

          {createdTicket && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-400 bg-emerald-50 p-4 text-xs text-emerald-950"
            >
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="font-extrabold">
                  {isAr
                    ? `تم استلام رسالتك بنجاح! رقم التذكرة: #${createdTicket.id.slice(-6).toUpperCase()}`
                    : `Message received! Ticket #${createdTicket.id.slice(-6).toUpperCase()}`}
                </p>
                <p className="mt-0.5 text-emerald-900">
                  {isAr
                    ? 'سيقوم فريق خدمة العملاء بالرد عليك في أقرب وقت، ويمكنك متابعة الرد بالأسفل.'
                    : 'Our support team will reply soon. You can track the response below.'}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <span className="mb-1.5 block text-xs font-bold text-emerald-950">
                {isAr ? 'نوع الاستفسار' : 'Topic'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORT_CATEGORIES.map((cat) => {
                  const selected = category === cat.code;
                  return (
                    <button
                      key={cat.code}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setCategory(cat.code)}
                      className={`min-h-[36px] rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        selected
                          ? 'bg-emerald-800 text-white shadow-sm'
                          : 'border border-parchment-300 bg-parchment-50 text-emerald-950 hover:bg-parchment-200'
                      }`}
                    >
                      {cat[locale]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="support-name" className="mb-1 block text-xs font-bold text-emerald-950">
                  {isAr ? 'الاسم *' : 'Your Name *'}
                </label>
                <input
                  id="support-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700 focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="support-email" className="mb-1 block text-xs font-bold text-emerald-950">
                  {isAr ? 'البريد الإلكتروني *' : 'Email *'}
                </label>
                <input
                  id="support-email"
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="support-subject" className="mb-1 block text-xs font-bold text-emerald-950">
                {isAr ? 'عنوان الرسالة *' : 'Subject *'}
              </label>
              <input
                id="support-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={isAr ? 'مثال: استفسار عن باقة الدقائق أو سحب الأرباح' : 'e.g. Question about minutes plan or payout'}
                className="min-h-[42px] w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2 text-sm text-emerald-950 focus:border-emerald-700 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="support-message" className="mb-1 block text-xs font-bold text-emerald-950">
                {isAr ? 'كيف يمكننا مساعدتك؟ *' : 'How can we help? *'}
              </label>
              <textarea
                id="support-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isAr
                    ? 'اكتب تفاصيل استفسارك أو مشكلتك وسنرد عليك بأسرع وقت...'
                    : 'Share the details of your question or issue...'
                }
                className="w-full rounded-xl border border-parchment-300 bg-parchment-50 p-3 text-sm text-emerald-950 focus:border-emerald-700 focus:bg-white"
              />
            </div>

            {submitError && (
              <p role="alert" className="text-xs font-bold text-red-700">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-50"
            >
              <Send aria-hidden="true" className="h-4 w-4" />
              {submitting
                ? '...'
                : isAr
                  ? 'إرسال إلى خدمة العملاء'
                  : 'Send to Customer Service'}
            </button>
          </form>
        </section>
      </div>

      {/* Logged-in User's Submitted Support Tickets & Replies */}
      {user && (
        <section
          aria-label={isAr ? 'تذاكر الدعم السابقة وردود خدمة العملاء' : 'My Support Tickets'}
          className="mt-8 rounded-3xl border border-parchment-300 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-emerald-950">
              <Ticket aria-hidden="true" className="h-5 w-5 text-emerald-800" />
              {isAr ? 'تذاكر الدعم الخاصة بك' : 'Your Support Tickets'}
            </h2>
            <span className="rounded-full bg-parchment-100 px-3 py-1 text-xs font-bold text-emerald-950">
              {myTickets.length}
            </span>
          </div>

          {loadingTickets ? (
            <p className="mt-4 text-xs text-stone-500">...</p>
          ) : myTickets.length === 0 ? (
            <p className="mt-3 text-xs text-stone-500">
              {isAr
                ? 'لم ترسل أي تذكرة دعم بعد. إذا احتجت أي مساعدة استخدم النموذج أعلاه.'
                : 'You have not submitted any support tickets yet.'}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {myTickets.map((tk) => {
                const catMeta = getSupportCategoryMeta(tk.category);
                const statusMeta = getSupportStatusMeta(tk.status);
                return (
                  <div
                    key={tk.id}
                    className="rounded-2xl border border-parchment-200 bg-parchment-50/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-stone-500">
                          #{tk.id.slice(-6).toUpperCase()}
                        </span>
                        <span className="text-sm font-extrabold text-emerald-950">
                          {tk.subject}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 border border-parchment-300">
                          {catMeta[locale]}
                        </span>
                      </div>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold"
                        style={{ backgroundColor: statusMeta.bg, color: statusMeta.color }}
                      >
                        {statusMeta[locale]}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-stone-700">{tk.message}</p>

                    {tk.adminReply && (
                      <div className="mt-3 rounded-xl border border-emerald-800/20 bg-emerald-50 p-3 text-xs">
                        <p className="font-extrabold text-emerald-950">
                          {isAr ? 'رد خدمة العملاء:' : 'Customer Service Reply:'}
                        </p>
                        <p className="mt-1 leading-relaxed text-emerald-900">{tk.adminReply}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
