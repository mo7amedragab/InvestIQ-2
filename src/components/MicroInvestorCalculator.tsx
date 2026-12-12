import React, { useMemo } from 'react';
import { Calculator, ExternalLink, Info } from 'lucide-react';
import { Language } from '../types';
import { evaluateMicroInvestorOptions, MicroChannelEvaluation } from '../engine/microChannels';
import {
  microFigureLabel,
  microMinimumPart,
  microFigureParts,
  microStatusLabel,
  MicroValuePart,
  missingFieldLabel,
} from '../data/microChannels';

export type MicroCurrency = 'EGP' | 'AED' | 'USD';

interface MicroInvestorCalculatorProps {
  lang: Language;
  budgetAmount: number | null;
  currency: MicroCurrency;
  onBudgetChange: (value: number | null) => void;
  onCurrencyChange: (value: MicroCurrency) => void;
  /** Short version for report panels and dashboards. */
  compact?: boolean;
}

const Value: React.FC<{ part: MicroValuePart }> = ({ part }) => (
  <span className="inline-flex flex-wrap items-baseline gap-x-1">
    <span dir="ltr" className="font-mono-num tabular-nums">{part.number}</span>
    <span>{part.unit}</span>
    {part.label && <span className="text-ink-subtle">({part.label})</span>}
  </span>
);

const CURRENCY_LABEL: Record<MicroCurrency, { ar: string; en: string }> = {
  EGP: { ar: 'جنيه مصري', en: 'EGP' },
  AED: { ar: 'درهم إماراتي', en: 'AED' },
  USD: { ar: 'دولار أمريكي', en: 'USD' },
};

/**
 * The micro-investor entry point: the visitor enters a small budget and sees
 * which published products that budget reaches.
 *
 * Every number on this panel comes from the micro fact store, with the document
 * and page it was read from. The calculator compares the budget with published
 * minimums; it does not convert currencies, does not annualise a period figure,
 * does not rank by an unpublished weight and never fills a missing field. Where
 * a channel publishes no minimum in the visitor's currency, the panel says so
 * and leaves the channel unranked.
 */
const MicroInvestorCalculator: React.FC<MicroInvestorCalculatorProps> = ({
  lang,
  budgetAmount,
  currency,
  onBudgetChange,
  onCurrencyChange,
  compact = false,
}) => {
  const hasBudget = typeof budgetAmount === 'number' && budgetAmount > 0;

  const evaluations = useMemo(
    () =>
      hasBudget
        ? evaluateMicroInvestorOptions({ budgetAmount: budgetAmount as number, currency })
        : [],
    [budgetAmount, currency, hasBudget]
  );

  const covered = evaluations.filter((item) => item.eligibleForBudget === true);
  const below = evaluations.filter((item) => item.eligibleForBudget === false);
  const unpublished = evaluations.filter((item) => item.eligibleForBudget === null);

  const order: MicroChannelEvaluation[] = [...covered, ...below, ...unpublished];

  const statusChip = (item: MicroChannelEvaluation) => {
    if (item.eligibleForBudget === true) {
      return {
        text: lang === 'ar' ? 'ميزانيتك تغطي الحد الأدنى المنشور' : 'Your budget covers the published minimum',
        cls: 'bg-success-soft text-success',
      };
    }
    if (item.eligibleForBudget === false) {
      return {
        text: lang === 'ar' ? 'أقل من الحد الأدنى المنشور' : 'Below the published minimum',
        cls: 'bg-warn-soft text-warn-ink',
      };
    }
    return {
      text: lang === 'ar' ? 'لا ينشر رقمًا للمقارنة' : 'No published figure to compare',
      cls: 'bg-surface-3 text-ink-muted',
    };
  };

  return (
    <section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-success-soft text-success inline-flex items-center justify-center shrink-0">
          <Calculator className="w-4.5 h-4.5" />
        </span>
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-ink">
            {lang === 'ar' ? 'حاسبة المستثمر الصغير' : 'Small Investor Calculator'}
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            {lang === 'ar'
              ? 'أدخل ميزانيتك، ونعرض الحدود الدنيا والعوائد كما نشرتها الجهات المصدرة نفسها. لا نضيف رقمًا غير منشور ولا نحول بين العملات.'
              : 'Enter your budget and see the minimums and returns as the issuers themselves published them. No unpublished figure is added and no currency is converted.'}
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,180px)] gap-3">
        <label className="space-y-1">
          <span className="block text-xs font-semibold text-ink-muted">
            {lang === 'ar' ? 'ميزانيتك' : 'Your budget'}
          </span>
          <input
            type="number"
            min={0}
            step={1000}
            inputMode="decimal"
            value={budgetAmount ?? ''}
            onChange={(event) => {
              const raw = event.target.value;
              onBudgetChange(raw === '' ? null : Number(raw));
            }}
            placeholder={lang === 'ar' ? 'مثال: 25000' : 'e.g. 25000'}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-line rounded-xl bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand font-mono-num"
            dir="ltr"
          />
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-semibold text-ink-muted">
            {lang === 'ar' ? 'العملة' : 'Currency'}
          </span>
          <select
            value={currency}
            onChange={(event) => onCurrencyChange(event.target.value as MicroCurrency)}
            className="w-full min-h-[44px] px-3 py-2 text-sm border border-line rounded-xl bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
          >
            {(Object.keys(CURRENCY_LABEL) as MicroCurrency[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_LABEL[code][lang]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!hasBudget && (
        <p className="text-xs text-ink-muted bg-surface-2 border border-line-soft rounded-xl p-3 leading-relaxed">
          {lang === 'ar'
            ? 'أدخل ميزانيتك لعرض ما تنشره المنتجات. قبل إدخال رقم لا نعرض أي مقارنة، لأن الحد الأدنى المنشور لكل منتج هو ما تقارنه الحاسبة.'
            : 'Enter your budget to see what the products publish. Before a number is entered there is no comparison, because the calculator compares against each product published minimum.'}
        </p>
      )}

      {hasBudget && (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-surface-2 border border-line-soft rounded-xl p-2.5">
              <p className="text-lg font-bold text-success font-mono-num">{covered.length}</p>
              <p className="text-[11px] text-ink-muted">
                {lang === 'ar' ? 'تغطيها ميزانيتك' : 'Your budget covers'}
              </p>
            </div>
            <div className="bg-surface-2 border border-line-soft rounded-xl p-2.5">
              <p className="text-lg font-bold text-warn-ink font-mono-num">{below.length}</p>
              <p className="text-[11px] text-ink-muted">
                {lang === 'ar' ? 'أعلى من ميزانيتك' : 'Above your budget'}
              </p>
            </div>
            <div className="bg-surface-2 border border-line-soft rounded-xl p-2.5">
              <p className="text-lg font-bold text-ink-muted font-mono-num">{unpublished.length}</p>
              <p className="text-[11px] text-ink-muted">
                {lang === 'ar' ? 'لا تنشر رقمًا' : 'No published figure'}
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {order.map((item) => {
              const chip = statusChip(item);
              const figures = compact ? item.figures.slice(0, 1) : item.figures;
              return (
                <li key={item.channel.id} className="border border-line-soft rounded-xl p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink">{item.channel.label[lang]}</p>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${chip.cls}`}>
                      {chip.text}
                    </span>
                  </div>

                  <p className="text-xs text-ink-muted leading-relaxed">{item.reason[lang]}</p>

                  {item.publishedMinimum && (
                    <p className="text-xs text-ink">
                      {lang === 'ar' ? 'الحد الأدنى المنشور: ' : 'Published minimum: '}
                      <Value part={microMinimumPart(item.publishedMinimum, lang)} />
                    </p>
                  )}

                  {figures.length > 0 && (
                    <ul className="space-y-1">
                      {figures.map((figure) => (
                        <li key={figure.figure_id} className="space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0">
                            <span className="text-xs text-ink-subtle break-words">
                              {microFigureLabel(figure, lang)}
                            </span>
                            {figure.as_of && (
                              <span dir="ltr" className="text-[10px] font-mono-num text-ink-subtle whitespace-nowrap">
                                {figure.as_of}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs text-ink-muted">
                            {microFigureParts(figure, lang).map((part, index) => (
                              <React.Fragment key={`${figure.figure_id}-${index}`}>
                                <Value part={part} />
                              </React.Fragment>
                            ))}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {item.channel.status !== 'sourced' && (
                    <p className="text-[11px] text-ink-subtle">
                      {microStatusLabel(item.channel.status, lang)}
                      {item.channel.missing.length > 0 && (
                        <>
                          {' · '}
                          {lang === 'ar' ? 'ما لا ينشره المصدر: ' : 'Not published by the source: '}
                          {item.channel.missing
                            .map((field) => missingFieldLabel(field.field, lang))
                            .join(' · ')}
                        </>
                      )}
                    </p>
                  )}

                  {item.channel.document?.url && (
                    <a
                      href={item.channel.document.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-success hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      {lang === 'ar' ? 'المستند المنشور' : 'Published document'}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>

          <p className="text-[11px] text-ink-subtle leading-relaxed inline-flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            {lang === 'ar'
              ? 'المقارنة هنا بالحد الأدنى المنشور فقط. لا ترتيب حسب الأفضلية ولا تحويل عملات ولا تقدير لعائد غير منشور.'
              : 'The comparison here is against the published minimum only. No preference ranking, no currency conversion, and no estimate of an unpublished return.'}
          </p>
        </>
      )}
    </section>
  );
};

export default MicroInvestorCalculator;
