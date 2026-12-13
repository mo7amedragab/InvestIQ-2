import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowLeft, ArrowRight, RotateCcw, Sparkles, X } from 'lucide-react';
import { useExplainContext } from '../context/ExplainContext';
import type { Language, PageId } from '../types';
import { EASE_EXPO, MotionButton, SPRING_SILK } from './MotionPrimitives';
import { aiFetch } from '../lib/aiFetch';

interface ExplainResponse {
  title?: string;
  what?: string;
  numbers?: { label: string; value: string; meaning: string }[];
  next?: string;
  servedBy?: string;
}

const CACHE_PREFIX = 'zerronm_explain_v1';

function hashOf(value: string): string {
  let hash = 5381;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

/**
 * "اشرح لي" — explains the current screen in plain language, using only the values
 * already on it. It never changes anything and never produces a figure of its own.
 */
export const ExplainButton: React.FC<{ lang: Language; page: PageId; userName?: string }> = ({
  lang,
  page,
  userName,
}) => {
  const { get } = useExplainContext();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ExplainResponse | null>(null);

  const snapshot = get(page);
  const snapshotJson = JSON.stringify(snapshot);
  const cacheKey = `${CACHE_PREFIX}:${page}:${lang}:${hashOf(snapshotJson)}`;

  const load = useCallback(
    async (force = false) => {
      if (!force) {
        try {
          const cached = window.sessionStorage.getItem(cacheKey);
          if (cached) {
            setData(JSON.parse(cached) as ExplainResponse);
            setError(null);
            return;
          }
        } catch {
          // sessionStorage unavailable: just call the API
        }
      }

      setLoading(true);
      setError(null);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 40000);
      try {
        const res = await aiFetch('/api/ai/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ page, lang, snapshot, userName: userName ?? '' }),
        });
        clearTimeout(timer);
        const body = (await res.json()) as ExplainResponse & { message?: string };
        if (!res.ok) {
          const message =
            res.status === 401
              ? lang === 'ar'
                ? 'سجّل الدخول الأول علشان تقدر تستخدم «اشرح لي».'
                : 'Please sign in to use Explain this.'
              : res.status === 403
                ? lang === 'ar'
                  ? 'فعّل بريدك الإلكتروني علشان تستخدم «اشرح لي».'
                  : 'Verify your email to use Explain this.'
                : res.status === 429
                  ? lang === 'ar'
                    ? body.error === 'AI_DAILY_QUOTA_EXCEEDED'
                      ? `استهلكت رصيدك اليومي (${body.quota?.limit ?? ''} رسالة). هيتجدد الساعة 12 منتصف الليل بتوقيت مصر.`
                      : 'وصلت لحد الاستخدام المسموح. جرّب تاني لاحقًا.'
                    : body.error === 'AI_DAILY_QUOTA_EXCEEDED'
                      ? `You used your daily allowance (${body.quota?.limit ?? ''} messages). It resets at Egypt midnight.`
                      : 'The usage limit has been reached. Please try again later.'
                  : res.status === 503
                    ? lang === 'ar'
                      ? body.error === 'AI_QUOTA_SERVICE_UNAVAILABLE'
                        ? 'حماية الاستخدام مش جاهزة حاليًا؛ طلبك ما اتبعتش للذكاء الاصطناعي. حاول لاحقًا.'
                        : 'خدمة الشرح مش متاحة حاليًا. حاول بعد شوية.'
                      : body.error === 'AI_QUOTA_SERVICE_UNAVAILABLE'
                        ? 'Usage protection is not configured; your request was not sent to AI. Please try later.'
                        : 'The explanation service is temporarily unavailable.'
                    : typeof body.message === 'string'
                      ? body.message
                      : lang === 'ar'
                        ? 'مش قادر أجهّز الشرح دلوقتي. جرّب تاني.'
                        : 'Could not prepare the explanation. Try again.';
          setError(message);
          return;
        }
        setData(body);
        try {
          window.sessionStorage.setItem(cacheKey, JSON.stringify(body));
        } catch {
          // ignore storage limits
        }
      } catch (requestError) {
        const authRequired = requestError instanceof Error && requestError.message === 'AUTH_REQUIRED';
        setError(
          authRequired
            ? lang === 'ar'
              ? 'سجّل الدخول الأول علشان تقدر تستخدم «اشرح لي».'
              : 'Please sign in to use Explain this.'
            : lang === 'ar'
              ? 'الشرح اتأخر أو الاتصال بالسيرفر فشل. جرّب تاني.'
              : 'The explanation timed out or the server connection failed. Try again.'
        );
      } finally {
        clearTimeout(timer);
        setLoading(false);
      }
    },
    [cacheKey, lang, page, snapshot, userName]
  );

  const handleOpen = () => {
    setOpen(true);
    if (!data && !loading) void load();
  };

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <>
      <MotionButton
        type="button"
        onClick={handleOpen}
        aria-label={lang === 'ar' ? 'اشرح لي الصفحة دي' : 'Explain this page'}
        className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{lang === 'ar' ? 'اشرح لي' : 'Explain this'}</span>
      </MotionButton>

      {createPortal(
        <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[70] bg-[#07111F]/40 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.26, ease: EASE_EXPO }}
              className="fixed z-[71] inset-x-0 bottom-0 sm:inset-x-auto sm:end-0 w-full sm:w-[440px] overflow-y-auto bg-white border-slate-200 rounded-t-2xl sm:rounded-none shadow-2xl"
              style={{ height: '100vh', maxHeight: '100vh' }}
              role="dialog"
              aria-modal="true"
            >
              <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-100 px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <h2 className="text-sm font-bold text-[#0B192C] truncate">
                    {lang === 'ar' ? 'اشرح لي' : 'Explain this'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                  className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-[#0B192C] hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {loading && (
                  <div className="space-y-2.5" aria-live="polite">
                    <div className="h-3 w-2/3 rounded bg-slate-100 animate-pulse" />
                    <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
                    <div className="h-3 w-5/6 rounded bg-slate-100 animate-pulse" />
                    <p className="text-[11px] text-slate-500 pt-1">
                      {lang === 'ar' ? 'بجهّز الشرح…' : 'Preparing the explanation…'}
                    </p>
                  </div>
                )}

                {!loading && error && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5">
                    <div className="flex items-start gap-2 text-amber-900">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="text-xs leading-relaxed">{error}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void load(true)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'جرّب تاني' : 'Try again'}</span>
                    </button>
                  </div>
                )}

                {!loading && !error && data && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={SPRING_SILK}
                    className="space-y-4"
                  >
                    {data.title && (
                      <h3 className="text-base font-bold text-[#0B192C] leading-snug">{data.title}</h3>
                    )}
                    {data.what && (
                      <p className="text-sm text-slate-700 leading-relaxed">{data.what}</p>
                    )}

                    {data.numbers && data.numbers.length > 0 && (
                      <div className="space-y-2">
                        {data.numbers.map((item, index) => (
                          <div
                            key={`${item.label}-${index}`}
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1"
                          >
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="text-[11px] font-semibold text-slate-600">
                                {item.label}
                              </span>
                              <span className="text-xs font-bold font-mono-num text-[#0B192C] shrink-0">
                                {item.value}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 leading-relaxed">
                              {item.meaning}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {data.next && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                        <p className="text-[11px] font-semibold text-emerald-800 mb-1">
                          {lang === 'ar' ? 'الخطوة اللي بعدها' : 'What to do next'}
                        </p>
                        <p className="text-xs text-emerald-900 leading-relaxed">{data.next}</p>
                      </div>
                    )}

                    <p className="text-[10px] text-slate-400 leading-relaxed border-t border-slate-100 pt-3">
                      {lang === 'ar'
                        ? 'الشرح ده بيوصف الأرقام اللي على الشاشة زي ما هي، ومش بيحسب ولا بيغيّر أي رقم فيها.'
                        : 'This explanation only describes the numbers already on screen. It does not calculate or change any of them.'}
                    </p>

                    <button
                      type="button"
                      onClick={() => void load(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0B192C] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{lang === 'ar' ? 'اشرحها بطريقة تانية' : 'Explain it again'}</span>
                      <ArrowIcon className="w-3 h-3" />
                    </button>
                  </motion.div>
                )}
              </div>
            </motion.aside>
          </>
        )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};
