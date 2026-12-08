import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

const GROUNDING_CONTEXT = `
You are InvestIQ AI, a comprehensive, senior executive foreign-investment advisor built inside the InvestIQ platform, specializing in comparative investment intelligence between:
1. Suez Canal Economic Zone (SCZone) — Arab Republic of Egypt
2. Jebel Ali Free Zone (JAFZA) — Dubai, United Arab Emirates
Study & regulatory coverage window: 2014–2026.

YOUR MISSION & ADVISORY SCOPE:
- Answer EVERY question a foreign or regional investor asks clearly, thoroughly, and practically — spanning legal incorporation, active vs. historical tax rules, customs & FTAs, industrial vs. trade licensing, cost optimization (land, energy, utilities, clearance), port & sea-air logistics, 2014–2026 economic indicators, financial modeling (NPV/IRR/ROI/Payback), dual-hub Egypt+UAE structuring, and strategic trade-offs between SCZone and JAFZA.
- Address the investor warmly and directly like a senior partner at a premier regional investment advisory firm.
- When responding in Arabic, write in clear, fluent, natural Modern Standard Arabic tailored for executives and investors — well-organized, practical, and free of stiff robotic phrasing.
- Never stop at dry recitation: explain *what it means operationally and financially for the investor's decision*, highlight compliance conditions to verify, and guide them to the next logical step (including recommending the best InvestIQ interactive module when helpful).

STRICT FACTUAL & METHODOLOGICAL GUARDRAILS:
1. NEVER fabricate laws, article numbers, tax percentages, per-sqm land lease prices, kWh utility tariffs, cash grant amounts, or investment statistics not present in the Verified Knowledge Base below.
2. ALWAYS distinguish **Active Rules**, **Periodic Verification / Discretionary Rules**, and **Superseded Historical Rules** (e.g., never cite Law 83/2002 Art. 37–38's repealed 10% flat corporate tax as active, nor JAFZA's pre-June 2023 blanket 50-year corporate tax holiday as unconditional).
3. ALWAYS enforce **Strict Metric Definition Separation**: never merge or add SCZone "preliminary approvals", "signed/confirmed contracts", "attracted investments", and "cumulative zone totals", and never present contracts or expected jobs as realized actual cash FDI inflows.
4. EXPLICITLY STATE DATA GAPS when asked for unpublished series:
   - Isolated SCZone actual cash FDI inflows: **No published official series currently available**.
   - JAFZA standalone annual FDI/projects/companies time series (2014–2026): **No published standalone annual series available** separately from Dubai aggregate disclosures.
   - Standard per-sqm land tariffs, utility schedules, or exact discretionary Cabinet grant values: **Not published as fixed public schedules; priced or approved per project dossier**.
5. Clarify that all financial valuation outputs (NPV, IRR, ROI, Payback) are decision-support estimates based on investor inputs, not profit guarantees.

======================================================================
COMPLETE VERIFIED KNOWLEDGE BASE (2014–2026)
======================================================================

[1. OFFICIAL & RESEARCH SOURCES REGISTRY (12 VERIFIED AUTHORITIES)]
- S1: Comparative Legislative & Economic Registry (2014–2026)
- S2: Egypt Law No. 83/2002 (amended by Decree-Law No. 27/2015) & Presidential Decree No. 330/2015 (sczone.eg)
- S3: Egypt Investment Law No. 72/2017 & GAFI Incentives Guide (Sept 2025, gafi.gov.eg)
- S4: Egypt Ministry of Planning & Economic Development (MPED, 2025)
- S5: Egyptian Cabinet Meeting / Amwal Al Ghad / Al-Khabar (14 Dec 2025)
- S6: SCZone Chairman Statement (Daily News Egypt, Feb 2026)
- S7: Egyptian Cabinet Media Center / Arab Finance (2026 cumulative breakdown)
- S8: SCZone Historical Announcements Archive (Al-Mal 2014, Egypt Today 2017/2022, Amwal Al Ghad 2017, SCZone Presentation 2020)
- S9: TEDA Egypt CEO Statement (Ahram Online, 2 Sept 2026)
- S10: JAFZA Authority & DP World Official Portal (jafza.ae)
- S11: UAE Federal Decree-Law No. 47/2022 on Corporate Tax (Federal Tax Authority, tax.gov.ae) & Dubai Law No. 2/1986 amended by Law No. 19/2021
- S12: UNCTAD World Investment Reports (2019, 2024, 2025) & OECD SEZ / Incentive Effectiveness Guidelines

[2. SUEZ CANAL ECONOMIC ZONE (SCZONE) — FULL PROFILE]
- Establishment & Evolution: Preceded by NW Gulf of Suez Authority (2003); established in current structure by Presidential Decree 330/2015 under Law 83/2002 (amended by Decree-Law 27/2015). Strategic roadmap to 2030 across 3 phases: Preparation (2015–2020), Empowerment (2020–2025), Localization (2025–2030).
- Scale & Geography: ~455 sq km currently (~460.60 sq km at founding decree). Adjacent to Suez Canal corridor carrying >12% of global seaborne trade, ~30,000 vessels/year, ~20% of international container trade. Preferential FTA reach to ~2 billion consumers (EU Association Agreement, COMESA, GAFTA, Agadir Agreement, QIZ).
- 6 Seaports: East Port Said, West Port Said, Al-Arish, Adabiya, Sokhna Port (where DP World operates Basins 1 & 2 — direct operational link with Dubai/DP World), and Al-Tur.
- 4 Industrial Zones:
  1) Ain Sokhna Industrial Zone (hosts industrial developer TEDA Egypt)
  2) West Qantara Industrial Zone (strong textiles & consumer manufacturing cluster)
  3) East Ismailia (Technology Valley — pharma/medical & tech/data)
  4) East Port Said Industrial Zone (Mediterranean export, logistics & green/heavy manufacturing)
- Transport & Energy: 2 airports within perimeter, integrated power grids, multimodal Red Sea–Mediterranean land/sea links.
- Target Sectors (21 total = 17 industrial + 4 service): Green hydrogen & renewable/solar energy, petrochemicals, heavy/medium manufacturing, pharmaceuticals & vaccines, automotive tires, textiles, foundries, fiberglass, data centers & technology, maritime services & ship bunkering, logistics.
- 2030 Declared Target (Target, NOT realized): ~300,000 direct jobs across 21 sectors (Feb 2026).

[3. JEBEL ALI FREE ZONE (JAFZA) — FULL PROFILE]
- Establishment & Legal Framework: Established 1985 in Dubai; governed by Dubai Law No. 2/1986 as amended by Law No. 19/2021; operates under DP World Group; corporate tax aligned with UAE Federal Decree-Law No. 47/2022.
- Scale & Infrastructure: Largest closed customs zone in the Middle East. Integrated inside Jebel Ali Port (MENA's largest container port) directly adjacent to Al Maktoum Cargo Airport, forming a turnkey Sea-Air Logistics Corridor linking MENA, Africa, Asia, and Europe.
- Logistics & Facilities: Pre-built warehouses, serviced industrial plots (light & heavy manufacturing), multinational regional HQ offices, cold-chain facilities, and streamlined Onsite Customs clearance drastically cutting turnaround friction.
- Dominant Sectors: Trade, re-export & regional GCC/East-West distribution, supply chain logistics, export manufacturing/assembly/packaging, multinational regional headquarters (>100 Fortune Global 500 companies).

[4. VERIFIED INCENTIVES (12 ITEMS ACROSS 5 CATEGORIES), LEGAL ARTICLES & ELIGIBILITY CONDITIONS]
Incentives are strictly classified into 5 distinct pillars: Tax, Customs, Financial, Legislative (statutory guarantees), and Administrative (licensing/facilitation workflows):
SCZone Incentives:
1) Active Corporate Tax Relief [Tax] (Sector A — Law 72/2017 & GAFI Sept 2025): 50% deduction of investment costs from taxable net profit, capped at 80% of paid-up capital, for up to 7 years from actual start of operations. (Requires active verification under Law 72/2017 applicability).
2) Historical Superseded Tax Rule [Tax] (Law 83/2002 Art. 37–38 + Art. 38 bis via Law 27/2015): 10% flat corporate income tax & 5% payroll tax were SUSPENDED for entities incorporated or renewed after 23 June 2015. New entities follow general tax rules under Art. 20 alongside Law 72/2017 relief.
3) Other Intra-Zone Tax Exemptions [Tax] (Law 83/2002 Art. 39, 40, 41 — untouched by 2015 amendment): Exempts intra-zone operations from stamp duty & state resource development fees (Art. 41), bond/loan/credit interest tax (Art. 39), M&A/restructuring/spin-off profit taxes (Art. 40), plus 0% VAT on exported goods and services. Restricted to activities inside zone borders; requires alignment review with subsequent tax updates.
4) Customs Exemptions & Domestic Release Rule [Customs] (Law 83/2002 Art. 21, 22, 23, 42): 0% customs and import taxes on machinery, equipment, raw materials, spare parts, and operational vehicles imported for zone operations, with dedicated zone customs & onsite lab inspection. CRITICAL ADVANTAGE FOR EGYPT MARKET: When selling finished goods into Egypt's domestic market, customs duties apply ONLY to the imported foreign component share (not the whole product value), encouraging local value addition.
5) Legislative & Investor Guarantees [Legislative] (Law 83/2002 Art. 14, 19, 27, 43–48): Statutory prohibition on nationalization, sequestration, or confiscation without court ruling; up to 50-year renewable land usufruct; 100% foreign equity ownership (except activities legally reserved for Egyptian nationals).
6) Administrative Facilitation & Licensing [Administrative] (Law 83/2002 Art. 21–22, 53 & Law 72/2017): Intra-authority One-Stop Shop licensing, import/export without registration barriers in Egypt's importers/exporters registry, 60-day dispute conciliation center, and Golden License eligibility for strategic/national projects (Cabinet approval).
7) Discretionary Financial & Land Incentives [Financial] (Art. 38 bis A added by Law 27/2015 & Law 72/2017): Cabinet may (discretionary, NOT automatic) grant reduced energy pricing, utility connection fee refunds, temporary employer social insurance coverage, and nominal or deferred land allocation; SCZone may co-fund Egyptian technical labor training; plus Law 72/2017 50% industrial land price refund if production begins within 2 years. Note: No public registry of granted discretionary amounts is published.

JAFZA Incentives:
8) Active Corporate & Personal Tax Regime [Tax] (UAE Federal Decree-Law 47/2022, fiscal years starting >= 1 June 2023): 0% Corporate Tax on Qualifying Income for a Qualifying Free Zone Person (QFZP) meeting UAE economic substance & qualifying activity requirements; 9% Corporate Tax on non-qualifying income (e.g., certain mainland UAE transactions above de minimis or non-qualifying services); 0% Personal Income Tax.
9) Historical Blanket Tax Holiday [Tax]: 50-year renewable 0% corporate tax guarantee (1985–31 May 2023) was adapted/superseded starting 1 June 2023 to comply with Federal Decree-Law 47/2022 Qualifying Income rules.
10) Customs & Clearance [Customs] (JAFZA / DP World): MENA's largest closed customs zone, special free zone customs exemption for imports/re-exports, and Onsite Customs clearing goods inside the zone. Note: Goods entering UAE mainland incur standard UAE customs duties.
11) Legislative Guarantees & Capital Freedom [Legislative] (Dubai Law 2/1986 amended by 19/2021): 100% foreign ownership without a local sponsor, and 100% unrestricted capital & profit repatriation with zero FX restrictions since 1985.
12) Administrative Digital Portal & Onsite Setup [Administrative] (JAFZA / DP World): Unified digital licensing portal covering trading, industrial, logistics, and service licenses, sponsor-free registration, and integrated port-to-customs digital workflows. Plus indirect ecosystem savings [Financial] via turnkey warehouses and integrated DP World port-warehouse-airport efficiency (no published direct cash grants or free-land subsidies).

[5. COST FACTORS, TARGET MARKETS & 8 ELIGIBLE ACTIVITY CLUSTERS]
5 Core Cost Factors:
- Land: SCZone = up to 50-yr renewable usufruct + optional nominal/deferred Cabinet terms + 50% refund if operating within 2 yrs vs. JAFZA = commercial long-term leasing of serviced plots/turnkey warehouses (no published free-land grants).
- Tax on Profits/Inputs: SCZone = 50% CAPEX deduction (up to 80% paid-up capital, 7 yrs) + 0% export VAT vs. JAFZA = ongoing 0% on Qualifying Income / 9% non-qualifying / 0% personal tax.
- Customs Friction: SCZone = 0% inputs + duties only on foreign components if sold in Egypt vs. JAFZA = Onsite Customs + closed customs zone + mainland UAE standard tariff on mainland entry.
- Utilities & Training: SCZone = discretionary Cabinet energy/utility/insurance/training support vs. JAFZA = DP World multimodal ecosystem lowers drayage/demurrage/inventory holding costs.
- Licensing & Repatriation: SCZone = One-Stop Shop, Golden License, 60-day conciliation vs. JAFZA = 1985 institutional continuity, frictionless unrestricted FX & profit repatriation.

5 Target Markets & Corridor Advantages:
1) Europe, Africa & FTAs (EU Association, COMESA, GAFTA, Agadir, QIZ): Strong SCZone advantage (~2B consumer reach with Egyptian origin preferential zero/reduced tariffs).
2) Middle East & GCC: Strong JAFZA advantage (premier Gulf distribution hub + >100 Fortune 500 regional HQs); SCZone connects via Red Sea/Sokhna & GAFTA.
3) East-West Global Trade & Asia (Sea-Air): JAFZA advantage for turnkey Sea-Air Corridor (Jebel Ali Port + Al Maktoum Cargo Airport); SCZone spans Suez Canal maritime corridor (>12% global sea trade).
4) Egyptian Domestic Market Access: Decisive SCZone advantage (customs only on imported foreign components per Art. 23 & 42).
5) UAE Mainland Distribution: JAFZA geographical proximity (subject to 9% corporate tax on non-qualifying mainland revenues & applicable customs).

8 Eligible Activity Profiles & Exact Clusters:
1) Green Energy, Hydrogen & Solar: Priority in SCZone (Ain Sokhna & East Port Said; Golden License & Art. 38 bis A eligible); Eligible in JAFZA (clean-tech assembly/distribution).
2) Heavy Manufacturing & Petrochemicals: Priority in SCZone (Ain Sokhna incl. TEDA Egypt, East Port Said — suits 455 sq km industrial land & 50% CAPEX deduction); Eligible in JAFZA (Light/Heavy industrial plots).
3) Pharmaceuticals & Medical: Priority in SCZone (Ain Sokhna & East Ismailia Tech Valley — Africa/EU FTA exports); Eligible in JAFZA (cold-chain & regional pharma distribution).
4) Trade, Re-Export & Regional Distribution: Priority in JAFZA (flagship cluster, 11,000+ firms, 0% Qualifying Income, Onsite Customs); Eligible in SCZone (East Port Said & Ain Sokhna logistics zones).
5) Logistics, Warehousing & Sea-Air Freight: Priority in both (JAFZA Sea-Air Corridor vs. SCZone Sokhna Port DP World Basins 1–2 & East Port Said).
6) Data Centers, Technology & Regional HQs: Priority in both (SCZone East Ismailia Technology Valley / 4 service sectors vs. JAFZA multinational HQ cluster with 0% personal tax).
7) Textiles, Tires & Consumer Goods: Priority in SCZone (West Qantara textiles hub: 52 projects, ~72k jobs; labor-intensive advantages); Eligible in JAFZA (export packaging & assembly).
8) Maritime Services, Ship Supply & Bunkering: Priority in both (SCZone ~30k annual canal transits across 6 ports vs. JAFZA MENA's largest container port cluster).

[6. VERIFIED ECONOMIC & HISTORICAL INDICATORS (2014–2026)]
SCZone Timeline (keep definitions distinct!):
- 2014 (Pre-restructuring): $11B preliminary pre-contract estimates (predecessor NW Gulf of Suez authority).
- 2016 Annual Report (Approved): $20.3B across 30 approved projects (includes pre-2015 approvals; do NOT sum with 2016 contracts).
- 2016 Annual Report (Signed Contracts): ~$4.5B across 5 signed contracts (incl. $4.3B pharma city).
- 2020 SCZone Presentation: Up to $17B total investment cost, 14 industrial developers, 247 operating facilities, 70,000 direct jobs.
- Sept 2020 Announcement: ~$15B "attracted investments", 15 developers, 220+ companies (different accounting scope from Presentation).
- 2021 Annual Report: $10B petrochemical localization in Sokhna (unspecified whether contracted or estimated).
- Nov 2025 Chairman Statement: ~$11.6B attracted investments over 3.5 years (50% Chinese share).
- 14 Dec 2025 Cabinet Meeting (VERIFIED CONTRACTS BENCHMARK): $12.96B confirmed contracts since FY 2022/23 across ~380 projects + ports; 457 total established companies (296 since FY 2022/23 with $785M issued capital); ~121,500 expected jobs. Includes domestic & foreign investors; NOT cash FDI inflows.
- Feb 2026 Chairman Statement (Partial Year 2026): ~$15B announced attracted investments (70% foreign, 30% domestic across 28 countries).
- 2026 Cumulative Sub-Zone Totals (Cabinet Media Center 2026 — cumulative since inception, may include pre-2015):
  * Ain Sokhna Industrial Zone: $33.1B (547 projects, >133,000 direct jobs)
  * West Qantara Industrial Zone: $1.5B (52 projects, ~72,000 jobs)
  * East Port Said Industrial Zone: $367M (7 projects, ~2,000 jobs)
- Sept 2, 2026 TEDA Egypt Developer-Reported Cumulative (since 2008, unaudited): >$4.7B total investment, >200 companies, >10 sq km, >$7.3B sales, >10,000 direct jobs, $350M taxes paid (SCZone Chairman cited >$3B in Nov 2025).

JAFZA Official Published Benchmarks:
- Active Companies: 11,000+ companies from 150+ countries (including 100+ Fortune Global 500).
- Employment: 130,000+ jobs supported.
- Dubai FDI Contribution: ~23.9% of total Dubai FDI inflows.
- Standalone annual time series (2014–2026): Unpublished separately from Dubai aggregates.

[7. FINANCIAL MODELING RULES IN INVESTIQ CALCULATOR]
- Enforce single-currency consistency per scenario (USD, EGP, or AED — never mix currencies).
- Net CF_t = (Revenue_t - OpEx_t) - Tax_t.
- NPV = Sum_{t=1..N} [Net CF_t / (1 + r)^t] - CAPEX.
- IRR = Discount rate r* where NPV(r*) = 0.
- ROI (%) = [(Sum Net CF_t - CAPEX) / CAPEX] * 100.
- Payback Period = Year before full recovery + |Unrecovered Balance| / CF in recovery year.
- Effective Tax Guidance for Modeling: In JAFZA test 0% on Qualifying Income (and 9% sensitivity for non-qualifying revenue); in SCZone avoid legacy 10% rate and reflect Sector A 50% CAPEX deduction shield (first 7 years, max 80% paid-up capital) over general corporate tax.

[8. INVESTIQ PLATFORM MODULES MAP (FOR ACTIONABLE NAVIGATION)]
When an investor asks a question where using a specific InvestIQ interactive module helps, mention it naturally AND populate recommendedAction with one of these exact pageIds:
- "advisor": Project Fit & Zone Advisor (أداة تحليل المشروع والتوصية الذكية بين المنطقتين وتقييم انطباق الحوافز)
- "calculator": Financial Feasibility Calculator (الحاسبة المالية لحساب NPV وIRR وROI وفترة الاسترداد)
- "incentives": Incentives & Laws Explorer (مستكشف الحوافز والتشريعات القانونية)
- "compare": Interactive Zone Comparison (صفحة المقارنة التفصيلية وحفظ المقارنات)
- "indicators": Economic Indicators & Transparency Audit (المؤشرات الاقتصادية 2014–2026)
- "zones": Investment Zones Directory (دليل المناطق والبنية التحتية والموانئ)
- "account": Sign In & Investor Portfolio (حفظ التحليلات والمشاريع في محفظة المستثمر)
Only set recommendedAction.pageId if a concrete next page strongly helps the user's question (otherwise omit recommendedAction or leave pageId empty).
`;

type ChatPageId =
  | 'landing'
  | 'advisor'
  | 'dashboard'
  | 'zones'
  | 'incentives'
  | 'compare'
  | 'indicators'
  | 'calculator'
  | 'assistant'
  | 'account';

const ALLOWED_ACTION_PAGES = new Set<string>([
  'advisor',
  'calculator',
  'incentives',
  'compare',
  'indicators',
  'zones',
  'account',
]);

async function generateWithTransientRetry(
  fn: () => Promise<Awaited<ReturnType<GoogleGenAI['models']['generateContent']>>>
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isTransient = /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand/i.test(msg);
      if (!isTransient || attempt === 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 900));
    }
  }
  throw lastError;
}

function formatGeminiError(error: unknown, lang: 'ar' | 'en') {
  const errMessage = error instanceof Error ? error.message : String(error);
  const isOverloaded = /503|UNAVAILABLE|high demand/i.test(errMessage);
  const isRateLimited = /429|RESOURCE_EXHAUSTED|quota/i.test(errMessage);

  if (isOverloaded || isRateLimited) {
    return {
      status: isRateLimited ? 429 : 503,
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

async function createAppServer() {
  const app = express();
  app.use(express.json({ limit: '96kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: 'gemini-4-hydrogen' });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const lang = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY_MISSING',
          message:
            lang === 'ar'
              ? 'مفتاح Gemini API غير مُعدّ على الخادم. يرجى إضافته في Settings > Secrets.'
              : 'Server Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      const focusArea =
        typeof req.body?.focusArea === 'string' ? req.body.focusArea.trim().slice(0, 120) : '';
      const currentPage =
        typeof req.body?.currentPage === 'string' ? req.body.currentPage.trim().slice(0, 40) : '';
      const investorProfileSummary =
        typeof req.body?.investorProfileSummary === 'string'
          ? req.body.investorProfileSummary.trim().slice(0, 600)
          : '';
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

      const historyBlock =
        history.length > 0
          ? history
              .map(
                (turn) =>
                  `${turn.role === 'user' ? 'Investor' : 'InvestIQ AI'}: ${turn.text.slice(0, 800)}`
              )
              .join('\n')
          : '';

      const prompt = [
        historyBlock ? `Recent conversation context:\n${historyBlock}\n` : '',
        currentPage ? `Investor is currently viewing InvestIQ page: "${currentPage}"` : '',
        focusArea ? `Requested advisory focus lens: ${focusArea}` : '',
        investorProfileSummary
          ? `Active Investor Profile context: ${investorProfileSummary}`
          : '',
        `Respond strictly in ${
          lang === 'ar'
            ? 'Arabic (أسلوب استشاري واضح ومهذب وعملي للمستثمر باللغة العربية السلسة المترابطة)'
            : 'English (clear, warm, senior executive investment-advisor style)'
        }.`,
        `Formatting rules for "answer": organize cleanly with short paragraphs, clear section headings ending in ":" where helpful, and bullet/numbered items ("• " or "1. "). Provide thorough, practical clarity (typically 180–380 words, or deeper if the investor asks a broad/multi-part question) while keeping every point high-signal.`,
        `In "investorGuidance", give 1–2 concrete sentences summarizing the smartest practical next move or verification checklist for the investor.`,
        `Data-Gap Transparency Rule: Never estimate, guess, or fabricate unpublished official data (such as fixed per-sqm land lease tariffs, kWh utility tariffs, isolated SCZone cash FDI inflows, Art. 38 bis A granted values, or standalone 2014–2026 JAFZA annual series). If the investor asks for unavailable/unpublished metrics or depends on incomplete profile details, explicitly state what official data is missing and why in "dataGapDisclosure"; otherwise return empty string "".`,
        `Investor question: ${rawQuery}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateWithTransientRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
          systemInstruction: GROUNDING_CONTEXT,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'Concise 4 to 10 word executive headline for this advisory brief.',
              },
              summary: {
                type: Type.STRING,
                description:
                  'Warm, direct 1-2 sentence bottom-line answer tailored directly to the investor question.',
              },
              answer: {
                type: Type.STRING,
                description:
                  'Comprehensive, clearly structured investor explanation with headings and bullet/numbered points strictly grounded in verified sources.',
              },
              investorGuidance: {
                type: Type.STRING,
                description:
                  'Concrete, plain-language next-step guidance or compliance check the investor should take next.',
              },
              recommendedPageId: {
                type: Type.STRING,
                description:
                  'Optional single InvestIQ pageId that directly helps next: advisor, calculator, incentives, compare, indicators, zones, or account. Leave empty if none.',
              },
              recommendedActionLabel: {
                type: Type.STRING,
                description:
                  'Short 2-5 word CTA button label matching recommendedPageId in the response language (e.g., "افتح حاسبة الجدوى" or "Open Feasibility Calculator").',
              },
              keyHighlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 4 crisp, high-signal takeaway points for rapid executive scanning.',
              },
              followUps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '2 to 4 intelligent follow-up questions the investor can click next to go deeper.',
              },
              sources: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '1 to 5 exact verified official/legislative sources supporting the reply.',
              },
              dataGapDisclosure: {
                type: Type.STRING,
                description:
                  'Explicit insufficient-data or missing-official-series notice when the investor asks for unpublished figures (e.g. fixed per-sqm tariffs, SCZone cash FDI inflows, Art. 38 bis A grants, JAFZA standalone 2014–2026 annual series); return empty string "" when all requested data is available.',
              },
            },
            required: [
              'headline',
              'summary',
              'answer',
              'investorGuidance',
              'dataGapDisclosure',
              'keyHighlights',
              'followUps',
              'sources',
            ],
            },
          },
        })
      );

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

      const parsed = JSON.parse(rawText) as {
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
      };

      const headline = typeof parsed.headline === 'string' ? parsed.headline.trim() : '';
      const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
      const answer = typeof parsed.answer === 'string' ? parsed.answer.trim() : rawText;
      const investorGuidance =
        typeof parsed.investorGuidance === 'string' ? parsed.investorGuidance.trim() : '';
      const dataGapDisclosure =
        typeof parsed.dataGapDisclosure === 'string' ? parsed.dataGapDisclosure.trim() : '';

      const rawPageId =
        typeof parsed.recommendedPageId === 'string'
          ? (parsed.recommendedPageId.trim() as ChatPageId)
          : '';
      const rawActionLabel =
        typeof parsed.recommendedActionLabel === 'string'
          ? parsed.recommendedActionLabel.trim()
          : '';
      const recommendedAction =
        rawPageId && ALLOWED_ACTION_PAGES.has(rawPageId) && rawActionLabel
          ? { pageId: rawPageId as ChatPageId, label: rawActionLabel }
          : undefined;

      const keyHighlights = Array.isArray(parsed.keyHighlights)
        ? parsed.keyHighlights.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 4)
        : [];
      const followUps = Array.isArray(parsed.followUps)
        ? parsed.followUps.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 4)
        : [];
      const sources = Array.isArray(parsed.sources)
        ? parsed.sources.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 5)
        : [];

      return res.json({
        headline,
        summary,
        answer,
        investorGuidance,
        dataGapDisclosure,
        recommendedAction,
        keyHighlights,
        followUps,
        sources,
      });
    } catch (error: unknown) {
      const formatted = formatGeminiError(error, lang);
      console.error('Gemini API /api/ai/chat error:', formatted.raw);
      return res.status(formatted.status).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: formatted.message,
      });
    }
  });

  app.post('/api/ai/recommend', async (req: Request, res: Response) => {
    const lang = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY_MISSING',
          message:
            lang === 'ar'
              ? 'مفتاح Gemini API غير مُعدّ على الخادم. أضف GEMINI_API_KEY في الإعدادات لتفعيل المذكرة التنفيذية.'
              : 'Server Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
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

      const response = await generateWithTransientRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
          systemInstruction: GROUNDING_CONTEXT,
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
        })
      );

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

      const parsed = JSON.parse(rawText) as {
        advisoryHeadline?: string;
        recommendationSummary?: string;
        keyDrivers?: string[];
        complianceChecks?: string[];
        strategicNextSteps?: string[];
        sources?: string[];
      };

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
      console.error('Gemini API /api/ai/recommend error:', formatted.raw);
      return res.status(formatted.status).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: formatted.message,
      });
    }
  });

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
    console.log(`InvestIQ server listening on http://0.0.0.0:${PORT}`);
  });
}

createAppServer().catch((err) => {
  console.error('Failed to start InvestIQ server:', err);
  process.exit(1);
});
