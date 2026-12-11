import type { LocalizedText } from '../types';
import type { MonitoredSource } from './monitoredSources';

export interface SourceCheckResult {
  id: string;
  quote: string | null;
  error?: string;
}

export type ProposalStatus = 'pending' | 'approved' | 'rejected';

export interface ProposalRecord {
  id: string;
  sourceId: string;
  sourceName: LocalizedText;
  sourceUrl: string;
  targetCollection: MonitoredSource['targetCollection'];
  targetId: string;
  field: MonitoredSource['field'];
  fieldLabel: LocalizedText;
  currentValue: string;
  /** null means the check could not verify a value: shown as "تعذّر التحقق". */
  proposedValue: string | null;
  quote: string | null;
  errorCode?: string;
  checkedAt: string;
  status: ProposalStatus;
  quoteHash: string;
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeQuote(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[\s\u00a0]+/g, ' ')
    .replace(/[«»"'“”‘’.,;:()\[\]{}<>*_\-–—/\\|]/g, '')
    .trim()
    .toLowerCase();
}

export function hashQuote(value: string): string {
  let hash = 5381;
  const text = normalizeQuote(value);
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return `q${(hash >>> 0).toString(36)}`;
}

/** Deterministic parse: digits + optional ألف/مليون + optional commas. */
export function parseEgpAmount(quote: string): number | null {
  const normalized = quote.replace(/[\u0660-\u0669]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
  const match = normalized.match(/([0-9][0-9,\.]*)\s*(ألف|الف|آلاف|الاف|مليون|مليار)?/);
  if (!match) return null;
  const base = Number(match[1].replace(/,/g, ''));
  if (!Number.isFinite(base) || base <= 0) return null;
  const unit = match[2] ?? '';
  if (/مليار/.test(unit)) return Math.round(base * 1_000_000_000);
  if (/مليون/.test(unit)) return Math.round(base * 1_000_000);
  if (/ألف|الف|آلاف|الاف/.test(unit)) return Math.round(base * 1000);
  return Math.round(base);
}

export function buildProposals(
  results: SourceCheckResult[],
  sources: MonitoredSource[],
  currentValues: Record<string, string>,
  checkedAt: string,
  existingHashes: Set<string>
): ProposalRecord[] {
  const proposals: ProposalRecord[] = [];
  for (const source of sources) {
    const result = results.find((r) => r.id === source.id);
    if (!result) continue;
    const current = currentValues[source.id] ?? '';
    const quote = result.quote?.trim() ?? '';

    if (!quote) {
      const hash = hashQuote(`${source.id}:${result.error ?? 'unverifiable'}`);
      if (existingHashes.has(hash)) continue;
      proposals.push({
        id: `${source.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sourceId: source.id,
        sourceName: source.sourceName,
        sourceUrl: source.sourceUrl,
        targetCollection: source.targetCollection,
        targetId: source.targetId,
        field: source.field,
        fieldLabel: source.fieldLabel,
        currentValue: current,
        proposedValue: null,
        quote: null,
        errorCode: result.error ?? 'UNVERIFIABLE',
        checkedAt,
        status: 'pending',
        quoteHash: hash,
      });
      continue;
    }

    const sameAsBaseline = normalizeQuote(quote) === normalizeQuote(source.baselineQuote.en);
    if (sameAsBaseline) continue;

    const hash = hashQuote(`${source.id}:${quote}`);
    if (existingHashes.has(hash)) continue;

    let proposed: string | null = quote;
    if (source.numeric) {
      const amount = parseEgpAmount(quote);
      proposed = amount === null ? null : String(amount);
    }
    proposals.push({
      id: `${source.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sourceId: source.id,
      sourceName: source.sourceName,
      sourceUrl: source.sourceUrl,
      targetCollection: source.targetCollection,
      targetId: source.targetId,
      field: source.field,
      fieldLabel: source.fieldLabel,
      currentValue: current,
      proposedValue: proposed,
      quote,
      errorCode: proposed === null ? 'VALUE_NOT_PARSED' : undefined,
      checkedAt,
      status: 'pending',
      quoteHash: hash,
    });
  }
  return proposals;
}
