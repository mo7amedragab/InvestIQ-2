import React, { useState } from 'react';
import { BotMessageSquare, ExternalLink, ShieldCheck, XCircle } from 'lucide-react';
import { Language } from '../types';
import { COPILOT_ENTRIES, CopilotEntry, retrieveCopilotEntries } from '../data/copilotEntries';
import { MicroValuePart } from '../data/microChannels';

interface SmartAICopilotCardProps {
  lang: Language;
  className?: string;
}

/**
 * Answers only from the fact store.
 *
 * The card has no model call. A question is matched against the entries that
 * already exist in the sourced data modules, and the answer is those entries
 * quoted as they are, each with the source it came from and the date it belongs
 * to. When nothing matches, it refuses and says what it does cover, instead of
 * composing an answer. That is stricter than prompting a model to stay inside
 * the fact store, and it cannot drift as the data changes.
 */
export const SmartAICopilotCard: React.FC<SmartAICopilotCardProps> = ({ lang, className = '' }) => {
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const [question, setQuestion] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const [results, setResults] = useState<CopilotEntry[]>([]);

  const suggestions = t('شهادات الادخار، الذهب، البورصة، صناديق الاستثمار، تمويل المشروعات', 'Savings certificates, gold, EGX, mutual funds, MSMEDA');

  const ask = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setAsked(trimmed);
    setResults(retrieveCopilotEntries(trimmed));
  };

  const coveredTopics = Array.from(
    new Set(COPILOT_ENTRIES.map((entry) => entry.label[lang].split('—')[0].trim()))
  ).slice(0, 6);

  return (
    <section className={`bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-3.5 ${className}`}>
      <div className="flex items-start gap-2">
        <BotMessageSquare className="w-5 h-5 text-success shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-ink">{t('مساعد الأرقام', 'Numbers assistant')}</h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            {t(
              'يجيب فقط من سجل الأرقام المنشورة: يعرض الرقم كما هو، ومعه مصدره وتاريخه. وإذا لم يجد الرقم في السجل يقول ذلك ولا يخمّن.',
              'It answers only from the published fact store: it shows the figure as it is, with its source and its date. When the figure is not in the store it says so and does not guess.'
            )}
          </p>
        </div>
      </div>

      <form
        className="flex flex-col sm:flex-row gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          ask(question);
        }}
      >
        <input
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={t('اسأل عن رقم منشور… مثال: الحد الأدنى لشهادة القمة', 'Ask about a published figure… e.g. the Al Qimma minimum')}
          className="flex-1 min-h-[44px] rounded-xl border border-line bg-surface-2 px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-2 focus:outline-offset-1 focus:outline-success"
        />
        <button
          type="submit"
          className="min-h-[44px] px-5 rounded-xl bg-brand text-white text-sm font-bold cursor-pointer hover:bg-brand/90"
        >
          {t('اسأل', 'Ask')}
        </button>
      </form>

      <p className="text-[11px] text-ink-subtle">{t('يغطي: ', 'Covers: ')}{suggestions}</p>

      {asked && results.length === 0 && (
        <div className="rounded-xl border border-warn-line bg-warn-soft/70 p-3.5 space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-warn-ink">
            <XCircle className="w-4 h-4" />
            {t('لا يوجد رقم منشور في السجل يجيب على هذا السؤال.', 'No published figure in the store answers this question.')}
          </p>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            {t('الموضوعات التي يوجد لها أرقام: ', 'Topics that do have figures: ')}
            {coveredTopics.join(' · ')}
          </p>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((entry) => (
            <div key={entry.id} className="rounded-xl border border-line bg-surface-2 p-3.5 space-y-1.5">
              <p className="text-xs font-bold text-ink">{entry.label[lang]}</p>
              <p className="text-sm text-ink leading-relaxed flex flex-wrap items-baseline gap-x-2 gap-y-1">
                {entry.value[lang].map((part: MicroValuePart, index: number) => (
                  <span key={index} className="inline-flex flex-wrap items-baseline gap-x-1">
                    <span dir="ltr" className="font-mono-num tabular-nums">{part.number}</span>
                    <span>{part.unit}</span>
                    {part.label && <span className="text-ink-subtle">({part.label})</span>}
                  </span>
                ))}
              </p>
              <p className="text-[11px] text-ink-subtle flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-success" />
                  {t('المصدر: ', 'Source: ')}
                  {entry.sourceId}
                </span>
                {entry.asOf && <span>{t('تاريخ الرقم: ', 'Figure date: ')}{entry.asOf}</span>}
                {entry.url && (
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-success-ink underline decoration-dotted inline-flex items-center gap-1"
                  >
                    {t('المستند', 'Document')}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </p>
              {entry.quote && (
                <details className="text-[11px] text-ink-muted">
                  <summary className="cursor-pointer text-ink-subtle">{t('الاقتباس', 'Quote')}</summary>
                  <blockquote
                    dir="auto"
                    className="mt-1.5 border-s-2 border-line ps-2 py-1 font-mono text-[10px] whitespace-pre-wrap"
                  >
                    {entry.quote}
                  </blockquote>
                </details>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
