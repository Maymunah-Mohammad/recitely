'use client';

import React, { useMemo, useState } from 'react';
import { Award, Sparkles, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import {
  getTajweedRuleMeta,
  type Locale,
  type StudentTajweedMapDTO,
  type TajweedRuleCode,
} from '@recitly/shared';

interface TajweedErrorMapProps {
  data: StudentTajweedMapDTO | null;
  loading?: boolean;
  locale: Locale;
}

const LINE_COLORS = ['#065F46', '#D97706', '#4338CA'] as const;

export function TajweedErrorMap({ data, loading = false, locale }: TajweedErrorMapProps) {
  const [focusedRule, setFocusedRule] = useState<TajweedRuleCode | 'ALL'>('ALL');
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState<number | null>(null);

  const topThree = data?.topThreeRules ?? [];
  const weekly = data?.weeklyTrend ?? [];

  const maxY = useMemo(() => {
    let m = 3;
    for (const w of weekly) {
      for (const r of topThree) {
        const val = w.countsByRule[r.ruleCode] ?? 0;
        if (val > m) m = val;
      }
    }
    return m;
  }, [weekly, topThree]);

  if (loading) {
    return (
      <div className="mt-6 h-56 animate-pulse rounded-3xl border border-parchment-300 bg-parchment-200/70" />
    );
  }

  if (!data || topThree.length === 0) {
    return (
      <section
        aria-label={locale === 'ar' ? 'خريطة أخطاء التجويد الشخصية' : 'Personal Tajweed Error Map'}
        className="mt-6 rounded-3xl border border-emerald-800/20 bg-white p-6 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
            <Sparkles aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-emerald-950">
              {locale === 'ar' ? 'خريطة أخطاء التجويد الشخصية' : 'Your Personal Tajweed Error Map'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              {locale === 'ar'
                ? 'بعد كل جلسة، يختار معلمك أحكام التجويد التي تحتاج تدريباً في 10 ثوانٍ، ليُبنى لك هنا رسم بياني ذكي لأكثر 3 أحكام تخطئ فيها وتطور مستواك عبر الأسابيع.'
                : 'After each lesson, your teacher tags Tajweed rules in 10 seconds to build your personal chart of top 3 focus rules and weekly progress.'}
            </p>
          </div>
        </div>
      </section>
    );
  }

  // SVG Chart dimensions (responsive viewBox)
  const W = 600;
  const H = 210;
  const padL = 36;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xFor = (idx: number) =>
    weekly.length <= 1 ? padL + innerW / 2 : padL + (idx / (weekly.length - 1)) * innerW;
  const yFor = (val: number) => padT + innerH - (val / maxY) * innerH;

  const yTicks = Array.from({ length: Math.min(5, maxY + 1) }, (_, i) =>
    Math.round((maxY * i) / Math.max(1, Math.min(4, maxY))),
  ).filter((v, idx, arr) => arr.indexOf(v) === idx);

  return (
    <section
      aria-label={locale === 'ar' ? 'خريطة أخطاء التجويد الشخصية' : 'Personal Tajweed Error Map'}
      className="mt-6 rounded-3xl border border-emerald-800/20 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-900">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-gold-600" />
            {locale === 'ar' ? 'تحليل تلقائي من بطاقات المعلمين' : 'Auto-built from Teacher Cards'}
          </span>
          <h2 className="mt-2 text-lg font-bold text-emerald-950">
            {locale === 'ar' ? 'خريطة أخطاء التجويد الشخصية' : 'Personal Tajweed Error Map'}
          </h2>
          <p className="mt-0.5 text-xs text-stone-600">
            {locale === 'ar'
              ? `أكثر 3 أحكام تجويد تكررت في جلساتك (${data.totalSessionsAnalyzed} جلسات) وتطور مستواك فيها عبر الأسابيع.`
              : `Your top 3 Tajweed focus rules across ${data.totalSessionsAnalyzed} lessons and how you improve week by week.`}
          </p>
        </div>

        {/* Rule Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFocusedRule('ALL')}
            className={`min-h-[34px] rounded-full px-3 py-1 text-[11px] font-bold transition ${
              focusedRule === 'ALL'
                ? 'bg-emerald-950 text-white'
                : 'border border-parchment-300 bg-parchment-50 text-stone-700 hover:bg-parchment-100'
            }`}
          >
            {locale === 'ar' ? 'كل الثلاثة' : 'All Top 3'}
          </button>
          {topThree.map((r, idx) => {
            const meta = getTajweedRuleMeta(r.ruleCode);
            const active = focusedRule === r.ruleCode;
            return (
              <button
                key={r.ruleCode}
                type="button"
                onClick={() => setFocusedRule(active ? 'ALL' : r.ruleCode)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'border-emerald-900 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-800/30'
                    : 'border-parchment-300 bg-white text-stone-700 hover:bg-parchment-50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }}
                />
                {meta[locale]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 3 Rules Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {topThree.map((rule, idx) => {
          const meta = getTajweedRuleMeta(rule.ruleCode);
          const color = LINE_COLORS[idx % LINE_COLORS.length];
          const isImproving = rule.trend === 'IMPROVING';
          const isNeedsFocus = rule.trend === 'NEEDS_FOCUS';

          return (
            <button
              key={rule.ruleCode}
              type="button"
              onClick={() =>
                setFocusedRule(focusedRule === rule.ruleCode ? 'ALL' : rule.ruleCode)
              }
              className={`rounded-2xl border p-4 text-start transition ${
                focusedRule === rule.ruleCode
                  ? 'border-emerald-800 bg-emerald-50/40 ring-1 ring-emerald-800/20'
                  : 'border-parchment-300 bg-parchment-50/50 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-950">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: color }}
                  >
                    {idx + 1}
                  </span>
                  {meta[locale]}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-stone-700 border border-parchment-200">
                  {rule.totalCount} {locale === 'ar' ? 'مرة' : 'times'}
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isImproving
                      ? 'bg-emerald-100 text-emerald-900'
                      : isNeedsFocus
                        ? 'bg-amber-100 text-amber-950'
                        : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {isImproving ? (
                    <>
                      <TrendingDown aria-hidden="true" className="h-3 w-3" />
                      {locale === 'ar'
                        ? `تحسّن ${Math.abs(rule.improvementPercent)}%`
                        : `${Math.abs(rule.improvementPercent)}% fewer errors`}
                    </>
                  ) : isNeedsFocus ? (
                    <>
                      <TrendingUp aria-hidden="true" className="h-3 w-3" />
                      {locale === 'ar' ? 'يحتاج تركيزاً' : 'Needs focus'}
                    </>
                  ) : (
                    <>
                      <Minus aria-hidden="true" className="h-3 w-3" />
                      {locale === 'ar' ? 'مستقر' : 'Steady'}
                    </>
                  )}
                </span>

                <span className="text-[11px] text-stone-600">
                  {locale === 'ar'
                    ? `مؤخراً: ${rule.recentCount}`
                    : `Recent: ${rule.recentCount}`}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Weekly Progression SVG Chart */}
      <div className="mt-5 rounded-2xl border border-parchment-200 bg-parchment-50/70 p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 font-bold text-emerald-950">
            <Award aria-hidden="true" className="h-4 w-4 text-emerald-800" />
            {locale === 'ar'
              ? 'تطور عدد الأخطاء عبر الأسابيع (الهدف: انخفاض الخط للأسفل)'
              : 'Weekly Error Trend (Goal: Lower is Better)'}
          </span>
          {hoveredWeekIdx !== null && weekly[hoveredWeekIdx] && (
            <span className="rounded-full bg-white px-3 py-0.5 text-[11px] font-bold text-emerald-950 shadow-xs border border-parchment-200">
              {locale === 'ar'
                ? weekly[hoveredWeekIdx].weekLabelAr
                : weekly[hoveredWeekIdx].weekLabelEn}
              :{' '}
              {topThree
                .map((r) => {
                  const m = getTajweedRuleMeta(r.ruleCode);
                  return `${m[locale]} (${weekly[hoveredWeekIdx].countsByRule[r.ruleCode] ?? 0})`;
                })
                .join(' • ')}
            </span>
          )}
        </div>

        <div className="w-full overflow-x-auto" dir="ltr">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={
              locale === 'ar'
                ? 'رسم بياني يوضح تطور أخطاء التجويد عبر الأسابيع الأربعة الماضية'
                : 'Line chart showing weekly Tajweed error trend over the last 4 weeks'
            }
            className="h-52 w-full min-w-[440px]"
          >
            {/* Horizontal gridlines + Y labels */}
            {yTicks.map((tick) => {
              const y = yFor(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={W - padR}
                    y1={y}
                    y2={y}
                    stroke="#E7E5E4"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#78716C"
                    fontWeight="600"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Lines for each of Top 3 rules */}
            {topThree.map((rule, rIdx) => {
              const dimmed = focusedRule !== 'ALL' && focusedRule !== rule.ruleCode;
              const color = LINE_COLORS[rIdx % LINE_COLORS.length];
              const points = weekly
                .map((w, wIdx) => `${xFor(wIdx)},${yFor(w.countsByRule[rule.ruleCode] ?? 0)}`)
                .join(' ');

              return (
                <g key={rule.ruleCode} opacity={dimmed ? 0.18 : 1}>
                  <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth={dimmed ? 2 : 3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={points}
                  />
                  {weekly.map((w, wIdx) => {
                    const val = w.countsByRule[rule.ruleCode] ?? 0;
                    const cx = xFor(wIdx);
                    const cy = yFor(val);
                    return (
                      <g
                        key={`${rule.ruleCode}-${w.weekKey}`}
                        onMouseEnter={() => setHoveredWeekIdx(wIdx)}
                        onMouseLeave={() => setHoveredWeekIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={hoveredWeekIdx === wIdx ? 6.5 : 5}
                          fill="#FFFFFF"
                          stroke={color}
                          strokeWidth="3"
                        />
                        {!dimmed && (
                          <text
                            x={cx}
                            y={cy - 10}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="700"
                            fill={color}
                          >
                            {val}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* X-axis week labels */}
            {weekly.map((w, wIdx) => (
              <text
                key={w.weekKey}
                x={xFor(wIdx)}
                y={H - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#44403C"
              >
                {locale === 'ar' ? w.weekLabelAr : w.weekLabelEn}
              </text>
            ))}
          </svg>
        </div>

        {/* Accessible screen-reader table mirror */}
        <table className="sr-only">
          <caption>
            {locale === 'ar'
              ? 'جدول تطور أخطاء التجويد عبر الأسابيع'
              : 'Weekly Tajweed errors table'}
          </caption>
          <thead>
            <tr>
              <th>{locale === 'ar' ? 'الأسبوع' : 'Week'}</th>
              {topThree.map((r) => (
                <th key={r.ruleCode}>{getTajweedRuleMeta(r.ruleCode)[locale]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weekly.map((w) => (
              <tr key={w.weekKey}>
                <td>{locale === 'ar' ? w.weekLabelAr : w.weekLabelEn}</td>
                {topThree.map((r) => (
                  <td key={r.ruleCode}>{w.countsByRule[r.ruleCode] ?? 0}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
