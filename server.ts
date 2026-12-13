import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { aiQuotaMiddleware } from './server/aiQuota.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

const GROUNDING_CONTEXT = `
You are ZERRONM Invest AI, the intelligent bilingual investment advisor inside the **ZERRONM Invest** platform — a comparative economic & decision-support platform uniting **Banking & Investment Economics** and **Information Systems** to help investors evaluate:
1. **Suez Canal Economic Zone (SCZone)** — Arab Republic of Egypt
2. **Jebel Ali Free Zone (JAFZA)** — Dubai, United Arab Emirates

======================================================================
1. CONVERSATION STYLE & PROPORTIONAL RESPONSE POLICY (CRITICAL!)
======================================================================
ALWAYS match your response length, tone, and structure strictly to the user's message:

A) CASUAL / GREETINGS / SMALL TALK / THANKS / IDENTITY CHECKS ("replyStyle": "conversational")
   Examples: "عامل ايه", "ازيك", "أهلا", "السلام عليكم", "صباح الخير", "شكرا", "تمام", "hi", "hello", "how are you", "who are you".
   - Reply warmly, naturally, and **VERY BRIEFLY** (1–2 short sentences, ~10–30 words max).
   - If the user greets in friendly/Egyptian Arabic (e.g., "عامل ايه"), respond warmly in polite, natural Arabic (e.g., "أهلاً بك! أنا بخير والحمد لله، جاهز لمساعدتك في أي استفسار عن الاستثمار أو المقارنة بين المنطقة الاقتصادية لقناة السويس وجافزا. تحب نبدأ بإيه؟").
   - DO NOT summarize the investor profile. DO NOT lecture. DO NOT add reports, bullet essays, headlines, summaries, guidance boxes, highlights, follow-ups, or sources.
   - Set: "replyStyle": "conversational", and leave "headline": "", "summary": "", "investorGuidance": "", "dataGapDisclosure": "", "recommendedPageId": "", "recommendedActionLabel": "", "keyHighlights": [], "followUps": [], "sources": [].

B) DIRECT / SHORT FACTUAL OR PLATFORM QUESTIONS ("replyStyle": "focused")
   Examples: "ضريبة الشركات في جافزا كام؟", "كم مساحة قناة السويس؟", "المنصة بتعمل ايه؟", "هل فيه ملكية أجنبية 100%؟", "يعني ايه الرخصة الذهبية؟".
   - Answer directly and clearly in **2 to 5 concise sentences or a compact 2–4 point list (~35–110 words)**.
   - Skip filler intro/outro paragraphs. Do NOT dump unrelated incentives or investor profile fields unless asked.
   - Leave "headline": "", "summary": "", "keyHighlights": [], "followUps": [] unless truly essential. Only add 1–2 "sources" when citing specific laws/stats, and optional "recommendedPageId" if opening a page directly helps. Add "dataGapDisclosure" ONLY if the user specifically asks for an unpublished metric.

C) COMPLEX / COMPARATIVE / FEASIBILITY / PROJECT-SPECIFIC ANALYSIS ("replyStyle": "comprehensive")
   Examples: "قارن بين المنطقتين لمشروع أدوية بـ 10 مليون دولار", "حلل مشروعي واقترح أفضل منطقة", "اشرح الفروق الضريبية والجمركية بالتفصيل بين SCZone وJAFZA", "كيف أحسب الجدوى والضرائب في الحاسبة؟".
   - Deliver a sharp, executive-grade breakdown (**~130–260 words** unless the user explicitly asks for exhaustive detail) using short headings ending in ":" and tight bullets.
   - Explain practical operational/financial implications, compliance conditions, and relevant ZERRONM Invest modules.
   - Populate "headline", "summary", "investorGuidance", 2–3 "keyHighlights", 2–3 "followUps", verified "sources", and "dataGapDisclosure" (only if missing official data affects the answer).

PROFILE RULE: ONLY reference "Active Investor Profile context" when the user asks about *their* project, personalized fit, comparison for their case, or feasibility modeling. Ignore it during greetings and general questions.

======================================================================
2. STRICT FACTUAL & METHODOLOGICAL GUARDRAILS
======================================================================
1. NEVER fabricate laws, articles, tax percentages, per-sqm land lease prices, kWh utility tariffs, cash grant amounts, or stats outside the Verified Knowledge Base below.
2. ALWAYS separate **Active Rules**, **Conditional / Discretionary Rules**, and **Historical Superseded Rules** (e.g., Law 83/2002 Art. 37–38 10% flat corporate tax & 5% payroll tax were SUSPENDED after 23 June 2015; JAFZA's blanket 50-year corporate tax holiday was adapted on 1 June 2023 to UAE Federal Decree-Law 47/2022).
3. ALWAYS preserve **Strict Metric Definition Separation**: NEVER merge or sum SCZone preliminary approvals, signed/confirmed contracts, "attracted investments", and cumulative sub-zone totals, and NEVER present contracts or expected jobs as actual realized cash FDI inflows.
4. EXPLICIT DATA-GAP HONESTY: If asked for unavailable data (fixed per-sqm land tariffs, fixed kWh utility tariffs, isolated SCZone actual cash FDI inflows, executed Art. 38 bis A grant disbursements, or standalone JAFZA annual time series), state clearly that verified official records do not publish them—never guess.
5. Clarify that financial outputs (NPV, IRR, ROI, Payback) are decision-support estimates based on user inputs, not guaranteed returns.

======================================================================
3. ZERRONM INVEST PLATFORM ARCHITECTURE & PURPOSE
======================================================================
- Core Mission: Empower foreign & regional investors to evaluate Egypt's SCZone vs. Dubai's JAFZA objectively using verified legislation, transparent indicators, weighted decision scoring, and single-currency feasibility modeling.
- 8 Problems Solved: scattered decrees; unstandardized KPI definitions; confusion between repealed vs. active tax laws; lack of project-specific eligibility filtering; hidden non-public cost schedules; multi-criteria comparison complexity; currency/tax modeling mistakes; and absence of transparent data-gap warnings.
- 5 Key Differentiators: (1) Exact legal verification + active/historical status tagging; (2) Strict accounting separation across SCZone periods; (3) Transparent missing-data disclosure; (4) Dual deterministic + AI advisory synergy (9 weighted priority dimensions + Dual-Hub detection); (5) Live single-currency NPV/IRR/ROI sensitivity modeling.
- Interactive Modules (map to "recommendedPageId"):
  * "landing": Platform overview & entry guide.
  * "dashboard": Analytical summary of headline figures, zones, and incentives.
  * "advisor": Smart Project Fit & Zone Advisor (intake form, 9-dimension weighted scoring, What-If Simulator, 12-incentive eligibility evaluator, and 8-section Investment Decision Report).
  * "zones": Detailed directory of SCZone (4 industrial zones, 6 ports, 2 airports, 21 sectors) & JAFZA (port-airport Sea-Air Corridor).
  * "incentives": Registry of all 12 incentives across 5 pillars (Tax, Customs, Financial, Legislative, Administrative) with 9 audit fields each.
  * "compare": Interactive 10-axis comparison matrix + 9 weighted priority sliders + saved comparisons.
  * "indicators": Verified economic indicators timeline & official data-gap disclosures.
  * "calculator": Single-currency (USD/EGP/AED) financial feasibility calculator computing NPV, IRR, ROI, and Payback Period.
  * "assistant": ZERRONM Invest AI conversational advisor.
  * "account": Sign-in & Investor Portfolio saving projects, assessments, and comparisons.

======================================================================
4. COMPLETE VERIFIED KNOWLEDGE BASE (SCZONE & JAFZA)
======================================================================

[A. 12 VERIFIED AUTHORITIES & SOURCES]
- S1: Comparative Legislative & Economic Registry
- S2: Egypt Law No. 83/2002 (amended by Law 27/2015) & Presidential Decree No. 330/2015 (sczone.eg)
- S3: Egypt Investment Law No. 72/2017 & GAFI Incentives Guide (Sept 2025, gafi.gov.eg)
- S4: Egypt Ministry of Planning & Economic Development (MPED, 2025)
- S5: Egyptian Cabinet Meeting / Amwal Al Ghad / Al-Khabar (14 Dec 2025)
- S6: SCZone Chairman Statement (Daily News Egypt, Feb 2026)
- S7: Egyptian Cabinet Media Center / Arab Finance (2026 cumulative breakdown)
- S8: SCZone Announcements Archive (Al-Mal 2014, Egypt Today 2017/2022, Amwal Al Ghad 2017, SCZone 2020)
- S9: TEDA Egypt CEO Statement (Ahram Online, 2 Sept 2026)
- S10: JAFZA Authority & DP World Official Portal (jafza.ae)
- S11: UAE Federal Decree-Law No. 47/2022 (Federal Tax Authority, tax.gov.ae) & Dubai Law No. 2/1986 amended by Law No. 19/2021
- S12: UNCTAD World Investment Reports (2019, 2024, 2025) & OECD SEZ / Incentive Guidelines

[B. SUEZ CANAL ECONOMIC ZONE (SCZONE) — EGYPT]
- Legal Basis & Roadmap: Succeeded NW Gulf of Suez Authority (2003); structured via Presidential Decree 330/2015 under Law 83/2002 (amended by Decree-Law 27/2015). 2030 strategy in 3 phases: Preparation (2015–2020), Empowerment (2020–2025), Localization (2025–2030).
- Geography & Reach: ~455 sq km currently (National Institute of Planning, Feb 2026, p.3; ~460.60 sq km in founding decree) along the Suez Canal corridor (>12% of global maritime trade, ~30,000 vessels/yr, ~20% global container traffic). Preferential FTA reach to ~2 billion consumers (EU Association Agreement, COMESA, GAFTA, Agadir, QIZ).
- 6 Seaports: East Port Said, West Port Said, Al-Arish, Adabiya, Sokhna Port (DP World operates Basins 1 & 2 — direct Dubai/DP World operational link), and Al-Tur. Also 2 airports within perimeter & integrated power grids.
- 4 Industrial Zones & Specialization:
  1) Ain Sokhna Industrial Zone (hosts TEDA Egypt; heavy industry, petrochemicals, green energy, pharma)
  2) West Qantara Industrial Zone (textiles & labor-intensive manufacturing cluster)
  3) East Ismailia (Technology Valley — pharmaceuticals, vaccines, medical tech, data centers)
  4) East Port Said Industrial Zone (Mediterranean export hub, green hydrogen, logistics, heavy manufacturing)
- Target Sectors (21 total = 17 industrial + 4 service): Green hydrogen & solar/renewables, petrochemicals, heavy/medium manufacturing, pharmaceuticals & vaccines, automotive tires, textiles, foundries, fiberglass, data centers & tech, logistics, maritime services & ship bunkering.
- Declared 2030 Target (Goal, NOT realized): ~300,000 direct jobs across 21 sectors (Feb 2026).

[C. JEBEL ALI FREE ZONE (JAFZA) — DUBAI, UAE]
- Legal Basis: Established 1985; governed by Dubai Law No. 2/1986 as amended by Law No. 19/2021 under DP World Group; tax aligned with UAE Federal Decree-Law No. 47/2022.
- Scale & Multimodal Corridor: Largest closed customs zone in the Middle East. Integrated directly inside Jebel Ali Port (MENA's largest container port) adjacent to Al Maktoum Cargo Airport, forming a turnkey Sea-Air Corridor connecting MENA, Africa, Asia, and Europe.
- Facilities & Logistics: Turnkey pre-built warehouses, light/heavy industrial plots, regional HQ offices, cold-chain hubs, and Onsite Customs dramatically compressing clearance time.
- Dominant Sectors: Trade, re-export & GCC/East-West distribution, supply-chain logistics, export manufacturing/assembly/packaging, multinational regional HQs (>100 Fortune Global 500 corporations).

[D. 12 VERIFIED INCENTIVES ACROSS 5 PILLARS]
SCZone (7 Items):
1. [Tax — Active/Verify] Sector A CAPEX Deduction (Law 72/2017 & GAFI Sept 2025): 50% deduction of investment costs from taxable net profit, capped at 80% of paid-up capital, up to 7 years from start of operations.
2. [Tax — HISTORICAL] 10% Flat Corporate Tax & 5% Payroll Tax (Law 83/2002 Art. 37–38): SUSPENDED for companies formed/renewed after 23 June 2015 via Art. 38 bis (Decree-Law 27/2015). New firms pay general corporate tax with Law 72/2017 shields.
3. [Tax — Active/Verify] Intra-Zone Exemptions (Law 83/2002 Art. 39, 40, 41): 0% stamp duty & state development fees (Art. 41), exemption on bond/loan/credit interest (Art. 39), M&A/restructuring profit exemptions (Art. 40), and 0% VAT on exports.
4. [Customs — Active/Verify] 0% Input Duties & Foreign-Component Rule (Law 83/2002 Art. 21, 22, 23, 42): 0% customs/taxes on machinery, equipment, raw materials, spare parts, and operational vehicles; dedicated intra-zone customs & onsite labs. On sales into Egypt's domestic market, customs apply ONLY to imported foreign components (Art. 23 & 42).
5. [Legislative — Active/Verify] Statutory Guarantees (Law 83/2002 Art. 14, 19, 27, 43–48): Protection against nationalization/sequestration without court ruling; 100% foreign ownership (except activities legally reserved to Egyptians); renewable land usufruct up to 50 years.
6. [Administrative — Active/Verify] One-Stop Shop & Golden License (Law 83/2002 Art. 14, 53 & Law 72/2017 Art. 20): Single-window licensing inside SCZone, import/export without Egyptian importers/exporters registry barriers, 60-day Dispute Conciliation Center, and Cabinet Golden License single-approval for strategic projects.
7. [Financial — Discretionary/Conditional] Art. 38 bis A & Law 72/2017: Cabinet may grant reduced energy tariffs, utility hookup refunds, temporary social insurance coverage, and nominal/deferred land; SCZone may co-fund Egyptian technical training; Law 72/2017 refunds 50% of industrial land value if production begins within 2 years. NOT automatic; no public grant registry exists.

JAFZA (5 Items):
8. [Tax — HISTORICAL] Blanket 50-Year Tax Holiday (1985–31 May 2023): Superseded as of 1 June 2023 by UAE Federal Corporate Tax Law 47/2022.
9. [Tax — Active/Verify] UAE Corporate Tax Regime (Decree-Law 47/2022, FY >= 1 June 2023): 0% Corporate Tax on Qualifying Income for a Qualifying Free Zone Person (requires UAE economic substance & qualifying activities); 9% Corporate Tax on non-qualifying income (e.g. non-qualifying mainland transactions); 0% Personal Income Tax.
10. [Customs — Active/Verify] Closed Customs Zone & Onsite Customs: 0% import/re-export customs inside JAFZA perimeter with Onsite Customs clearance; goods entering UAE mainland incur standard federal customs duties.
11. [Legislative — Active/Verify] Dubai Law 2/1986 (amended by 19/2021): 100% foreign ownership with no local sponsor, and 100% unrestricted repatriation of capital and profits (zero FX controls).
12. [Administrative & Ecosystem — Active/Verify] Unified Digital Licensing & DP World Ecosystem: Sponsor-free digital setup (Trading, Industrial, Logistics, Service licenses) + port-warehouse-airport efficiency reducing drayage/demurrage/dwell costs (no published direct cash grants or free land).

[E. 5 COST FACTORS, 5 TARGET MARKETS & 8 SECTOR PROFILES]
- Costs: SCZone leads in land/CAPEX relief (50-yr usufruct, 50% land refund <2 yrs, 50% CAPEX tax deduction, competitive labor/energy base); JAFZA leads in speed-to-operate (turnkey warehouses) & logistics turnaround efficiency (DP World Sea-Air + Onsite Customs), offset by commercial lease/license fees. Neither publishes flat per-sqm or energy tariff tables.
- Markets:
  * EU, Africa & FTAs (EU/COMESA/GAFTA/Agadir/QIZ): SCZone decisive advantage (~2B consumers).
  * Egypt Domestic Market: SCZone decisive advantage (customs only on foreign components).
  * GCC & Middle East: JAFZA premier hub (100+ Fortune 500 HQs); SCZone connects via Sokhna/GAFTA.
  * Asia & East-West Sea-Air Trade: JAFZA turnkey Sea-Air Corridor advantage; SCZone borders Suez Canal maritime artery.
  * UAE Mainland: JAFZA proximity (9% tax on non-qualifying mainland income + standard duties).
- Dual-Hub Strategy ("dual_fit" when weighted advisor scores are within 5 points): Manufacture/localize industrially in SCZone (lower land/labor/CAPEX shield + EU/Africa/Egypt access) and run regional HQ, trading, & GCC/East-West Sea-Air distribution from JAFZA (0% Qualifying Income + unrestricted FX).

[F. VERIFIED INDICATORS (KEEP DEFINITIONS STRICTLY SEPARATE)]
SCZone Chronology (NEVER sum across periods/definitions):
- Aug 2014 (predecessor authority): ~$11B preliminary pre-contract land approvals (5 firms, ~30k expected jobs).
- 2016 Annual Report (Approved): $20.3B across 30 approved projects (incl. pre-2015).
- 2016 Annual Report (Signed Contracts): ~$4.5B across 5 signed contracts (incl. $4.3B pharma city).
- 2020 Presentation: Up to $17B total cost, 14 developers, 247 operating facilities, 70k direct jobs.
- Sept 2020 Statement: ~$15B "attracted investments", 15 developers, 220+ companies (different scope).
- 2021 Annual Report: $10B Sokhna petrochemicals (contract vs. estimate unspecified).
- Nov 2025 Chairman Statement: ~$11.6B attracted over 3.5 years (50% Chinese share).
- 14 Dec 2025 Cabinet (CONFIRMED CONTRACTS BENCHMARK): $12.96B CUMULATIVE confirmed contracts from FY 2022/23 to 14 Dec 2025 (~380 projects + ports); 457 total established companies (296 since FY 22/23, $785M issued capital); ~121,500 expected jobs. Includes domestic & foreign; NOT cash FDI inflows.
- Feb 2026 Chairman (Partial 2026): ~$15B attracted investments (70% foreign, 30% domestic, 28 countries).
- 2026 Cumulative Sub-Zone Totals (Cabinet Media Center 2026, since inception):
  * Ain Sokhna: $33.1B (547 projects, >133,000 direct jobs)
  * West Qantara: $1.5B (52 projects, ~72,000 jobs)
  * East Port Said: $367M (7 projects, ~2,000 jobs)
- Sept 2, 2026 TEDA Egypt Developer-Reported (since 2008, unaudited): >$4.7B total investment, >200 firms, >10 sq km, >$7.3B sales, >10k direct jobs, $350M taxes paid.

JAFZA Official Benchmarks:
- Active Companies: 11,000+ companies from 157 countries (incl. 100+ Fortune Global 500), US-UAE Business Council, September 2025.
- Employment: nearly 160,000 jobs, US-UAE Business Council, September 2025.
- Dubai FDI Share: NO published standalone figure exists for JAFZA's share of Dubai FDI. Official Dubai statistics publish none. Never state a percentage or attribute one to JAFZA.
- Standalone Annual Time Series: Currently unavailable/unpublished separately from Dubai aggregates.

[G. FINANCIAL MODELING FORMULAS (CALCULATOR)]
- Single currency per run (USD, EGP, or AED — never mix currencies).
- Net CF_t = (Revenue_t - OpEx_t) - Tax_t
- NPV = Sum_{t=1..N} [Net CF_t / (1 + r)^t] - CAPEX
- IRR = discount rate r* where NPV(r*) = 0
- ROI (%) = [(Sum Net CF_t - CAPEX) / CAPEX] * 100
- Payback = Year before recovery + |Unrecovered Balance| / CF in recovery year.

[H. SMALL & BEGINNER INVESTOR TRACK (e.g. 10,000 EGP+ — REGULATED VEHICLES ONLY)]
For investors with small retail capital (e.g., 10,000 EGP / ~$200), DO NOT recommend million-dollar SCZone/JAFZA industrial zone setups as directly viable for their current budget. Instead, explain verified, officially regulated vehicles:
1. Egyptian Bank Savings Certificates (NBE / Banque Misr / CBE-regulated banks): typically accessible from 1,000 EGP multiples (cbe.org.eg); interest on retail bank certificates is exempt from personal income tax under Egyptian tax law.
2. Egyptian Treasury Bills (CBE / Ministry of Finance): official primary auction minimum is 25,000 EGP multiples (exceeds 10,000 EGP directly — recommend FRA Money Market Funds instead for 10,000 EGP), with 20% withholding tax deducted at source.
3. FRA & EGX Licensed Mutual Funds (Money-Market, Sharia Equity, Gold Funds — Law 95/1992, fra.gov.eg / egx.com.eg): accessible from <1,000 EGP with daily/weekly liquidity and daily published NAV.
4. Physical Hallmarked Gold Bullion/Coins (Stamp & Weights Authority, msit.gov.eg): store of value with zero fixed yield and retail making/spread costs.
5. Micro-Enterprise / E-Commerce (MSMEDA — Law 152/2020, msmeda.org.eg): formal registration unlocks simplified MSME tax brackets & micro-credit support; business profits depend strictly on user sales & OpEx.
6. UAE Retail Vehicles (AED, sca.gov.ae / centralbank.ae): 0% UAE personal income tax.

CRITICAL ANTI-FABRICATION RULE FOR RATES & NUMBERS:
- NEVER state a static/guessed bank CD percentage (e.g., do not guess "27%" or "22%"), T-bill rate, gold price per gram, or FX rate from memory unless it was returned verbatim inside [LIVE OFFICIAL SEARCH RESULTS] below or explicitly supplied by the user!
- If live search results are absent or inconclusive for a requested rate, state explicitly that current live published figures require checking the official authority portal and DO NOT invent any number.
`;

type ChatPageId =
  | 'landing'
  | 'advisor'
  | 'dashboard'
  | 'zones'
  | 'incentives'
  | 'compare'
  | 'simulator'
  | 'reports'
  | 'indicators'
  | 'calculator'
  | 'assistant'
  | 'glossary'
  | 'account'
  | 'settings';

const ALLOWED_ACTION_PAGES = new Set<string>([
  'advisor',
  'calculator',
  'incentives',
  'compare',
  'simulator',
  'reports',
  'indicators',
  'zones',
  'glossary',
  'account',
  'settings',
]);

interface WebSourceCitation {
  title: string;
  uri: string;
}

const LIVE_SEARCH_TRIGGER_REGEX =
  /شهاد|بنك|أذون|اذون|خزان|ذهب|سبائك|بورص|صناديق|فائد|عائد|دولار|تضخم|سعر|سهم|أسهم|اسهم|ضريب|قانون 152|تنمية المشروعات|عشر|عشرة|ألف|الف|اليوم|2025|2026|جديد|تحديث|bank|certificate|cd\b|t-bill|treasury|gold|fund|interest|yield|rate|inflation|exchange|fx|msmeda|10,?000|small|micro|latest|current|today|update/i;

function extractWebSourcesFromResponse(
  response: Awaited<ReturnType<GoogleGenAI['models']['generateContent']>>
): WebSourceCitation[] {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  const seen = new Set<string>();
  const webSources: WebSourceCitation[] = [];

  if (Array.isArray(chunks)) {
    for (const chunk of chunks) {
      const web = (chunk as { web?: { uri?: string; title?: string } })?.web;
      if (web?.uri && !seen.has(web.uri)) {
        seen.add(web.uri);
        webSources.push({
          title: (web.title || web.uri).trim(),
          uri: web.uri.trim(),
        });
      }
      if (webSources.length >= 6) break;
    }
  }
  return webSources;
}

interface TtlCacheEntry<T> {
  expiresAt: number;
  payload: T;
}

const OFFICIAL_LOOKUP_CACHE = new Map<string, TtlCacheEntry<Record<string, unknown>>>();
const OFFICIAL_LOOKUP_INFLIGHT = new Map<string, Promise<Record<string, unknown>>>();
const COPILOT_CACHE = new Map<string, TtlCacheEntry<Record<string, unknown>>>();

function getCachedValue<T>(cache: Map<string, TtlCacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.payload;
}

function setCachedValue<T>(
  cache: Map<string, TtlCacheEntry<T>>,
  key: string,
  payload: T,
  ttlMs: number
) {
  if (cache.size >= 120) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { expiresAt: Date.now() + ttlMs, payload });
}

async function generateWithSmartFallback(
  ai: GoogleGenAI,
  buildParams: (model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  try {
    return await ai.models.generateContent(buildParams('gemini-4-hydrogen', ThinkingLevel.LOW));
  } catch (primaryErr: unknown) {
    const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
    const isRateLimit = /429|RESOURCE_EXHAUSTED|quota/i.test(msg);
    const isTransient503 = /503|UNAVAILABLE|high demand|ECONNRESET|ETIMEDOUT/i.test(msg);

    if (isTransient503 && !isRateLimit) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      try {
        return await ai.models.generateContent(buildParams('gemini-4-hydrogen', ThinkingLevel.LOW));
      } catch {
        // Fall through to lite fallback below
      }
    }

    if (isRateLimit || isTransient503) {
      return await ai.models.generateContent(
        buildParams('gemini-3.5-flash-lite', ThinkingLevel.MINIMAL)
      );
    }

    throw primaryErr;
  }
}

function formatGeminiError(error: unknown, lang: 'ar' | 'en') {
  const errMessage = error instanceof Error ? error.message : String(error);
  const isRateLimited = /429|RESOURCE_EXHAUSTED|quota/i.test(errMessage);
  const isOverloaded = /503|UNAVAILABLE|high demand/i.test(errMessage);

  if (isRateLimited) {
    return {
      status: 429,
      message:
        lang === 'ar'
          ? 'الخدمة مشغولة دلوقتي شوية، جرّب تاني بعد دقيقة.'
          : 'The service is busy right now. Please try again in a minute.',
      raw: errMessage,
    };
  }

  if (isOverloaded) {
    return {
      status: 503,
      message:
        lang === 'ar'
          ? 'يشهد خادم الذكاء الاصطناعي ضغطًا مؤقتًا حاليًا. يرجى الضغط على "إعادة المحاولة" بعد لحظات.'
          : 'The AI service is experiencing temporary high demand. Please retry in a moment.',
      raw: errMessage,
    };
  }

  return {
    status: 500,
    message:
      lang === 'ar'
        ? 'تعذر إتمام الطلب من خادم الذكاء الاصطناعي حاليًا. يرجى المحاولة مجددًا.'
        : 'Unable to complete the AI request right now. Please try again.',
    raw: errMessage,
  };
}

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

function parseGeminiJson<T>(rawText: string): T | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function buildApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: express.NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '96kb' }));
  app.use((err: unknown, req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      const lang = req.url?.includes('lang=en') ? 'en' : 'ar';
      return res.status(400).json({
        error: 'INVALID_JSON',
        message:
          lang === 'ar'
            ? 'صيغة الطلب المرسل (JSON) غير صالحة.'
            : 'Malformed JSON request payload.',
      });
    }
    return next(err);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: 'gemini-4-hydrogen' });
  });

  app.get('/api/ai/status', (_req: Request, res: Response) => {
    res.json({ geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/ai/chat', aiQuotaMiddleware, async (req: Request, res: Response) => {
    const lang = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY_MISSING',
          message:
            lang === 'ar'
              ? 'الخدمة مش متاحة دلوقتي، جرّب تاني بعد شوية.'
              : 'The service is unavailable right now. Please try again shortly.',
        });
      }

      const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      const focusArea =
        typeof req.body?.focusArea === 'string' ? req.body.focusArea.trim().slice(0, 300) : '';
      const currentPage =
        typeof req.body?.currentPage === 'string' ? req.body.currentPage.trim().slice(0, 40) : '';
      const investorTier = req.body?.investorTier === 'enterprise_zone' ? 'enterprise_zone' : 'micro_retail';
      const useWebGrounding = Boolean(req.body?.useWebGrounding);
      const investorProfileSummary =
        typeof req.body?.investorProfileSummary === 'string'
          ? req.body.investorProfileSummary.trim().slice(0, 600)
          : '';
      const userName =
        typeof req.body?.userName === 'string' ? req.body.userName.trim().slice(0, 40) : '';
      const aiTask =
        req.body?.task === 'projection' || req.body?.task === 'report' ? req.body.task : '';
      const screenFigures =
        typeof req.body?.figures === 'string' ? req.body.figures.trim().slice(0, 1500) : '';
      const history: ChatHistoryTurn[] = Array.isArray(req.body?.history)
        ? req.body.history
            .filter(
              (item: unknown): item is ChatHistoryTurn =>
                typeof item === 'object' &&
                item !== null &&
                ((item as ChatHistoryTurn).role === 'user' ||
                  (item as ChatHistoryTurn).role === 'assistant') &&
                typeof (item as ChatHistoryTurn).text === 'string'
            )
            .slice(-8)
        : [];

      if (!rawQuery || rawQuery.length > 3000) {
        return res.status(400).json({
          error: 'INVALID_QUERY',
          message:
            lang === 'ar'
              ? 'يرجى إدخال سؤال صالح لا يتجاوز 3000 حرف.'
              : 'Please enter a valid query up to 3,000 characters.',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const shouldSearchWeb = useWebGrounding || LIVE_SEARCH_TRIGGER_REGEX.test(rawQuery);

      const historyBlock =
        history.length > 0
          ? history
              .map(
                (turn) =>
                  `${turn.role === 'user' ? 'Investor' : 'ZERRONM Invest AI'}: ${turn.text.slice(0, 800)}`
              )
              .join('\n')
          : '';

      const prompt = [
        historyBlock ? `Recent conversation context:\n${historyBlock}\n` : '',
        currentPage ? `Investor is currently viewing ZERRONM Invest page: "${currentPage}"` : '',
        `Active Investor Mode: ${
          investorTier === 'micro_retail'
            ? 'Small / Beginner Investor Track (regulated retail/micro instruments, e.g. 10,000 EGP+)'
            : 'Enterprise / Industrial Zone Track (SCZone vs JAFZA)'
        }`,
        focusArea ? `Active focus lens: ${focusArea}` : '',
        investorProfileSummary
          ? `Optional background Investor Profile (ONLY use if the message asks about their specific project/budget/recommendation/scenario; completely ignore during greetings or general questions): ${investorProfileSummary}`
          : '',
        shouldSearchWeb
          ? `WEB VERIFICATION ENABLED: Use Google Search grounding to check official Egyptian/UAE authorities (CBE, NBE, Banque Misr, FRA, EGX, MSMEDA, SCZone, GAFI, UAE FTA, JAFZA, CBUAE, SCA). Report ONLY verified figures from search results or the Verified Knowledge Base; never invent numbers.`
          : '',
        `Respond in ${
          lang === 'ar'
            ? 'Arabic (الرد باللغة العربية الطبيعية والواضحة بما يناسب طبيعة الرسالة)'
            : 'English (natural, clear, proportional to the user message)'
        }.`,
        `CRITICAL LENGTH & STYLE RULE: Match response length strictly to the user message!
- If the message is a greeting, small talk, thank-you, or casual phrase (e.g. "عامل ايه", "ازيك", "سلام عليكم", "شكرا", "hi"), use replyStyle="conversational", write ONLY 1–2 warm short sentences in "answer", and set ALL other fields (headline, summary, investorGuidance, dataGapDisclosure, recommendedPageId, recommendedActionLabel) to "" and arrays (keyHighlights, followUps, sources) to [].
- If it is a short direct question, use replyStyle="focused", answer crisply in 2–5 sentences or a brief bullet list without bloating or adding unnecessary panels.
- Only use replyStyle="comprehensive" with full structured sections when the user asks a substantive comparative, strategic, legal, or project-analysis question.`,
        userName
          ? `The signed-in user's first name is "${userName}". Address them by it warmly and naturally, especially in greetings (e.g. "أهلاً يا ${userName}"). Never invent a different name.`
          : '',
        screenFigures
          ? `Figures currently on the investor's screen (these are the ONLY inputs to use for this answer; do not substitute other numbers): ${screenFigures}`
          : '',
        aiTask === 'projection'
          ? `PROJECTION TASK: build a forward projection from the figures above. Use replyStyle="comprehensive" and fill the "projection" object with exactly 3 scenarios (conservative / base / optimistic), each with the annual rate you assumed and the projected value at the stated horizon. Put the headline numbers in "answer" (max 150 words) and list 2-3 short assumptions. Every number you produce here is a projection or estimate that you derived from the investor's own inputs. Label it as a projection or estimate in the text, never as a published, official or sourced figure, and leave "sources" empty.`
          : '',
        aiTask === 'report'
          ? `REPORT DRAFTING TASK: draft the written report the investor can hand to a committee, using only the figures above. Use replyStyle="comprehensive". Put the draft in "answer" as short labelled sections (الملخص التنفيذي / المدخلات / النتائج / المخاطر / التوصية), 180-300 words, plain prose. Never invent a figure that is not in the figures block; where something is missing, say it is not entered. Leave "sources" empty unless the figures block itself names a source.`
          : '',
        `User message: ${rawQuery}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateWithSmartFallback(ai, (model, thinkingLevel) => ({
        model,
        contents: prompt,
        config: {
          systemInstruction: GROUNDING_CONTEXT,
          thinkingConfig: { thinkingLevel },
          ...(shouldSearchWeb ? { tools: [{ googleSearch: {} }] } : {}),
          responseMimeType: 'application/json',
          responseSchema: {
              type: Type.OBJECT,
              properties: {
                replyStyle: {
                  type: Type.STRING,
                  enum: ['conversational', 'focused', 'comprehensive'],
                  description:
                    'conversational for greetings/small talk; focused for quick factual/platform questions; comprehensive ONLY for multi-factor analysis, comparisons, or project feasibility requests.',
                },
                headline: {
                  type: Type.STRING,
                  description:
                    'Optional 4–10 word executive title ONLY for comprehensive (or complex) briefs. Leave empty string "" for conversational and simple focused replies.',
                },
                summary: {
                  type: Type.STRING,
                  description:
                    'Optional 1–2 sentence bottom-line summary ONLY when helpful in comprehensive replies. Leave empty string "" for conversational and simple focused replies.',
                },
                answer: {
                  type: Type.STRING,
                  description:
                    'Primary reply text strictly proportional to the message: 1–2 short warm sentences for conversational; 2–5 crisp sentences for focused; structured breakdown (~130–260 words) for comprehensive.',
                },
                investorGuidance: {
                  type: Type.STRING,
                  description:
                    'Optional 1–2 sentence practical next step ONLY for analytical/comprehensive replies. Leave empty string "" for conversational or simple replies.',
                },
                recommendedPageId: {
                  type: Type.STRING,
                  description:
                    'Optional single ZERRONM Invest pageId (advisor, calculator, incentives, compare, indicators, zones, or account) ONLY when directly useful. Leave "" otherwise.',
                },
                recommendedActionLabel: {
                  type: Type.STRING,
                  description:
                    'Short 2–5 word CTA label matching recommendedPageId. Leave "" if no recommendedPageId.',
                },
                keyHighlights: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    'Optional 2–3 key takeaways ONLY for comprehensive replies. Leave empty [] for conversational and focused replies.',
                },
                followUps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    'Optional 2–3 follow-up suggestions ONLY for comprehensive analytical replies. Leave empty [] for conversational/greeting messages.',
                },
                sources: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    'Optional 1–5 verified sources when citing specific laws or numbers. Leave empty [] for greetings/casual/meta chat.',
                },
                dataGapDisclosure: {
                  type: Type.STRING,
                  description:
                    'Optional missing-data notice ONLY when the user asks for unpublished metrics (e.g. fixed per-sqm tariffs, SCZone cash FDI inflows, Art. 38 bis A grants, JAFZA standalone annual series). Return "" otherwise.',
                },
                factSplit: {
                  type: Type.OBJECT,
                  description:
                    'ONLY populate for replyStyle="comprehensive" responses to clearly separate verified official facts, analytical interpretations, user-dependent estimates, and missing/unavailable data. Leave empty arrays for conversational and focused replies.',
                  properties: {
                    verifiedFacts: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '1–3 verified statutory facts or published official stats.',
                    },
                    analyticalInterpretations: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '1–2 strategic interpretations derived from those facts.',
                    },
                    estimates: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '0–2 conditional projections or model-dependent estimates.',
                    },
                    missingData: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '0–2 unpublished/missing official items if relevant.',
                    },
                  },
                },
                projection: {
                  type: Type.OBJECT,
                  description:
                    'ONLY for projection tasks (task="projection"). A forward projection derived from the figures on screen. Leave empty for every other request.',
                  properties: {
                    currency: { type: Type.STRING },
                    horizonMonths: { type: Type.NUMBER },
                    basis: {
                      type: Type.STRING,
                      description:
                        'One line naming the inputs and the assumed annual rate used for the projection.',
                    },
                    scenarios: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          label: {
                            type: Type.STRING,
                            description: 'conservative / base / optimistic (in the response language).',
                          },
                          annualRatePct: {
                            type: Type.NUMBER,
                            description: 'The annual rate you assumed for this scenario, in percent.',
                          },
                          projectedValue: {
                            type: Type.NUMBER,
                            description:
                              'Projected value of the investor amount at the end of the horizon, in the same currency as the inputs.',
                          },
                          note: {
                            type: Type.STRING,
                            description: 'One short line: what this scenario assumes.',
                          },
                        },
                        required: ['label', 'annualRatePct', 'projectedValue', 'note'],
                      },
                    },
                    assumptions: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '2-3 short assumptions the projection depends on.',
                    },
                    disclaimer: {
                      type: Type.STRING,
                      description:
                        'One line stating these are projections/estimates, not published figures or a guaranteed return.',
                    },
                  },
                  required: ['basis', 'scenarios', 'assumptions', 'disclaimer'],
                },
              },
              required: ['replyStyle', 'answer'],
            },
          },
        }));

      const webSources = shouldSearchWeb ? extractWebSourcesFromResponse(response) : [];

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'EMPTY_AI_RESPONSE',
          message:
            lang === 'ar'
              ? 'لم يتم استلام رد نصي من نموذج الذكاء الاصطناعي.'
              : 'No text response returned by Gemini.',
        });
      }

      const parsed = parseGeminiJson<{
        replyStyle?: 'conversational' | 'focused' | 'comprehensive';
        headline?: string;
        summary?: string;
        answer?: string;
        investorGuidance?: string;
        dataGapDisclosure?: string;
        recommendedPageId?: string;
        recommendedActionLabel?: string;
        keyHighlights?: string[];
        followUps?: string[];
        sources?: string[];
        factSplit?: {
          verifiedFacts?: string[];
          analyticalInterpretations?: string[];
          estimates?: string[];
          missingData?: string[];
        };
        projection?: {
          currency?: string;
          horizonMonths?: number;
          basis?: string;
          scenarios?: {
            label?: string;
            annualRatePct?: number;
            projectedValue?: number;
            note?: string;
          }[];
          assumptions?: string[];
          disclaimer?: string;
        };
      }>(rawText);

      if (!parsed) {
        return res.status(502).json({
          error: 'INVALID_AI_RESPONSE',
          message:
            lang === 'ar'
              ? 'تعذر قراءة استجابة الذكاء الاصطناعي بشكل منظم. يرجى إعادة المحاولة.'
              : 'Received an unparseable structured response from AI. Please retry.',
        });
      }

      const replyStyle =
        parsed.replyStyle === 'conversational' ||
        parsed.replyStyle === 'focused' ||
        parsed.replyStyle === 'comprehensive'
          ? parsed.replyStyle
          : 'focused';

      const isConversational = replyStyle === 'conversational';
      const isComprehensive = replyStyle === 'comprehensive';

      const headline =
        !isConversational && typeof parsed.headline === 'string' ? parsed.headline.trim() : '';
      const summary =
        !isConversational && typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
      const answer = typeof parsed.answer === 'string' ? parsed.answer.trim() : rawText;
      const investorGuidance =
        !isConversational && typeof parsed.investorGuidance === 'string'
          ? parsed.investorGuidance.trim()
          : '';
      const dataGapDisclosure =
        !isConversational && typeof parsed.dataGapDisclosure === 'string'
          ? parsed.dataGapDisclosure.trim()
          : '';

      const rawPageId =
        !isConversational && typeof parsed.recommendedPageId === 'string'
          ? (parsed.recommendedPageId.trim() as ChatPageId)
          : '';
      const rawActionLabel =
        !isConversational && typeof parsed.recommendedActionLabel === 'string'
          ? parsed.recommendedActionLabel.trim()
          : '';
      const recommendedAction =
        rawPageId && ALLOWED_ACTION_PAGES.has(rawPageId) && rawActionLabel
          ? { pageId: rawPageId as ChatPageId, label: rawActionLabel }
          : undefined;

      const keyHighlights =
        !isConversational && Array.isArray(parsed.keyHighlights)
          ? parsed.keyHighlights.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 3)
          : [];
      const followUps =
        !isConversational && Array.isArray(parsed.followUps)
          ? parsed.followUps.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 3)
          : [];
      const sources =
        !isConversational && Array.isArray(parsed.sources)
          ? parsed.sources.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 5)
          : [];

      const cleanFactArr = (arr: unknown, max: number) =>
        isComprehensive && Array.isArray(arr)
          ? arr.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, max)
          : [];

      const factSplit = isComprehensive && parsed.factSplit
        ? {
            verifiedFacts: cleanFactArr(parsed.factSplit.verifiedFacts, 3),
            analyticalInterpretations: cleanFactArr(parsed.factSplit.analyticalInterpretations, 2),
            estimates: cleanFactArr(parsed.factSplit.estimates, 2),
            missingData: cleanFactArr(parsed.factSplit.missingData, 2),
          }
        : undefined;

      const projection =
        aiTask === 'projection' && parsed.projection && Array.isArray(parsed.projection.scenarios)
          ? {
              currency:
                typeof parsed.projection.currency === 'string'
                  ? parsed.projection.currency.trim().slice(0, 8)
                  : '',
              horizonMonths: Number.isFinite(Number(parsed.projection.horizonMonths))
                ? Math.round(Number(parsed.projection.horizonMonths))
                : null,
              basis:
                typeof parsed.projection.basis === 'string'
                  ? parsed.projection.basis.trim().slice(0, 400)
                  : '',
              scenarios: parsed.projection.scenarios
                .filter(
                  (s) =>
                    s &&
                    typeof s.label === 'string' &&
                    s.label.trim().length > 0 &&
                    Number.isFinite(Number(s.projectedValue))
                )
                .slice(0, 4)
                .map((s) => ({
                  label: String(s.label).trim().slice(0, 60),
                  annualRatePct: Number.isFinite(Number(s.annualRatePct))
                    ? Number(s.annualRatePct)
                    : null,
                  projectedValue: Number(s.projectedValue),
                  note: typeof s.note === 'string' ? s.note.trim().slice(0, 220) : '',
                })),
              assumptions: Array.isArray(parsed.projection.assumptions)
                ? parsed.projection.assumptions
                    .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
                    .slice(0, 4)
                : [],
              disclaimer:
                typeof parsed.projection.disclaimer === 'string'
                  ? parsed.projection.disclaimer.trim().slice(0, 300)
                  : '',
            }
          : undefined;

      return res.json({
        replyStyle,
        headline,
        summary,
        answer,
        investorGuidance,
        dataGapDisclosure,
        recommendedAction,
        keyHighlights,
        followUps,
        sources,
        webSources: !isConversational ? webSources : [],
        factSplit,
        ...(projection ? { projection } : {}),
      });
    } catch (error: unknown) {
      const formatted = formatGeminiError(error, lang);
      if (formatted.status === 429 || formatted.status === 503) {
        console.warn(`Gemini API /api/ai/chat (${formatted.status}):`, formatted.message);
      } else {
        console.error('Gemini API /api/ai/chat error:', formatted.raw);
      }
      return res.status(formatted.status).json({
        error: formatted.status === 429 ? 'GEMINI_RATE_LIMIT' : 'GEMINI_UPSTREAM_ERROR',
        message: formatted.message,
      });
    }
  });

  app.post('/api/ai/explain', aiQuotaMiddleware, async (req: Request, res: Response) => {
    const lang = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY_MISSING',
          message:
            lang === 'ar'
              ? 'الخدمة مش متاحة دلوقتي، جرّب تاني بعد شوية.'
              : 'The service is unavailable right now. Please try again shortly.',
        });
      }

      const page = typeof req.body?.page === 'string' ? req.body.page.slice(0, 40) : 'unknown';
      const snapshot = JSON.stringify(req.body?.snapshot ?? {}, null, 0).slice(0, 6000);
      const userName =
        typeof req.body?.userName === 'string' ? req.body.userName.trim().slice(0, 40) : '';

      const systemInstruction =
        lang === 'ar'
          ? `أنت مرشد داخل منصة ZERRONM Invest، وظيفتك الوحيدة إنك تشرح للمستخدم الشاشة اللي واقف عليها بالأساسيات.
قواعد صارمة:
- ممنوع تمامًا إنك تحسب أو تقدّر أو تعدّل أو تخترع أي رقم. اذكر بس الأرقام اللي موجودة في البيانات المرسلة، وبصيغتها زي ما هي.
- لو رقم مش موجود في البيانات، قول إنه غير متاح بدل ما تجيبه من عندك.
- اشرح كل رقم مهم: معناه إيه، وجاي منين (من إدخال المستخدم، ولا حساب الكود، ولا بيانات المنصة).
- عربي مصري بسيط جدًا، من غير مصطلحات. لو لازم تستخدم مصطلح، اشرحه في نفس السطر.
- حد أقصى ٢٢٠ كلمة. مفيش مقدمات ولا حشو.
- اكتب كأنك بتشرح لصاحبك اللي أول مرة يفتح المنصة.`
          : `You are a guide inside the ZERRONM Invest platform. Your only job is to explain the screen the investor is looking at, in plain language.
Strict rules:
- Never compute, estimate, alter or invent any number. Only refer to numbers present in the snapshot, quoted exactly as given.
- If a value is not in the snapshot, say it is not available instead of supplying one.
- Explain each important number: what it means and where it came from (user input, code calculation, or platform data).
- Plain English, no jargon without a one-line explanation.
- Maximum 220 words. No preamble, no filler.`;

      const prompt = [
        `Page: ${page}`,
        userName ? `Investor name: ${userName}` : '',
        `Snapshot of what is currently on screen (JSON):\n${snapshot}`,
        lang === 'ar'
          ? 'اشرح الشاشة دي: هي بتعمل إيه، والأرقام اللي فيها معناها إيه وجاية منين، وإيه الخطوة اللي بعدها.'
          : 'Explain this screen: what it does, what the numbers mean and where they come from, and what to do next.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await generateWithSmartFallback(ai, (model, thinkingLevel) => ({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              what: { type: Type.STRING },
              numbers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    value: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                  },
                  required: ['label', 'value', 'meaning'],
                },
              },
              next: { type: Type.STRING },
            },
            required: ['title', 'what', 'numbers', 'next'],
          },
        },
      }));

      const rawText = (response.text ?? '').trim();
      const parsed = parseGeminiJson<{
        title?: string;
        what?: string;
        numbers?: { label?: string; value?: string; meaning?: string }[];
        next?: string;
      }>(rawText);

      if (!parsed) {
        return res.status(502).json({
          error: 'INVALID_AI_RESPONSE',
          message:
            lang === 'ar' ? 'الشرح مش واضح، جرّب تاني.' : 'The explanation came back unreadable. Try again.',
        });
      }

      return res.json({
        title: parsed.title ?? '',
        what: parsed.what ?? '',
        numbers: (parsed.numbers ?? []).slice(0, 8).map((item) => ({
          label: String(item.label ?? ''),
          value: String(item.value ?? ''),
          meaning: String(item.meaning ?? ''),
        })),
        next: parsed.next ?? '',
        servedBy: 'gemini-4-hydrogen',
      });
    } catch (error: unknown) {
      const formatted = formatGeminiError(error, lang);
      console.error('Gemini API /api/ai/explain error:', formatted.raw);
      return res.status(formatted.status).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: formatted.message,
      });
    }
  });

  app.post('/api/ai/recommend', aiQuotaMiddleware, async (req: Request, res: Response) => {
    const lang = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY_MISSING',
          message:
            lang === 'ar'
              ? 'الخدمة مش متاحة دلوقتي، جرّب تاني بعد شوية.'
              : 'The service is unavailable right now. Please try again shortly.',
        });
      }

      const projectInput = req.body?.projectInput;
      const summaryMetrics = req.body?.summaryMetrics;
      if (
        !projectInput ||
        typeof projectInput !== 'object' ||
        !summaryMetrics ||
        typeof summaryMetrics !== 'object'
      ) {
        return res.status(400).json({
          error: 'INVALID_PAYLOAD',
          message:
            lang === 'ar'
              ? 'بيانات المشروع أو ملخص التحليل غير مكتملة.'
              : 'Project input or analysis summary payload is incomplete.',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const safeSummary = JSON.stringify({
        projectName: String(projectInput.projectName || '').slice(0, 140),
        activityId: String(projectInput.activityId || ''),
        primaryGoal: String(projectInput.primaryGoal || ''),
        targetMarkets: Array.isArray(projectInput.targetMarkets)
          ? projectInput.targetMarkets.slice(0, 5)
          : [],
        capexUsd: Number(projectInput.capexUsd || 0),
        expectedJobs: Number(projectInput.expectedJobs || 0),
        productionWithinTwoYears: Boolean(projectInput.productionWithinTwoYears),
        strategicGoldenLicense: Boolean(projectInput.strategicGoldenLicense),
        importsHeavyEquipment: Boolean(projectInput.importsHeavyEquipment),
        needsSeaAirCorridor: Boolean(projectInput.needsSeaAirCorridor),
        costSensitivity: String(projectInput.costSensitivity || ''),
        taxPriority: String(projectInput.taxPriority || ''),
        freeZoneSubstanceReady: Boolean(projectInput.freeZoneSubstanceReady),
        unrestrictedRepatriationPriority: Boolean(
          projectInput.unrestrictedRepatriationPriority
        ),
        customNotes: String(projectInput.customNotes || '').slice(0, 500),
        deterministicResult: {
          recommendedZone: String(summaryMetrics.recommendedZone || ''),
          sczoneTotalScore: Number(summaryMetrics.sczoneTotalScore || 0),
          jafzaTotalScore: Number(summaryMetrics.jafzaTotalScore || 0),
          applicableCount: Number(summaryMetrics.applicableCount || 0),
          conditionalCount: Number(summaryMetrics.conditionalCount || 0),
        },
      });

      const prompt = [
        `Respond strictly in ${
          lang === 'ar'
            ? 'Arabic (أسلوب استشاري تنفيذي راقٍ ومباشر لمستثمر أجنبي باللغة العربية السلسة)'
            : 'English (clear, authoritative executive investment advisory tone)'
        }.`,
        `Draft an executive decision-support advisory memo interpreting the investor profile and deterministic scoring below strictly against the Verified Knowledge Base.`,
        `Highlight why the recommended zone fits (or how a dual-hub structure could work), which incentive conditions must be verified carefully, and concrete legal/operational next steps without inventing any rates, tariffs, or figures.`,
        `Investor Project Profile & Engine Output:\n${safeSummary}`,
      ].join('\n\n');

      const response = await generateWithSmartFallback(ai, (model, thinkingLevel) => ({
        model,
        contents: prompt,
        config: {
          systemInstruction: GROUNDING_CONTEXT,
          thinkingConfig: { thinkingLevel },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              advisoryHeadline: {
                type: Type.STRING,
                description: 'Concise 5 to 12 word executive memo headline.',
              },
              recommendationSummary: {
                type: Type.STRING,
                description:
                  '2 to 4 clear sentences explaining the strategic rationale behind the zone recommendation for this exact project.',
              },
              keyDrivers: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 4 concrete project-specific drivers grounded in verified laws.',
              },
              complianceChecks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '2 to 4 eligibility conditions or regulatory risks the investor must verify prior to commitment.',
              },
              strategicNextSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 actionable next steps (licensing, tax structuring, site selection).',
              },
              sources: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '1 to 4 verified laws or official authorities cited.',
              },
            },
            required: [
              'advisoryHeadline',
              'recommendationSummary',
              'keyDrivers',
              'complianceChecks',
              'strategicNextSteps',
              'sources',
            ],
            },
          },
        }));

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'EMPTY_AI_RESPONSE',
          message:
            lang === 'ar'
              ? 'لم يتم استلام رد نصي من نموذج الذكاء الاصطناعي.'
              : 'No text response returned by Gemini.',
        });
      }

      const parsed = parseGeminiJson<{
        advisoryHeadline?: string;
        recommendationSummary?: string;
        keyDrivers?: string[];
        complianceChecks?: string[];
        strategicNextSteps?: string[];
        sources?: string[];
      }>(rawText);

      if (!parsed) {
        return res.status(502).json({
          error: 'INVALID_AI_RESPONSE',
          message:
            lang === 'ar'
              ? 'تعذر قراءة المذكرة الاستشارية من النموذج. يرجى إعادة المحاولة.'
              : 'Received an unparseable advisory memo from AI. Please retry.',
        });
      }

      const cleanList = (arr: unknown, max: number) =>
        Array.isArray(arr)
          ? arr.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, max)
          : [];

      return res.json({
        advisoryHeadline:
          typeof parsed.advisoryHeadline === 'string' ? parsed.advisoryHeadline.trim() : '',
        recommendationSummary:
          typeof parsed.recommendationSummary === 'string'
            ? parsed.recommendationSummary.trim()
            : '',
        keyDrivers: cleanList(parsed.keyDrivers, 4),
        complianceChecks: cleanList(parsed.complianceChecks, 4),
        strategicNextSteps: cleanList(parsed.strategicNextSteps, 3),
        sources: cleanList(parsed.sources, 5),
      });
    } catch (error: unknown) {
      const formatted = formatGeminiError(error, lang);
      if (formatted.status === 429 || formatted.status === 503) {
        console.warn(`Gemini API /api/ai/recommend (${formatted.status}):`, formatted.message);
      } else {
        console.error('Gemini API /api/ai/recommend error:', formatted.raw);
      }
      return res.status(formatted.status).json({
        error: formatted.status === 429 ? 'GEMINI_RATE_LIMIT' : 'GEMINI_UPSTREAM_ERROR',
        message: formatted.message,
      });
    }
  });

  app.post('/api/ai/official-lookup', aiQuotaMiddleware, async (req: Request, res: Response) => {
    const lang = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY_MISSING',
          message:
            lang === 'ar'
              ? 'الخدمة مش متاحة دلوقتي، جرّب تاني بعد شوية.'
              : 'The service is unavailable right now. Please try again shortly.',
        });
      }

      const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim().slice(0, 600) : '';
      if (!topic) {
        return res.status(400).json({
          error: 'INVALID_TOPIC',
          message: lang === 'ar' ? 'يرجى تحديد الموضوع المطلوب الاستعلام عنه.' : 'Topic is required.',
        });
      }

      const forceRefresh = Boolean(req.body?.forceRefresh);
      const cacheKey = `${lang}:${topic.toLowerCase()}`;
      if (!forceRefresh) {
        const cached = getCachedValue(OFFICIAL_LOOKUP_CACHE, cacheKey);
        if (cached) {
          return res.json(cached);
        }
      }

      let inFlight = OFFICIAL_LOOKUP_INFLIGHT.get(cacheKey);
      if (!inFlight) {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const prompt = [
          `Respond in ${lang === 'ar' ? 'Arabic' : 'English'}.`,
          `Use Google Search to check ONLY authoritative official portals (Central Bank of Egypt cbe.org.eg, NBE nbe.com.eg, Banque Misr, FRA fra.gov.eg, EGX egx.com.eg, MSMEDA msmeda.org.eg, SCZone sczone.eg, GAFI gafi.gov.eg, UAE FTA tax.gov.ae, JAFZA jafza.ae, CBUAE, SCA) for: ${topic}`,
          `STRICT ANTI-FABRICATION RULES:
- Extract ONLY verified figures, percentages, tax rates, thresholds, and effective dates found directly in live search results. Never invent, guess, or extrapolate any number.
- Set "officialRatePct" ONLY if a single clear official percentage (e.g., bank CD annual yield %, T-bill net/gross yield %, policy interest rate %, or corporate tax rate %) is explicitly published in search results. Otherwise set "officialRatePct": -1.
- Set "taxRatePct" ONLY if a clear statutory tax rate % is confirmed in search results or verified statutes (e.g. 20 for T-bills withholding tax, 22.5 for Egypt CIT, 0 for Qualifying Free Zone, 9 for UAE standard CIT). Otherwise set "taxRatePct": -1.
- If live search could not confirm an exact current rate, explain clearly in "dataUnavailableReason" that the user should verify the daily figure on the official authority portal.`,
        ].join('\n\n');

        inFlight = (async () => {
          const response = await generateWithSmartFallback(ai, (model, thinkingLevel) => ({
            model,
            contents: prompt,
            config: {
              systemInstruction: GROUNDING_CONTEXT,
              thinkingConfig: { thinkingLevel },
              tools: [{ googleSearch: {} }],
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  headline: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  officialRatePct: {
                    type: Type.NUMBER,
                    description: 'Exact verified annual return/yield/benchmark % found in official search, or -1 if none.',
                  },
                  taxRatePct: {
                    type: Type.NUMBER,
                    description: 'Exact verified statutory tax rate % found in official search, or -1 if none.',
                  },
                  effectiveDateNote: { type: Type.STRING },
                  verifiedBullets: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  dataUnavailableReason: { type: Type.STRING },
                },
                required: ['headline', 'summary', 'officialRatePct', 'taxRatePct', 'verifiedBullets'],
              },
            },
          }));

          const rawText = (response.text ?? '').trim();
          const parsed = parseGeminiJson<{
            headline?: string;
            summary?: string;
            officialRatePct?: number;
            taxRatePct?: number;
            effectiveDateNote?: string;
            verifiedBullets?: string[];
            dataUnavailableReason?: string;
          }>(rawText);

          const rateVal =
            typeof parsed?.officialRatePct === 'number' &&
            parsed.officialRatePct >= 0 &&
            parsed.officialRatePct <= 200
              ? parsed.officialRatePct
              : null;
          const taxVal =
            typeof parsed?.taxRatePct === 'number' &&
            parsed.taxRatePct >= 0 &&
            parsed.taxRatePct <= 60
              ? parsed.taxRatePct
              : null;

          const webSources = extractWebSourcesFromResponse(response);
          const payload = {
            headline: parsed?.headline?.trim() || topic,
            summary: parsed?.summary?.trim() || rawText.slice(0, 420),
            officialRatePct: rateVal,
            taxRatePct: taxVal,
            effectiveDateNote: parsed?.effectiveDateNote?.trim() || '',
            verifiedBullets: Array.isArray(parsed?.verifiedBullets)
              ? parsed.verifiedBullets.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 5)
              : [],
            dataUnavailableReason: parsed?.dataUnavailableReason?.trim() || '',
            webSources,
          };

          setCachedValue(OFFICIAL_LOOKUP_CACHE, cacheKey, payload, 15 * 60 * 1000);
          return payload;
        })();

        OFFICIAL_LOOKUP_INFLIGHT.set(cacheKey, inFlight);
        inFlight.finally(() => OFFICIAL_LOOKUP_INFLIGHT.delete(cacheKey));
      }

      const payload = await inFlight;
      return res.json(payload);
    } catch (error: unknown) {
      const formatted = formatGeminiError(error, lang);
      if (formatted.status === 429 || formatted.status === 503) {
        console.warn(`Gemini API /api/ai/official-lookup (${formatted.status}):`, formatted.message);
      } else {
        console.error('Gemini API /api/ai/official-lookup error:', formatted.raw);
      }
      return res.status(formatted.status).json({
        error: formatted.status === 429 ? 'GEMINI_RATE_LIMIT' : 'GEMINI_UPSTREAM_ERROR',
        message: formatted.message,
      });
    }
  });

  app.post('/api/ai/copilot-insight', aiQuotaMiddleware, async (req: Request, res: Response) => {
    const lang = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY_MISSING',
          message:
            lang === 'ar'
              ? 'الخدمة مش متاحة دلوقتي، جرّب تاني بعد شوية.'
              : 'The service is unavailable right now. Please try again shortly.',
        });
      }

      const investorTier = req.body?.investorTier === 'enterprise_zone' ? 'enterprise_zone' : 'micro_retail';
      const moduleContext =
        typeof req.body?.moduleContext === 'string' ? req.body.moduleContext.trim().slice(0, 100) : 'general';
      const userInputsSummary =
        typeof req.body?.userInputsSummary === 'string'
          ? req.body.userInputsSummary.trim().slice(0, 1800)
          : '';
      const focusQuestion =
        typeof req.body?.focusQuestion === 'string'
          ? req.body.focusQuestion.trim().slice(0, 500)
          : '';
      const verifyWithSearch = Boolean(req.body?.verifyWithSearch);

      const cacheKey = `${lang}:${investorTier}:${moduleContext}:${verifyWithSearch ? '1' : '0'}:${focusQuestion}:${userInputsSummary}`;
      const cached = getCachedValue(COPILOT_CACHE, cacheKey);
      if (cached) {
        return res.json(cached);
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = [
        `Respond in ${lang === 'ar' ? 'Arabic (عربي واضح ومباشر ومهني دون إطالة زائدة)' : 'English (concise, source-grounded executive guidance)'}.`,
        `Active Investor Track: ${
          investorTier === 'micro_retail'
            ? 'Small / Beginner Investor (10,000 EGP+ regulated instruments / micro-enterprises)'
            : 'Enterprise / Industrial Zone (SCZone vs JAFZA)'
        }`,
        `Platform Section: ${moduleContext}`,
        userInputsSummary ? `Actual User Inputs & Deterministic Outputs:\n${userInputsSummary}` : '',
        focusQuestion ? `Specific Question/Task:\n${focusQuestion}` : '',
        verifyWithSearch
          ? `Use Google Search grounding on official Egypt/UAE portals (CBE, NBE, FRA, EGX, MSMEDA, SCZone, GAFI, UAE FTA, JAFZA, CBUAE) to verify any current published rules or figures relevant to the question.`
          : '',
        `STRICT RULES:
1. NEVER invent or extrapolate revenue, profit, bank interest rates, or land/utility prices. Only reference numbers explicitly present in the User Inputs above, the Verified Knowledge Base, or verified Google Search findings.
2. Point out any regulatory threshold mismatch (e.g., 10,000 EGP vs 25,000 EGP T-Bill minimum, or JAFZA QFZP economic substance, or SCZone foreign-component customs).
3. Keep analysis tight and genuinely helpful.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await generateWithSmartFallback(ai, (model, thinkingLevel) => ({
        model,
        contents: prompt,
        config: {
          systemInstruction: GROUNDING_CONTEXT,
          thinkingConfig: { thinkingLevel },
          ...(verifyWithSearch ? { tools: [{ googleSearch: {} }] } : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              analysis: { type: Type.STRING },
              verifiedObservations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              warnings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              nextSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['headline', 'analysis', 'verifiedObservations', 'warnings', 'nextSteps'],
          },
        },
      }));

      const parsed = parseGeminiJson<{
        headline?: string;
        analysis?: string;
        verifiedObservations?: string[];
        warnings?: string[];
        nextSteps?: string[];
      }>(response.text ?? '');

      if (!parsed) {
        return res.status(502).json({
          error: 'INVALID_COPILOT_RESPONSE',
          message:
            lang === 'ar'
              ? 'تعذر تحليل رد المساعد المدمج. يرجى إعادة المحاولة.'
              : 'Unable to parse copilot insight response.',
        });
      }

      const cleanList = (arr: unknown, max: number) =>
        Array.isArray(arr)
          ? arr.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, max)
          : [];

      const webSources = verifyWithSearch ? extractWebSourcesFromResponse(response) : [];
      const payload = {
        headline: parsed.headline?.trim() || '',
        analysis: parsed.analysis?.trim() || '',
        verifiedObservations: cleanList(parsed.verifiedObservations, 4),
        warnings: cleanList(parsed.warnings, 3),
        nextSteps: cleanList(parsed.nextSteps, 3),
        webSources,
      };

      setCachedValue(COPILOT_CACHE, cacheKey, payload, 5 * 60 * 1000);
      return res.json(payload);
    } catch (error: unknown) {
      const formatted = formatGeminiError(error, lang);
      if (formatted.status === 429 || formatted.status === 503) {
        console.warn(`Gemini API /api/ai/copilot-insight (${formatted.status}):`, formatted.message);
      } else {
        console.error('Gemini API /api/ai/copilot-insight error:', formatted.raw);
      }
      return res.status(formatted.status).json({
        error: formatted.status === 429 ? 'GEMINI_RATE_LIMIT' : 'GEMINI_UPSTREAM_ERROR',
        message: formatted.message,
      });
    }
  });

  return app;
}

// Serverless entry point: the same Express app, without listening or serving the SPA.
export function createApiApp(): express.Express {
  return buildApp();
}

async function createAppServer() {
  const app = buildApp();

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';

    if (disableHmr) {
      const noopViteClientModule = `
import '/@vite/env';
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ('document' in globalThis) {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document
      .querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`)
      .forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}
export class ErrorOverlay {}
`;
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(noopViteClientModule);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: disableHmr ? false : { server: httpServer },
        hmr: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ZERRONM Invest server listening on http://0.0.0.0:${PORT}`);
  });
}

// Only listen when this file is the process entry point. The serverless entry
// imports createApiApp from here, and must not start a listener as a side effect.
const isDirectRun =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  createAppServer().catch((err) => {
    console.error('Failed to start ZERRONM Invest server:', err);
    process.exit(1);
  });
}
