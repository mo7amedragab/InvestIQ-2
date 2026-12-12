import type { InvestorPriorityKey, LocalizedText, ZoneId } from '../types';

/**
 * Every dimension score must stand on a published figure, and the figure carries
 * its own evidence: the source URL, the page or section, the publication date,
 * the scope (zone observation or national rule) and the verbatim sentence.
 *
 * Nothing here is estimated. Where no published figure exists the value is null,
 * `gapReason` says why, and the dimension is excluded from the weighting.
 */
export type FactBasis = 'statutory' | 'national_proxy' | 'country_proxy';

export type FigureScope = 'zone' | 'national_proxy';

export interface PublishedFigure {
  /** The figure as published, rendered for display. */
  value: LocalizedText;
  unit: LocalizedText;
  sourceName: LocalizedText;
  sourceUrl: string;
  pageOrSection?: LocalizedText;
  publicationDate: string;
  scopeType: FigureScope;
  /** Verbatim sentence from the source, in the source language. Never paraphrased. */
  quote: string;
  /** Set when this figure is shown for context only and is not the scored input. */
  contextOnly?: boolean;
}

export interface ZoneFact {
  dimension: InvestorPriorityKey;
  zone: ZoneId;
  figures: PublishedFigure[];
  /** Numeric input handed to the dimension formula, taken from the figures above. */
  scoreValue: number | null;
  scoreUnit: LocalizedText;
  basis?: FactBasis;
  assumptionNote?: LocalizedText;
  gapReason?: LocalizedText;
  conflict?: LocalizedText;
  checkedOn: string;
}

const CHECKED_ON = '2026-12-12';

const SCZONE_FAQ = 'https://sczone.eg/faq/';
const SCZONE_LAW83 = 'https://sczone.eg/uplibrary/2019/09/Law-No-83-of-2002-on-economic-zones-of-a-special-nature.pdf';
const SCZONE_INVESTOR_GUIDE = 'https://sczone.eg/uplibrary/Investors-Guide-English.pdf';
const SCZONE_SOKHNA_PORT = 'https://sczone.eg/services/ain-sokhna-port/';
const SCZONE_SOKHNA_INDUSTRIAL = 'https://sczone.eg/services/ain-sokhna-industrial-area-1/';
const GAFI_AGREEMENTS = 'https://www.investinegypt.gov.eg/English/Pages/agreements.aspx/1000';
const GAFI_LAW72 = 'https://gafiadmin.gafi.gov.eg/style-library/ExtractedVirtualLibraries/4392/0298e3073ebe440988844f70ba180dc0/InvestmentLaw72_EN/InvestmentLaw72_EN.pdf';
const FTA_FREE_ZONE_BULLETIN = 'https://tax.gov.ae/Datafolder/Files/Pdf/2024/CT%20Bulletin/Basic%20Tax%20Information%20bulletin-%20Free%20Zone%20Person-English.pdf';
const LPI_2023_REPORT = 'https://documents1.worldbank.org/curated/en/099042123145531599/pdf/P17146804a6a570ac0a4f80895e320dda1e.pdf';
const JAFZA_WHY = 'https://www.jafza.ae/about/why-jafza/';
const JAFZA_LICENSE = 'https://www.jafza.ae/business-setup/business-license/';
const JAFZA_GUIDEBOOK = 'https://www.jafza.ae/resource-centre/downloads/jafza-guidebook/';
const JAFZA_PLOTS = 'https://www.jafza.ae/offerings/solutions/plots-of-land/';
const JAFZA_WAREHOUSES = 'https://www.jafza.ae/offerings/solutions/warehouses/';
const JAFZA_LOCATION = 'https://www.jafza.ae/resource-centre/guides/informative/where-is-jafza-located/';
const JEBEL_ALI_PORT = 'https://www.dpworld.com/en/news/releases/uae/dp-world-records-highest-cargo-volumes-at-jebel-ali-port-since-2015';
const UAE_CEPA = 'https://www.trade.gov.ae/comprehensive-economic-partnership-agreements';

export const ZONE_FACTS: ZoneFact[] = [
  /* ---------------- Tax ---------------- */
  {
    dimension: 'tax',
    zone: 'sczone',
    scoreValue: 22.5,
    scoreUnit: { ar: '٪ ضريبة دخل الشركات', en: '% corporate income tax' },
    basis: 'statutory',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'ضريبة دخل الشركات 22.5%، ومعاها حافز استثماري خصم بنسبة 50% من إجمالي تكاليف الاستثمار من صافي الربح الخاضع للضريبة، بحد أقصى 80% من رأس المال المدفوع، ولمدة 7 سنوات.',
          en: 'Corporate income tax 22.5%, plus an investment incentive equal to a 50% deduction of total investment costs from taxable net profit, capped at 80% of paid-up capital, for 7 years.',
        },
        unit: { ar: '٪ وسنوات', en: '% and years' },
        sourceName: { ar: 'الأسئلة المتداولة — SCZone', en: 'SCZone FAQ' },
        sourceUrl: SCZONE_FAQ,
        publicationDate: '© 2026 (صفحة غير مؤرخة)',
        scopeType: 'zone',
        quote:
          'The corporate tax rate is 22.5%. A 50% incentive is applied for the first (7) seven years of the project.',
      },
      {
        value: {
          ar: 'صياغة المنطقة للحافز: خصم من صافي الأرباح الخاضعة بنسبة 50% من إجمالي تكاليف الاستثمار، لا يتجاوز 80% من رأس المال المدفوع، خلال 7 سنوات.',
          en: 'The zone\'s own wording: a deduction from net taxable profits at 50% of total investment costs, not exceeding 80% of paid-up capital, over 7 years.',
        },
        unit: { ar: '٪ وسنوات', en: '% and years' },
        sourceName: { ar: 'SCZone — صفحة لماذا SCZone', en: 'SCZone — Why SCZone page' },
        sourceUrl: 'https://sczone.eg/works/why-sczone/',
        publicationDate: 'صفحة غير مؤرخة',
        scopeType: 'zone',
        contextOnly: true,
        quote:
          'deduction from the net taxable profits at a rate of 50% of the total investment costs ... does not exceed 80% of the paid capital ... seven years',
      },
    ],
    conflict: {
      ar: 'في نسخة قانون 83 لسنة 2002 المستضافة على موقع المنطقة (مادة 37) النص بيقول «Tax on the profits of capital companies 10%». النسبة 10% دي نص 2002 اللي سبق تعديل القانون 27 لسنة 2015، والصفحة نفسها مش محدّثة. النسبة المعتمدة هنا 22.5% لأن أسئلة المنطقة الشائعة (© 2026) ونشرة GAFI ومذكرة DLA Piper (فبراير 2026) بتتفق عليها. اللي بيحسم الموضوع نهائيًا: النص الموحّد لقانون 83/2002 بعد تعديل 2015 في الجريدة الرسمية.',
      en: 'The copy of Law 83/2002 hosted on the zone\'s own site (Art. 37) still says "Tax on the profits of capital companies 10%". That 10% text predates the 2015 amendment by Law 27/2015 and the hosted copy is not updated. 22.5% is used here because the zone FAQ (© 2026), the GAFI incentives sheet and DLA Piper (Feb 2026) agree on it. What would settle it: the consolidated Law 83/2002 as amended in 2015 in the Official Gazette.',
    },
    assumptionNote: {
      ar: 'الحافز خصم من التكلفة الاستثمارية على الربح الخاضع للضريبة، مش تخفيض للنسبة. عمره ما يتحسب كنسبة 11.25%، ومش داخل في الدرجة لأن حسابه محتاج تكاليف استثمارية وأرباح فعلية.',
      en: 'The incentive is a deduction of investment cost against taxable profit, not a rate cut. It is never rendered as an 11.25% rate, and it is not folded into the score because it needs actual investment cost and profit.',
    },
  },
  {
    dimension: 'tax',
    zone: 'jafza',
    scoreValue: 9,
    scoreUnit: { ar: '٪ ضريبة على الدخل غير المؤهل', en: '% corporate tax on non-qualifying income' },
    basis: 'statutory',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'الشخص المؤهل في المنطقة الحرة 0% على الدخل المؤهل، وغير كده 9% على الدخل غير المؤهل.',
          en: 'A Qualifying Free Zone Person pays 0% on Qualifying Income; other income is taxed at the standard 9%.',
        },
        unit: { ar: '٪', en: '%' },
        sourceName: { ar: 'الهيئة الاتحادية للضرائب — نشرة الأشخاص في المناطق الحرة', en: 'UAE Federal Tax Authority — Free Zone Persons bulletin' },
        sourceUrl: FTA_FREE_ZONE_BULLETIN,
        publicationDate: '2024 (نشرة الهيئة الاتحادية للضرائب)',
        scopeType: 'zone',
        quote:
          'The Corporate Tax Law allows a Qualifying Free Zone Person to benefit from a 0% Corporate Tax rate on their Qualifying Income. The other income, which is not Qualifying Income, is subject to Corporate Tax at the standard rate of 9%.',
      },
      {
        value: {
          ar: 'صفحة جافزا بتعلن «0% ضريبة شركات لمدة 50 سنة بامتياز قابل للتجديد». ده وصف تسويقي على موقع المنطقة، والنسبة اللي بتتطبق قانونًا على الدخل غير المؤهل هي 9% حسب نشرة الهيئة.',
          en: 'JAFZA\'s own page advertises "0% corporate tax for 50 years with renewable concession". That is zone marketing copy; the rate that legally applies to non-qualifying income is 9% under the FTA bulletin.',
        },
        unit: { ar: '٪', en: '%' },
        sourceName: { ar: 'JAFZA — لماذا جافزا', en: 'JAFZA — Why JAFZA' },
        sourceUrl: JAFZA_WHY,
        publicationDate: 'صفحة غير مؤرخة',
        scopeType: 'zone',
        contextOnly: true,
        quote: '0% corporate tax for 50 years with renewable concession — 0% personal income tax — 100% foreign ownership',
      },
    ],
    conflict: {
      ar: 'صفحة جافزا بتقول 0% لمدة 50 سنة، ونشرة الهيئة الاتحادية للضرائب بتقول 0% على الدخل المؤهل بس و9% على غيره بشروط تأهيل منشورة. المعتمد في الدرجة هو 9%، لأن التأهيل مش متحقق في المنصة.',
      en: 'JAFZA\'s page says 0% for 50 years; the FTA bulletin says 0% only on Qualifying Income and 9% otherwise, subject to published qualification conditions. The score uses 9% because qualification is not established here.',
    },
    assumptionNote: {
      ar: 'لو المشروع استوفى شروط الشخص المؤهل، نسبة الدخل المؤهل تبقى 0% والدرجة تبقى 10.',
      en: 'If the project meets the QFZP conditions, the qualifying-income rate is 0% and the score becomes 10.',
    },
  },

  /* ---------------- Customs ---------------- */
  {
    dimension: 'customs',
    zone: 'sczone',
    scoreValue: 0,
    scoreUnit: { ar: '٪ رسوم جمركية على المدخلات المستوردة', en: '% customs on imported inputs' },
    basis: 'statutory',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: '0% رسوم جمركية على المدخلات المستوردة. وعند البيع للسوق المحلي تُفرض الرسوم على المكوّن الأجنبي فقط، لا على قيمة المنتج النهائي.',
          en: '0% customs on imported inputs; on mainland sales the duty falls on the foreign component only, not the finished value.',
        },
        unit: { ar: '٪ من القيمة', en: '% of value' },
        sourceName: { ar: 'قانون المناطق الاقتصادية ذات الطبيعة الخاصة 83/2002 — مادة 42 (نسخة مستضافة على موقع المنطقة)', en: 'Law 83/2002 on Special Economic Zones — Art. 42 (zone-hosted copy)' },
        sourceUrl: SCZONE_LAW83,
        pageOrSection: { ar: 'المادة 42، ص. 25 من ملف PDF', en: 'Article 42, p. 25 of the PDF' },
        publicationDate: 'قانون 2002، نسخة الموقع غير مؤرخة',
        scopeType: 'zone',
        quote:
          'As long as they are required to perform the licensed activity within the Zone, equipment, tools, apparatus, raw materials, supplies, spare parts, and any other material or components imported from overseas by the Authority, companies, establishments',
      },
    ],
  },
  {
    dimension: 'customs',
    zone: 'jafza',
    scoreValue: 0,
    scoreUnit: { ar: '٪ رسوم استيراد وإعادة تصدير', en: '% import and re-export duty' },
    basis: 'statutory',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: { ar: '0% رسوم استيراد و0% رسوم إعادة تصدير، مع تخليص جمركي داخل الموقع.', en: '0% import duties and 0% re-export duties, with onsite customs.' },
        unit: { ar: '٪', en: '%' },
        sourceName: { ar: 'JAFZA — لماذا جافزا', en: 'JAFZA — Why JAFZA' },
        sourceUrl: JAFZA_WHY,
        publicationDate: 'صفحة غير مؤرخة، قُرئت 12 ديسمبر 2026',
        scopeType: 'zone',
        quote: '0% import or re-export duties / onsite customs',
      },
    ],
  },

  /* ---------------- Licensing / admin ---------------- */
  {
    dimension: 'legislative_admin',
    zone: 'sczone',
    scoreValue: 3,
    scoreUnit: { ar: 'أيام لتسجيل الشركة (أوراق مكتملة)', en: 'days to register the company (complete paperwork)' },
    basis: 'statutory',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: { ar: '3 أيام لإتمام تسجيل الشركة إذا كانت الأوراق مكتملة.', en: '3 days to complete company registration when paperwork is in order.' },
        unit: { ar: 'أيام', en: 'days' },
        sourceName: { ar: 'الأسئلة المتداولة — SCZone', en: 'SCZone FAQ' },
        sourceUrl: SCZONE_FAQ,
        publicationDate: '© 2026 (صفحة غير مؤرخة)',
        scopeType: 'zone',
        quote:
          "The process is facilitated by the SCZone's Investor Services Department and if paperwork is in order",
      },
      {
        value: {
          ar: 'رخصة تشغيل مؤقتة 5 أيام عمل؛ رخصة دائمة 22 يوم عمل بنظام الإخطار و27 يوم عمل بنظام الترخيص المسبق.',
          en: 'Temporary operating licence 5 working days; permanent licence 22 working days under notification and 27 under prior licensing.',
        },
        unit: { ar: 'يوم عمل', en: 'working days' },
        sourceName: { ar: 'دليل المستثمر — SCZone', en: 'SCZone Investor Guide' },
        sourceUrl: SCZONE_INVESTOR_GUIDE,
        publicationDate: 'النسخة الإنجليزية غير مؤرخة (نسخة عربية أبريل 2022)',
        scopeType: 'zone',
        contextOnly: true,
        quote:
          'Issuance of temporary license: 5 working days / Issuance of permanent license: 22 working days',
      },
    ],
    assumptionNote: {
      ar: 'الدرجة على مدة تسجيل الشركة (3 أيام) لأنها الخطوة اللي ليها رقم مقابل في جافزا. مدة الرخصة الدائمة (22–27 يوم عمل) معروضة فوق كسياق ومش داخلة في الدرجة.',
      en: 'The score uses company registration (3 days) because that is the step with a comparable JAFZA figure. Permanent licence issuance (22–27 working days) is shown as context and is not scored.',
    },
  },
  {
    dimension: 'legislative_admin',
    zone: 'jafza',
    scoreValue: 14,
    scoreUnit: { ar: 'يوم عمل لتأسيس الشركة (أطول مدة منشورة)', en: 'working days to set up the company (published upper bound)' },
    basis: 'statutory',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: { ar: 'من 3 إلى 14 يوم عمل من تقديم كل المستندات.', en: '3 to 14 business days from submission of all documents.' },
        unit: { ar: 'يوم عمل', en: 'working days' },
        sourceName: { ar: 'JAFZA — ترخيص الأعمال', en: 'JAFZA — Business licence' },
        sourceUrl: JAFZA_LICENSE,
        publicationDate: 'الصفحة مؤرخة 2021-08-19، قُرئت 12 ديسمبر 2026',
        scopeType: 'zone',
        quote: 'The estimated time to have the company set up completed is between 3 to 14 business days from the ti',
      },
      {
        value: { ar: '3 أيام عمل لمعالجة تكوين شركة جديدة (دليل جافزا، نوفمبر 2023).', en: '3 working days to process a new company formation (JAFZA Guidebook, Nov 2023).' },
        unit: { ar: 'يوم عمل', en: 'working days' },
        sourceName: { ar: 'JAFZA Guidebook — إصدار 1.0', en: 'JAFZA Guidebook v1.0' },
        sourceUrl: JAFZA_GUIDEBOOK,
        publicationDate: 'نوفمبر 2023',
        scopeType: 'zone',
        contextOnly: true,
        quote: 'AED 5,000 Registration Fees — Processing Time 3 working days',
      },
    ],
    assumptionNote: {
      ar: 'الدرجة على أطول مدة منشورة (14 يوم) عشان المقارنة تبقى على أسوأ حالة في المنطقتين، والـ3 أيام معروضة كسياق.',
      en: 'The score uses the published upper bound (14 days) so both zones are compared on their worst case; the 3-day processing figure is shown as context.',
    },
  },

  /* ---------------- Infrastructure ---------------- */
  {
    dimension: 'infrastructure',
    zone: 'sczone',
    scoreValue: 2.9,
    scoreUnit: { ar: 'مليون TEU/سنة (طاقة محطات ميناء العين السخنة)', en: 'million TEU/year (Ain Sokhna container capacity)' },
    basis: 'statutory',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'ميناء العين السخنة: محطة حاويات بطاقة 1.1 مليون TEU سنويًا، ومحطة ثانية 1.8 مليون TEU سنويًا.',
          en: 'Ain Sokhna Port: one container terminal at 1.1 million TEU/year and a second at 1.8 million TEU/year.',
        },
        unit: { ar: 'مليون TEU/سنة', en: 'million TEU/year' },
        sourceName: { ar: 'SCZone — ميناء العين السخنة', en: 'SCZone — Ain Sokhna Port' },
        sourceUrl: SCZONE_SOKHNA_PORT,
        publicationDate: 'صفحة غير مؤرخة',
        scopeType: 'zone',
        quote:
          'Potential annual throughput of 1.1 million TEU per annum. — Potential annual throughput of 1.8 milli',
      },
      {
        value: { ar: 'طاقة كهرباء تتجاوز 1500 ميجافولت أمبير، وتحلية مياه بأكثر من 100,000 م3/يوم.', en: 'Power over 1,500 MVA and desalination above 100,000 m³/day.' },
        unit: { ar: 'MVA، م3/يوم', en: 'MVA, m³/day' },
        sourceName: { ar: 'SCZone — المنطقة الصناعية بالعين السخنة', en: 'SCZone — Ain Sokhna Industrial Area' },
        sourceUrl: SCZONE_SOKHNA_INDUSTRIAL,
        publicationDate: 'صفحة غير مؤرخة',
        scopeType: 'zone',
        contextOnly: true,
        quote: 'Energy over 1500 MVA. — Sea Water desalination plant with a capacity of more than 100,000 M3/day.',
      },
    ],
    assumptionNote: {
      ar: 'الرقم المستخدم هو مجموع طاقة محطتي الحاويات المنشورتين (1.1 + 1.8 = 2.9 مليون TEU). الجمع ده حساب من رقمين منشورين، مش رقم منشور لوحده.',
      en: 'The value used is the sum of the two published terminal capacities (1.1 + 1.8 = 2.9 million TEU). That sum is arithmetic on two published figures, not a published figure itself.',
    },
  },
  {
    dimension: 'infrastructure',
    zone: 'jafza',
    scoreValue: 19.4,
    scoreUnit: { ar: 'مليون TEU/سنة (طاقة ميناء جبل علي)', en: 'million TEU/year (Jebel Ali Port capacity)' },
    basis: 'statutory',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'ميناء جبل علي: طاقة سنوية 19.4 مليون TEU على أربع محطات، وأكثر من 100 رصيف، وطول أرصفة 25 كم.',
          en: 'Jebel Ali Port: annual capacity of 19.4 million TEU across four terminals, over 100 berths and 25 km of quay.',
        },
        unit: { ar: 'مليون TEU/سنة', en: 'million TEU/year' },
        sourceName: { ar: 'DP World — بيان صحفي', en: 'DP World — press release' },
        sourceUrl: JEBEL_ALI_PORT,
        publicationDate: '19 فبراير 2025',
        scopeType: 'zone',
        quote:
          'Jebel Ali Port has an annual container capacity of 19.4 million TEUs across four terminals, over 100',
      },
      {
        value: { ar: 'وحدات مخازن من 313 إلى 1,110 م2، كهرباء 42–127 كيلوواط، تحمّل أرضية 5 طن/م2، ارتفاع 6–12 متر.', en: 'Warehouse units 313–1,110 m², power 42–127 kW, floor load 5 t/m², height 6–12 m.' },
        unit: { ar: 'م2، كيلوواط، طن/م2، متر', en: 'm², kW, t/m², m' },
        sourceName: { ar: 'JAFZA — المخازن', en: 'JAFZA — Warehouses' },
        sourceUrl: JAFZA_WAREHOUSES,
        publicationDate: 'الصفحة مؤرخة 2021-08-19',
        scopeType: 'zone',
        contextOnly: true,
        quote: 'Units fitted with office space vary in size from 313 sqm to 670 sqm. — standard power range of 42–12',
      },
    ],
  },

  /* ---------------- Market access ---------------- */
  {
    dimension: 'market_access',
    zone: 'sczone',
    scoreValue: 8,
    scoreUnit: { ar: 'عدد الاتفاقيات التفضيلية المدرجة', en: 'number of listed preferential agreements' },
    basis: 'national_proxy',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: '8 اتفاقيات تفضيلية مدرجة رسميًا لمصر: الكوميسا، أكادير، منطقة التجارة الحرة العربية الكبرى، إفتا، الشراكة المصرية الأوروبية، وغيرها. ده رقم وطني لمصر كلها، مش رصد جوه المنطقة.',
          en: 'Eight preferential agreements listed officially for Egypt (COMESA, Agadir, PAFTA, EFTA, EU association and others). This is a national figure for Egypt, not a zone observation.',
        },
        unit: { ar: 'عدد الاتفاقيات', en: 'agreements' },
        sourceName: { ar: 'GAFI — صفحة الاتفاقيات', en: 'GAFI — agreements page' },
        sourceUrl: GAFI_AGREEMENTS,
        publicationDate: 'صفحة غير مؤرخة',
        scopeType: 'national_proxy',
        quote:
          'COMESA — Agadir Agreement — The Pan Arab Free Trade Area (PAFTA) — The European Free Trade Associati',
      },
    ],
    conflict: {
      ar: 'الأسئلة الشائعة للمنطقة بتقول 1.8 مليار مستهلك، ونشرة GAFI بتقول 2 مليار. الرقمين متعارضين، فمش مستخدمين في التقييم؛ البديل المنشور هو عدد الاتفاقيات (8).',
      en: 'The zone FAQ says 1.8 billion consumers and the GAFI sheet says 2 billion. The two conflict, so neither is used in the score; the published alternative is the agreement count (8).',
    },
  },
  {
    dimension: 'market_access',
    zone: 'jafza',
    scoreValue: 19,
    scoreUnit: { ar: 'عدد اتفاقيات الشراكة الاقتصادية الشاملة', en: 'number of CEPAs' },
    basis: 'national_proxy',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: '19 اتفاقية شراكة اقتصادية شاملة ثنائية مدرجة، بالإضافة إلى اتفاقيتين أخريين. ده رقم وطني للإمارات، مش رصد جوه المنطقة.',
          en: 'Nineteen bilateral comprehensive economic partnership agreements listed, plus two further agreements. This is a national UAE figure, not a zone observation.',
        },
        unit: { ar: 'عدد الاتفاقيات', en: 'agreements' },
        sourceName: { ar: 'وزارة الاقتصاد الإماراتية — اتفاقيات الشراكة', en: 'UAE Ministry of Economy — CEPAs' },
        sourceUrl: UAE_CEPA,
        publicationDate: 'آخر تحديث للصفحة 15/05/2026',
        scopeType: 'national_proxy',
        quote: 'UAE-India CEPA — UAE-Israel CEPA — UAE-Indonesia CEPA — UAE-Türkiye CEPA — UAE-Cambodia CEPA — UAE-G',
      },
    ],
  },

  /* ---------------- Geography: published on different measures ---------------- */
  {
    dimension: 'geography',
    zone: 'sczone',
    scoreValue: null,
    scoreUnit: { ar: '—', en: '—' },
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'ملاصقة لميناء العين السخنة؛ ساعة ونصف من مطار القاهرة؛ 30 دقيقة من مطار العاصمة الإدارية.',
          en: 'Adjacent to Ain Sokhna Port; 1.5 hours from Cairo Airport; 30 minutes from the New Administrative Capital airport.',
        },
        unit: { ar: 'ساعة / دقيقة', en: 'hours / minutes' },
        sourceName: { ar: 'SCZone — المنطقة الصناعية بالعين السخنة', en: 'SCZone — Ain Sokhna Industrial Area' },
        sourceUrl: SCZONE_SOKHNA_INDUSTRIAL,
        publicationDate: 'صفحة غير مؤرخة',
        scopeType: 'zone',
        quote:
          'Adjacent to Ain Sokhna Port (Container, dry bulk Liquid-Bulk and general cargo terminals) — 1.5 hour',
      },
    ],
    gapReason: {
      ar: 'الرقم المنشور لمصر بالدقائق والساعات، ولجافزا بالكيلومترات. مفيش وحدة مشتركة، والتحويل بينهم هيبقى رقم من عندنا — فالبُعد مش محسوب.',
      en: 'Egypt publishes minutes and hours, JAFZA publishes kilometres. There is no shared unit and converting would be our own number, so the dimension is not scored.',
    },
  },
  {
    dimension: 'geography',
    zone: 'jafza',
    scoreValue: null,
    scoreUnit: { ar: '—', en: '—' },
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: { ar: '40 كم من مطار دبي الدولي؛ 24 كم من مطار آل مكتوم؛ ملاصقة لميناء جبل علي.', en: '40 km from Dubai International Airport; 24 km from Al Maktoum Airport; adjacent to Jebel Ali Port.' },
        unit: { ar: 'كم', en: 'km' },
        sourceName: { ar: 'JAFZA — موقع جافزا', en: 'JAFZA — where is Jafza located' },
        sourceUrl: JAFZA_LOCATION,
        publicationDate: '29 سبتمبر 2021',
        scopeType: 'zone',
        quote: 'Jafza is located 40km from Dubai International Airport and 24km from Al Maktoum International Airpor',
      },
    ],
    gapReason: {
      ar: 'الرقم المنشور لجافزا بالكيلومترات وللمنطقة الاقتصادية بالدقائق — مفيش وحدة مشتركة تقارن الاتنين من غير تحويل من عندنا.',
      en: 'JAFZA publishes kilometres while SCZone publishes minutes — no shared unit to compare without our own conversion.',
    },
  },

  /* ---------------- Operating costs ---------------- */
  {
    dimension: 'operating_costs',
    zone: 'sczone',
    scoreValue: null,
    scoreUnit: { ar: '—', en: '—' },
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'لا يوجد رقم منشور لسعر المتر: لا إيجار ولا مقابل انتفاع ولا تعريفة كهرباء أو مياه داخل المنطقة.',
          en: 'No published price per square metre: no rent, no usufruct rate, no electricity or water tariff inside the zone.',
        },
        unit: { ar: '—', en: '—' },
        sourceName: { ar: 'الأسئلة المتداولة — SCZone', en: 'SCZone FAQ' },
        sourceUrl: SCZONE_FAQ,
        publicationDate: '© 2026 (صفحة غير مؤرخة)',
        scopeType: 'zone',
        quote:
          'It is for lease and granted for up to 50 years, without prejudice to the right of ownership of the land',
      },
      {
        value: {
          ar: 'رخصة تشغيل: 2,000 جنيه للمواقع حتى 500 م2 بنظام الإخطار، و4,000 جنيه بنظام الترخيص المسبق. دي رسوم رخصة تُدفع مرة واحدة، مش تكلفة تشغيل.',
          en: 'Operating licence: EGP 2,000 for sites up to 500 m² under notification and EGP 4,000 under prior licensing. This is a one-off licence fee, not an operating cost.',
        },
        unit: { ar: 'جنيه مصري (رسم لمرة واحدة)', en: 'EGP (one-off fee)' },
        sourceName: { ar: 'دليل المستثمر — SCZone', en: 'SCZone Investor Guide' },
        sourceUrl: SCZONE_INVESTOR_GUIDE,
        publicationDate: 'النسخة الإنجليزية غير مؤرخة',
        scopeType: 'zone',
        contextOnly: true,
        quote: 'up to 500 m2 — 2,000 EGP — Small and micro enterprises are exempted from half the value of the presc',
      },
    ],
    gapReason: {
      ar: 'لا يوجد رقم منشور لسعر المتر ولا لتعريفة المرافق في المنطقة، فالبُعد «غير محسوب». رسم الرخصة (2,000 جنيه حتى 500 م2) معروض كرسم رخصة لمرة واحدة، ومش بيتقارن بإيجار جافزا 40 درهم للمتر سنويًا.',
      en: 'No published price per square metre and no utility tariff for the zone, so the dimension is not computed. The licence fee (EGP 2,000 up to 500 m²) is shown as a one-off licence fee and is not compared with JAFZA\'s AED 40/m² annual rent.',
    },
  },
  {
    dimension: 'operating_costs',
    zone: 'jafza',
    scoreValue: 40,
    scoreUnit: { ar: 'درهم/م2 سنويًا (إيجار أرض)', en: 'AED/m² per year (land rent)' },
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: { ar: 'إيجار الأرض يبدأ من 40 درهمًا للمتر المربع سنويًا، وأقل مساحة قطعة 5,000 م2.', en: 'Land rent starts at AED 40 per square metre per year, with a minimum plot of 5,000 m².' },
        unit: { ar: 'درهم/م2/سنة', en: 'AED/m²/year' },
        sourceName: { ar: 'JAFZA — قطع الأراضي', en: 'JAFZA — plots of land' },
        sourceUrl: JAFZA_PLOTS,
        publicationDate: 'الصفحة مؤرخة 2021-08-19',
        scopeType: 'zone',
        quote:
          'The annual rent for a plot of land starts at AED 40 per square metre with a minimum land size of 5,0',
      },
    ],
    gapReason: {
      ar: 'رقم جافزا منشور، لكن مفيش رقم مقابل منشور لمنطقة قناة السويس، فالبُعد كله «غير محسوب» ومش بيتقارن.',
      en: 'JAFZA publishes a figure but SCZone does not, so the whole dimension is not computed and is not compared.',
    },
  },

  /* ---------------- Financial incentives: decree-based ---------------- */
  {
    dimension: 'financial',
    zone: 'sczone',
    scoreValue: null,
    scoreUnit: { ar: '—', en: '—' },
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'الحوافز المالية الإضافية بتمنح «بقرار من مجلس الوزراء» (رد 50% من قيمة الأرض، دعم مرافق، تدريب)، والحافز النقدي 35–55% من الضريبة محتاج مرسوم بيحدد الصناعات والمناطق.',
          en: 'Additional financial incentives are granted "upon a decree of the Council of Ministers" (50% land refund, utility support, training), and the 35–55% cash incentive needs a decree naming industries and zones.',
        },
        unit: { ar: '—', en: '—' },
        sourceName: { ar: 'قانون الاستثمار 72/2017 — مادة 13 ومادة 11 مكرر', en: 'Investment Law 72/2017 — Art. 13 and Art. 11 bis' },
        sourceUrl: GAFI_LAW72,
        pageOrSection: { ar: 'مادة 13 ومادة 11 مكرر', en: 'Articles 13 and 11 bis' },
        publicationDate: '2017 (معدل بالقانون 160/2023)',
        scopeType: 'zone',
        quote: 'upon a decree of the Council of Ministers, be granted additional incentives as follows',
      },
    ],
    gapReason: {
      ar: 'مفيش نسبة أو مبلغ منشور ينطبق على نشاط معين قبل المرسوم، فمفيش رقم نبني عليه درجة.',
      en: 'No published rate or amount applies to a given activity before the decree, so there is no figure to score.',
    },
  },
  {
    dimension: 'financial',
    zone: 'jafza',
    scoreValue: null,
    scoreUnit: { ar: '—', en: '—' },
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: { ar: 'جافزا مابتعلنش منح نقدية مباشرة أو نسبة دعم مالي منشورة لكل نشاط.', en: 'JAFZA publishes no direct cash grant or support rate per activity.' },
        unit: { ar: '—', en: '—' },
        sourceName: { ar: 'JAFZA — لماذا جافزا', en: 'JAFZA — Why JAFZA' },
        sourceUrl: JAFZA_WHY,
        publicationDate: 'صفحة غير مؤرخة',
        scopeType: 'zone',
        quote: '0% import or re-export duties / onsite customs',
      },
    ],
    gapReason: {
      ar: 'مفيش رقم منشور لدعم مالي لكل نشاط، فالبُعد «غير محسوب».',
      en: 'No published financial-support figure per activity, so the dimension is not computed.',
    },
  },

  /* ---------------- Logistics: country-level proxy ---------------- */
  {
    dimension: 'logistics',
    zone: 'sczone',
    scoreValue: 3.1,
    scoreUnit: { ar: 'من 5 (مؤشر أداء اللوجستيات)', en: 'out of 5 (LPI)' },
    basis: 'country_proxy',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'مؤشر أداء اللوجستيات 2023 (البنك الدولي): مصر 3.1 من 5، رتبة 57. الرقم ده لمستوى البلد كله، مش للمنطقة — مستخدم كتقريب.',
          en: 'World Bank LPI 2023: Egypt 3.1/5, rank 57. This is a country-level score, not an SCZone observation — used as a proxy.',
        },
        unit: { ar: 'من 5', en: 'out of 5' },
        sourceName: { ar: 'البنك الدولي — تقرير مؤشر أداء اللوجستيات 2023', en: 'World Bank — LPI 2023 report' },
        sourceUrl: LPI_2023_REPORT,
        pageOrSection: { ar: 'جدول النتائج', en: 'Results table' },
        publicationDate: '2023',
        scopeType: 'national_proxy',
        quote: 'Egypt, Arab Rep. 57 3.1',
      },
    ],
    assumptionNote: {
      ar: 'الدرجة بتفترض إن لوجستيات البلد بتوصف المنطقة. ده افتراض صريح، مش حكم قانوني.',
      en: 'The score assumes the country\'s logistics environment describes the zone. That is an explicit assumption, not a legal fact.',
    },
  },
  {
    dimension: 'logistics',
    zone: 'jafza',
    scoreValue: 4.0,
    scoreUnit: { ar: 'من 5 (مؤشر أداء اللوجستيات)', en: 'out of 5 (LPI)' },
    basis: 'country_proxy',
    checkedOn: CHECKED_ON,
    figures: [
      {
        value: {
          ar: 'مؤشر أداء اللوجستيات 2023 (البنك الدولي): الإمارات 4.0 من 5، رتبة 7. الرقم لمستوى البلد كله، مستخدم كتقريب.',
          en: 'World Bank LPI 2023: UAE 4.0/5, rank 7. A country-level score, used as a proxy.',
        },
        unit: { ar: 'من 5', en: 'out of 5' },
        sourceName: { ar: 'البنك الدولي — تقرير مؤشر أداء اللوجستيات 2023', en: 'World Bank — LPI 2023 report' },
        sourceUrl: LPI_2023_REPORT,
        pageOrSection: { ar: 'جدول النتائج', en: 'Results table' },
        publicationDate: '2023',
        scopeType: 'national_proxy',
        quote: 'United Arab Emirates 7 4.0',
      },
    ],
    assumptionNote: {
      ar: 'الدرجة بتفترض إن لوجستيات البلد بتوصف المنطقة. ده افتراض صريح، مش حكم قانوني.',
      en: 'The score assumes the country\'s logistics environment describes the zone. That is an explicit assumption, not a legal fact.',
    },
  },
];

export const factFor = (
  dimension: InvestorPriorityKey,
  zone: ZoneId
): ZoneFact | undefined => ZONE_FACTS.find((f) => f.dimension === dimension && f.zone === zone);

export interface DimensionFormula {
  dimension: InvestorPriorityKey;
  label: LocalizedText;
  formulaText: LocalizedText;
  /** value = this zone's published figure; max = the larger of the two zones' figures. */
  score: (value: number, ctx: { max: number }) => number;
}

const clamp10 = (value: number) => Math.min(10, Math.max(0, value));

export const DIMENSION_FORMULAS: DimensionFormula[] = [
  {
    dimension: 'tax',
    label: { ar: 'الضرائب', en: 'Tax' },
    formulaText: {
      ar: 'الدرجة = 10 − (نسبة الضريبة ÷ 2.25)، بحد أدنى 0 وأقصى 10. الـ2.25 = 22.5% ÷ 10، وأعلى نسبة في المقارنة هي 22.5% فبتاخد 0 و0% تاخد 10. نسبة جافزا 9% (السعر الأساسي لغير المؤهل).',
      en: 'Score = 10 − (tax rate ÷ 2.25), clamped 0–10. 2.25 = 22.5 ÷ 10; 22.5% is the highest rate in the comparison and scores 0, while 0% scores 10. JAFZA uses 9%, the standard rate without QFZP qualification.',
    },
    score: (rate) => clamp10(10 - rate / 2.25),
  },
  {
    dimension: 'customs',
    label: { ar: 'الجمارك', en: 'Customs' },
    formulaText: {
      ar: 'الدرجة = 10 − (نسبة الرسوم الجمركية على المدخلات ÷ 2.25)، بحد أدنى 0 وأقصى 10.',
      en: 'Score = 10 − (customs rate on imported inputs ÷ 2.25), clamped 0–10.',
    },
    score: (rate) => clamp10(10 - rate / 2.25),
  },
  {
    dimension: 'legislative_admin',
    label: { ar: 'التشريعات والإجراءات', en: 'Licensing & admin' },
    formulaText: {
      ar: 'الدرجة = 10 − (أطول مدة منشورة بالأيام ÷ أطول مدة في المقارنة) × 10. المدة الأقل تاخد درجة أعلى، وأطول مدة في المقارنة تاخد 0.',
      en: 'Score = 10 − (published upper-bound days ÷ the longer of the two zones) × 10. The faster zone scores higher and the slower one scores 0.',
    },
    score: (days, { max }) => clamp10(10 - (days / Math.max(1, max)) * 10),
  },
  {
    dimension: 'infrastructure',
    label: { ar: 'البنية التحتية', en: 'Infrastructure' },
    formulaText: {
      ar: 'الدرجة = (طاقة الحاويات المنشورة ÷ أعلى طاقة في المقارنة) × 10 — نفس الوحدة (مليون TEU سنويًا) للمنطقتين.',
      en: 'Score = (published container capacity ÷ the higher capacity in the comparison) × 10 — same unit (million TEU/year) for both zones.',
    },
    score: (teu, { max }) => clamp10((teu / Math.max(1, max)) * 10),
  },
  {
    dimension: 'market_access',
    label: { ar: 'النفاذ للأسواق', en: 'Market access' },
    formulaText: {
      ar: 'الدرجة = (عدد الاتفاقيات المدرجة رسميًا ÷ أعلى عدد في المقارنة) × 10. الرقمان وطنيان (مصر والإمارات) ومستخدمين كبديل عن رصد داخل المنطقة.',
      en: 'Score = (number of officially listed agreements ÷ the higher count in the comparison) × 10. Both figures are national (Egypt and the UAE), used as a proxy for the zone.',
    },
    score: (count, { max }) => clamp10((count / Math.max(1, max)) * 10),
  },
  {
    dimension: 'logistics',
    label: { ar: 'الخدمات اللوجستية', en: 'Logistics' },
    formulaText: {
      ar: 'الدرجة = مؤشر أداء اللوجستيات (من 5) × 2 — تحويل خطي من 0–5 لـ 0–10. الرقم لمستوى البلد، مستخدم كتقريب للمنطقة.',
      en: 'Score = LPI aggregate score (out of 5) × 2 — a linear rescale from 0–5 to 0–10. Country-level, used as a proxy for the zone.',
    },
    score: (lpi) => clamp10(lpi * 2),
  },
];
