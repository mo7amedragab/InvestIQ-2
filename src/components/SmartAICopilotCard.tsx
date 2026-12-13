import React, { useState } from 'react';
import {
  AlertTriangle,
  BotMessageSquare,
  CheckCircle2,
  ExternalLink,
  Globe2,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import type { Language, WebSourceLink } from '../types';
import { aiFetch } from '../lib/aiFetch';

const SESSION_LOOKUP_CACHE = new Map<string, OfficialLookupResult>();

export interface CopilotInsightResult {
  headline: string;
  analysis: string;
  verifiedObservations: string[];
  warnings: string[];
  nextSteps: string[];
  webSources: WebSourceLink[];
}

export interface OfficialLookupResult {
  headline: string;
  summary: string;
  officialRatePct: number | null;
  taxRatePct: number | null;
  effectiveDateNote: string;
  verifiedBullets: string[];
  dataUnavailableReason: string;
  webSources: WebSourceLink[];
}

interface SmartAICopilotCardProps {
  lang: Language;
  moduleContext: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  userInputsSummary: string;
  quickPrompts?: { ar: string; en: string; verifyWithSearch?: boolean }[];
  defaultSearchVerify?: boolean;
  compact?: boolean;
  onOfficialLookupApplied?: (res: OfficialLookupResult) => void;
  officialLookupTopics?: { labelAr: string; labelEn: string; topic: string }[];
}

export const SmartAICopilotCard: React.FC<SmartAICopilotCardProps> = ({
  lang,
  moduleContext,
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  userInputsSummary,
  quickPrompts = [],
  defaultSearchVerify = true,
  compact = false,
  onOfficialLookupApplied,
  officialLookupTopics = [],
}) => {
  const { investorTier } = useInvestorProfile();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedAction, setLastFailedAction] = useState<
    | { kind: 'copilot'; question?: string; verifySearch: boolean }
    | { kind: 'lookup'; topic: string }
    | null
  >(null);
  const [insight, setInsight] = useState<CopilotInsightResult | null>(null);
  const [lookupResult, setLookupResult] = useState<OfficialLookupResult | null>(null);

  const runCopilot = async (customQuestion?: string, verifySearch = defaultSearchVerify) => {
    if (loading) return;
    setErrorMsg(null);
    setLastFailedAction(null);
    setLoading(true);
    try {
      const resp = await aiFetch('/api/ai/copilot-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          investorTier,
          moduleContext,
          userInputsSummary,
          focusQuestion: (customQuestion ?? question).trim(),
          verifyWithSearch: verifySearch,
        }),
      });
      const data = (await resp.json()) as CopilotInsightResult & { message?: string };
      if (!resp.ok) {
        setLastFailedAction({ kind: 'copilot', question: customQuestion, verifySearch });
        setErrorMsg(
          data.message ||
            (lang === 'ar'
              ? 'تعذر تشغيل التحليل الذكي حاليًا.'
              : 'Unable to run AI analysis right now.')
        );
        return;
      }
      setInsight(data);
    } catch {
      setLastFailedAction({ kind: 'copilot', question: customQuestion, verifySearch });
      setErrorMsg(
        lang === 'ar'
          ? 'حدث خطأ في الاتصال بخدمة التحليل الذكي.'
          : 'Network error contacting AI analyst.'
      );
    } finally {
      setLoading(false);
    }
  };

  const runOfficialLookup = async (topic: string, forceRefresh = false) => {
    if (lookupLoading) return;
    setErrorMsg(null);
    setLastFailedAction(null);
    const cacheKey = `${lang}:${topic}`;
    if (!forceRefresh) {
      const cached = SESSION_LOOKUP_CACHE.get(cacheKey);
      if (cached) {
        setLookupResult(cached);
        onOfficialLookupApplied?.(cached);
        return;
      }
    }
    setLookupLoading(topic);
    try {
      const resp = await aiFetch('/api/ai/official-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, topic, forceRefresh }),
      });
      const data = (await resp.json()) as OfficialLookupResult & { message?: string };
      if (!resp.ok) {
        setLastFailedAction({ kind: 'lookup', topic });
        setErrorMsg(
          data.message ||
            (lang === 'ar'
              ? 'تعذر جلب البيانات الرسمية حاليًا.'
              : 'Unable to retrieve official benchmark right now.')
        );
        return;
      }
      SESSION_LOOKUP_CACHE.set(cacheKey, data);
      setLookupResult(data);
      onOfficialLookupApplied?.(data);
    } catch {
      setLastFailedAction({ kind: 'lookup', topic });
      setErrorMsg(
        lang === 'ar'
          ? 'تعذر الاتصال بخدمة التحقق الرسمي.'
          : 'Network error during official lookup.'
      );
    } finally {
      setLookupLoading(null);
    }
  };

  return (
    <section className="no-print bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      <div className="bg-[#0B192C] text-white px-4 sm:px-5 py-3.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 inline-flex items-center justify-center shrink-0">
            <BotMessageSquare className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-amber-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>{lang === 'ar' ? 'المحلل الذكي الموثق بالمصادر' : 'Source-Grounded AI Analyst'}</span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              {lang === 'ar' ? titleAr : titleEn}
            </h3>
            {!compact && (
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                {lang === 'ar' ? subtitleAr : subtitleEn}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void runCopilot()}
          className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Globe2 className="w-3.5 h-3.5" />
          )}
          <span>
            {loading
              ? lang === 'ar'
                ? 'جاري التحقق والتحليل...'
                : 'Verifying & Analyzing...'
              : lang === 'ar'
                ? 'تحليل ومصادقة ذكية فورية'
                : 'Run Grounded AI Check'}
          </span>
        </button>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Optional Official Live Benchmark Buttons */}
        {officialLookupTopics.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-slate-600">
              {lang === 'ar'
                ? 'استعلام حي ومباشر من المصادر الرسمية (بدون أرقام محفوظة):'
                : 'Live Official Portal Lookup (Zero Saved Assumptions):'}
            </p>
            <div className="flex flex-wrap gap-2">
              {officialLookupTopics.map((item) => {
                const busy = lookupLoading === item.topic;
                return (
                  <button
                    key={item.topic}
                    type="button"
                    disabled={Boolean(lookupLoading)}
                    onClick={() => void runOfficialLookup(item.topic)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Globe2 className="w-3.5 h-3.5 text-emerald-700" />
                    )}
                    <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Context Questions + Custom Ask */}
        {quickPrompts.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => {
                  const text = lang === 'ar' ? qp.ar : qp.en;
                  setQuestion(text);
                  void runCopilot(text, qp.verifyWithSearch ?? defaultSearchVerify);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-[#0B192C] hover:text-white border border-slate-200 text-xs font-medium text-slate-700 transition-colors text-start cursor-pointer disabled:opacity-50"
              >
                {lang === 'ar' ? qp.ar : qp.en}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!question.trim()) return;
            void runCopilot(question);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            disabled={loading}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              lang === 'ar'
                ? 'اسأل المحلل الذكي عن هذه الخطوة أو اطلب التحقق من قاعدة أو عائد رسمي...'
                : 'Ask the AI analyst about this step or verify an official rule/rate...'
            }
            className="flex-1 min-h-[42px] px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center px-3.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
            aria-label={lang === 'ar' ? 'إرسال' : 'Ask'}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {errorMsg && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 flex-1 min-w-[200px]">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
            {lastFailedAction && (
              <button
                type="button"
                disabled={loading || Boolean(lookupLoading)}
                onClick={() => {
                  if (lastFailedAction.kind === 'lookup') {
                    void runOfficialLookup(lastFailedAction.topic, true);
                  } else {
                    void runCopilot(lastFailedAction.question, lastFailedAction.verifySearch);
                  }
                }}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0B192C] hover:bg-slate-800 text-white text-[11px] font-semibold shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3 h-3 text-amber-300" />
                <span>{lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}</span>
              </button>
            )}
          </div>
        )}

        {/* Official Live Lookup Display */}
        {lookupResult && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-[#0B192C] text-sm">{lookupResult.headline}</p>
              {lookupResult.effectiveDateNote && (
                <span className="font-mono-num text-[11px] text-emerald-800 font-semibold">
                  {lookupResult.effectiveDateNote}
                </span>
              )}
            </div>
            <p className="text-slate-700 leading-relaxed">{lookupResult.summary}</p>
            {(lookupResult.officialRatePct !== null || lookupResult.taxRatePct !== null) && (
              <div className="flex flex-wrap gap-3 font-mono-num text-xs font-bold text-[#0B192C]">
                {lookupResult.officialRatePct !== null && (
                  <span>
                    {lang === 'ar' ? 'المعدل الرسمي المنشور:' : 'Verified Rate:'}{' '}
                    <span className="text-emerald-700">{lookupResult.officialRatePct}%</span>
                  </span>
                )}
                {lookupResult.taxRatePct !== null && (
                  <span>
                    {lang === 'ar' ? 'معدل الضريبة القانوني:' : 'Statutory Tax:'}{' '}
                    <span className="text-amber-700">{lookupResult.taxRatePct}%</span>
                  </span>
                )}
              </div>
            )}
            {lookupResult.verifiedBullets.length > 0 && (
              <ul className="space-y-1 text-slate-700">
                {lookupResult.verifiedBullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
            {lookupResult.dataUnavailableReason && (
              <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2">
                {lookupResult.dataUnavailableReason}
              </p>
            )}
            {lookupResult.webSources.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {lookupResult.webSources.map((ws, idx) => (
                  <a
                    key={idx}
                    href={ws.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 hover:underline text-[11px] font-medium"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate max-w-[240px]">{ws.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Grounded AI Insight Output */}
        {insight && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 space-y-3 text-xs">
            <h4 className="text-sm font-bold text-[#0B192C]">{insight.headline}</h4>
            <p className="text-slate-700 leading-relaxed whitespace-pre-line">{insight.analysis}</p>

            {insight.verifiedObservations.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-bold text-emerald-800">
                  {lang === 'ar' ? 'نقاط موثقة بالمصادر:' : 'Source-Verified Observations:'}
                </p>
                <ul className="space-y-1 text-slate-700">
                  {insight.verifiedObservations.map((obs, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{obs}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {insight.warnings.length > 0 && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 space-y-1 text-amber-950">
                <p className="font-bold text-amber-900">
                  {lang === 'ar' ? 'تنبيهات قانونية ومخاطر:' : 'Regulatory & Risk Warnings:'}
                </p>
                <ul className="space-y-1">
                  {insight.warnings.map((w, idx) => (
                    <li key={idx}>• {w}</li>
                  ))}
                </ul>
              </div>
            )}

            {insight.nextSteps.length > 0 && (
              <div className="space-y-1">
                <p className="font-bold text-[#0B192C]">
                  {lang === 'ar' ? 'الخطوات العملية التالية:' : 'Actionable Next Steps:'}
                </p>
                <ul className="space-y-1 text-slate-700">
                  {insight.nextSteps.map((step, idx) => (
                    <li key={idx}>
                      {idx + 1}. {step}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {insight.webSources.length > 0 && (
              <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-1.5">
                {insight.webSources.map((ws, idx) => (
                  <a
                    key={idx}
                    href={ws.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-emerald-700 hover:underline text-[11px] font-medium"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate max-w-[240px]">{ws.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
