import raw from './microChannels.json';
import { LocalizedText } from '../types';

/**
 * Micro-investment channels, read straight out of the researched fact store.
 *
 * The JSON in this folder is the only source. Every minimum, rate and limit the
 * app shows comes from it, with the document, page and quote it was read from.
 * Nothing here computes a figure, fills a gap, converts a currency or annualises
 * a period number. A channel with no qualifying document is listed as
 * unavailable with the reason the research recorded.
 */

export type MicroChannelStatus = 'sourced' | 'partial' | 'unavailable';

export interface MicroReturnFigure {
  label: string;
  value: number;
  unit: string;
}

export interface MicroMinimum {
  value: number;
  unit: string;
  qualifier?: string;
}

export interface MicroFigure {
  figure_id: string;
  product?: string;
  currency?: string;
  minimum_to_start?: MicroMinimum | null;
  return_or_yield?: MicroReturnFigure[] | null;
  published_value?: string | null;
  published_limit?: MicroMinimum | null;
  qualifies_note?: string;
  as_of?: string | null;
  page?: number | null;
  page_note?: string;
  printed_page?: string | null;
  quote: string;
  quote_note?: string;
  document?: MicroDocument | null;
  qualifies_for_fact_store?: boolean;
}

export interface MicroMissingField {
  field: string;
  reason: string;
  what_would_close_it?: string;
}

export interface MicroDocument {
  title: string;
  publisher: string;
  url: string;
  url_ar?: string;
  url_note?: string;
  pages_total?: number | null;
  document_date?: string | null;
  document_date_source?: string;
}

export interface MicroChannel {
  id: string;
  label: LocalizedText;
  status: MicroChannelStatus;
  document: MicroDocument | null;
  /** Figures the research cleared for the fact store. */
  figures: MicroFigure[];
  /**
   * A published limit on a page that does not meet the document-and-page
   * standard (MSMEDA). Shown as a limit with a visible "undated" caveat, never
   * as a rate.
   */
  limitFigures: MicroFigure[];
  /** Figures recorded but not usable at all as a channel figure (the CBE average). */
  excludedFigures: MicroFigure[];
  missing: MicroMissingField[];
  caveats: string[];
  notes: string[];
  /** Plain statements about what the channel is and, where it matters, what it is not. */
  whatThisIs?: string;
  whatThisIsNot?: string;
  /** Findings the research recorded that are not figures: a gap explained, a regulator's statement. */
  findings: { label: string; text: string; url?: string }[];
}

type RawChannel = {
  label_en?: string;
  label_ar?: string;
  status?: MicroChannelStatus;
  document?: MicroDocument | null;
  figures?: MicroFigure[];
  missing?: MicroMissingField[];
  still_unavailable?: MicroMissingField[];
  caveats?: string[];
  notes?: string[] | string;
  [key: string]: unknown;
};

const RAW = raw as unknown as Record<string, unknown>;

/** Display order: the channels with a document first, the unavailable ones after. */
const CHANNEL_ORDER = [
  'egypt_bank_certificates',
  'egypt_gold',
  'egx_listed_shares',
  'egypt_mutual_funds',
  'msmeda_micro_enterprise_finance',
  'uae_savings_certificates',
  'uae_gold',
];

const NOTE_KEYS = [
  'issuer_covered',
  'why_this_issuer',
  'fund_covered',
  'access_note',
  'manager_comment_published',
  'lead_resolved',
  'checked',
];

const toChannel = (id: string, value: RawChannel): MicroChannel => {
  const notes: string[] = [];
  for (const key of NOTE_KEYS) {
    const note = value[key];
    if (typeof note === 'string' && note.trim()) notes.push(note.trim());
    if (Array.isArray(note)) note.forEach((entry) => typeof entry === 'string' && notes.push(entry));
  }
  if (typeof value.notes === 'string' && value.notes.trim()) notes.push(value.notes.trim());
  if (Array.isArray(value.notes)) {
    value.notes.forEach((entry) => typeof entry === 'string' && notes.push(entry));
  }

  const allFigures = Array.isArray(value.figures) ? value.figures : [];
  const figures = allFigures.filter((figure) => figure.qualifies_for_fact_store !== false);
  const notQualifying = allFigures.filter((figure) => figure.qualifies_for_fact_store === false);
  const limitFigures = notQualifying.filter((figure) => !!figure.published_limit);
  const excludedFigures = notQualifying.filter((figure) => !figure.published_limit);

  const missing: MicroMissingField[] = [
    ...(Array.isArray(value.missing) ? value.missing : []),
    ...(Array.isArray(value.still_unavailable) ? value.still_unavailable : []),
  ];

  const findings: { label: string; text: string; url?: string }[] = [];
  const oneYear = value.finding_on_1_year_certificate as
    | { finding?: string; status?: string }
    | undefined;
  if (oneYear?.finding) {
    findings.push({
      label: '1-year EGP certificate',
      text: oneYear.finding,
    });
  }
  const regulatory = value.regulatory_finding as
    | { statement?: string; publisher?: string; url?: string; date_on_page?: string }
    | undefined;
  if (regulatory?.statement) {
    findings.push({
      label: `${regulatory.publisher ?? 'Regulator'}${regulatory.date_on_page ? ` · ${regulatory.date_on_page}` : ''}`,
      text: regulatory.statement,
      url: regulatory.url,
    });
  }

  return {
    id,
    label: { ar: value.label_ar ?? id, en: value.label_en ?? id },
    status: value.status ?? 'partial',
    document: value.document ?? null,
    figures,
    limitFigures,
    excludedFigures,
    missing,
    caveats: Array.isArray(value.caveats) ? value.caveats : [],
    notes,
    whatThisIs: typeof value.what_this_is === 'string' ? value.what_this_is : undefined,
    whatThisIsNot: typeof value.what_this_is_not === 'string' ? value.what_this_is_not : undefined,
    findings,
  };
};

export const MICRO_CHANNEL_FACT_STORE: MicroChannel[] = CHANNEL_ORDER.filter(
  (id) => RAW[id] && typeof RAW[id] === 'object'
).map((id) => toChannel(id, RAW[id] as RawChannel));

/** The name the rest of the app uses. Same array, no second copy of the data. */
export const MICRO_INVESTMENT_CHANNELS = MICRO_CHANNEL_FACT_STORE;

export const MICRO_FACT_STORE_META = (RAW._meta ?? {}) as {
  schema_version?: string;
  generated_at?: string;
  channels_with_no_qualifying_source?: string[];
};

export const microStatusLabel = (status: MicroChannelStatus, lang: 'ar' | 'en'): string => {
  if (lang === 'en') {
    return status === 'sourced' ? 'Fully sourced' : status === 'partial' ? 'Partly sourced' : 'No qualifying source';
  }
  return status === 'sourced' ? 'مصدر كامل' : status === 'partial' ? 'مصدر جزئي' : 'لا يوجد مصدر مؤهل';
};

/** The one place a figure becomes text, so no component formats its own. */
export const formatMicroNumber = (value: number): string =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(value);

export const formatMicroMinimum = (min: MicroMinimum): string =>
  `${formatMicroNumber(min.value)} ${min.unit}`;

export const formatMicroReturn = (ret: MicroReturnFigure): string =>
  `${formatMicroNumber(ret.value)} ${ret.unit}`;

/** The published minimum with its unit in the reader's language. */
export const formatMicroMinimumLocalized = (min: MicroMinimum, lang: 'ar' | 'en'): string =>
  `${formatMicroNumber(min.value)} ${unitText(min.unit, lang)}`;

/* ------------------------------------------------------------------ *
 * Display text for a stored figure, in one place.
 * No component formats a number or names a product on its own.
 * ------------------------------------------------------------------ */

const PRODUCT_LABELS: Record<string, LocalizedText> = {
  eg_cert_al_qimma_3y_fixed: { ar: 'شهادة القمة — 3 سنوات، عائد ثابت', en: 'Al Qimma — 3 years, fixed' },
  eg_cert_ibn_misr_3y_fixed: { ar: 'شهادة ابن مصر الثلاثية المتناقصة — 3 سنوات', en: 'Ibn Misr Al-Tholatheya Descending — 3 years' },
  eg_cert_al_tholatheya_3y_variable: { ar: 'الشهادة الثلاثية — 3 سنوات، عائد متغير', en: 'Al Tholatheya — 3 years, variable' },
  eg_cert_yomaty_3y_variable_daily: { ar: 'شهادة يوماتي ذات العائد اليومي المتغير — 3 سنوات', en: 'Yomaty — 3 years, daily variable' },
  eg_cert_cumulative_3y: { ar: 'شهادة الادخار ذات العائد التراكمي — 3 سنوات', en: 'Cumulative CD — 3 years' },
  eg_azgold_min_ticket: { ar: 'صندوق az-Gold — الحد الأدنى للاكتتاب', en: 'az-Gold fund — minimum ticket' },
  eg_azgold_returns_nov2026: { ar: 'صندوق az-Gold — العوائد المنشورة', en: 'az-Gold fund — published returns' },
  egx30_monthly_return_nov2026: { ar: 'مؤشر EGX 30 — تغيّر نوفمبر 2026', en: 'EGX 30 — November 2026 change' },
  egx70_monthly_return_nov2026: { ar: 'مؤشر EGX 70 — تغيّر نوفمبر 2026', en: 'EGX 70 — November 2026 change' },
  eg_fund_bm_daybyday_min_subscription: { ar: 'صندوق يوم بيوم — الحد الأدنى للاكتتاب', en: 'Day by Day fund — minimum subscription' },
  eg_fund_bm_daybyday_returns: { ar: 'صندوق يوم بيوم — العوائد السنوية المنشورة', en: 'Day by Day fund — annualized returns' },
  msmeda_max_finance_per_client: { ar: 'الحد الأقصى لتمويل العميل النهائي', en: 'Maximum financing per end client' },
};

const UNIT_TEXT: Record<string, LocalizedText> = {
  EGP: { ar: 'جنيه', en: 'EGP' },
  'fund units': { ar: 'وحدة صندوق', en: 'fund units' },
  '% per year': { ar: '٪ سنويًا', en: '% per year' },
  '% per year, semi-annually compounding': { ar: '٪ سنويًا، وتُضاف الفائدة كل نصف سنة', en: '% per year, semi-annually compounding' },
  '% for the month': { ar: '٪', en: '%' },
  '% for the period': { ar: '٪', en: '%' },
  '% annualized': { ar: '٪ سنويًا', en: '% annualized' },
  '% year to date': { ar: '٪', en: '%' },
  '% since inception': { ar: '٪', en: '%' },
  '% of principal over 3 years': { ar: '٪ من أصل المبلغ على 3 سنوات', en: '% of principal over 3 years' },
};

const RETURN_TEXT: Record<string, LocalizedText> = {
  'monthly interest payment': { ar: 'فائدة شهرية', en: 'monthly' },
  'quarterly interest payment': { ar: 'فائدة ربع سنوية', en: 'quarterly' },
  'stated variable rate': { ar: 'سعر متغير معلن', en: 'stated variable' },
  'daily variable rate, stated': { ar: 'سعر يومي متغير', en: 'daily variable' },
  'year 1': { ar: 'السنة الأولى', en: 'year 1' },
  'year 2': { ar: 'السنة الثانية', en: 'year 2' },
  'year 3': { ar: 'السنة الثالثة', en: 'year 3' },
  'November 2026': { ar: 'نوفمبر 2026', en: 'November 2026' },
  'year to date': { ar: 'من بداية العام', en: 'year to date' },
  'since inception (21 May 2023)': { ar: 'منذ التأسيس في 21 مايو 2023', en: 'since inception, 21 May 2023' },
  'total cumulative interest over the term': { ar: 'إجمالي الفائدة التراكمية على المدة', en: 'cumulative over the term' },
  'equivalent, as stated by the document': { ar: 'المكافئ كما ذكره المستند', en: 'equivalent' },
  'EGX 30 index change over the period': { ar: 'تغيّر مؤشر EGX 30', en: 'EGX 30 change' },
  'EGX 70 EWI index change over the period': { ar: 'تغيّر مؤشر EGX 70', en: 'EGX 70 change' },
  'annualized return, month to date': { ar: 'من بداية الشهر', en: 'MTD' },
  'annualized return, year to date': { ar: 'من بداية العام', en: 'YTD' },
  'annualized return, 6 months': { ar: '6 أشهر', en: '6 months' },
  'annualized return, 9 months': { ar: '9 أشهر', en: '9 months' },
  'annualized return, 12 months': { ar: '12 شهرًا', en: '12 months' },
  'weighted average rate, outstanding EGP deposits, tenor > 6 months and <= 1 year': {
    ar: 'متوسط مرجّح (غير مستخدم)',
    en: 'weighted average',
  },
};

const unitText = (unit: string, lang: 'ar' | 'en'): string =>
  UNIT_TEXT[unit]?.[lang] ?? (unit.includes('%') ? (lang === 'ar' ? '٪' : '%') : unit);

/** The product name in the reader's language, never the document's English title. */
export const microFigureLabel = (figure: MicroFigure, lang: 'ar' | 'en'): string =>
  PRODUCT_LABELS[figure.figure_id]?.[lang] ?? figure.product ?? figure.figure_id;

/** A figure value split so a number is always left-to-right and a unit is not. */
export interface MicroValuePart {
  /** Digits only, with U+2212 for a negative, so a minus can never detach. */
  number: string;
  /** The unit in the reader's language. */
  unit: string;
  /** What the number refers to, e.g. "فائدة شهرية". */
  label?: string;
}

const signedNumber = (value: number) => formatMicroNumber(value).replace('-', '\u2212');

export const microMinimumPart = (min: MicroMinimum, lang: 'ar' | 'en'): MicroValuePart => ({
  number: signedNumber(min.value),
  unit: unitText(min.unit, lang),
});

export const microReturnPart = (ret: MicroReturnFigure, lang: 'ar' | 'en'): MicroValuePart => ({
  number: signedNumber(ret.value),
  unit: unitText(ret.unit, lang),
  label: RETURN_TEXT[ret.label]?.[lang],
});

/** One part per published number a figure carries. Never computes anything. */
export const microFigureParts = (figure: MicroFigure, lang: 'ar' | 'en'): MicroValuePart[] => {
  const parts: MicroValuePart[] = [];
  if (figure.minimum_to_start) parts.push(microMinimumPart(figure.minimum_to_start, lang));
  if (figure.published_limit) parts.push(microMinimumPart(figure.published_limit, lang));
  figure.return_or_yield?.forEach((ret) => parts.push(microReturnPart(ret, lang)));
  return parts;
};


/**
 * The research records a missing field in English. The UI lists it in Arabic and
 * short: the point is what the source does not publish, not how it was worded.
 */
export const missingFieldLabel = (field: string, lang: 'ar' | 'en'): string => {
  const text = field.toLowerCase();
  const rules: { test: RegExp; ar: string; en: string }[] = [
    { test: /minimum|smallest|ticket/, ar: 'الحد الأدنى للبدء', en: 'Minimum to start' },
    { test: /lot|quantity/, ar: 'أقل كمية قابلة للتداول', en: 'Minimum tradable quantity' },
    { test: /price/, ar: 'السعر المنشور', en: 'Published price' },
    { test: /cost|interest rate|margin|fee/, ar: 'التكلفة (عائد أو رسوم)', en: 'Cost (rate or fees)' },
    { test: /annual|multi-year|year/, ar: 'عائد سنوي', en: 'Annual return' },
    { test: /return|yield/, ar: 'العائد المنشور', en: 'Published return' },
    { test: /maximum|limit/, ar: 'الحد الأقصى', en: 'Maximum' },
  ];
  const hit = rules.find((rule) => rule.test.test(text));
  return hit ? hit[lang] : lang === 'ar' ? 'بند غير منشور' : 'A field the source does not publish';
};
