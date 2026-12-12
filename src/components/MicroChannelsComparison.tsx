import React from 'react';
import { AlertTriangle, ExternalLink, ShieldCheck } from 'lucide-react';
import { Language } from '../types';
import {
  missingFieldLabel,
  microFigureLabel,
  microFigureParts,
  microReturnPart,
  microMinimumPart,
  MicroValuePart,
  MICRO_FACT_STORE_META,
  MICRO_INVESTMENT_CHANNELS,
  MicroChannel,
  MicroFigure,
  formatMicroMinimum,
  formatMicroReturn,
  microStatusLabel,
} from '../data/microChannels';

interface MicroChannelsComparisonProps {
  lang: Language;
}

/**
 * Published micro-investment channels, rendered from the fact store only.
 *
 * One row per published figure: what it is, the minimum to start, the published
 * return, and the date the figure belongs to. Each row opens to show the source:
 * document, page, link and the document's own wording, quoted untranslated.
 * Channels with no qualifying document are rows at the bottom with the reason.
 */
const CHANNEL_SUMMARY: Record<string, { ar: string; en: string }> = {
  egypt_bank_certificates: {
    ar: 'شهادات ادخار بنكية من بنك مصر. كل الشهادات المنشورة في جدول 1 ديسمبر 2026 مدتها 3 سنوات، ولا يوجد سعر منشور لشهادة سنة واحدة.',
    en: 'Bank savings certificates from Banque Misr. Every certificate in the 1 December 2026 table runs 3 years; no 1-year certificate rate is published.',
  },
  egypt_gold: {
    ar: 'صندوق معادن نفيسة مرخّص من الهيئة العامة للرقابة المالية ويحتفظ بسبائك فعلية. هذا استثمار في صندوق ذهب، وليس شراء ذهب مشغول مباشرة.',
    en: 'An FRA-licensed precious-metals fund that holds physical bullion. This is gold through a fund, not buying stamped gold directly.',
  },
  egx_listed_shares: {
    ar: 'أسهم مقيدة بالبورصة المصرية. الأرقام المنشورة هي تغيّر المؤشر خلال نوفمبر 2026 فقط، وليست عائدًا سنويًا.',
    en: 'EGX-listed shares. The published figures are the index move during November 2026 only, not an annual return.',
  },
  egypt_mutual_funds: {
    ar: 'صندوق سوق نقدي بالجنيه المصري (يوم بيوم) تديره CI لإدارة الأصول، والحد الأدنى للاكتتاب المنشور 10,000 جنيه.',
    en: 'A money-market fund in Egyptian pounds (Day by Day) managed by CI Asset Management; the published minimum subscription is 10,000 EGP.',
  },
  msmeda_micro_enterprise_finance: {
    ar: 'تمويل مشروعات متناهية الصغر. المنشور حد أقصى للتمويل فقط، والصفحة غير مؤرخة، ولا يوجد حد أدنى أو تكلفة منشورة.',
    en: 'MSMEDA micro-enterprise finance. Only a maximum limit is published, the page is undated, and no minimum ticket or cost is published.',
  },
  uae_savings_certificates: {
    ar: 'لا يوجد منتج شهادات ادخار للأفراد منشور من مصرف الإمارات المركزي.',
    en: 'No CBUAE-published retail savings certificate product exists.',
  },
  uae_gold: {
    ar: 'الجهات التنظيمية في الإمارات لا تنشر سعر ذهب ولا عائدًا للأفراد.',
    en: 'The UAE regulators publish no gold price or gold return for individuals.',
  },
};

const pick = (map: Record<string, { ar: string; en: string }>, key: string | undefined, lang: Language) =>
  key && map[key] ? map[key][lang] : null;

/** A number is always rendered left-to-right; the unit stays in the reader's script. */
const Value: React.FC<{ part: MicroValuePart }> = ({ part }) => (
  <span className="inline-flex flex-wrap items-baseline gap-x-1">
    <span dir="ltr" className="font-mono-num tabular-nums">{part.number}</span>
    <span>{part.unit}</span>
    {part.label && <span className="text-ink-subtle">({part.label})</span>}
  </span>
);

interface DisplayRow {
  key: string;
  product: string;
  minimum: MicroValuePart | null;
  returns: MicroValuePart[];
  date: string | null;
  figureId: string;
  quote: string;
  page?: number | null;
}

/**
 * One row per published number: a figure with three returns becomes three rows,
 * so a return can never sit beside a "not published" in the same row.
 */
const toDisplayRows = (channel: MicroChannel, lang: Language): DisplayRow[] => {
  const rows: DisplayRow[] = [];
  for (const figure of [...channel.figures, ...channel.limitFigures]) {
    const minimum = figure.minimum_to_start
      ? microMinimumPart(figure.minimum_to_start, lang)
      : figure.published_limit
        ? microMinimumPart(figure.published_limit, lang)
        : null;
    const returns = (figure.return_or_yield ?? []).map((ret) => microReturnPart(ret, lang));
    const product = microFigureLabel(figure, lang);
    const base = {
      product,
      minimum,
      date: figure.as_of ?? null,
      figureId: figure.figure_id,
      quote: figure.quote,
      page: figure.page,
    };
    if (!returns.length) {
      rows.push({ ...base, key: figure.figure_id, returns: [] });
    } else {
      returns.forEach((ret, index) => {
        rows.push({
          ...base,
          key: `${figure.figure_id}_${index}`,
          // The minimum belongs to the product, so it appears once.
          minimum: index === 0 ? minimum : null,
          returns: [ret],
        });
      });
    }
  }
  return rows;
};

const Rows: React.FC<{ channel: MicroChannel; lang: Language }> = ({ channel, lang }) => {
  const summary = pick(CHANNEL_SUMMARY, channel.id, lang);
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const rows = toDisplayRows(channel, lang);
  const unavailable = channel.status === 'unavailable' || rows.length === 0;

  return (
    <article className="border border-line rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="text-sm font-bold text-ink">{channel.label[lang]}</h4>
        <span className="text-[11px] font-semibold text-ink-muted border border-line rounded-full px-2 py-0.5">
          {microStatusLabel(channel.status, lang)}
        </span>
      </div>
      {summary && <p className="text-xs text-ink-muted leading-relaxed">{summary}</p>}

      {!unavailable && (
        <>
          <table className="hidden md:table w-full text-xs border-collapse">
            <thead>
              <tr className="text-ink-subtle">
                <th className="text-start font-semibold py-1.5 pe-3 w-[34%]">{t('المنتج', 'Product')}</th>
                <th className="text-start font-semibold py-1.5 pe-3 w-[20%]">{t('الحد الأدنى للبدء', 'Minimum to start')}</th>
                <th className="text-start font-semibold py-1.5 pe-3">{t('العائد المنشور', 'Published return')}</th>
                <th className="text-start font-semibold py-1.5 w-[14%]">{t('تاريخ الرقم', 'Figure date')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <React.Fragment key={row.key}>
                  <tr className="border-t border-line-soft align-top">
                    <td className="py-2 pe-3 text-ink font-semibold">{row.product}</td>
                    <td className="py-2 pe-3 text-ink">
                      {row.minimum ? <Value part={row.minimum} /> : <span className="text-ink-subtle">{t('غير منشور', 'Not published')}</span>}
                    </td>
                    <td className="py-2 pe-3 text-ink">
                      {row.returns.length ? (
                        <span className="inline-flex flex-wrap items-baseline gap-x-1">
                          {row.returns.map((part, i) => (
                            <React.Fragment key={`${row.key}_${i}`}>
                              {i > 0 && <span className="text-ink-subtle">·</span>}
                              <Value part={part} />
                            </React.Fragment>
                          ))}
                        </span>
                      ) : (
                        <span className="text-ink-subtle">{t('لا ينشر عائدًا', 'Publishes no return')}</span>
                      )}
                    </td>
                    <td className="py-2 font-mono-num text-ink-muted whitespace-nowrap">
                      <span dir="ltr">{row.date ?? t('غير مؤرخ', 'Undated')}</span>
                    </td>
                  </tr>
                  <tr className="border-t border-line-soft/60">
                    <td colSpan={4} className="pb-2">
                      <details className="text-[11px] text-ink-muted">
                        <summary className="cursor-pointer text-success-ink">{t('المصدر والاقتباس', 'Source and quote')}</summary>
                        <div className="mt-1.5 space-y-1.5">
                          {channel.document && (
                            <p>
                              <a
                                href={channel.document.url}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="text-success-ink underline decoration-dotted inline-flex items-center gap-1"
                              >
                                {channel.document.publisher} — {channel.document.title}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                              {row.page ? t(` · صفحة ${row.page} في ملف PDF`, ` · PDF page ${row.page}`) : ''}
                              {channel.document.document_date
                                ? t(` · تاريخ المستند ${channel.document.document_date}`, ` · document dated ${channel.document.document_date}`)
                                : ''}
                            </p>
                          )}
                          <blockquote
                            dir="auto"
                            className="border-s-2 border-line ps-2 py-1 text-ink-muted font-mono text-[10px] leading-relaxed whitespace-pre-wrap bg-surface-2 rounded"
                          >
                            {row.quote}
                          </blockquote>
                        </div>
                      </details>
                    </td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>

          <div className="md:hidden space-y-2.5">
            {rows.map((row) => (
              <div key={row.key} className="border border-line-soft rounded-lg p-3 space-y-1.5">
                <p className="text-xs font-bold text-ink">{row.product}</p>
                <div className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-[11px]">
                  <span className="text-ink-subtle">{t('الحد الأدنى', 'Minimum')}</span>
                  <span className="text-ink">
                    {row.minimum ? <Value part={row.minimum} /> : <span className="text-ink-subtle">{t('غير منشور', 'Not published')}</span>}
                  </span>
                  <span className="text-ink-subtle">{t('العائد', 'Return')}</span>
                  <span className="text-ink">
                    {row.returns.length ? row.returns.map((part, i) => <Value key={`${row.key}_${i}`} part={part} />) : <span className="text-ink-subtle">{t('لا ينشر عائدًا', 'Publishes no return')}</span>}
                  </span>
                  <span className="text-ink-subtle">{t('التاريخ', 'Date')}</span>
                  <span className="font-mono-num text-ink-muted"><span dir="ltr">{row.date ?? t('غير مؤرخ', 'Undated')}</span></span>
                </div>
                <details className="text-[11px] text-ink-muted">
                  <summary className="cursor-pointer text-success-ink">{t('المصدر والاقتباس', 'Source and quote')}</summary>
                  <div className="mt-1.5 space-y-1.5">
                    {channel.document && (
                      <a
                        href={channel.document.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-success-ink underline decoration-dotted block"
                      >
                        {channel.document.publisher}
                        {row.page ? t(` · صفحة ${row.page}`, ` · page ${row.page}`) : ''}
                      </a>
                    )}
                    <blockquote dir="auto" className="border-s-2 border-line ps-2 py-1 font-mono text-[10px] whitespace-pre-wrap bg-surface-2 rounded">
                      {row.quote}
                    </blockquote>
                  </div>
                </details>
              </div>
            ))}
          </div>
        </>
      )}

      {channel.missing.length > 0 && (
        <details className="text-[11px] text-ink-muted">
          <summary className="cursor-pointer text-ink-subtle">
            {t(`ما لا ينشره المصدر (${channel.missing.length})`, `What the source does not publish (${channel.missing.length})`)}
          </summary>
          <ul className="mt-1.5 space-y-1">
            {channel.missing.map((field) => (
              <li key={field.field} className="flex items-start gap-1.5">
                <AlertTriangle className="w-3 h-3 text-warn shrink-0 mt-0.5" />
                <span>{missingFieldLabel(field.field, lang)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

    </article>
  );
};

export const MicroChannelsComparison: React.FC<MicroChannelsComparisonProps> = ({ lang }) => {
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const hasRows = (channel: MicroChannel) =>
    channel.status !== 'unavailable' && channel.figures.length + channel.limitFigures.length > 0;
  const withFigures = MICRO_INVESTMENT_CHANNELS.filter(hasRows);
  const withoutFigures = MICRO_INVESTMENT_CHANNELS.filter((channel) => !hasRows(channel));

  return (
    <section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-2 border-b border-line-soft pb-3">
        <ShieldCheck className="w-5 h-5 text-success shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-ink">
            {t('قنوات الاستثمار الصغيرة — الأرقام المنشورة فقط', 'Micro-investment channels — published figures only')}
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            {t(
              'كل رقم هنا من مستند نشره المُصدر أو المنظِّم، ومع كل صف تاريخ رقمه والمصدر والاقتباس. ما لا ينشره المصدر يظهر كغير منشور، ولا يُقدَّر رقم مكانه.',
              'Every figure here comes from a document published by the issuer or the regulator, and each row carries its date, source and quote. What the source does not publish is shown as not published; no number is estimated in its place.'
            )}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {withFigures.map((channel) => (
          <Rows key={channel.id} channel={channel} lang={lang} />
        ))}
      </div>

      <div className="space-y-3 pt-1">
        <p className="text-xs font-bold text-ink-subtle">{t('قنوات بدون مصدر منشور', 'Channels with no published source')}</p>
        {withoutFigures.map((channel) => (
          <Rows key={channel.id} channel={channel} lang={lang} />
        ))}
      </div>

      <p className="text-[11px] text-ink-subtle leading-relaxed border-t border-line-soft pt-3">
        {t(
          `سجل الأرقام مُولَّد في ${MICRO_FACT_STORE_META.generated_at ?? '—'}.`,
          `Fact store generated on ${MICRO_FACT_STORE_META.generated_at ?? '—'}.`
        )}
      </p>
    </section>
  );
};
