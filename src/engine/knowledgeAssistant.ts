/**
 * ZERRONM Invest — Local Knowledge Assistant
 *
 * Answers investor questions strictly from the verified knowledge base shipped
 * inside the app (incentives, comparison rows, zone profiles, cost factors,
 * markets, activities, indicators and the official data-gap registry).
 *
 * It runs fully offline with no API key. When the documented base does not cover
 * a question it says the data is insufficient instead of inventing an answer,
 * exactly as the project proposal requires.
 */

import {
  COMPARISON_ROWS,
  COST_FACTORS_DATA,
  ELIGIBLE_ACTIVITIES_DATA,
  INCENTIVES_DATA,
  INDICATOR_OBSERVATIONS,
  OFFICIAL_DATA_GAPS_REGISTRY,
  RESEARCH_SOURCES,
  TARGET_MARKETS_DATA,
  ZONES_DATA,
} from '../data/researchData';
import { UI_TEXT } from '../i18n/translations';
import type { Language, LocalizedText, PageId } from '../types';

export interface KnowledgeAnswer {
  confident: boolean;
  /** 'conversational' renders as a short chat bubble rather than a structured brief. */
  replyStyle?: 'conversational' | 'focused' | 'comprehensive';
  headline: string;
  summary: string;
  text: string;
  keyHighlights: string[];
  followUps: string[];
  sources: string[];
  dataGapDisclosure: string;
  recommendedPage?: PageId;
}

type DocKind =
  | 'incentive'
  | 'comparison'
  | 'zone'
  | 'cost'
  | 'market'
  | 'activity'
  | 'indicator'
  | 'gap';

interface KbDoc {
  id: string;
  kind: DocKind;
  /** Sub-group used to keep supporting passages on-topic (category / dimension). */
  group: string;
  title: LocalizedText;
  body: LocalizedText;
  sourceIds: string[];
  tags: string[];
}

const AR_MARKS = /[\u0610-\u061A\u064B-\u0652\u0670\u0640]/g;

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'what', 'which', 'how', 'are', 'was',
  'were', 'you', 'your', 'can', 'does', 'did', 'about', 'into', 'between', 'there', 'their',
  'any', 'all', 'not', 'but', 'has', 'have', 'will', 'would', 'should', 'could', 'its', 'it',
  'في', 'من', 'على', 'عن', 'الى', 'إلى', 'ما', 'هل', 'هو', 'هي', 'هذا', 'هذه', 'ذلك', 'تلك',
  'التي', 'الذي', 'كيف', 'ايه', 'إيه', 'لي', 'لك', 'انا', 'أنا', 'هنا', 'اي', 'أي', 'او', 'أو',
  'و', 'ثم', 'قد', 'كل', 'بين', 'مع', 'عند', 'اذا', 'إذا', 'كان', 'كانت', 'يكون', 'دى', 'ده',
  'بس', 'عايز', 'عاوز', 'ممكن', 'يعني', 'هو', 'فى', 'ولا', 'لو',
]);

const AR_STOPWORDS_EXTRA = new Set(['شان', 'بتاع', 'بتاعة', 'حاجة', 'حاجه', 'اقدر', 'أقدر']);

/** Zone names appear in almost every document, so they steer filtering rather than relevance. */
const ZONE_TOKENS = new Set([
  'sczone', 'jafza', 'جافزا', 'قناه', 'السويس', 'سويس', 'جبل', 'علي', 'دبي', 'مصر', 'uae', 'egypt',
  'dubai', 'suez', 'منطقه', 'economic', 'free',
]);

/** Arabic and English question words mapped onto the knowledge-base tags they refer to. */
const SYNONYMS: { match: RegExp; tags: string[] }[] = [
  { match: /^(ضريب|ضرائب|tax)/, tags: ['tax'] },
  { match: /^(جمرك|custom)/, tags: ['customs'] },
  { match: /^(مالي|ماليه|تمويل|financial|grant|منح|دعم)/, tags: ['financial'] },
  { match: /^(تشريع|قانون|legal|legislat)/, tags: ['legislative'] },
  { match: /^(ادار|administrat)/, tags: ['administrative'] },
  { match: /^(تكلف|تكاليف|cost)/, tags: ['cost', 'costs'] },
  { match: /^(ارض|اراضي|land)/, tags: ['land'] },
  { match: /^(طاقه|كهرب|energy)/, tags: ['energy'] },
  { match: /^(مرافق|utilit)/, tags: ['utilities'] },
  { match: /^(سوق|اسواق|market)/, tags: ['market', 'markets'] },
  { match: /^(تصدير|export)/, tags: ['export'] },
  { match: /^(نشاط|activity)/, tags: ['activity'] },
  { match: /^(قطاع|صناع|industr|sector)/, tags: ['sector', 'activity', 'industry'] },
  { match: /^(مؤشر|indicator|احصائ)/, tags: ['indicator'] },
  { match: /^(شروط|شرط|eligib|condition)/, tags: ['eligibility', 'شرط', 'شروط'] },
  { match: /^(حافز|حوافز|incentive)/, tags: ['incentive', 'حافز', 'حوافز'] },
  { match: /^(مقارن|فرق|compare|difference)/, tags: ['comparison', 'مقارنة', 'الفرق'] },
  { match: /^(شرك|شركات|compan)/, tags: ['companies_count', 'companies'] },
  { match: /^(عقود|contract)/, tags: ['confirmed_contracts'] },
  { match: /^(استثمار|invest)/, tags: ['attracted_investments', 'cumulative_zone_investments'] },
  { match: /^(وظائف|وظيف|job)/, tags: ['jobs_count'] },
  { match: /^(ميناء|موانئ|port)/, tags: ['port', 'ميناء'] },
  { match: /^(شحن|لوجست|logistic)/, tags: ['logistics'] },
  { match: /^(ملكيه|امتلاك|ownership)/, tags: ['legislative'] },
];

function expandTokens(tokens: string[]): string[] {
  const expanded = new Set<string>();
  tokens.forEach((token) => {
    SYNONYMS.forEach((syn) => {
      if (syn.match.test(token)) syn.tags.forEach((tag) => expanded.add(tag));
    });
  });
  return Array.from(expanded);
}

function detectZones(query: string): { sczone: boolean; jafza: boolean } {
  const raw = normalize(query);
  return {
    sczone: /sczone|قناه السويس|السويس|سويس|مصر|egypt/.test(raw),
    jafza: /jafza|جافزا|جبل علي|دبي|uae|امارات|dubai/.test(raw),
  };
}

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(AR_MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(input: string): string[] {
  const tokens = normalize(input)
    .split(' ')
    // Arabic definite article hides the word the data actually uses ("الحوافز" vs "حوافز").
    .map((token) => (token.startsWith('ال') && token.length > 4 ? token.slice(2) : token))
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token) && !AR_STOPWORDS_EXTRA.has(token));
  return Array.from(new Set(tokens));
}

function joinText(parts: (LocalizedText | undefined)[]): LocalizedText {
  const ar = parts.filter(Boolean).map((p) => p!.ar).filter(Boolean).join(' ');
  const en = parts.filter(Boolean).map((p) => p!.en).filter(Boolean).join(' ');
  return { ar, en };
}

function buildDocs(): KbDoc[] {
  const docs: KbDoc[] = [];

  INCENTIVES_DATA.forEach((inc) => {
    docs.push({
      id: `inc-${inc.id}`,
      kind: 'incentive',
      group: inc.category,
      title: inc.name,
      body: joinText([
        inc.description,
        inc.eligibility,
        inc.beneficiaries,
        inc.restrictions,
        inc.legalBasis,
      ]),
      sourceIds: [inc.sourceId],
      tags: [
        inc.category,
        inc.zoneId,
        'حافز',
        'حوافز',
        'incentive',
        'eligibility',
        'شرط',
        'شروط',
        'اعفاء',
        'إعفاء',
        'exemption',
        ...(inc.status === 'historical' ? ['historical', 'تاريخي', 'ملغى'] : []),
      ],
    });
  });

  COMPARISON_ROWS.forEach((row) => {
    docs.push({
      id: `cmp-${row.id}`,
      kind: 'comparison',
      group: row.dimension,
      title: row.criterion,
      body: joinText([
        { ar: `SCZone: ${row.sczoneValue.ar}`, en: `SCZone: ${row.sczoneValue.en}` },
        { ar: `JAFZA: ${row.jafzaValue.ar}`, en: `JAFZA: ${row.jafzaValue.en}` },
        row.analyticalNote,
        row.dataGapNote,
      ]),
      sourceIds: row.sourceIds,
      tags: [row.dimension, 'مقارنة', 'الفرق', 'compare', 'comparison', 'difference', 'vs'],
    });
  });

  [ZONES_DATA.sczone, ZONES_DATA.jafza].forEach((zone) => {
    docs.push({
      id: `zone-${zone.id}`,
      kind: 'zone',
      group: 'zone',
      title: zone.name,
      body: joinText([
        zone.summary,
        zone.geography,
        zone.infrastructure.airportsAndTransport,
        zone.infrastructure.logisticsIntegration,
        zone.strategicGoals,
        zone.dataAvailabilityNote,
        {
          ar: `الموانئ: ${zone.infrastructure.ports.map((p) => p.ar).join('، ')}. المناطق الصناعية: ${zone.infrastructure.industrialAreas.map((p) => p.ar).join('، ')}.`,
          en: `Ports: ${zone.infrastructure.ports.map((p) => p.en).join(', ')}. Industrial areas: ${zone.infrastructure.industrialAreas.map((p) => p.en).join(', ')}.`,
        },
        {
          ar: `القطاعات: ${zone.sectors.map((s) => s.ar).join('، ')}.`,
          en: `Sectors: ${zone.sectors.map((s) => s.en).join(', ')}.`,
        },
      ]),
      sourceIds: zone.sourceIds,
      tags: [zone.id, 'منطقة', 'zone', 'ميناء', 'port', 'موقع', 'location', 'قطاعات', 'sectors'],
    });
  });

  COST_FACTORS_DATA.forEach((cost) => {
    docs.push({
      id: `cost-${cost.id}`,
      kind: 'cost',
      group: 'cost',
      title: cost.category,
      body: joinText([
        { ar: `SCZone: ${cost.sczoneRule.ar}`, en: `SCZone: ${cost.sczoneRule.en}` },
        { ar: `JAFZA: ${cost.jafzaRule.ar}`, en: `JAFZA: ${cost.jafzaRule.en}` },
        cost.investorImplication,
        cost.dataGapNote,
      ]),
      sourceIds: cost.sourceIds,
      tags: ['تكلفة', 'تكاليف', 'cost', 'costs', 'ارض', 'land', 'طاقة', 'energy', 'مرافق', 'utilities'],
    });
  });

  TARGET_MARKETS_DATA.forEach((market) => {
    docs.push({
      id: `mkt-${market.id}`,
      kind: 'market',
      group: 'market',
      title: market.label,
      body: joinText([
        market.description,
        { ar: `SCZone: ${market.sczoneAccess.ar}`, en: `SCZone: ${market.sczoneAccess.en}` },
        { ar: `JAFZA: ${market.jafzaAccess.ar}`, en: `JAFZA: ${market.jafzaAccess.en}` },
      ]),
      sourceIds: market.sourceIds,
      tags: ['سوق', 'اسواق', 'market', 'markets', 'fta', 'اتفاقية', 'تصدير', 'export'],
    });
  });

  ELIGIBLE_ACTIVITIES_DATA.forEach((activity) => {
    docs.push({
      id: `act-${activity.id}`,
      kind: 'activity',
      group: 'activity',
      title: activity.label,
      body: joinText([
        activity.eligibilitySummary,
        { ar: `SCZone: ${activity.sczoneCluster.ar}`, en: `SCZone: ${activity.sczoneCluster.en}` },
        { ar: `JAFZA: ${activity.jafzaCluster.ar}`, en: `JAFZA: ${activity.jafzaCluster.en}` },
      ]),
      sourceIds: activity.sourceIds,
      tags: ['نشاط', 'قطاع', 'activity', 'sector', 'industry', 'صناعة'],
    });
  });

  // One document per published observation: definitions and accounting bases differ
  // per zone and period, so merging them would produce a misleading figure.
  INDICATOR_OBSERVATIONS.forEach((obs) => {
    const zoneCode = ZONES_DATA[obs.zoneId]?.code ?? obs.zoneId;
    docs.push({
      id: `ind-${obs.id}`,
      kind: 'indicator',
      group: 'indicator',
      title: obs.metricLabel,
      body: {
        ar: `${zoneCode} — ${obs.dateLabel.ar}: ${obs.displayValue.ar}. التعريف: ${obs.definition.ar} ${obs.caveat.ar}`,
        en: `${zoneCode} — ${obs.dateLabel.en}: ${obs.displayValue.en}. Definition: ${obs.definition.en} ${obs.caveat.en}`,
      },
      sourceIds: [obs.sourceId],
      tags: ['مؤشر', 'مؤشرات', 'indicator', 'statistics', 'رقم', 'ارقام', 'أرقام', obs.metricType, obs.zoneId],
    });
  });

  OFFICIAL_DATA_GAPS_REGISTRY.forEach((gap) => {
    docs.push({
      id: `gap-${gap.id}`,
      kind: 'gap',
      group: 'gap',
      title: gap.title,
      body: joinText([gap.reason, gap.impactOnDecision]),
      sourceIds: gap.sourceIds,
      tags: ['بيانات', 'data', 'غير متاحة', 'unavailable', 'فجوة', 'gap', 'ناقص'],
    });
  });

  return docs;
}

const DOCS = buildDocs();

interface IndexedDoc {
  doc: KbDoc;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  tagsAr: string;
}

const INDEX: IndexedDoc[] = DOCS.map((doc) => ({
  doc,
  titleAr: normalize(doc.title.ar),
  titleEn: normalize(doc.title.en),
  bodyAr: normalize(doc.body.ar),
  bodyEn: normalize(doc.body.en),
  tagsAr: normalize(doc.tags.join(' ')),
}));

const DF: Record<string, number> = (() => {
  const df: Record<string, number> = {};
  INDEX.forEach((entry) => {
    const seen = new Set(
      tokenize(`${entry.titleAr} ${entry.titleEn} ${entry.bodyAr} ${entry.bodyEn} ${entry.tagsAr}`)
    );
    seen.forEach((token) => {
      df[token] = (df[token] ?? 0) + 1;
    });
  });
  return df;
})();

function idf(token: string): number {
  const total = INDEX.length;
  const freq = DF[token] ?? 0;
  return Math.log((total + 1) / (freq + 0.5));
}

/**
 * Arabic morphology means "الضريبية" in a question rarely matches "الضريبة" in the
 * data verbatim. Compare on a stem (first 4+ characters) as well as the full token.
 */
function stemOf(token: string): string {
  if (token.length <= 4) return token;
  return token.slice(0, Math.max(4, token.length - 2));
}

function containsTerm(haystack: string, token: string): boolean {
  if (!haystack || !token) return false;
  if (haystack.includes(token)) return true;
  const stem = stemOf(token);
  return stem.length >= 3 && haystack.includes(stem);
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle || !haystack) return 0;
  let count = 0;
  let from = 0;
  for (;;) {
    const at = haystack.indexOf(needle, from);
    if (at === -1) break;
    count += 1;
    from = at + needle.length;
    if (count >= 3) break;
  }
  return count;
}

interface ScoredDoc {
  entry: IndexedDoc;
  score: number;
  matched: string[];
}

const TITLE_WEIGHT = 8;
const TAG_WEIGHT = 4;
const BODY_WEIGHT = 1;

function scoreQuery(query: string): {
  tokens: string[];
  ranked: ScoredDoc[];
  zones: { sczone: boolean; jafza: boolean };
} {
  const rawTokens = tokenize(query);
  const tokens = rawTokens.filter((token) => !ZONE_TOKENS.has(token));
  const zones = detectZones(query);
  const expanded = expandTokens(tokens);
  if (tokens.length === 0 && expanded.length === 0) return { tokens, ranked: [], zones };

  const isCompareIntent = /مقارن|فرق|compare|difference|vs/.test(normalize(query));
  const isIncentiveIntent = /حافز|حوافز|اعفاء|إعفاء|incentive|exemption|شروط|eligib/.test(normalize(query));

  const ranked: ScoredDoc[] = INDEX.map((entry) => {
    let score = 0;
    const matched: string[] = [];

    tokens.forEach((token) => {
      let hit = 0;
      if (containsTerm(entry.titleAr, token) || containsTerm(entry.titleEn, token)) hit += TITLE_WEIGHT;
      if (containsTerm(entry.tagsAr, token)) hit += TAG_WEIGHT;
      hit += Math.min(2, countOccurrences(entry.bodyAr, stemOf(token)) + countOccurrences(entry.bodyAr, token));
      hit += Math.min(2, countOccurrences(entry.bodyEn, stemOf(token)) + countOccurrences(entry.bodyEn, token));
      if (hit > 0) {
        matched.push(token);
        score += hit;
      }
    });

    expanded.forEach((tag) => {
      let hit = 0;
      if (containsTerm(entry.tagsAr, tag)) hit += TAG_WEIGHT;
      if (containsTerm(entry.titleAr, tag) || containsTerm(entry.titleEn, tag)) hit += 2;
      if (hit > 0) score += hit * 0.9;
    });

    if (isCompareIntent && entry.doc.kind === 'comparison') score += 3;
    if (isIncentiveIntent && entry.doc.kind === 'incentive') score += 2;

    // A repealed provision must never outrank the rule that is actually in force,
    // unless the investor explicitly asks about historical rules.
    if (
      entry.doc.tags.includes('historical') &&
      !/تاريخ|سابق|قديم|ملغ|الغاء|historical|repealed/.test(normalize(query))
    ) {
      score *= 0.35;
    }

    const docZones = entry.doc.tags.filter((tag) => tag === 'sczone' || tag === 'jafza');
    if (docZones.length > 0) {
      if (zones.sczone && !zones.jafza) {
        score = docZones.includes('sczone') ? score * 1.15 : score * 0.2;
      }
      if (zones.jafza && !zones.sczone) {
        score = docZones.includes('jafza') ? score * 1.15 : score * 0.2;
      }
    }

    return { entry, score, matched };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return { tokens, ranked, zones };
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!؟])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function excerpt(text: string, maxChars: number): string {
  const sentences = splitSentences(text);
  let out = '';
  for (const sentence of sentences) {
    if (!out) {
      out = sentence;
    } else if (out.length + sentence.length + 1 <= maxChars) {
      out += ` ${sentence}`;
    } else {
      break;
    }
  }
  if (!out) out = text;
  if (out.length > maxChars) out = `${out.slice(0, maxChars - 1).trimEnd()}…`;
  return out;
}

function sourceLabel(sourceId: string, lang: Language): string | null {
  const source = RESEARCH_SOURCES[sourceId];
  if (!source) return null;
  // The page is printed only when the record carries one. A source with no page
  // is cited without one; nothing is guessed to make the citation look complete.
  const page = source.quote?.page ? `ص ${source.quote.page}` : null;
  const pageEn = source.quote?.page ? `p. ${source.quote.page}` : null;
  return lang === 'ar'
    ? `${source.name.ar}${page ? `، ${page}` : ''} (آخر مراجعة: ${source.lastVerified})`
    : `${source.name.en}${pageEn ? `, ${pageEn}` : ''} (last verified: ${source.lastVerified})`;
}

const INTENT_HINTS: { page: PageId; test: RegExp }[] = [
  { page: 'advisor', test: /انسب|أنسب|توصي|توصيه|توصية|recommend|which zone|افضل منطقه|أفضل منطقة/ },
  { page: 'compare', test: /قارن|مقارنه|مقارنة|الفرق|compare|difference|vs/ },
  { page: 'incentives', test: /حافز|حوافز|اعفاء|إعفاء|incentive|exemption/ },
  { page: 'calculator', test: /npv|irr|جدوي|جدوى|حاسبه|حاسبة|feasibility|cash ?flow/ },
  { page: 'indicators', test: /مؤشر|مؤشرات|indicator|احصائ|إحصائ|statistic/ },
];

function detectPage(query: string): PageId | undefined {
  const normalized = normalize(query);
  return INTENT_HINTS.find((hint) => hint.test.test(normalized))?.page;
}

const MODULE_HINTS: { page: PageId; test: RegExp; ar: string; en: string }[] = [
  {
    page: 'calculator',
    test: /npv|irr|roi|payback|جدوي|جدوى|استرداد|حاسبه|حاسبة|feasibility|cash ?flow|صافي القيمه الحاليه/,
    ar: 'الحاسبة المالية داخل المنصة هي الأداة المخصصة لهذا: تُدخل رأس المال والإيرادات والمصروفات ومدة المشروع ومعدل الخصم، وتُخرج صافي القيمة الحالية (NPV) ومعدل العائد الداخلي (IRR) والعائد على الاستثمار (ROI) وفترة الاسترداد، مع مقارنة سيناريو SCZone مقابل JAFZA. النتائج تقديرات دعم قرار وليست ضمان ربح.',
    en: 'The in-app financial calculator is the tool for this: enter capital, revenue, operating cost, project duration and discount rate, and it returns NPV, IRR, ROI and payback with an SCZone vs. JAFZA scenario comparison. Outputs are decision-support estimates, not profit guarantees.',
  },
  {
    page: 'advisor',
    test: /جمع بين|المنطقتين|dual|both zones|تصنيع.*توزيع|hub.*hub/,
    ar: 'محرك تحليل المشروع يدعم هذه الحالة: عندما تتقارب درجات المنطقتين تظهر النتيجة كملاءمة مزدوجة مع توضيح الدور المقترح لكل منطقة (مثل التصنيع في SCZone والتوزيع عبر JAFZA) بدل إجبارك على اختيار واحد.',
    en: 'The Project Fit engine covers this case: when the two scores converge the result is shown as a dual fit, with the suggested role for each zone (e.g. manufacturing in SCZone, distribution via JAFZA) instead of forcing a single choice.',
  },
];

function buildCoverageNote(lang: Language): string {
  return lang === 'ar'
    ? 'قاعدة المعرفة الموثقة داخل المنصة تغطي حاليًا: الحوافز الضريبية والجمركية والمالية والتشريعية والإدارية بشروطها وأساسها القانوني، ومعايير المقارنة الثمانية بين SCZone وJAFZA، والتكاليف، والأسواق المستهدفة، والأنشطة المؤهلة، والمؤشرات الاقتصادية 2014–2026، وسجل البيانات غير المتاحة.'
    : 'The platform currently covers: tax, customs, financial, legislative and administrative incentives with their conditions and legal basis; the eight SCZone vs. JAFZA comparison criteria; costs; target markets; eligible activities; 2014–2026 economic indicators; and the official data-gap registry.';
}

/**
 * Answer a question from the in-app verified knowledge base only.
 */
type SocialIntent = 'greeting' | 'identity' | 'capabilities' | 'thanks' | 'goodbye' | 'howareyou';

/** Plain social messages get a short human reply, never a knowledge-base dump. */
function detectSocialIntent(query: string): SocialIntent | null {
  const q = normalize(query);
  const words = q.split(' ').filter(Boolean);
  const short = words.length <= 4;

  if (/^(السلام عليكم|سلام عليكم|سلام|سلامو|اهلا|اهلن|أهلا|هاي|هلا|مرحبا|صباح الخير|صباح النور|مساء الخير|مساء النور|hi|hello|hey|good morning|good evening)/.test(q)) {
    return 'greeting';
  }
  if (/^(شكرا|شكرًا|متشكر|متشكرة|تسلم|تسلمي|ميرسي|thanks|thank you|thx)/.test(q)) {
    return 'thanks';
  }
  if (/^(باي|مع السلامه|مع السلامة|الى اللقاء|إلى اللقاء|سلام بقي|bye|goodbye|see you)/.test(q)) {
    return 'goodbye';
  }
  if (/(ازيك|إزيك|عامل ايه|عاملة ايه|اخبارك|أخبارك|كيف حالك|how are you|how is it going)/.test(q)) {
    return 'howareyou';
  }
  if (
    /(كيف يمكنك|كيف تقدر|ازاي تقدر|إزاي تقدر|ازاي تساعدني|إزاي تساعدني|كيف تساعدني|مساعدتي|تساعدني في ايه|تساعدني في إيه|تقدر تساعدني|تقدر تعمل ايه|بتساعد في ايه|بتساعد في إيه|بتساعدني في ايه|بتساعدني في إيه|ايه اللي تقدر|إيه اللي تقدر|امكانياتك|إمكانياتك|خدماتك|how can you help|what can you help|what do you offer|help me)/.test(
      q
    )
  ) {
    return 'capabilities';
  }
  if (
    /(انت مين|أنت مين|مين انت|مين أنت|من انت|من أنت|بتعمل ايه|بتعمل إيه|انت بتعمل|مين عملك|مين عاملك|ايه انت|إيه أنت|what are you|who are you|what do you do|what can you do)/.test(
      q
    ) ||
    (short && /^(انت|أنت|اسمك|اسمك ايه)/.test(q))
  ) {
    return 'identity';
  }
  return null;
}

const SOCIAL_REPLIES: Record<SocialIntent, { ar: string; en: string }> = {
  greeting: {
    ar: 'أهلاً بيك 👋 أنا مساعد ZERRONM Invest. تحب نبدأ بمشروعك، ولا نشوف الفرق بين قناة السويس وجبل علي؟',
    en: 'Welcome 👋 I am the ZERRONM Invest assistant. Shall we start with your project, or look at how SCZone and JAFZA differ?',
  },
  howareyou: {
    ar: 'تمام الحمد لله، شكرًا لسؤالك 🙂 جاهز أساعدك في مشروعك أو في أي سؤال عن المنطقتين.',
    en: 'All good, thank you 🙂 Ready to help with your project or any question about the two zones.',
  },
  identity: {
    ar: 'أنا مساعد منصة ZERRONM Invest — منصة بتساعدك تختار المكان الأنسب لمشروعك بين المنطقة الاقتصادية لقناة السويس وجبل علي. أقدر أشرح الحوافز وشروطها، وأقارن بين المنطقتين، وأوضح التكاليف والأسواق، وأحسب الجدوى معاك.',
    en: 'I am the assistant of the ZERRONM Invest platform, which helps you choose the right zone for your project between the Suez Canal Economic Zone and Jebel Ali. I can explain incentives and their conditions, compare the two zones, cover costs and markets, and work through feasibility with you.',
  },
  capabilities: {
    ar: 'أقدر أساعدك في ٤ حاجات: أولًا أحلل مشروعك (النشاط، رأس المال، الأسواق، أولوياتك) وأقولك المنطقة الأنسب وليه. ثانيًا أشرح أي حافز وشروطه وأساسه القانوني. ثالثًا أقارن قناة السويس وجبل علي معيار بمعيار. ورابعًا أحسب الجدوى معاك (NPV وIRR وفترة الاسترداد). واسألني براحتك في أي حاجة استثمارية أو مالية، حتى لو مش عن المنطقتين.',
    en: 'I can do four things: analyse your project (activity, capital, markets, priorities) and tell you which zone fits and why; explain any incentive with its conditions and legal basis; compare SCZone and JAFZA criterion by criterion; and work through feasibility with you (NPV, IRR, payback). Ask me anything investment or finance related, even outside the two zones.',
  },
  thanks: {
    ar: 'العفو 🙂 لو حابب نكمل، ابعتلي سؤال عن مشروعك أو عن المنطقتين.',
    en: 'You are welcome 🙂 Whenever you want to continue, ask me about your project or the two zones.',
  },
  goodbye: {
    ar: 'مع السلامة 👋 لو احتجت أي حاجة أنا هنا.',
    en: 'Goodbye 👋 I am here whenever you need anything.',
  },
};

/** Words that mark a question as being about this platform's subject. */
const PLATFORM_TERMS =
  /(منطق|مناطق|sczone|jafza|جافزا|قناه السويس|السويس|جبل علي|حافز|حوافز|اعفاء|إعفاء|جمرك|ضريب|ضرائب|استثمار|مستثمر|راس المال|رأس المال|تكلف|تكاليف|سعر|ارض|أرض|ميناء|موانئ|لوجست|شحن|تصدير|استيراد|سوق|اسواق|أسواق|نشاط|قطاع|مؤشر|مؤشرات|مقارن|توصي|توصية|جدوي|جدوى|رخص|ترخيص|شركه|شركة|مشروع|تمويل|ارباح|أرباح|invest|incentive|customs|tax|zone|port|logistic|market|indicator|comparison|feasib|npv|irr|roi|project|capital|cost|license|company)/;

function isPlatformQuestion(query: string): boolean {
  return PLATFORM_TERMS.test(normalize(query));
}

export function answerFromKnowledgeBase(query: string, lang: Language): KnowledgeAnswer {
  // 1) Greetings, identity, thanks and goodbyes: a short human reply.
  const socialIntent = detectSocialIntent(query);
  if (socialIntent) {
    const reply = SOCIAL_REPLIES[socialIntent];
    return {
      confident: true,
      replyStyle: 'conversational',
      headline: '',
      summary: '',
      text: reply[lang],
      keyHighlights: [],
      followUps: [],
      sources: [],
      dataGapDisclosure: '',
    };
  }

  const { tokens, ranked, zones } = scoreQuery(query);
  const recommendedPage = detectPage(query);

  // "Which zone is better?" cannot be answered without the investor's own profile:
  // the platform computes it from the nine weighted priorities inside Project Fit.
  if (/انسب|أنسب|افضل منطقه|أفضل منطقة|which zone|better zone|recommend/.test(normalize(query))) {
    const criterionNames = COMPARISON_ROWS.slice(0, 8).map((row) => row.criterion[lang]);
    return {
      confident: true,
      headline:
        lang === 'ar'
          ? 'الأفضلية تُحسب من ملف مشروعك لا من قاعدة عامة'
          : 'The better zone is computed from your project profile, not from a generic rule',
      summary:
        lang === 'ar'
          ? 'لا توجد منطقة «أنسب» لكل المستثمرين: المنصة ترجّح ثمانية معايير بأوزان أولوياتك التسع (1–5) وتُظهر التوصية مع أسبابها وأوجه نقص البيانات.'
          : 'There is no universally better zone: the platform weights eight criteria by your nine priority weights (1–5) and shows the recommendation with its reasons and data gaps.',
      text: [lang === 'ar' ? 'المعايير التي تدخل الترجيح:' : 'Criteria entering the weighting:', ...criterionNames.map((name) => `• ${name}`)].join('\n'),
      keyHighlights:
        lang === 'ar'
          ? [
              'النتيجة تختلف من مستثمر لآخر حسب النشاط ورأس المال والأسواق وأولوياتك.',
              'لو كانت البيانات غير كافية تظهر النتيجة غير حاسمة بدل توصية مضللة.',
              'كل سبب في التوصية مربوط بمصدره وتاريخ مراجعته.',
            ]
          : [
              'Results change per investor with activity, capital, markets and priorities.',
              'When data is insufficient the result is shown as inconclusive instead of misleading.',
              'Every reason in the recommendation is tied to its source and review date.',
            ],
      followUps:
        lang === 'ar'
          ? ['ما الفرق بين SCZone وJAFZA في الضرائب؟', 'ما شروط الرخصة الذهبية في SCZone؟', 'ما تكاليف الأرض والمرافق؟']
          : ['How do SCZone and JAFZA differ on tax?', 'What are the SCZone Golden License conditions?', 'How do land and utility costs compare?'],
      sources: Array.from(
        new Set(
          COMPARISON_ROWS.flatMap((row) =>
            row.sourceIds.map((id) => sourceLabel(id, lang)).filter((name): name is string => Boolean(name))
          )
        )
      ).slice(0, 4),
      dataGapDisclosure:
        lang === 'ar'
          ? 'تنبيه: التوصية لا تعني ضمان نجاح الاستثمار، ولا تُغني عن دراسة الجدوى أو الموافقات الرسمية.'
          : 'Note: a recommendation does not guarantee investment success and does not replace a feasibility study or official approvals.',
      recommendedPage: 'advisor',
    };
  }

  const top = ranked.slice(0, 4);
  const best = top[0];
  const isConfident = Boolean(best) && best.matched.length >= 1 && best.score >= 8 && tokens.length > 0;

  if (!isConfident) {
    const moduleHint = MODULE_HINTS.find((hint) => hint.test.test(normalize(query)));
    if (moduleHint) {
      return {
        confident: true,
        headline:
          moduleHint.page === 'calculator'
            ? lang === 'ar'
              ? 'هذا يُحسب في الحاسبة المالية داخل المنصة'
              : 'This is computed in the in-app financial calculator'
            : lang === 'ar'
              ? 'هذه الحالة يدعمها محرك تحليل المشروع'
              : 'The Project Fit engine covers this case',
        summary: moduleHint[lang],
        text:
          lang === 'ar'
            ? 'لا أُصدر أرقامًا أو نتائج غير موثقة من خارج قاعدة البيانات، لكن الأداة المخصصة داخل المنصة تحسب هذا من مدخلاتك وتُظهر المنهجية والمصادر.'
            : 'I do not produce unsourced numbers, but the dedicated in-app tool computes this from your inputs and shows the method and sources.',
        keyHighlights: [],
        followUps:
          lang === 'ar'
            ? ['ما الفرق بين SCZone وJAFZA في الضرائب؟', 'ما البيانات غير المتاحة عن جافزا؟']
            : ['How do SCZone and JAFZA differ on tax?', 'Which data is unavailable for JAFZA?'],
        sources: [],
        dataGapDisclosure:
          lang === 'ar'
            ? 'النتائج المالية تقديرات دعم قرار مبنية على مدخلاتك، وليست ضمانًا للأرباح.'
            : 'Financial outputs are decision-support estimates based on your inputs, not profit guarantees.',
        recommendedPage: moduleHint.page,
      };
    }

    // 2) Something unrelated to the platform: say so in one line, no platform dump.
    if (!isPlatformQuestion(query)) {
      return {
        confident: true,
        replyStyle: 'conversational',
        headline: '',
        summary: '',
        text:
          lang === 'ar'
            ? 'السؤال ده برّه موضوع المنصة، فمش هقدر أفيدك فيه. أنا هنا أساعدك في مشروعك: الحوافز وشروطها، والمقارنة بين قناة السويس وجبل علي، والتكاليف، والجدوى.'
            : 'That is outside the platform\'s subject, so I cannot help with it. I am here for your project: incentives and their conditions, the SCZone vs. JAFZA comparison, costs and feasibility.',
        keyHighlights: [],
        followUps: [],
        sources: [],
        dataGapDisclosure: '',
      };
    }

    const gapLines = OFFICIAL_DATA_GAPS_REGISTRY.slice(0, 3).map((gap) =>
      lang === 'ar' ? `• ${gap.title.ar}: ${gap.reason.ar}` : `• ${gap.title.en}: ${gap.reason.en}`
    );
    return {
      confident: false,
      headline:
        lang === 'ar'
          ? 'البيانات المتاحة داخل المنصة غير كافية للإجابة على هذا السؤال'
          : 'The in-app data is not sufficient to answer this question',
      summary:
        lang === 'ar'
          ? 'لا أجد في قاعدة المعرفة الموثقة داخل التطبيق ما يكفي للإجابة بدقة، ولن أخترع معلومة غير موثقة.'
          : 'The published sources inside the platform do not hold enough to answer this accurately, and I will not invent an unsourced answer.',
      text: buildCoverageNote(lang),
      keyHighlights:
        lang === 'ar'
          ? [
              'يمكنك إعادة صياغة السؤال حول حوافز، أو مقارنة، أو تكاليف، أو أسواق، أو نشاط، أو مؤشرات.',
              'أو استخدم محرك التوصية في «تحليل المشروع» للحصول على نتيجة مفسّرة بمصادرها.',
            ]
          : [
              'Try rephrasing around incentives, comparison criteria, costs, markets, activities, or indicators.',
              'Or use the Project Fit engine for a source-cited, explained recommendation.',
            ],
      followUps:
        lang === 'ar'
          ? [
              'ما الفرق بين SCZone وJAFZA في الحوافز الجمركية؟',
              'ما شروط الاستفادة من الحوافز الضريبية في SCZone؟',
              'أي منطقة أنسب لنشاط صناعي؟',
            ]
          : [
              'How do SCZone and JAFZA differ on customs incentives?',
              'What conditions apply to SCZone tax incentives?',
              'Which zone fits an industrial project?',
            ],
      sources: gapLines,
      dataGapDisclosure:
        lang === 'ar'
          ? 'تنبيه إفصاح: بعض السلاسل الرسمية غير منشورة (مثل التدفقات النقدية الفعلية لـ SCZone والسلاسل السنوية المنفصلة لـ JAFZA)، ولهذا لا تُقدَّر داخل المنصة.'
          : 'Disclosure: some official series are unpublished (e.g. SCZone actual cash FDI and standalone JAFZA annual series), so they are never estimated inside the platform.',
      recommendedPage: 'advisor',
    };
  }

  const primary = best.entry.doc;
  const supporting = top
    .slice(1)
    .filter(
      (item) =>
        item.entry.doc.kind === primary.kind &&
        item.entry.doc.group === primary.group &&
        item.score >= best.score * 0.5
    )
    .slice(0, 2)
    .map((item) => item.entry.doc);

  const zoneScopeLabel =
    zones.sczone && !zones.jafza
      ? lang === 'ar'
        ? 'SCZone'
        : 'SCZone'
      : zones.jafza && !zones.sczone
        ? 'JAFZA'
        : 'SCZone · JAFZA';

  const headline =
    primary.kind === 'comparison'
      ? lang === 'ar'
        ? `مقارنة ${zoneScopeLabel}: ${primary.title.ar}`
        : `Comparison ${zoneScopeLabel}: ${primary.title.en}`
      : lang === 'ar'
        ? primary.title.ar
        : primary.title.en;

  const primarySentences = splitSentences(primary.body[lang]);
  const summary = primarySentences[0] ?? primary.body[lang];

  const bullets: string[] = [];
  [primary, ...supporting].forEach((doc) => {
    const label = doc.title[lang];
    const body = excerpt(doc.body[lang], 320);
    bullets.push(`• ${label}: ${body}`);
  });

  const sourceNames = Array.from(
    new Set([primary, ...supporting].flatMap((doc) => doc.sourceIds.map((id) => sourceLabel(id, lang))))
  ).filter((name): name is string => Boolean(name));

  const gapDocs = top.filter((item) => item.entry.doc.kind === 'gap').map((item) => item.entry.doc);
  const dataGapDisclosure = gapDocs.length
    ? gapDocs.map((doc) => `• ${doc.title[lang]}: ${doc.body[lang]}`).join(' ')
    : lang === 'ar'
      ? 'كل ما ورد أعلاه مسند إلى المصادر المنشورة داخل المنصة، مع تاريخ آخر مراجعة لكل مصدر. القيم التقديرية للنماذج المالية تبقى تقديرات دعم قرار وليست ضمان ربح.'
      : 'Everything above is grounded in the documents published inside the platform, each with its last review date. Financial model outputs remain decision-support estimates, not profit guarantees.';

  const keyHighlights = Array.from(
    new Set([
      ...primarySentences.slice(1, 3).map((sentence) => excerpt(sentence, 220)),
      ...supporting.map((doc) => `${doc.title[lang]}: ${excerpt(doc.body[lang], 180)}`),
    ])
  ).filter((line) => line.length > 0).slice(0, 3);

  const followUps =
    lang === 'ar'
      ? ['ما شروط الاستفادة من هذا الحافز؟', 'كيف يختلف الأمر في المنطقة الأخرى؟', 'ما البيانات غير المتاحة هنا؟']
      : ['What conditions apply to this incentive?', 'How does the other zone differ?', 'Which data is unavailable here?'];

  return {
    confident: true,
    headline,
    summary,
    text: bullets.join('\n\n'),
    keyHighlights,
    followUps,
    sources: sourceNames,
    dataGapDisclosure,
    recommendedPage,
  };
}

export function knowledgeBaseStats(): { documents: number; sources: number } {
  return { documents: DOCS.length, sources: Object.keys(RESEARCH_SOURCES).length };
}

export const KNOWLEDGE_BASE_COVERAGE = {
  ar: [
    'الحوافز الضريبية والجمركية والمالية والتشريعية والإدارية',
    'المقارنة بين SCZone وJAFZA على ثمانية معايير',
    'التكاليف والأسواق المستهدفة والأنشطة المؤهلة',
    'المؤشرات الاقتصادية 2014–2026 وسجل البيانات غير المتاحة',
  ],
  en: [
    'Tax, customs, financial, legislative and administrative incentives',
    'SCZone vs. JAFZA comparison across eight criteria',
    'Costs, target markets and eligible activities',
    '2014–2026 economic indicators and the data-gap registry',
  ],
};

export function knowledgeBaseLabel(lang: Language): string {
  return lang === 'ar'
    ? `المصادر المنشورة داخل المنصة (${DOCS.length} مدخلًا · ${Object.keys(RESEARCH_SOURCES).length} مصدرًا)`
    : `Documents published inside the platform (${DOCS.length} entries · ${Object.keys(RESEARCH_SOURCES).length} sources)`;
}

export function navLabelFor(page: PageId, lang: Language): string {
  return UI_TEXT.navFull[page]?.[lang] ?? UI_TEXT.brand.name;
}
