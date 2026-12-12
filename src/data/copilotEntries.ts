import { LocalizedText } from '../types';
import { MICRO_INVESTMENT_CHANNELS, MicroValuePart, microFigureLabel, microFigureParts } from './microChannels';

/**
 * The only answers the copilot card is allowed to give.
 *
 * Each entry is a fact that already exists in a source module: its value, the
 * source id it came from, the date the figure belongs to, and the document link.
 * The card matches a question against these entries and quotes them. It has no
 * model call and no free text: when nothing matches, it says so.
 */
export interface CopilotEntry {
  id: string;
  sourceId: string;
  label: LocalizedText;
  value: { ar: MicroValuePart[]; en: MicroValuePart[] };
  asOf?: string;
  url?: string;
  quote?: string;
  keywords: string[];
}

const RETURN_TOPICS: Record<string, LocalizedText> = {
  egypt_bank_certificates: { ar: 'شهادات الادخار', en: 'savings certificates' },
  egypt_gold: { ar: 'الذهب', en: 'gold' },
  egx_listed_shares: { ar: 'البورصة', en: 'EGX' },
  egypt_mutual_funds: { ar: 'صناديق الاستثمار', en: 'mutual funds' },
  msmeda_micro_enterprise_finance: { ar: 'تمويل المشروعات', en: 'MSMEDA' },
  uae_savings_certificates: { ar: 'شهادات الإمارات', en: 'UAE certificates' },
  uae_gold: { ar: 'ذهب الإمارات', en: 'UAE gold' },
};

const buildEntries = (): CopilotEntry[] => {
  const entries: CopilotEntry[] = [];

  for (const channel of MICRO_INVESTMENT_CHANNELS) {
    const topic = RETURN_TOPICS[channel.id] ?? channel.label;
    const keywords = [
      channel.label.ar,
      channel.label.en,
      topic.ar,
      topic.en,
      ...(channel.document ? [channel.document.publisher] : []),
    ];

    for (const figure of [...channel.figures, ...channel.limitFigures]) {
      const arValue = microFigureParts(figure, 'ar');
      const enValue = microFigureParts(figure, 'en');
      if (!arValue.length) continue;

      entries.push({
        id: figure.figure_id,
        sourceId: channel.document?.publisher ?? channel.id,
        label: {
          ar: `${channel.label.ar} — ${microFigureLabel(figure, 'ar')}`,
          en: `${channel.label.en} — ${microFigureLabel(figure, 'en')}`,
        },
        value: { ar: arValue, en: enValue },
        asOf: figure.as_of ?? undefined,
        url: figure.document?.url ?? channel.document?.url,
        quote: figure.quote,
        keywords: [...keywords, figure.figure_id, figure.product ?? ''],
      });
    }

    if (!channel.figures.length && !channel.limitFigures.length) {
      entries.push({
        id: `${channel.id}_unavailable`,
        sourceId: channel.id,
        label: channel.label,
        value: {
          ar: [{ number: '—', unit: channel.missing.length > 0 ? channel.missing.map((field) => field.field).join(' · ') : 'لا يوجد رقم منشور' }],
          en: [{ number: '—', unit: channel.missing.length > 0 ? channel.missing.map((field) => field.field).join(' · ') : 'No published figure' }],
        },
        keywords,
      });
    }
  }

  return entries;
};

export const COPILOT_ENTRIES: CopilotEntry[] = buildEntries();

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s%]/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2);

/**
 * Deterministic retrieval: a question only ever returns entries that are in the
 * fact store. No score, no summary, no generated number.
 */
export const retrieveCopilotEntries = (question: string, entries = COPILOT_ENTRIES): CopilotEntry[] => {
  const tokens = normalize(question);
  if (!tokens.length) return [];
  const scored = entries
    .map((entry) => {
      const haystack = normalize([entry.label.ar, entry.label.en, ...entry.keywords].join(' '));
      const score = tokens.reduce(
        (total, token) => total + haystack.filter((word) => word.includes(token) || token.includes(word)).length,
        0
      );
      return { entry, score };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map((row) => row.entry);
};
