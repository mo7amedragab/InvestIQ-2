import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Language } from '../types';
import { aiFetch } from '../lib/aiFetch';

export interface AiProjectionScenario {
  label: string;
  annualRatePct: number | null;
  projectedValue: number;
  note: string;
}

export interface AiProjection {
  currency?: string;
  horizonMonths?: number | null;
  basis?: string;
  scenarios: AiProjectionScenario[];
  assumptions: string[];
  disclaimer?: string;
}

interface AiInPlatformPanelProps {
  lang: Language;
  /** projection = forward numbers from the figures on this screen; report = a written draft from them. */
  mode: 'projection' | 'report';
  currentPage: string;
  figures: Record<string, unknown>;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  actionAr: string;
  actionEn: string;
  requestAr: string;
  requestEn: string;
  investorProfileSummary?: string;
}

interface ChatResponseBody {
  answer?: string;
  headline?: string;
  summary?: string;
  projection?: AiProjection;
  message?: string;
}

function formatNumber(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

/**
 * In-platform AI affordance. It sits inside an existing screen, sends the figures
 * already shown on that screen to /api/ai/chat, and renders what comes back.
 * Projections are always labelled as projections: the model never presents them
 * as published or sourced figures.
 */
export const AiInPlatformPanel: React.FC<AiInPlatformPanelProps> = ({
  lang,
  mode,
  currentPage,
  figures,
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  actionAr,
  actionEn,
  requestAr,
  requestEn,
  investorProfileSummary,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string>('');
  const [projection, setProjection] = useState<AiProjection | null>(null);
  const [copied, setCopied] = useState(false);

  const figuresJson = useMemo(() => JSON.stringify(figures), [figures]);
  const userName = (user?.displayName || user?.email?.split('@')[0] || '').trim().split(' ')[0] || '';

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    setCopied(false);
    // The figures go in the dedicated field and are repeated in the message text,
    // so the model still sees them if a deployment ignores the extra field.
    const question = `${lang === 'ar' ? requestAr : requestEn}\n\n${lang === 'ar' ? 'الأرقام اللي على الشاشة' : 'Figures on screen'}: ${figuresJson}`;
    try {
      const response = await aiFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: question,
          lang,
          currentPage,
          task: mode,
          figures: figuresJson,
          userName,
          investorProfileSummary: investorProfileSummary ?? '',
        }),
      });
      const data = (await response.json()) as ChatResponseBody;
      if (!response.ok) {
        setError(
          data.message ||
            (lang === 'ar'
              ? 'تعذر الاتصال بخدمة الذكاء الاصطناعي دلوقتي. جرّب تاني.'
              : 'Could not reach the AI service. Try again.')
        );
        return;
      }
      setAnswer(
        [data.headline, data.summary, data.answer].filter(Boolean).join('\n\n').trim()
      );
      setProjection(data.projection ?? null);
    } catch {
      setError(
        lang === 'ar'
          ? 'الشبكة قطعت أو الطلب اتأخر. جرّب تاني.'
          : 'The request timed out or the connection dropped. Try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, figuresJson, investorProfileSummary, lang, mode, requestAr, requestEn, userName]);

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const hasResult = Boolean(answer) || Boolean(projection?.scenarios?.length);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 no-print">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-start gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
            {mode === 'projection' ? <TrendingUp className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? titleAr : titleEn}
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed">
              {lang === 'ar' ? subtitleAr : subtitleEn}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void run()}
          disabled={loading}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B192C] hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : hasResult ? (
            <RefreshCw className="w-3.5 h-3.5" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
          )}
          <span>
            {loading
              ? lang === 'ar'
                ? 'جاري الحساب...'
                : 'Working...'
              : lang === 'ar'
                ? actionAr
                : actionEn}
          </span>
        </button>
      </div>

      {mode === 'projection' && (
        <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
          <span>
            {lang === 'ar'
              ? 'كل رقم تحت ده توقع/تقدير محسوب من مدخلاتك على الشاشة — مش رقم منشور ولا وعد بعائد، ومش منسوب لأي مصدر.'
              : 'Every number below is a projection/estimate derived from the inputs on this screen - not a published figure, not a guaranteed return, and not attributed to any source.'}
          </span>
        </p>
      )}

      {mode === 'report' && hasResult && (
        <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
          <span>
            {lang === 'ar'
              ? 'دي مسودة صياغة بالذكاء الاصطناعي من الأرقام اللي على الشاشة. راجعها قبل ما تستخدمها، وأي رقم مش موجود على الشاشة مش هتلاقيه فيها.'
              : 'This is an AI-written draft built from the figures on this screen. Review it before use; it only contains figures that are already on the screen.'}
          </span>
        </p>
      )}

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {projection && projection.scenarios.length > 0 && (
        <div className="space-y-3">
          {projection.basis && (
            <p className="text-xs text-slate-600 leading-relaxed">{projection.basis}</p>
          )}
          <div className="grid sm:grid-cols-3 gap-2.5">
            {projection.scenarios.map((scenario, index) => (
              <div
                key={`${scenario.label}-${index}`}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1"
              >
                <p className="text-[11px] font-bold text-emerald-700">{scenario.label}</p>
                <p className="text-base font-bold font-mono-num text-[#0B192C]">
                  {projection.currency ? `${projection.currency} ` : ''}
                  {formatNumber(scenario.projectedValue)}
                </p>
                <p className="text-[11px] text-slate-500 font-mono-num">
                  {lang === 'ar' ? 'معدل افتراضي: ' : 'Assumed rate: '}
                  {scenario.annualRatePct !== null && scenario.annualRatePct !== undefined
                    ? `${scenario.annualRatePct}%`
                    : '—'}
                  {projection.horizonMonths
                    ? ` · ${projection.horizonMonths} ${lang === 'ar' ? 'شهر' : 'months'}`
                    : ''}
                </p>
                {scenario.note && (
                  <p className="text-[11px] text-slate-600 leading-relaxed">{scenario.note}</p>
                )}
                <p className="text-[10px] font-bold text-amber-700">
                  {lang === 'ar' ? 'توقع / تقدير' : 'Projection / estimate'}
                </p>
              </div>
            ))}
          </div>
          {projection.assumptions.length > 0 && (
            <ul className="text-xs text-slate-600 space-y-1 list-disc ps-5">
              {projection.assumptions.map((item, index) => (
                <li key={`assumption-${index}`}>{item}</li>
              ))}
            </ul>
          )}
          {projection.disclaimer && (
            <p className="text-[11px] text-slate-500 leading-relaxed">{projection.disclaimer}</p>
          )}
        </div>
      )}

      {answer && (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {answer}
          </p>
          {mode === 'report' && (
            <button
              type="button"
              onClick={() => void copyDraft()}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>
                {copied
                  ? lang === 'ar'
                    ? 'تم النسخ'
                    : 'Copied'
                  : lang === 'ar'
                    ? 'انسخ المسودة'
                    : 'Copy draft'}
              </span>
            </button>
          )}
        </div>
      )}

      {!hasResult && !error && !loading && (
        <p className="text-[11px] text-slate-500 leading-relaxed">
          {lang === 'ar'
            ? 'اضغط الزر فوق، والأرقام اللي على الشاشة دي هتتبعت للموديل عشان يبني عليها.'
            : 'Press the button above; the figures on this screen are sent to the model as the basis.'}
        </p>
      )}
    </section>
  );
};
