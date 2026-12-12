import {
  ComparisonRow,
  CostFactorItem,
  DataGapItem,
  DemoProjectSummary,
  EligibleActivityProfile,
  IncentiveItem,
  IndicatorObservation,
  SourceRef,
  TargetMarketProfile,
  ZoneProfile,
} from '../types';

export const RESEARCH_SOURCES: Record<string, SourceRef> = {
  thesis_primary: {
    id: 'thesis_primary',
    name: {
      ar: 'التقارير الرسمية والمصادر التشريعية المقارنة',
      en: 'Official Reports & Comparative Regulatory Registry',
    },
    type: 'academic',
    yearOrDate: 'بيانات رسمية محدثة / Current',
    lastVerified: '2026-09-02',
    supports: {
      ar: 'مصفوفة البيانات التشريعية والاقتصادية المعتمدة للمنطقتين',
      en: 'Verified legislative and economic benchmark matrix across SCZone & JAFZA',
    },
  },
  sczone_law_83_2002: {
    id: 'sczone_law_83_2002',
    name: {
      ar: 'القانون رقم 83 لسنة 2002 والمعدل بالقانون 27 لسنة 2015 والقرار الجمهوري 330 لسنة 2015',
      en: 'Egypt Law No. 83/2002 (amended by Law 27/2015) & Presidential Decree 330/2015',
    },
    type: 'legislation',
    yearOrDate: '2002 / 2015',
    url: 'https://sczone.eg',
    lastVerified: '2025-09-01',
    supports: {
      ar: 'تأسيس المنطقة الاقتصادية لقناة السويس والحوافز الجمركية والضمانات التشريعية',
      en: 'SCZone establishment, customs exemptions, and statutory investor guarantees',
    },
  },
  egypt_investment_law_72_2017: {
    id: 'egypt_investment_law_72_2017',
    name: {
      ar: 'قانون الاستثمار رقم 72 لسنة 2017 ودليل حوافز الهيئة العامة للاستثمار (GAFI)',
      en: 'Egypt Investment Law No. 72/2017 & GAFI Incentives Guide (Sept 2025)',
    },
    type: 'official_authority',
    yearOrDate: '2017 / Sept 2025',
    url: 'https://www.gafi.gov.eg',
    lastVerified: '2025-09-01',
    supports: {
      ar: 'حافز القطاع (أ) خصم 50% من التكاليف الاستثمارية والرخصة الذهبية والحوافز المالية',
      en: 'Sector A 50% investment cost tax deduction, Golden License, and land/training refunds',
    },
  },
  mped_2025: {
    id: 'mped_2025',
    name: {
      ar: 'وزارة التخطيط والتنمية الاقتصادية المصرية (2025)',
      en: 'Ministry of Planning & Economic Development - Egypt (2025)',
    },
    type: 'official_authority',
    yearOrDate: '2025',
    lastVerified: '2025-12-01',
    supports: {
      ar: 'المساحة الحالية (455 كم²)، حركة التجارة (12%)، البنية التحتية والقطاعات الـ 21',
      en: 'Current area (455 sq km), maritime trade share (>12%), ports, industrial zones & sectors',
    },
  },
  cabinet_dec_2025: {
    id: 'cabinet_dec_2025',
    name: {
      ar: 'رئاسة مجلس الوزراء المصري / أموال الغد / الخبر (14 ديسمبر 2025)',
      en: 'Egyptian Cabinet Meeting / Amwal Al Ghad / Al-Khabar (14 Dec 2025)',
    },
    type: 'news_official',
    yearOrDate: '2025-12-14',
    lastVerified: '2025-12-14',
    supports: {
      ar: '457 شركة مؤسسة (296 منذ 2022/2023)، عقود مؤكدة 12.96 مليار دولار، 121.5 ألف فرصة عمل متوقعة',
      en: '457 established firms (296 since FY22/23), $12.96B confirmed contracts, ~121.5k expected jobs',
    },
  },
  dne_feb_2026: {
    id: 'dne_feb_2026',
    name: {
      ar: 'تصريح رئيس هيئة SCZone (ديلي نيوز إيجيبت، فبراير 2026)',
      en: 'SCZone Chairman Statement (Daily News Egypt, Feb 2026)',
    },
    type: 'news_official',
    yearOrDate: '2026-02',
    lastVerified: '2026-02-01',
    supports: {
      ar: 'الاستثمارات المجتذبة نحو 15 مليار دولار (70% أجنبي، 30% محلي) من 28 دولة',
      en: '~$15B attracted investments (70% foreign, 30% domestic) across 28 countries',
    },
  },
  cabinet_media_2026: {
    id: 'cabinet_media_2026',
    name: {
      ar: 'المركز الإعلامي لمجلس الوزراء / عرب فاينانس (2026)',
      en: 'Egyptian Cabinet Media Center / Arab Finance (2026)',
    },
    type: 'news_official',
    yearOrDate: '2026',
    lastVerified: '2026-02-01',
    supports: {
      ar: 'البيانات التراكمية للمناطق الصناعية الأربع في SCZone منذ بدء النشاط',
      en: 'Cumulative figures by SCZone industrial zone since inception',
    },
  },
  sczone_historical_series: {
    id: 'sczone_historical_series',
    name: {
      ar: 'أرشيف البيانات المعلنة لـ SCZone (المال 2014، إيجيبت توداي 2017/2022، أموال الغد 2017، عرض الهيئة 2020)',
      en: 'SCZone Published Announcements Archive (Al-Mal 2014, Egypt Today 2017/2022, SCZone 2020)',
    },
    type: 'news_official',
    yearOrDate: '2014–2025',
    lastVerified: '2025-11-01',
    supports: {
      ar: 'تطور الاستثمارات المعلنة والمعتمدة والمتعاقد عليها عبر الفترات الثلاث',
      en: 'Evolution of preliminary, approved, and contracted investment figures across the 3 periods',
    },
  },
  teda_ahram_2026: {
    id: 'teda_ahram_2026',
    name: {
      ar: 'تصريح المدير التنفيذي لتيدا مصر (الأهرام أونلاين، 2 سبتمبر 2026)',
      en: 'TEDA Egypt CEO Statement (Ahram Online, 2 Sept 2026)',
    },
    type: 'news_official',
    yearOrDate: '2026-09-02',
    lastVerified: '2026-09-02',
    supports: {
      ar: 'استثمارات تيدا التراكمية منذ 2008 (>4.7 مليار دولار، >200 شركة، >10 آلاف وظيفة)',
      en: 'TEDA cumulative developer-reported figures since 2008 (>$4.7B, >200 firms, >10k jobs)',
    },
  },
  jafza_official: {
    id: 'jafza_official',
    name: {
      ar: 'هيئة المنطقة الحرة لجبل علي (جافزا) وموانئ دبي العالمية (DP World)',
      en: 'Jebel Ali Free Zone Authority (JAFZA) & DP World Official Portal',
    },
    type: 'official_authority',
    yearOrDate: 'د.ت. / 2025',
    url: 'https://www.jafza.ae',
    lastVerified: '2025-12-01',
    supports: {
      ar: 'أكثر من 11,000 شركة من 150+ دولة، 130,000+ وظيفة، 23.9% من FDI دبي، الملكية 100%',
      en: '>11,000 firms from 150+ countries, >130,000 jobs, 23.9% of Dubai FDI, 100% ownership',
    },
  },
  uae_corp_tax_47_2022: {
    id: 'uae_corp_tax_47_2022',
    name: {
      ar: 'المرسوم بقانون اتحادي رقم 47 لسنة 2022 (الهيئة الاتحادية للضرائب) وقانون دبي 2/1986 المعدل بـ 19/2021',
      en: 'UAE Federal Decree-Law No. 47/2022 (FTA) & Dubai Law 2/1986 (amended by 19/2021)',
    },
    type: 'legislation',
    yearOrDate: '2021 / 2023',
    url: 'https://tax.gov.ae',
    lastVerified: '2025-12-01',
    supports: {
      ar: 'ضريبة شركات 0% على الدخل المؤهل و9% على غير المؤهل منذ يونيو 2023، والإطار التشريعي لجافزا',
      en: '0% corporate tax on Qualifying Income (9% non-qualifying) from June 2023 & JAFZA legal framework',
    },
  },
  unctad_oecd: {
    id: 'unctad_oecd',
    name: {
      ar: 'تقارير الأونكتاد للاستثمار العالمي (UNCTAD WIR 2019, 2024, 2025) ومنظمة OECD',
      en: 'UNCTAD World Investment Reports (2019, 2024, 2025) & OECD Guidelines',
    },
    type: 'international_org',
    yearOrDate: '2019–2025',
    lastVerified: '2025-06-01',
    supports: {
      ar: 'التعريفات المعيارية للاستثمار الأجنبي المباشر والمناطق الاقتصادية الخاصة ومعايير فعالية الحوافز',
      en: 'Standard FDI & SEZ definitions and incentive effectiveness criteria',
    },
  },
  cbe_official: {
    id: 'cbe_official',
    name: {
      ar: 'البنك المركزي المصري (CBE) والبنوك الوطنية المعتمدة (الأهلي المصري · بنك مصر)',
      en: 'Central Bank of Egypt (CBE) & Regulated Public Banks (NBE · Banque Misr)',
    },
    type: 'official_authority',
    yearOrDate: 'جاري / Current',
    url: 'https://www.cbe.org.eg',
    lastVerified: '2026-12-01',
    supports: {
      ar: 'أسعار العائد الرسمية للشهادات الادخارية وأذون الخزانة (بحد أدنى 25,000 ج.م لأذون الخزانة الأولية)',
      en: 'Official savings certificate yields & T-Bills (25,000 EGP multiples threshold for primary auctions)',
    },
  },
  fra_egx_official: {
    id: 'fra_egx_official',
    name: {
      ar: 'الهيئة العامة للرقابة المالية (FRA) والبورصة المصرية (EGX) — قانون سوق المال 95/1992',
      en: 'Financial Regulatory Authority (FRA) & Egyptian Exchange (EGX) — Law 95/1992',
    },
    type: 'legislation',
    yearOrDate: '1992 / جاري',
    url: 'https://fra.gov.eg',
    lastVerified: '2026-12-01',
    supports: {
      ar: 'صناديق الاستثمار النقدية والأسهم وصناديق الذهب المرخصة للأفراد بمبالغ تبدأ من أقل من 1,000 ج.م',
      en: 'FRA-licensed money-market, Sharia equity, and gold investment funds accessible from low retail tickets',
    },
  },
  msmeda_official: {
    id: 'msmeda_official',
    name: {
      ar: 'جهاز تنمية المشروعات المتوسطة والصغيرة ومتناهية الصغر (MSMEDA) — قانون 152/2020',
      en: 'MSMEDA Egypt — MSME Development Law No. 152/2020',
    },
    type: 'official_authority',
    yearOrDate: '2020 / جاري',
    url: 'https://www.msmeda.org.eg',
    lastVerified: '2026-12-01',
    supports: {
      ar: 'تراخيص الشباك الواحد والمعاملة الضريبية المبسطة وحزم التمويل للمشروعات متناهية الصغر والصغيرة',
      en: 'One-stop licensing, simplified tax regime, and regulated micro-enterprise financing facilities',
    },
  },
  stamp_weights_egypt: {
    id: 'stamp_weights_egypt',
    name: {
      ar: 'مصلحة دمغ المصوغات والموازين (وزارة التموين) وضوابط تداول السبائك',
      en: 'Egypt Stamp & Weights Authority (Hallmarking & Regulated Gold Bullion)',
    },
    type: 'official_authority',
    yearOrDate: 'جاري / Current',
    url: 'https://www.msit.gov.eg',
    lastVerified: '2026-12-01',
    supports: {
      ar: 'اعتماد عيارات الذهب الرسمية (999.9 / عيار 24 و21) للسبائك والعملات الذهبية دون عائد ثابت',
      en: 'Official bullion purity hallmarking; pure hedge asset with zero fixed yield',
    },
  },
  cbuae_sca_official: {
    id: 'cbuae_sca_official',
    name: {
      ar: 'مصرف الإمارات المركزي (CBUAE) وهيئة الأوراق المالية والسلع (SCA) والصكوك الوطنية',
      en: 'Central Bank of UAE (CBUAE), SCA & National Bonds Regulated Retail Vehicles',
    },
    type: 'official_authority',
    yearOrDate: 'جاري / Current',
    url: 'https://www.sca.gov.ae',
    lastVerified: '2026-12-01',
    supports: {
      ar: 'الأدوات الادخارية والاستثمارية المنظمة للأفراد بالدرهم الإماراتي',
      en: 'Regulated AED retail savings, sukuk, and listed fund vehicles',
    },
  },
};

export const ZONES_DATA: Record<'sczone' | 'jafza', ZoneProfile> = {
  sczone: {
    id: 'sczone',
    code: 'SCZone',
    name: {
      ar: 'المنطقة الاقتصادية لقناة السويس',
      en: 'Suez Canal Economic Zone (SCZone)',
    },
    country: { ar: 'جمهورية مصر العربية', en: 'Arab Republic of Egypt' },
    currency: 'EGP / USD',
    establishedYear: 2015,
    governingAuthority: {
      ar: 'الهيئة العامة للمنطقة الاقتصادية لقناة السويس',
      en: 'General Authority for the Suez Canal Economic Zone',
    },
    areaSqKm: '455',
    summary: {
      ar: 'منطقة اقتصادية ذات طبيعة خاصة أُنشئت في شكلها الحالي بالقرار الجمهوري رقم 330 لسنة 2015 استنادًا إلى القانون رقم 83 لسنة 2002 المعدل بالقانون رقم 27 لسنة 2015، وخلفت الهيئة العامة للمنطقة الاقتصادية بشمال غرب خليج السويس (2003). تمتد خطتها الاستراتيجية حتى عام 2030 عبر ثلاث مراحل: التجهيز (2015–2020)، التمكين (2020–2025)، والتوطين (2025–2030).',
      en: 'A Special Economic Zone established in its current form by Presidential Decree No. 330/2015 under Law No. 83/2002 (amended by Law 27/2015), succeeding the North-West Gulf of Suez Authority (2003). Its 2030 strategy spans three phases: Preparation (2015–2020), Empowerment (2020–2025), and Localization (2025–2030).',
    },
    geography: {
      ar: 'تقع على ضفاف الممر الملاحي لقناة السويس بمساحة حالية تبلغ نحو 455 كم² (مقابل 460.60 كم² في قرار الإنشاء). يمر عبر القناة أكثر من 12% من حركة التجارة البحرية العالمية ونحو 30 ألف سفينة سنويًا و20% من تجارة الحاويات الدولية، مع نفاذ تفضيلي إلى سوق يقارب ملياري مستهلك عبر اتفاقيات التجارة الحرة.',
      en: 'Located along the Suez Canal maritime corridor covering ~455 sq km currently (~460.60 sq km at founding decree). Over 12% of global seaborne trade, ~30,000 vessels/year, and ~20% of international container trade pass through the canal, offering preferential FTA access to ~2 billion consumers.',
    },
    infrastructure: {
      ports: [
        { ar: 'ميناء شرق بورسعيد', en: 'East Port Said Port' },
        { ar: 'ميناء غرب بورسعيد', en: 'West Port Said Port' },
        { ar: 'ميناء العريش', en: 'Al-Arish Port' },
        { ar: 'ميناء الأدبية', en: 'Adabiya Port' },
        { ar: 'ميناء السخنة (تشغل DP World الحوضين الأول والثاني)', en: 'Sokhna Port (DP World operates Basins 1 & 2)' },
        { ar: 'ميناء الطور', en: 'Al-Tur Port' },
      ],
      industrialAreas: [
        { ar: 'منطقة السخنة الصناعية (تضم منطقة تيدا مصر)', en: 'Ain Sokhna Industrial Zone (includes TEDA Egypt)' },
        { ar: 'منطقة غرب القنطرة الصناعية', en: 'West Qantara Industrial Zone' },
        { ar: 'منطقة شرق الإسماعيلية (وادي التكنولوجيا)', en: 'East Ismailia (Technology Valley)' },
        { ar: 'منطقة شرق بورسعيد الصناعية', en: 'East Port Said Industrial Zone' },
      ],
      airportsAndTransport: {
        ar: 'مطاران ضمن النطاق الجغرافي للمنطقة وشبكات طاقة متكاملة وربط بري وبحري بين البحرين الأحمر والمتوسط.',
        en: 'Two airports within the zone perimeter, integrated power grids, and multimodal Red Sea–Mediterranean links.',
      },
      logisticsIntegration: {
        ar: 'تكامل لوجستي عبر تشغيل موانئ دبي العالمية (DP World) للحوضين الأول والثاني في ميناء السخنة، إضافة إلى نظام جمركي خاص داخل المنطقة.',
        en: 'Operational logistics link via DP World managing Basins 1 & 2 at Sokhna Port, complemented by a special intra-zone customs administration.',
      },
    },
    sectors: [
      { ar: 'الطاقة الخضراء والهيدروجين والألواح الشمسية (17 قطاعًا صناعيًا)', en: 'Green Energy, Solar & Hydrogen (17 industrial sectors)' },
      { ar: 'البتروكيماويات والصناعات الثقيلة والمتوسطة', en: 'Petrochemicals & Heavy/Medium Manufacturing' },
      { ar: 'الصناعات الدوائية واللقاحات', en: 'Pharmaceuticals & Vaccines' },
      { ar: 'الخدمات اللوجستية ومراكز البيانات والتموين البحري (4 قطاعات خدمية)', en: 'Logistics, Data Centers & Maritime Bunkering (4 service sectors)' },
      { ar: 'النسيج وإطارات السيارات وصناعات السبك والألياف الزجاجية', en: 'Textiles, Automotive Tires, Foundries & Fiberglass' },
    ],
    strategicGoals: {
      ar: 'أهداف معلنة (ليست نتائج محققة بعد): جذب استثمارات في 21 قطاعًا وتوطين سلاسل القيمة وتوفير نحو 300 ألف فرصة عمل مباشرة بحلول 2030 (تصريح فبراير 2026).',
      en: 'Declared targets (not yet realized outcomes): Attracting investment across 21 sectors, localizing value chains, and targeting ~300,000 direct jobs by 2030 (Feb 2026 statement).',
    },
    headlineStats: [
      {
        label: { ar: 'الشركات المؤسسة', en: 'Established Companies' },
        value: { ar: '457 شركة', en: '457 Companies' },
        definitionNote: { ar: 'إجمالي الشركات المؤسسة (منها 296 منذ 2022/2023)', en: 'Total established (296 since FY 2022/2023)' },
        sourceId: 'cabinet_dec_2025',
        period: 'ديسمبر 2025 / Dec 2025',
      },
      {
        label: { ar: 'عقود الاستثمار المؤكدة', en: 'Confirmed Contracts' },
        value: { ar: '12.96 مليار دولار', en: '$12.96 Billion' },
        definitionNote: { ar: 'عقود موقعة لنحو 380 مشروعًا منذ 2022/2023 (ليست تدفقات نقدية فعلية)', en: 'Signed contracts for ~380 projects since FY22/23 (not actual FDI cash inflows)' },
        sourceId: 'cabinet_dec_2025',
        period: '2022/2023 – Dec 2025',
      },
      {
        label: { ar: 'الاستثمارات المجتذبة المعلنة', en: 'Announced Attracted Investments' },
        value: { ar: 'نحو 15 مليار دولار', en: '~$15 Billion' },
        definitionNote: { ar: '70% استثمار أجنبي و30% محلي من 28 دولة (تقديرات جزئية 2026)', en: '70% foreign / 30% domestic from 28 countries (partial 2026)' },
        sourceId: 'dne_feb_2026',
        period: 'فبراير 2026 / Feb 2026',
      },
      {
        label: { ar: 'فرص العمل المتوقعة (عقود 2025)', en: 'Expected Jobs (Dec 2025)' },
        value: { ar: 'نحو 121.5 ألف فرصة', en: '~121,500 Jobs' },
        definitionNote: { ar: 'تشمل مشروعات الموانئ والعقود الموقعة', en: 'Includes port projects and signed contracts' },
        sourceId: 'cabinet_dec_2025',
        period: 'ديسمبر 2025 / Dec 2025',
      },
    ],
    dataAvailabilityNote: {
      ar: 'ملاحظة منهجية: لم تنشر الهيئة بيانات تفصيلية لتدفقات الاستثمار الأجنبي المباشر الفعلية الداخلة، وتختلف تعريفات الأرقام المنشورة بين موافقات مبدئية وعقود مؤكدة واستثمارات مجتذبة، لذا تُعرض كل قيمة بتعريفها الدقيق دون خلط.',
      en: 'Methodological note: SCZone does not publish isolated actual FDI inflow series; reported figures vary across preliminary approvals, signed contracts, and "attracted" investments, so definitions are never merged.',
    },
    sourceIds: ['sczone_law_83_2002', 'egypt_investment_law_72_2017', 'mped_2025', 'cabinet_dec_2025', 'dne_feb_2026'],
  },
  jafza: {
    id: 'jafza',
    code: 'JAFZA',
    name: {
      ar: 'المنطقة الحرة بجبل علي (جافزا)',
      en: 'Jebel Ali Free Zone (JAFZA)',
    },
    country: { ar: 'الإمارات العربية المتحدة (دبي)', en: 'United Arab Emirates (Dubai)' },
    currency: 'AED / USD',
    establishedYear: 1985,
    governingAuthority: {
      ar: 'هيئة المنطقة الحرة لجبل علي — مجموعة موانئ دبي العالمية (DP World)',
      en: 'Jebel Ali Free Zone Authority — DP World Group',
    },
    areaSqKm: null,
    summary: {
      ar: 'تأسست عام 1985 في دبي وتعد من أقدم وأنجح تجارب المناطق الحرة عالميًا، وتخضع لإطار تشريعي خاص بموجب قانون دبي رقم (2) لسنة 1986 والمعدل بالقانون رقم (19) لسنة 2021. تتبع مجموعة موانئ دبي العالمية وتُعد أكبر منطقة جمركية مغلقة في الشرق الأوسط.',
      en: 'Established in 1985 in Dubai under a dedicated legal regime (Dubai Law No. 2/1986 as amended by Law No. 19/2021). Operated under DP World, JAFZA is the largest closed customs zone in the Middle East and a mature global trade and logistics hub.',
    },
    geography: {
      ar: 'تقع في إمارة دبي داخل نطاق ميناء جبل علي وبالقرب من مطار آل مكتوم الدولي للشحن، مما يشكل ممرًا متكاملًا للشحن البحري-الجوي (Sea-Air Corridor) يربط أسواق الشرق الأوسط وأفريقيا وآسيا وأوروبا.',
      en: 'Situated inside Jebel Ali Port in Dubai adjacent to Al Maktoum Cargo Airport, creating a multimodal sea-air logistics hub connecting Middle East, African, Asian, and European markets.',
    },
    infrastructure: {
      ports: [
        { ar: 'ميناء جبل علي (أكبر ميناء حاويات في الشرق الأوسط ضمن منظومة DP World)', en: 'Jebel Ali Port (integrated within DP World ecosystem)' },
      ],
      industrialAreas: [
        { ar: 'أكبر منطقة جمركية مغلقة في الشرق الأوسط (مناطق تخزين، تصنيع خفيف وثقيل، ومقار إقليمية)', en: 'Largest closed customs zone in the Middle East (warehousing, manufacturing & regional HQs)' },
      ],
      airportsAndTransport: {
        ar: 'ارتباط مباشر بمطار آل مكتوم الدولي للشحن وشبكة الطرق اللوجستية في دبي.',
        en: 'Direct adjacency to Al Maktoum Cargo Airport and Dubai highway logistics corridors.',
      },
      logisticsIntegration: {
        ar: 'منظومة لوجستية متقدمة وخدمات جمركية داخلية ميسرة (Onsite Customs) تختصر زمن الإفراج الجمركي وتخفض التكلفة الإجرائية.',
        en: 'Advanced DP World logistics ecosystem with Onsite Customs reducing clearance time and procedural friction.',
      },
    },
    sectors: [
      { ar: 'التجارة وإعادة التصدير والتوزيع الإقليمي', en: 'Trade, Re-Export & Regional Distribution' },
      { ar: 'الخدمات اللوجستية وسلاسل الإمداد', en: 'Logistics & Supply Chain Services' },
      { ar: 'التصنيع التصديري والتعبئة والتجميع', en: 'Export Manufacturing, Assembly & Packaging' },
      { ar: 'تواجد أكثر من 100 شركة من قائمة فورتشن جلوبال 500', en: 'Operations of >100 Fortune Global 500 corporations' },
    ],
    strategicGoals: {
      ar: 'الحفاظ على الريادة العالمية كمركز تجاري ولوجستي مع التوافق مع متطلبات الضريبة العالمية والمحلية (قانون ضريبة الشركات الإماراتي 47/2022) وتعزيز الصناعات عالية القيمة المضافة.',
      en: 'Sustaining global trade-hub leadership while aligning with UAE Corporate Tax Law (47/2022) and directing incentives toward high-value-added industries.',
    },
    headlineStats: [
      {
        label: { ar: 'الشركات المستقطبة', en: 'Active Companies' },
        value: { ar: 'أكثر من 11,000 شركة', en: '11,000+ Companies' },
        definitionNote: { ar: 'من أكثر من 150 دولة (بينها 100+ شركة Fortune Global 500)', en: 'From 150+ countries (including 100+ Fortune Global 500)' },
        sourceId: 'jafza_official',
        period: 'أحدث بيان رسمي منشور / Latest Official',
      },
      {
        label: { ar: 'فرص العمل', en: 'Employment' },
        value: { ar: 'أكثر من 130,000 فرصة', en: '130,000+ Jobs' },
        definitionNote: { ar: 'فرص العمل الموفرة داخل المنطقة الحرة', en: 'Direct jobs supported across JAFZA' },
        sourceId: 'jafza_official',
        period: 'أحدث بيان رسمي منشور / Latest Official',
      },
      {
        label: { ar: 'الحصة من FDI إمارة دبي', en: 'Share of Dubai FDI Inflows' },
        value: { ar: 'نحو 23.9%', en: '~23.9%' },
        definitionNote: { ar: 'نسبة مساهمة جافزا في تدفقات الاستثمار الأجنبي المباشر لدبي', en: 'JAFZA share of total Dubai FDI inflows' },
        sourceId: 'jafza_official',
        period: 'أحدث بيان رسمي منشور / Latest Official',
      },
      {
        label: { ar: 'السلاسل الزمنية السنوية', en: 'Annual Time Series' },
        value: { ar: 'لا تتوفر بيانات منشورة حاليًا', en: 'No published data currently available' },
        definitionNote: { ar: 'لا تتوفر سلاسل سنوية تفصيلية منشورة ومفصولة عن البيانات المجمعة لدبي حتى تاريخه', en: 'Detailed standalone annual series are not publicly disclosed separately from Dubai aggregates' },
        sourceId: 'jafza_official',
        period: 'غير منشورة منفردة / Unpublished',
      },
    ],
    dataAvailabilityNote: {
      ar: 'تنبيه الشفافية: تلتزم المنصة بعرض المؤشرات الرسمية المعلنة من جافزا (عدد الشركات، الوظائف، الحصة من تدفقات دبي) مع الإشارة بوضوح إلى عدم توفر سلسلة زمنية سنوية مفصولة حاليًا دون أي تقدير أو افتراض.',
      en: 'Transparency notice: Headline JAFZA metrics (company count, jobs, and share of Dubai FDI) are presented directly from official disclosures; standalone annual time series remain marked unavailable rather than estimated.',
    },
    sourceIds: ['jafza_official', 'uae_corp_tax_47_2022'],
  },
};

export const INCENTIVES_DATA: IncentiveItem[] = [
  {
    id: 'scz-tax-72-2017',
    zoneId: 'sczone',
    category: 'tax',
    name: {
      ar: 'خصم 50% من التكاليف الاستثمارية من صافي الربح الخاضع للضريبة (القطاع أ)',
      en: '50% Investment Cost Tax Deduction from Taxable Net Profit (Sector A)',
    },
    description: {
      ar: 'تصنيف SCZone ضمن القطاع (أ) الأكثر احتياجًا للتنمية يمنح المشروعات الجديدة خصمًا بنسبة 50% من التكلفة الاستثمارية من صافي الأرباح الخاضعة للضريبة.',
      en: 'SCZone classification under Sector A grants new projects a 50% investment cost deduction against taxable net profits.',
    },
    eligibility: {
      ar: 'المشروعات الجديدة الخاضعة لقانون الاستثمار رقم 72 لسنة 2017 داخل نطاق المنطقة.',
      en: 'New projects governed by Investment Law No. 72/2017 located within Sector A (SCZone).',
    },
    beneficiaries: {
      ar: 'الشركات الصناعية واللوجستية والخدمية المستوفية لضوابط القانون.',
      en: 'Eligible industrial, logistics, and service enterprises.',
    },
    restrictions: {
      ar: 'بحد أقصى 80% من رأس المال المدفوع، ولمدة لا تتجاوز 7 سنوات من تاريخ بدء النشاط الفعلي.',
      en: 'Capped at 80% of paid-up capital and valid for a maximum of 7 years from start of operations.',
    },
    effectiveStart: '2017',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'قانون الاستثمار رقم 72 لسنة 2017 — دليل حوافز GAFI (سبتمبر 2025)',
      en: 'Investment Law No. 72/2017 — GAFI Incentives Guide (Sept 2025)',
    },
    status: 'needs_verification',
    sourceId: 'egypt_investment_law_72_2017',
    lastVerified: '2025-09-01',
  },
  {
    id: 'scz-tax-37-38-historical',
    zoneId: 'sczone',
    category: 'tax',
    name: {
      ar: 'السعر الضريبي الموحد 10% على أرباح الشركات و5% على الأجور (نص تاريخي)',
      en: '10% Unified Corporate Income Tax & 5% Payroll Tax (Historical)',
    },
    description: {
      ar: 'نصت المادتان (37) و(38) من قانون 83/2002 على ضريبة دخل موحدة 10% وضريبة أجور 5%، إلا أن القرار بقانون 27/2015 أضاف المادة (38 مكررًا) التي أوقفت سريانهما على الشركات الجديدة أو المجددة بعد 23 يونيو 2015.',
      en: 'Articles 37 & 38 of Law 83/2002 originally set 10% corporate and 5% payroll tax rates, but Decree-Law 27/2015 (Art. 38 bis) suspended them for entities established or renewed after 23 June 2015.',
    },
    eligibility: {
      ar: 'لا يسري على الشركات المؤسسة أو المجددة بعد 23 يونيو 2015.',
      en: 'Inapplicable to entities incorporated or renewed after 23 June 2015.',
    },
    beneficiaries: {
      ar: 'كان مخصصًا لشركات المناطق الاقتصادية ذات الطبيعة الخاصة قبل تعديل 2015.',
      en: 'Previously applied to pre-June 2015 special economic zone entities.',
    },
    restrictions: {
      ar: 'تخضع الشركات الجديدة للضريبة العامة وفق المادة (20) مع الاستفادة من حوافز قانون الاستثمار 72/2017.',
      en: 'New companies fall under general tax law per Art. 20 alongside Law 72/2017 incentives.',
    },
    effectiveStart: '2002',
    effectiveEnd: '2015-06-23',
    legalBasis: {
      ar: 'المادتان (37) و(38) والمادة (38 مكررًا) المضافة بالقانون 27 لسنة 2015',
      en: 'Law 83/2002 Art. 37–38 & Art. 38 bis added by Decree-Law 27/2015',
    },
    status: 'historical',
    sourceId: 'sczone_law_83_2002',
    lastVerified: '2025-09-01',
  },
  {
    id: 'scz-tax-39-40-41',
    zoneId: 'sczone',
    category: 'tax',
    name: {
      ar: 'إعفاء ضرائب الدمغة وتنمية الموارد وعوائد السندات والقروض وأرباح الاندماج',
      en: 'Exemption from Stamp Duty, Resource Fees, Debt Interest & M&A Gains',
    },
    description: {
      ar: 'لا تسري على المنطقة ضرائب الدمغة ورسوم تنمية موارد الدولة (المادة 41)، كما تُعفى عوائد السندات والقروض والتسهيلات الائتمانية (المادة 39) وأرباح الاندماج والتقسيم وتغيير الشكل القانوني (المادة 40)، إضافة إلى تطبيق نسبة 0% ضريبة قيمة مضافة على الصادرات.',
      en: 'Exempts intra-zone operations from stamp duty and development fees (Art. 41), bond/loan interest (Art. 39), corporate restructuring/M&A gains (Art. 40), plus 0% VAT on exported goods/services.',
    },
    eligibility: {
      ar: 'الشركات والمنشآت والفروع المرخص لها بالعمل داخل المنطقة فقط.',
      en: 'Licensed companies, establishments, and branches operating inside SCZone.',
    },
    beneficiaries: {
      ar: 'الشركات العاملة داخل المنطقة والهيئة وشركة التنمية الرئيسية.',
      en: 'Zone-licensed enterprises, the Authority, and main development companies.',
    },
    restrictions: {
      ar: 'يقتصر الإعفاء على النشاط المقام داخل حدود المنطقة الاقتصادية؛ يتطلب التحقق من التوافق مع قوانين الضرائب اللاحقة.',
      en: 'Restricted to intra-zone activities; requires confirmation against subsequent tax updates.',
    },
    effectiveStart: '2002',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'المواد (39) و(40) و(41) من القانون 83 لسنة 2002 (لم يمسها تعديل 2015)',
      en: 'Law 83/2002 Articles 39, 40, and 41 (unaffected by 2015 amendment)',
    },
    status: 'needs_verification',
    sourceId: 'sczone_law_83_2002',
    lastVerified: '2025-09-01',
  },
  {
    id: 'scz-customs-42',
    zoneId: 'sczone',
    category: 'customs',
    name: {
      ar: 'إعفاء جمركي وضريبي 0% على المعدات والمواد الخام ومستلزمات الإنتاج',
      en: '0% Customs & Tax Exemption on Machinery, Raw Materials & Production Inputs',
    },
    description: {
      ar: 'إعفاء المعدات والآلات والأجهزة والمواد الخام والمهمات وقطع الغيار والمركبات المخصصة للنشاط الإنتاجي من الضرائب الجمركية وكافة الضرائب والرسوم عند الاستيراد للمنطقة، مع إدارة جمركية خاصة (المادة 21 و22) ونفاذ عبر اتفاقيات التجارة الحرة.',
      en: '0% customs duties and import taxes on equipment, machinery, raw materials, spare parts, and operational vehicles, backed by a dedicated intra-zone customs regime (Art. 21–22) and Egypt FTA access.',
    },
    eligibility: {
      ar: 'الواردات اللازمة لمزاولة النشاط المرخص به داخل المنطقة الاقتصادية.',
      en: 'Imports strictly required for authorized operations inside SCZone.',
    },
    beneficiaries: {
      ar: 'كافة الشركات والمنشآت الإنتاجية والخدمية واللوجستية العاملة داخل SCZone.',
      en: 'Industrial, service, and logistics enterprises licensed inside SCZone.',
    },
    restrictions: {
      ar: 'عند الإفراج عن المنتجات للسوق المحلي المصري، تُستحق الضرائب والجمارك على المكونات الأجنبية المستوردة وحدها وفق قواعد ونسب مجلس الإدارة (المادتان 23 و42).',
      en: 'If released into Egypt domestic market, customs/taxes apply solely to imported foreign components per Board rules (Art. 23 & 42).',
    },
    effectiveStart: '2002',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'المواد (21) و(22) و(23) و(42) من القانون 83 لسنة 2002',
      en: 'Law 83/2002 Articles 21, 22, 23, and 42',
    },
    status: 'needs_verification',
    sourceId: 'sczone_law_83_2002',
    lastVerified: '2025-09-01',
  },
  {
    id: 'scz-legislative-guarantees',
    zoneId: 'sczone',
    category: 'legislative',
    name: {
      ar: 'ضمانات ضد التأميم، تملك أجنبي 100% وحق انتفاع 50 عامًا',
      en: 'Anti-Nationalization Guarantees, 100% Foreign Equity & 50-Year Land Usufruct',
    },
    description: {
      ar: 'حظر التأميم أو فرض الحراسة أو الاستيلاء والمصادرة بغير حكم قضائي، إتاحة التملك الأجنبي بنسبة 100% (باستثناء الأنشطة المقصورة قانونًا على المصريين)، ومنح حق الانتفاع بالأراضي حتى 50 عامًا قابلة للتجديد دون إلغاء تراخيص العقارات إلا عند مخالفة شروط الترخيص.',
      en: 'Statutory protections against nationalization, sequestration, or seizure without court order, 100% foreign equity (excluding reserved activities), and renewable land usufruct up to 50 years with strict property-license protections.',
    },
    eligibility: {
      ar: 'الشركات والمنشآت المؤسسة والمرخص لها بالعمل داخل حدود SCZone.',
      en: 'Companies and enterprises incorporated and licensed inside SCZone.',
    },
    beneficiaries: {
      ar: 'المستثمرون الأجانب والمحليون في الشركات المساهمة وذات المسؤولية المحدودة.',
      en: 'Foreign and domestic investors across LLC and JSC structures.',
    },
    restrictions: {
      ar: 'تُستثنى الأنشطة المقصورة قانونًا على المصريين؛ ولا تُلغى تراخيص العقارات إلا بمخالفة شروط الترخيص.',
      en: 'Excludes activities legally reserved for Egyptian nationals; land licenses revocable only upon breach.',
    },
    effectiveStart: '2002 / 2015',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'المواد (14، 19، 27، 43–48) من القانون 83 لسنة 2002 المعدل بالقانون 27/2015',
      en: 'Law 83/2002 (Articles 14, 19, 27, 43–48) as amended by Law 27/2015',
    },
    status: 'needs_verification',
    sourceId: 'sczone_law_83_2002',
    lastVerified: '2025-09-01',
  },
  {
    id: 'scz-admin-onestop-golden',
    zoneId: 'sczone',
    category: 'administrative',
    name: {
      ar: 'الشباك الواحد داخل الهيئة، الرخصة الذهبية، الإعفاء من سجل المستوردين ومركز التسوية',
      en: 'One-Stop Shop Licensing, Golden License, Registry Exemption & 60-Day Conciliation',
    },
    description: {
      ar: 'تبسيط إجراءات التأسيس والترخيص عبر الشباك الواحد داخل الهيئة (قرار موحد من مكان واحد)، والاستيراد والتصدير مباشرة دون القيد بسجل المستوردين أو المصدرين، وإتاحة الرخصة الذهبية للمشروعات الاستراتيجية والقومية بموافقة مجلس الوزراء، مع مركز تسوية منازعات يفصل في التظلمات خلال 60 يومًا.',
      en: 'Streamlined intra-authority One-Stop Shop licensing, direct import/export rights without importers/exporters registry hurdles, Golden License single-approval for strategic projects, and a 60-day Dispute Conciliation Center.',
    },
    eligibility: {
      ar: 'كافة مشروعات SCZone للشباك الواحد والإعفاء من السجل؛ والرخصة الذهبية للمشروعات الاستراتيجية أو كثيفة العمالة/الاستثمار.',
      en: 'All SCZone projects for One-Stop Shop & registry waivers; Golden License for strategic/large industrial investments upon Cabinet approval.',
    },
    beneficiaries: {
      ar: 'الشركات الصناعية واللوجستية والاستراتيجية المؤسسة داخل SCZone.',
      en: 'Industrial, logistics, and strategic enterprises established in SCZone.',
    },
    restrictions: {
      ar: 'تتطلب الرخصة الذهبية استيفاء معايير الأهمية الاستراتيجية وموافقة مجلس الوزراء المصري.',
      en: 'Golden License requires meeting national strategic criteria and Egyptian Cabinet approval.',
    },
    effectiveStart: '2002 / 2017',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'المادتان (14) و(53) من قانون 83/2002 والمادة (20) من قانون الاستثمار 72/2017',
      en: 'Law 83/2002 (Art. 14, 53) & Investment Law 72/2017 (Art. 20 Golden License)',
    },
    status: 'needs_verification',
    sourceId: 'sczone_law_83_2002',
    lastVerified: '2025-09-01',
  },
  {
    id: 'scz-financial-38bis-a',
    zoneId: 'sczone',
    category: 'financial',
    name: {
      ar: 'تيسيرات مالية جوازية (الطاقة، المرافق، التأمينات، التدريب، وحق الانتفاع)',
      en: 'Discretionary Financial Incentives (Energy, Utilities, Social Insurance, Training & Land)',
    },
    description: {
      ar: 'يجوز لمجلس الوزراء بناءً على عرض مجلس إدارة الهيئة منح أسعار طاقة مخفضة، رد قيمة توصيل المرافق، تحمل حصة التأمينات لمدة محددة، وتخصيص الأراضي بمقابل رمزي أو مؤجل. كما يجوز للهيئة تحمل جزء من تكلفة التدريب الفني للعمالة المصرية، إلى جانب رد 50% من قيمة الأرض الصناعية وفق قانون 72/2017 إذا بدأ الإنتاج خلال عامين.',
      en: 'Cabinet may grant discounted energy, utility connection refunds, temporary social insurance coverage, and nominal/deferred land fees; SCZone may co-fund technical training, alongside Law 72/2017 50% industrial land refund if production begins within 2 years.',
    },
    eligibility: {
      ar: 'المشروعات كثيفة العمالة، أو تعميق المكون المحلي، أو اللوجستيات، أو الطاقة المتجددة، أو النقل والزراعة بعد بدء الإنتاج الفعلي.',
      en: 'Labor-intensive, local-content, logistics, renewable energy, transport, or agro projects after starting production.',
    },
    beneficiaries: {
      ar: 'المشروعات المتوافقة مع استراتيجية تنمية المنطقة بعد صدور قرار المنح.',
      en: 'Projects aligned with SCZone development strategy upon formal approval.',
    },
    restrictions: {
      ar: 'حوافز جوازية لا تُمنح تلقائيًا لكل مشروع، ولا تتوافر في المصادر المتاحة قرارات منح فعلية لتقدير حجم ما مُنح منها.',
      en: 'Discretionary (not automatic); no public registry of granted amounts is available in cited sources.',
    },
    effectiveStart: '2015-06-23',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'المادة (38 مكررًا أ) المضافة بالقانون 27/2015 وقانون 72/2017',
      en: 'Art. 38 bis (A) added by Law 27/2015 & Investment Law 72/2017',
    },
    status: 'needs_verification',
    sourceId: 'egypt_investment_law_72_2017',
    lastVerified: '2025-09-01',
  },
  {
    id: 'jafza-tax-50yr-historical',
    zoneId: 'jafza',
    category: 'tax',
    name: {
      ar: 'الإعفاء التاريخي من ضريبة الشركات لمدة 50 عامًا قابلة للتجديد',
      en: 'Historical 50-Year Renewable Corporate Tax Exemption',
    },
    description: {
      ar: 'قدمت جافزا تاريخيًا إعفاءً شاملًا من ضريبة الشركات لمدة 50 عامًا قابلة للتجديد قبل سريان قانون ضريبة الشركات الاتحادي رقم 47 لسنة 2022.',
      en: 'JAFZA historically offered a blanket 50-year renewable corporate tax holiday prior to UAE Federal Corporate Tax Decree-Law No. 47 of 2022.',
    },
    eligibility: {
      ar: 'الشركات المرخصة في جافزا قبل بدء تطبيق الضريبة الاتحادية في يونيو 2023.',
      en: 'JAFZA-licensed companies prior to the June 2023 federal corporate tax rollout.',
    },
    beneficiaries: {
      ar: 'الشركات العاملة داخل المنطقة الحرة بجبل علي.',
      en: 'Companies operating inside Jebel Ali Free Zone.',
    },
    restrictions: {
      ar: 'تم تكييف النظام منذ 1 يونيو 2023 ليخضع لشرط الدخل المؤهل بموجب المرسوم بقانون اتحادي 47/2022.',
      en: 'Superseded as of 1 June 2023 by the Qualifying Income regime under Federal Decree-Law 47/2022.',
    },
    effectiveStart: '1985',
    effectiveEnd: '2023-05-31',
    legalBasis: {
      ar: 'نظام منطقة جبل علي الحرة التاريخي (جافزا، د.ت.)',
      en: 'Historical JAFZA Tax Regime (JAFZA, n.d.)',
    },
    status: 'historical',
    sourceId: 'jafza_official',
    lastVerified: '2025-12-01',
  },
  {
    id: 'jafza-tax-corp-0-9',
    zoneId: 'jafza',
    category: 'tax',
    name: {
      ar: 'ضريبة شركات 0% على الدخل المؤهل (9% على غير المؤهل) و0% دخل شخصي',
      en: '0% Corporate Tax on Qualifying Income (9% Non-Qualifying) & 0% Personal Tax',
    },
    description: {
      ar: 'منذ السنوات المالية التي تبدأ في أو بعد 1 يونيو 2023، تخضع الشركة المؤهلة في المنطقة الحرة لضريبة شركات 0% على الدخل المؤهل فقط، و9% على الدخل غير المؤهل، مع عدم فرض ضريبة على الدخل الشخصي في الإمارات.',
      en: 'For fiscal years starting on/after 1 June 2023, a Qualifying Free Zone Person pays 0% corporate tax on Qualifying Income and 9% on non-qualifying income, with 0% personal income tax.',
    },
    eligibility: {
      ar: 'الشخص المؤهل في المنطقة الحرة المستوفي لشروط الجوهر الاقتصادي ومعايير الدخل المؤهل.',
      en: 'Qualifying Free Zone Persons meeting economic substance and qualifying activity rules.',
    },
    beneficiaries: {
      ar: 'الشركات المؤهلة العاملة في جافزا.',
      en: 'Qualifying JAFZA corporate entities.',
    },
    restrictions: {
      ar: 'يخضع الدخل غير المؤهل لنسبة 9% وفق ضوابط الهيئة الاتحادية للضرائب.',
      en: 'Non-qualifying income is taxed at 9% under FTA regulations.',
    },
    effectiveStart: '2023-06-01',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'المرسوم بقانون اتحادي رقم 47 لسنة 2022 (الهيئة الاتحادية للضرائب)',
      en: 'UAE Federal Decree-Law No. 47/2022 (Federal Tax Authority)',
    },
    status: 'needs_verification',
    sourceId: 'uae_corp_tax_47_2022',
    lastVerified: '2025-12-01',
  },
  {
    id: 'jafza-customs-onsite',
    zoneId: 'jafza',
    category: 'customs',
    name: {
      ar: 'معاملة جمركية خاصة وخدمات جمركية داخلية ميسرة (Onsite Customs)',
      en: 'Special Free Zone Customs Regime & Onsite Customs Clearance',
    },
    description: {
      ar: 'تُعد جافزا أكبر منطقة جمركية مغلقة في الشرق الأوسط وتوفر معاملة جمركية خاصة للواردات وإعادة التصدير مع خدمات جمركية داخلية (Onsite Customs) تختصر زمن الإفراج وتخفض التكلفة الإجرائية.',
      en: 'As the largest closed customs zone in the Middle East, JAFZA provides special customs treatment and Onsite Customs services reducing clearance time and administrative cost.',
    },
    eligibility: {
      ar: 'الشركات المرخصة العاملة داخل النطاق الجمركي المغلق في جبل علي.',
      en: 'Licensed companies operating inside JAFZA closed customs perimeter.',
    },
    beneficiaries: {
      ar: 'شركات التجارة وإعادة التصدير والتصنيع والخدمات اللوجستية.',
      en: 'Trading, re-export, manufacturing, and logistics enterprises.',
    },
    restrictions: {
      ar: 'تخضع البضائع المفرج عنها إلى السوق المحلي الإماراتي للإجراءات والرسوم الجمركية المعمول بها.',
      en: 'Goods entering UAE mainland customs territory remain subject to applicable customs duties.',
    },
    effectiveStart: '1985',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'نظام جافزا الجمركي — موانئ دبي العالمية (جافزا، د.ت.)',
      en: 'JAFZA Customs Framework — DP World (JAFZA, n.d.)',
    },
    status: 'needs_verification',
    sourceId: 'jafza_official',
    lastVerified: '2025-12-01',
  },
  {
    id: 'jafza-legislative-100',
    zoneId: 'jafza',
    category: 'legislative',
    name: {
      ar: 'ملكية أجنبية 100% وحرية تحويل رؤوس الأموال والأرباح بإطار تشريعي خاص',
      en: '100% Foreign Ownership, Unrestricted Profit Repatriation & Special Legal Regime',
    },
    description: {
      ar: 'تسمح جافزا بالملكية الأجنبية الكاملة بنسبة 100% وحرية كاملة في تحويل رؤوس الأموال والأرباح دون قيود، ضمن إطار تشريعي خاص يحكم الأنشطة داخل المنطقة.',
      en: 'Grants 100% foreign ownership and unrestricted repatriation of capital and profits under a dedicated statutory governance regime.',
    },
    eligibility: {
      ar: 'جميع الشركات المؤسسة والمرخصة في المنطقة الحرة بجبل علي.',
      en: 'All enterprises incorporated and licensed in JAFZA.',
    },
    beneficiaries: {
      ar: 'الشركات متعددة الجنسيات والمستثمرون الأجانب (من أكثر من 150 دولة).',
      en: 'Multinational corporations and foreign investors from 150+ countries.',
    },
    restrictions: {
      ar: 'الالتزام باللوائح التنظيمية والتراخيص الخاصة بهيئة جافزا.',
      en: 'Subject to JAFZA licensing and regulatory compliance.',
    },
    effectiveStart: '1986 / 2021',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'قانون دبي رقم (2) لسنة 1986 المعدل بالقانون رقم (19) لسنة 2021',
      en: 'Dubai Law No. (2) of 1986 as amended by Law No. (19) of 2021',
    },
    status: 'needs_verification',
    sourceId: 'uae_corp_tax_47_2022',
    lastVerified: '2025-12-01',
  },
  {
    id: 'jafza-admin-digital-onsite',
    zoneId: 'jafza',
    category: 'administrative',
    name: {
      ar: 'نافذة التأسيس والترخيص الموحدة بجافزا وخدمات التخليص الإداري السريع',
      en: 'Unified JAFZA Licensing Portal, Rapid Setup & Integrated Administrative Facilitation',
    },
    description: {
      ar: 'إجراءات تأسيس وتجديد تراخيص رقمية ومبسطة تحت مظلة هيئة جافزا دون اشتراط كفيل محلي، مع تكامل إداري ومينائي مباشر يربط التراخيص والجمارك الداخلية والعمليات اللوجستية في بوابة موحدة.',
      en: 'Digitized, streamlined company formation and licensing directly under JAFZA without requiring a local sponsor, integrating company admin, customs clearance, and port operations under one roof.',
    },
    eligibility: {
      ar: 'الشركات الصناعية والتجارية واللوجستية والمقار الإقليمية المرخصة في جافزا.',
      en: 'Industrial, trading, logistics, and regional HQ entities registering in JAFZA.',
    },
    beneficiaries: {
      ar: 'المستثمرون الدوليون والشركات متعددة الجنسيات (11,000+ شركة من 150+ دولة).',
      en: 'International investors and multinational firms (11,000+ companies from 150+ countries).',
    },
    restrictions: {
      ar: 'الأنشطة التشغيلية محصورة داخل نطاق جافزا ما لم يتم فتح فرع أو التوزيع عبر موزع معتمد في البر الرئيسي.',
      en: 'Mainland UAE commercial distribution outside JAFZA requires onshore licensing or an authorized mainland distributor.',
    },
    effectiveStart: '1985 / 2021',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'اللوائح التنظيمية لهيئة جافزا وقانون دبي 2/1986 المعدل بالقانون 19/2021',
      en: 'JAFZA Implementing Regulations & Dubai Law 2/1986 (amended by 19/2021)',
    },
    status: 'needs_verification',
    sourceId: 'jafza_official',
    lastVerified: '2025-12-01',
  },
  {
    id: 'jafza-financial-ecosystem',
    zoneId: 'jafza',
    category: 'financial',
    name: {
      ar: 'خفض التكاليف التشغيلية عبر البنية اللوجستية المتكاملة لميناء جبل علي وDP World',
      en: 'Operational Cost Efficiency via Integrated Jebel Ali Port & DP World Ecosystem',
    },
    description: {
      ar: 'عوضًا عن المنح النقدية المباشرة، ترتكز ميزة جافزا المالية والتشغيلية على بيئة أعمال متكاملة وخدمات لوجستية متقدمة تخفض زمن وتكلفة سلسلة الإمداد، ولا تتوفر بيانات منشورة عن منح نقدية مباشرة.',
      en: 'Rather than direct statutory cash grants, JAFZA focuses on operational cost reduction through integrated Jebel Ali Port & DP World logistics infrastructure; no direct cash grants are published.',
    },
    eligibility: {
      ar: 'كافة المنشآت المستأجرة والمشغلة داخل منظومة جافزا وميناء جبل علي.',
      en: 'All tenants and operators inside JAFZA and Jebel Ali Port ecosystem.',
    },
    beneficiaries: {
      ar: 'الشركات اللوجستية والصناعية والتجارية.',
      en: 'Logistics, industrial, and commercial enterprises.',
    },
    restrictions: {
      ar: 'لا تتوفر بيانات منشورة عن دعم نقدي حكومي مباشر أو منح أراضٍ مجانية.',
      en: 'No public schedule of direct cash subsidies or free-land grants is published.',
    },
    effectiveStart: '1985',
    effectiveEnd: 'Ongoing',
    legalBasis: {
      ar: 'منظومة حوافز وخدمات جافزا وموانئ دبي العالمية',
      en: 'JAFZA & DP World Integrated Ecosystem Rules',
    },
    status: 'needs_verification',
    sourceId: 'jafza_official',
    lastVerified: '2025-12-01',
  },
];

export const INDICATOR_OBSERVATIONS: IndicatorObservation[] = [
  {
    id: 'scz-2014-prelim',
    zoneId: 'sczone',
    metricType: 'approved_projects',
    metricLabel: { ar: 'مشروعات موافق عليها مبدئيًا (مرحلة الأساس)', en: 'Preliminary Approved Projects (Baseline)' },
    definition: { ar: 'موافقات مبدئية على إتاحة أراضٍ لـ 5 شركات (تقدير مبدئي قبل التعاقد، شمال غرب خليج السويس)', en: 'Preliminary land approvals for 5 firms (pre-contract estimate, NW Gulf of Suez)' },
    periodBucket: '2014-2015',
    year: 2014,
    dateLabel: { ar: 'أغسطس 2014', en: 'Aug 2014' },
    valueNumeric: 11.0,
    unit: { ar: 'مليار دولار (تقديري)', en: 'USD Billion (Est.)' },
    displayValue: { ar: 'نحو 11 مليار دولار (5 شركات · 30 ألف وظيفة متوقعة)', en: '~$11B (5 firms · 30k expected jobs)' },
    sourceId: 'sczone_historical_series',
    caveat: { ar: 'أرقام تقديرية قبل التعاقد وتخص الهيئة السابقة لإعادة الهيكلة في 2015.', en: 'Pre-contract estimates under the pre-2015 predecessor authority.' },
  },
  {
    id: 'scz-2016-approved',
    zoneId: 'sczone',
    metricType: 'approved_projects',
    metricLabel: { ar: 'مشروعات معتمدة (التقرير السنوي 2016)', en: 'Approved Projects (2016 Annual Report)' },
    definition: { ar: '30 مشروعًا معتمدًا (يشمل مشروعات أُقرت قبل أيلولة المنطقة للهيئة الحالية)', en: '30 approved projects (includes projects approved prior to SCZone transfer)' },
    periodBucket: '2016-2020',
    year: 2016,
    dateLabel: { ar: '2016 (تقرير سنوي)', en: '2016 (Annual Report)' },
    valueNumeric: 20.3,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: '20.3 مليار دولار (30 مشروعًا)', en: '$20.3B (30 projects)' },
    sourceId: 'sczone_historical_series',
    caveat: { ar: 'يشمل مشروعات سابقة لـ 2015 ولا يُجمع مع رقم العقود الموقعة لنفس العام.', en: 'Includes pre-2015 approvals; cannot be added to 2016 signed contracts.' },
  },
  {
    id: 'scz-2016-contracted',
    zoneId: 'sczone',
    metricType: 'confirmed_contracts',
    metricLabel: { ar: 'عقود موقعة (التقرير السنوي 2016)', en: 'Signed Contracts (2016 Annual Report)' },
    definition: { ar: '5 عقود موقعة باستثمارات متوقعة (منها 4.3 مليار دولار لمدينة صناعات دوائية)', en: '5 signed contracts with expected investments (incl. $4.3B pharma city)' },
    periodBucket: '2016-2020',
    year: 2016,
    dateLabel: { ar: '2016 (عقود موقعة)', en: '2016 (Signed Contracts)' },
    valueNumeric: 4.5,
    unit: { ar: 'مليار دولار (متوقع)', en: 'USD Billion (Expected)' },
    displayValue: { ar: 'نحو 4.5 مليار دولار (5 عقود)', en: '~$4.5B (5 contracts)' },
    sourceId: 'sczone_historical_series',
    caveat: { ar: 'التعريف يقتصر على 5 عقود موقعة باستثمارات متوقعة.', en: 'Covers 5 signed contracts with expected investment value.' },
  },
  {
    id: 'scz-2020-pres',
    zoneId: 'sczone',
    metricType: 'approved_projects',
    metricLabel: { ar: 'التكلفة الاستثمارية الإجمالية (عرض الهيئة 2020)', en: 'Total Investment Cost (2020 Presentation)' },
    definition: { ar: '14 مطورًا صناعيًا، 247 منشأة عاملة، و70 ألف فرصة عمل مباشرة', en: '14 industrial developers, 247 operating facilities, 70k direct jobs' },
    periodBucket: '2016-2020',
    year: 2020,
    dateLabel: { ar: '2020 (عرض تقديمي)', en: '2020 (Presentation)' },
    valueNumeric: 17.0,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: 'حتى 17 مليار دولار (247 منشأة · 70 ألف وظيفة)', en: 'Up to $17B (247 facilities · 70k jobs)' },
    sourceId: 'sczone_historical_series',
    caveat: { ar: 'يختلف تعريفه وتاريخه عن تصريح سبتمبر 2020 (15 مليار دولار).', en: 'Differs in date and definition from the Sept 2020 ($15B) statement.' },
  },
  {
    id: 'scz-2020-sep',
    zoneId: 'sczone',
    metricType: 'attracted_investments',
    metricLabel: { ar: 'استثمارات مجتذبة خلال 5 سنوات (سبتمبر 2020)', en: '5-Year Attracted Investments (Sept 2020)' },
    definition: { ar: 'استثمارات مجتذبة عبر 15 مطورًا صناعيًا وأكثر من 220 شركة مؤسسة', en: 'Attracted investments across 15 industrial developers & 220+ companies' },
    periodBucket: '2016-2020',
    year: 2020,
    dateLabel: { ar: 'سبتمبر 2020', en: 'Sept 2020' },
    valueNumeric: 15.0,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: 'نحو 15 مليار دولار (220+ شركة)', en: '~$15B (220+ companies)' },
    sourceId: 'sczone_historical_series',
    caveat: { ar: 'تعبير "استثمارات مجتذبة" لم تحدد الهيئة معناه المحاسبي في الخبر.', en: 'Accounting scope of "attracted investments" is not specified in the announcement.' },
  },
  {
    id: 'scz-2021-sokhna',
    zoneId: 'sczone',
    metricType: 'approved_projects',
    metricLabel: { ar: 'استثمارات البتروكيماويات بالسخنة (تقرير 2021)', en: 'Sokhna Petrochemicals (2021 Report)' },
    definition: { ar: 'تركيز التقرير السنوي 2021 على توطين البتروكيماويات بالسخنة', en: '2021 Annual Report focus on Sokhna petrochemical localization' },
    periodBucket: '2021-2026',
    year: 2021,
    dateLabel: { ar: '2021 (تقرير سنوي)', en: '2021 (Annual Report)' },
    valueNumeric: 10.0,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: '10 مليارات دولار', en: '$10B' },
    sourceId: 'sczone_historical_series',
    caveat: { ar: 'لا يوضح الخبر هل المبلغ عقود موقعة أم تقديرات، ولا يذكر عدد الشركات.', en: 'Source does not clarify whether figure represents signed contracts or estimates.' },
  },
  {
    id: 'scz-2025-nov',
    zoneId: 'sczone',
    metricType: 'attracted_investments',
    metricLabel: { ar: 'استثمارات مجتذبة خلال 3.5 سنوات (نوفمبر 2025)', en: 'Attracted Investments over 3.5 Years (Nov 2025)' },
    definition: { ar: 'استثمارات مجتذبة حصة الاستثمارات الصينية منها 50%', en: 'Attracted investments with 50% Chinese share' },
    periodBucket: '2021-2026',
    year: 2025,
    dateLabel: { ar: 'نوفمبر 2025', en: 'Nov 2025' },
    valueNumeric: 11.6,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: 'نحو 11.6 مليار دولار (50% صيني)', en: '~$11.6B (50% Chinese)' },
    sourceId: 'sczone_historical_series',
    caveat: { ar: 'تصريح إعلامي لرئيس الهيئة عن فترة 3.5 سنوات.', en: 'Chairman statement covering a 3.5-year window.' },
  },
  {
    id: 'scz-2025-dec-contracts',
    zoneId: 'sczone',
    metricType: 'confirmed_contracts',
    metricLabel: { ar: 'عقود الاستثمار المؤكدة (ديسمبر 2025)', en: 'Confirmed Investment Contracts (Dec 2025)' },
    definition: { ar: 'عقود مؤكدة منذ العام المالي 2022/2023 وحتى ديسمبر 2025 لنحو 380 مشروعًا + الموانئ', en: 'Confirmed contracts FY 2022/2023–Dec 2025 (~380 projects + ports)' },
    periodBucket: '2021-2026',
    year: 2025,
    dateLabel: { ar: '14 ديسمبر 2025', en: '14 Dec 2025' },
    valueNumeric: 12.96,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: '12.96 مليار دولار (~380 مشروعًا · 121.5 ألف وظيفة متوقعة)', en: '$12.96B (~380 projects · 121.5k expected jobs)' },
    sourceId: 'cabinet_dec_2025',
    caveat: { ar: 'يعبر عن تعاقدات مؤكدة وليس تدفقات FDI نقدية فعلية؛ يشمل مستثمرين مصريين وأجانب.', en: 'Represents confirmed contracts (domestic & foreign), not actual cash FDI inflows.' },
  },
  {
    id: 'scz-2025-dec-companies',
    zoneId: 'sczone',
    metricType: 'companies_count',
    metricLabel: { ar: 'عدد الشركات المؤسسة في SCZone (ديسمبر 2025)', en: 'Established Companies in SCZone (Dec 2025)' },
    definition: { ar: 'إجمالي الشركات المؤسسة بالمنطقة (منها 296 شركة منذ 2022/2023 برأسمال مصدر 785 مليون دولار)', en: 'Total established firms (296 since FY22/23 with $785M issued capital)' },
    periodBucket: '2021-2026',
    year: 2025,
    dateLabel: { ar: '14 ديسمبر 2025', en: '14 Dec 2025' },
    valueNumeric: 457,
    unit: { ar: 'شركة', en: 'Companies' },
    displayValue: { ar: '457 شركة (296 منذ 2022/2023)', en: '457 companies (296 since FY22/23)' },
    sourceId: 'cabinet_dec_2025',
    caveat: { ar: 'لا يُجمع مع أرقام المنشآت العاملة لعام 2020 لاختلاف التعريف.', en: 'Cannot be summed with 2020 operating facility counts due to differing definitions.' },
  },
  {
    id: 'scz-2026-feb-attracted',
    zoneId: 'sczone',
    metricType: 'attracted_investments',
    metricLabel: { ar: 'الاستثمارات المجتذبة (فبراير 2026 — جزئي)', en: 'Attracted Investments (Feb 2026 — Partial Year)' },
    definition: { ar: 'استثمارات مجتذبة منها 70% أجنبي و30% محلي لمستثمرين من 28 دولة', en: 'Attracted investments (70% foreign, 30% domestic) from 28 countries' },
    periodBucket: '2021-2026',
    year: 2026,
    dateLabel: { ar: 'فبراير 2026 (عام جاري)', en: 'Feb 2026 (Partial)' },
    valueNumeric: 15.0,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: 'نحو 15 مليار دولار (70% أجنبي)', en: '~$15B (70% foreign)' },
    isPartialYear: true,
    sourceId: 'dne_feb_2026',
    caveat: { ar: 'بيانات جزئية لعام 2026 حسب أحدث تصريح رسمي منشور.', en: 'Partial 2026 data based on latest official announcement.' },
  },
  {
    id: 'scz-2026-sokhna-cum',
    zoneId: 'sczone',
    metricType: 'cumulative_zone_investments',
    metricLabel: { ar: 'إجمالي تراكمي — منطقة العين السخنة الصناعية', en: 'Cumulative — Ain Sokhna Industrial Zone' },
    definition: { ar: 'إجمالي تراكمي منذ بدء النشاط (547 مشروعًا، أكثر من 133 ألف فرصة عمل مباشرة)', en: 'Cumulative since inception (547 projects, >133,000 direct jobs)' },
    periodBucket: '2021-2026',
    year: 2026,
    dateLabel: { ar: '2026 (تراكمي)', en: '2026 (Cumulative)' },
    valueNumeric: 33.1,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: '33.1 مليار دولار (547 مشروعًا)', en: '$33.1B (547 projects)' },
    isPartialYear: true,
    isCumulative: true,
    sourceId: 'cabinet_media_2026',
    caveat: { ar: 'تراكمي منذ بدء النشاط (قد يشمل ما قبل 2015) ولا يُقارن بأرقام ديسمبر 2025.', en: 'Cumulative since inception (may include pre-2015); not comparable with Dec 2025.' },
  },
  {
    id: 'scz-2026-qantara-cum',
    zoneId: 'sczone',
    metricType: 'cumulative_zone_investments',
    metricLabel: { ar: 'إجمالي تراكمي — منطقة غرب القنطرة الصناعية', en: 'Cumulative — West Qantara Industrial Zone' },
    definition: { ar: 'إجمالي تراكمي منذ بدء النشاط (52 مشروعًا، نحو 72 ألف فرصة عمل)', en: 'Cumulative since inception (52 projects, ~72,000 jobs)' },
    periodBucket: '2021-2026',
    year: 2026,
    dateLabel: { ar: '2026 (تراكمي)', en: '2026 (Cumulative)' },
    valueNumeric: 1.5,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: '1.5 مليار دولار (52 مشروعًا)', en: '$1.5B (52 projects)' },
    isPartialYear: true,
    isCumulative: true,
    sourceId: 'cabinet_media_2026',
    caveat: { ar: 'أرقام تراكمية من المركز الإعلامي لمجلس الوزراء 2026.', en: 'Cumulative figure from Cabinet Media Center 2026.' },
  },
  {
    id: 'scz-2026-eps-cum',
    zoneId: 'sczone',
    metricType: 'cumulative_zone_investments',
    metricLabel: { ar: 'إجمالي تراكمي — شرق بورسعيد الصناعية', en: 'Cumulative — East Port Said Industrial Zone' },
    definition: { ar: 'إجمالي تراكمي منذ بدء النشاط (7 مشروعات، نحو ألفي فرصة عمل)', en: 'Cumulative since inception (7 projects, ~2,000 jobs)' },
    periodBucket: '2021-2026',
    year: 2026,
    dateLabel: { ar: '2026 (تراكمي)', en: '2026 (Cumulative)' },
    valueNumeric: 0.367,
    unit: { ar: 'مليار دولار (367 مليون)', en: 'USD Billion ($367M)' },
    displayValue: { ar: '367 مليون دولار (7 مشروعات)', en: '$367M (7 projects)' },
    isPartialYear: true,
    isCumulative: true,
    sourceId: 'cabinet_media_2026',
    caveat: { ar: 'أرقام تراكمية من المركز الإعلامي لمجلس الوزراء 2026.', en: 'Cumulative figure from Cabinet Media Center 2026.' },
  },
  {
    id: 'scz-2026-teda-cum',
    zoneId: 'sczone',
    metricType: 'cumulative_zone_investments',
    metricLabel: { ar: 'تيدا مصر بالسخنة (تراكمي منذ 2008 — بيانات المطور)', en: 'TEDA Egypt Sokhna (Cumulative since 2008 — Developer Data)' },
    definition: { ar: 'أكثر من 200 شركة، >10 كم²، مبيعات >7.3 مليار دولار، >10 آلاف وظيفة مباشرة، ضرائب 350 مليون دولار', en: '>200 companies, >10 sq km, >$7.3B sales, >10k direct jobs, $350M taxes paid' },
    periodBucket: '2021-2026',
    year: 2026,
    dateLabel: { ar: 'سبتمبر 2026 (تراكمي منذ 2008)', en: 'Sept 2026 (Cum. since 2008)' },
    valueNumeric: 4.7,
    unit: { ar: 'مليار دولار', en: 'USD Billion' },
    displayValue: { ar: '> 4.7 مليار دولار (>200 شركة)', en: '>$4.7B (>200 companies)' },
    isPartialYear: true,
    isCumulative: true,
    sourceId: 'teda_ahram_2026',
    caveat: { ar: 'بيانات تراكمية منذ 2008 معلنة من المطور دون تدقيق مستقل (تصريح رئيس الهيئة في 2025 ذكر >3 مليار دولار).', en: 'Cumulative since 2008; developer-reported without independent audit (SCZone cited >$3B in Nov 2025).' },
  },
  {
    id: 'jafza-snap-companies',
    zoneId: 'jafza',
    metricType: 'companies_count',
    metricLabel: { ar: 'إجمالي الشركات المستقطبة في جافزا', en: 'Total Companies in JAFZA' },
    definition: { ar: 'الشركات العاملة في جافزا من أكثر من 150 دولة (بينها 100+ من قائمة Fortune Global 500)', en: 'Companies operating in JAFZA from 150+ countries (incl. 100+ Fortune Global 500)' },
    periodBucket: 'snapshot',
    year: 2025,
    dateLabel: { ar: 'بيان منشور', en: 'Published Statement' },
    valueNumeric: 11000,
    unit: { ar: 'شركة (أكثر من)', en: 'Companies (+)' },
    displayValue: { ar: 'أكثر من 11,000 شركة', en: '11,000+ companies' },
    sourceId: 'jafza_official',
    caveat: { ar: 'رقم إجمالي مرجعي منشور على البوابة الرسمية لجافزا.', en: 'Headline reference metric published on JAFZA official portal.' },
  },
  {
    id: 'jafza-snap-jobs',
    zoneId: 'jafza',
    metricType: 'jobs_count',
    metricLabel: { ar: 'فرص العمل الموفرة في جافزا', en: 'Jobs Supported in JAFZA' },
    definition: { ar: 'إجمالي فرص العمل التي توفرها المنطقة الحرة بجبل علي', en: 'Total employment supported inside Jebel Ali Free Zone' },
    periodBucket: 'snapshot',
    year: 2025,
    dateLabel: { ar: 'بيان منشور', en: 'Published Statement' },
    valueNumeric: 130000,
    unit: { ar: 'فرصة عمل (أكثر من)', en: 'Jobs (+)' },
    displayValue: { ar: 'أكثر من 130,000 فرصة عمل', en: '130,000+ jobs' },
    sourceId: 'jafza_official',
    caveat: { ar: 'بيان إجمالي مرجعي؛ السلاسل السنوية التفصيلية غير منشورة حاليًا.', en: 'Headline benchmark; standalone annual time series are not publicly disclosed.' },
  },
  {
    id: 'jafza-snap-fdi-share',
    zoneId: 'jafza',
    metricType: 'fdi_share',
    metricLabel: { ar: 'حصة جافزا من تدفقات FDI إمارة دبي', en: 'JAFZA Share of Dubai FDI Inflows' },
    definition: { ar: 'نسبة استقطاب المنطقة الحرة بجبل علي من تدفقات الاستثمار الأجنبي المباشر الواردة إلى دبي', en: 'Percentage of total Dubai FDI inflows captured by JAFZA' },
    periodBucket: 'snapshot',
    year: 2025,
    dateLabel: { ar: 'بيان منشور', en: 'Published Statement' },
    valueNumeric: 23.9,
    unit: { ar: 'نسبة مئوية (%)', en: 'Percentage (%)' },
    displayValue: { ar: 'نحو 23.9% من FDI دبي', en: '~23.9% of Dubai FDI' },
    sourceId: 'jafza_official',
    caveat: { ar: 'النسبة الرسمية المعلنة من مساهمة جافزا في FDI دبي دون تفصيل سنوي منشور.', en: 'Official JAFZA share of Dubai FDI without standalone annual USD breakdown.' },
  },
];

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    id: 'cmp-tax-1',
    dimension: 'tax',
    priorityKeys: ['tax'],
    criterion: { ar: 'النظام الضريبي على أرباح الشركات', en: 'Corporate Income Tax Regime' },
    sczoneValue: {
      ar: 'خصم 50% من التكاليف الاستثمارية من صافي الربح الخاضع للضريبة (القطاع أ - قانون 72/2017) بحد أقصى 80% من رأس المال المدفوع ولمدة 7 سنوات. (تاريخيًا: ألغى تعديل 2015 السعر الموحد 10%).',
      en: '50% investment cost deduction from taxable net profit (Sector A - Law 72/2017), capped at 80% paid-up capital for 7 years. (Historically: 10% flat rate repealed in 2015).',
    },
    jafzaValue: {
      ar: 'ضريبة شركات 0% على الدخل المؤهل للشخص المؤهل في المنطقة الحرة، و9% على الدخل غير المؤهل منذ يونيو 2023 (مرسوم اتحادي 47/2022)؛ ولا ضريبة دخل شخصي.',
      en: '0% corporate tax on Qualifying Income (9% on non-qualifying) since June 2023 (Federal Decree-Law 47/2022); 0% personal income tax.',
    },
    analyticalNote: {
      ar: 'مصر تربط الحافز بالتكلفة الاستثمارية الفعلية لمدة 7 سنوات، بينما جافزا تمنح 0% مستمرًا مشروطًا بتأهل الدخل.',
      en: 'SCZone ties relief to capital expenditure for 7 years, while JAFZA offers ongoing 0% conditional on Qualifying Income.',
    },
    sourceIds: ['egypt_investment_law_72_2017', 'uae_corp_tax_47_2022'],
  },
  {
    id: 'cmp-customs-1',
    dimension: 'customs',
    priorityKeys: ['customs', 'market_access'],
    criterion: { ar: 'المعاملة الجمركية على الواردات والتصدير', en: 'Customs Treatment & Trade Access' },
    sczoneValue: {
      ar: '0% جمارك وضرائب على المعدات والمواد الخام اللازمة للنشاط؛ تستحق الجمارك فقط على المكونات الأجنبية عند التصدير للسوق المحلي المصري، مع نفاذ لاتفاقيات التجارة الحرة (COMESA, GAFTA, EU, QIZ).',
      en: '0% customs/taxes on machinery and raw materials for zone use; duties apply only on foreign component content if sold to Egyptian domestic market; FTA access (COMESA, GAFTA, EU, QIZ).',
    },
    jafzaValue: {
      ar: 'أكبر منطقة جمركية مغلقة في الشرق الأوسط بمعاملة جمركية خاصة وخدمات جمركية داخلية ميسرة (Onsite Customs) تختصر زمن الإفراج.',
      en: 'Largest closed customs zone in the Middle East with special customs status and Onsite Customs clearance.',
    },
    analyticalNote: {
      ar: 'تتشابه المنطقتان في المعاملة الجمركية الخاصة مع ميزة إضافية لـ SCZone في شبكة اتفاقيات التجارة الحرة الواسعة.',
      en: 'Both provide special customs regimes, with SCZone leveraging extensive multilateral FTAs (~2B consumer reach).',
    },
    sourceIds: ['sczone_law_83_2002', 'jafza_official'],
  },
  {
    id: 'cmp-leg-1',
    dimension: 'legislative',
    priorityKeys: ['legislative_admin'],
    criterion: { ar: 'الملكية الأجنبية، الحوكمة والتسهيلات الإدارية', en: 'Ownership, Repatriation & Administrative Governance' },
    sczoneValue: {
      ar: 'ملكية أجنبية 100% (فيما عدا الأنشطة المقصورة على المصريين)، ضمانات ضد التأميم، حق انتفاع 50 عامًا، تراخيص الشباك الواحد داخل الهيئة، الرخصة الذهبية، ومركز تسوية منازعات (60 يومًا).',
      en: '100% foreign ownership (excluding reserved activities), anti-expropriation guarantees, 50-year usufruct, intra-authority One-Stop Shop, Golden License, and 60-day conciliation center.',
    },
    jafzaValue: {
      ar: 'ملكية أجنبية 100%، حرية كاملة لتحويل رؤوس الأموال والأرباح دون قيود، نافذة تأسيس وترخيص موحدة وإطار تشريعي خاص ومستقر (قانون دبي 2/1986 المعدل بـ 19/2021).',
      en: '100% foreign ownership, unrestricted capital & profit repatriation, unified JAFZA licensing portal, and mature legal framework (Dubai Law 2/1986 amended by 19/2021).',
    },
    analyticalNote: {
      ar: 'تمتاز جافزا باستقرار تشريعي ونافذة إدارية ناضجة منذ 1985، بينما طوّرت SCZone إطارها منذ 2015–2017 مع الشباك الواحد والرخصة الذهبية.',
      en: 'JAFZA benefits from institutional continuity since 1985; SCZone modernized its framework post-2015 with One-Stop Shop and Golden License.',
    },
    sourceIds: ['sczone_law_83_2002', 'uae_corp_tax_47_2022'],
  },
  {
    id: 'cmp-fin-1',
    dimension: 'financial',
    priorityKeys: ['financial', 'operating_costs'],
    criterion: { ar: 'الحوافز المالية المباشرة والدعم التشغيلي', en: 'Direct Financial & Operational Support' },
    sczoneValue: {
      ar: 'تيسيرات جوازية بقرار مجلس الوزراء (طاقة مخفضة، رد مرافق، تأمينات، أراضٍ رمزية) + تحمل الهيئة جزءًا من التدريب الفني + رد 50% من قيمة الأرض الصناعية خلال عامين.',
      en: 'Discretionary Cabinet incentives (energy, utility refunds, insurance, land) + SCZone technical training support + 50% industrial land refund within 2 years.',
    },
    jafzaValue: {
      ar: 'بيئة أعمال متكاملة وخدمات لوجستية متقدمة ضمن منظومة ميناء جبل علي وDP World (لا تتوفر بيانات منشورة عن منح نقدية مباشرة).',
      en: 'Integrated business ecosystem & advanced logistics via Jebel Ali Port and DP World (no direct cash subsidies published).',
    },
    analyticalNote: {
      ar: 'حوافز SCZone المالية أكثر تنوعًا في النصوص القانونية لكنها جوازية ومشروطة ببدء التشغيل، بينما جافزا تخفض التكلفة اللوجستية فعليًا.',
      en: 'SCZone offers broader statutory financial grants (discretionary upon startup), whereas JAFZA reduces operational friction via port integration.',
    },
    dataGapNote: {
      ar: 'بيانات غير متاحة بالكامل: لا تنشر SCZone سجلًا عامًا بقرارات المنح المالية الجوازية (المادة 38 مكررًا أ) أو تعريفة طاقة ثابتة موحدة، كما لا تنشر جافزا منحًا نقدية مباشرة أو جدول إيجارات موحد.',
      en: 'Partial data gap: SCZone does not publish a public registry of discretionary Art. 38 bis A disbursements or uniform energy tariffs, and JAFZA publishes no cash-grant or uniform plot tariff schedules.',
    },
    sourceIds: ['egypt_investment_law_72_2017', 'jafza_official'],
  },
  {
    id: 'cmp-costs-1',
    dimension: 'financial',
    priorityKeys: ['operating_costs', 'financial'],
    criterion: {
      ar: 'التكاليف الموثقة (الأرض، الطاقة، التشغيل والعمالة)',
      en: 'Documented Costs (Land, Energy, Operations & Labor)',
    },
    sczoneValue: {
      ar: 'حق انتفاع يصل إلى 50 عامًا، إمكانية تخصيص أراضٍ بمقابل رمزي أو مؤجل ورد 50% عند الإنتاج خلال عامين، وميزة تنافسية في كلفة الأرض والطاقة والعمالة الصناعية.',
      en: 'Up to 50-yr renewable usufruct, optional nominal/deferred land, 50% land refund within 2 yrs, and competitive industrial land/energy/labor base.',
    },
    jafzaValue: {
      ar: 'تأجير تجاري طويل الأجل لقطع الأراضي والمستودعات الجاهزة دون منح أراضٍ مجانية معلنة، مع خفض فعلي لتكاليف النقل والتأخير والجمارك عبر تكامل جبل علي وDP World.',
      en: 'Commercial long-term leasing of serviced plots & turnkey warehouses (no published free-land grants), paired with lower drayage/demurrage friction via DP World integration.',
    },
    analyticalNote: {
      ar: 'SCZone تناسب المشروعات كثيفة الأرض والطاقة والعمالة، بينما جافزا تخفض تكلفة الزمن وسلاسل الإمداد للمشروعات سريعة الدوران.',
      en: 'SCZone favors land-, energy-, and labor-intensive plants; JAFZA minimizes turnaround and inventory-holding cost for high-velocity trade.',
    },
    dataGapNote: {
      ar: 'فجوة بيانات رسمية: لا تنشر أي من المنطقتين تعريفة موحدة ثابتة لكل متر مربع أو جدول تعريفة طاقة ثابت لكل الأنشطة؛ يتم التسعير حسب ملف المشروع والمنطقة الفرعية.',
      en: 'Official data gap: Neither zone publishes a universal fixed per-sqm plot tariff or single energy schedule across all activities; pricing is project- and sub-zone specific.',
    },
    sourceIds: ['egypt_investment_law_72_2017', 'sczone_law_83_2002', 'jafza_official'],
  },
  {
    id: 'cmp-geo-1',
    dimension: 'geography',
    priorityKeys: ['geography', 'market_access'],
    criterion: { ar: 'الموقع الجغرافي والنفاذ للأسواق', en: 'Geographic Location & Market Access' },
    sczoneValue: {
      ar: 'على ضفاف قناة السويس (455 كم²)، يعبرها >12% من التجارة البحرية و20% من حاويات العالم، بوابة لأوروبا وأفريقيا والشرق الأوسط.',
      en: 'Along Suez Canal (455 sq km), handling >12% of global maritime trade and ~20% of container traffic; gateway to Europe, Africa & MENA.',
    },
    jafzaValue: {
      ar: 'في إمارة دبي داخل ميناء جبل علي وبجوار مطار آل مكتوم للشحن، مركز محوري لإعادة التصدير بين الشرق والغرب.',
      en: 'Inside Jebel Ali Port in Dubai adjacent to Al Maktoum Cargo Airport; premier East-West re-export hub.',
    },
    analyticalNote: {
      ar: 'تتفوق SCZone في المساحة والارتباط المباشر بأهم ممر مائي عالمي، بينما تتفوق جافزا في التكامل البحري-الجوي الجاهز.',
      en: 'SCZone leads in land scale and Suez Canal adjacency; JAFZA excels in turnkey sea-air multimodal integration.',
    },
    sourceIds: ['mped_2025', 'jafza_official'],
  },
  {
    id: 'cmp-inf-1',
    dimension: 'infrastructure',
    priorityKeys: ['infrastructure', 'operating_costs'],
    criterion: { ar: 'الموانئ والمناطق والبنية التحتية', en: 'Ports, Industrial Zones & Infrastructure' },
    sczoneValue: {
      ar: '4 مناطق صناعية (السخنة، غرب القنطرة، شرق الإسماعيلية، شرق بورسعيد) + 6 موانئ + مطاران + شبكات طاقة.',
      en: '4 industrial zones + 6 ports + 2 airports + power networks.',
    },
    jafzaValue: {
      ar: 'ميناء جبل علي المتصل بمطار آل مكتوم للشحن، وأكبر منطقة جمركية مغلقة في الشرق الأوسط.',
      en: 'Jebel Ali Port linked to Al Maktoum Cargo Airport and the largest closed customs zone in MENA.',
    },
    analyticalNote: {
      ar: 'نقطة تكامل فعلية: تشغّل DP World الحوضين الأول والثاني بميناء السخنة في SCZone.',
      en: 'Direct operational link: DP World operates Basins 1 & 2 at SCZone Sokhna Port.',
    },
    sourceIds: ['mped_2025', 'jafza_official'],
  },
  {
    id: 'cmp-log-1',
    dimension: 'logistics',
    priorityKeys: ['logistics', 'legislative_admin'],
    criterion: { ar: 'الخدمات اللوجستية وسرعة الإفراج', en: 'Logistics & Clearance Efficiency' },
    sczoneValue: {
      ar: 'نظام إدارة جمركية خاص (المادة 21) وفحص معملي في الموقع وتشغيل مشترك لبعض الأحواض عبر DP World.',
      en: 'Special customs administration (Art. 21), onsite lab inspection, and DP World terminal operations at Sokhna.',
    },
    jafzaValue: {
      ar: 'خبرة تراكمية منذ 1985 ضمن منظومة موانئ دبي العالمية مع خدمات جمركية داخلية ميسرة (Onsite Customs).',
      en: 'Four decades of DP World logistics integration with streamlined Onsite Customs.',
    },
    analyticalNote: {
      ar: 'جافزا تمثل النموذج الأقدم والأكثر نضجًا لوجستيًا على مستوى المنطقة.',
      en: 'JAFZA represents the more mature and established logistics benchmark.',
    },
    sourceIds: ['sczone_law_83_2002', 'jafza_official'],
  },
  {
    id: 'cmp-sec-1',
    dimension: 'sectors',
    priorityKeys: ['market_access', 'infrastructure'],
    criterion: { ar: 'القطاعات الاقتصادية المستهدفة والسائدة', en: 'Target & Dominant Economic Sectors' },
    sczoneValue: {
      ar: '17 قطاعًا صناعيًا و4 خدمية: الطاقة الخضراء، البتروكيماويات، الأدوية، الإطارات، مراكز البيانات، والتموين البحري.',
      en: '17 industrial & 4 service sectors: green energy, petrochemicals, pharma, tires, data centers, maritime services.',
    },
    jafzaValue: {
      ar: 'التجارة وإعادة التصدير، اللوجستيات، التصنيع التصديري، والمقار الإقليمية (>100 شركة Fortune Global 500).',
      en: 'Trade & re-export, logistics, export manufacturing, and regional HQs (>100 Fortune Global 500 firms).',
    },
    analyticalNote: {
      ar: 'SCZone تركز بشدة على التوطين الصناعي والطاقة الخضراء، بينما تجمع جافزا بين التجارة وإعادة التصدير والتصنيع.',
      en: 'SCZone emphasizes industrial localization and green energy; JAFZA anchors global trade and re-export.',
    },
    sourceIds: ['mped_2025', 'jafza_official'],
  },
  {
    id: 'cmp-ind-1',
    dimension: 'indicators',
    priorityKeys: ['geography', 'market_access'],
    criterion: { ar: 'مؤشرات الاستثمار والشركات والوظائف المعلنة', en: 'Published Investment, Firm & Job Indicators' },
    sczoneValue: {
      ar: '457 شركة مؤسسة (ديسمبر 2025)، عقود مؤكدة 12.96 مليار دولار منذ 2022/2023، ~15 مليار دولار مجتذبة (فبراير 2026)، و121.5 ألف وظيفة متوقعة. تدفقات FDI الفعلية غير منشورة.',
      en: '457 firms (Dec 2025), $12.96B confirmed contracts since FY22/23, ~$15B attracted (Feb 2026), ~121.5k expected jobs. Actual FDI inflows unpublished.',
    },
    jafzaValue: {
      ar: '>11,000 شركة من 150+ دولة، >130,000 وظيفة، واستقطاب ~23.9% من FDI دبي. السلاسل الزمنية السنوية المفصولة غير منشورة حاليًا.',
      en: '11,000+ firms from 150+ countries, 130,000+ jobs, ~23.9% of Dubai FDI. Standalone annual series currently unavailable.',
    },
    analyticalNote: {
      ar: 'فارق كبير في عدد الشركات المتراكمة لصالح جافزا نظرًا لتأسيسها عام 1985 مقابل 2015 لـ SCZone.',
      en: 'Wide gap in cumulative firm count reflects JAFZA 1985 inception vs. SCZone 2015 restructuring.',
    },
    dataGapNote: {
      ar: 'بيانات غير متاحة: لا تنشر SCZone سلسلة تدفقات FDI النقدية الفعلية منفصلةً عن التعاقدات، ولا تنشر جافزا سلاسل زمنية سنوية مفصولة خارج المؤشرات الإجمالية.',
      en: 'Unavailable series: SCZone does not publish isolated actual cash FDI inflows, and JAFZA does not disclose standalone annual time series separately from Dubai aggregates.',
    },
    sourceIds: ['cabinet_dec_2025', 'dne_feb_2026', 'jafza_official'],
  },
  {
    id: 'cmp-qual-1',
    dimension: 'data_quality',
    priorityKeys: ['legislative_admin'],
    criterion: { ar: 'جودة البيانات وتوحيد التعريفات وتاريخ التحديث', en: 'Data Quality, Definition Consistency & Update Date' },
    sczoneValue: {
      ar: 'بيانات محدثة حتى فبراير/سبتمبر 2026 (جزئية)، لكن بتعريفات غير موحدة (موافقات مبدئية، عقود مؤكدة، استثمارات مجتذبة) مما يمنع حساب معدل نمو موحد.',
      en: 'Updated through Feb/Sept 2026 (partial), but definitions vary across announcements, preventing unified growth-rate calculation.',
    },
    jafzaValue: {
      ar: 'مؤشرات إجمالية رسمية منشورة من جافزا؛ لا تتوفر حاليًا سلاسل سنوية تفصيلية مفصولة عن بيانات دبي الإجمالية.',
      en: 'Official headline JAFZA benchmarks verified; standalone annual time series are not publicly disclosed separately.',
    },
    analyticalNote: {
      ar: 'غياب البيان التفصيلي في القاعدة الحالية لا يُفسَّر بعدم وجوده رسميًا، وتُعرض الخانات غير المتاحة بوضوح دون تقدير.',
      en: 'Missing standalone annual cells are marked explicitly unavailable rather than estimated.',
    },
    dataGapNote: {
      ar: 'ملاحظة إفصاح: تلتزم المنصة بعدم دمج تعريفات SCZone المختلفة أو تقدير سنوات غير منشورة في جافزا.',
      en: 'Disclosure note: ZERRONM Invest strictly avoids merging differing SCZone accounting definitions or estimating unpublished JAFZA years.',
    },
    sourceIds: ['thesis_primary'],
  },
];

export const DEMO_USER_PROJECTS: DemoProjectSummary[] = [];

export const SECTOR_COVERAGE_FOR_UI = [
  { ar: 'اللوجستيات وسلاسل الإمداد', en: 'Logistics & Supply Chain' },
  { ar: 'الطاقة المتجددة والهيدروجين الأخضر', en: 'Renewable Energy & Green Hydrogen' },
  { ar: 'الصناعات الدوائية والمستحضرات الطبية', en: 'Pharmaceuticals & Medical' },
  { ar: 'البتروكيماويات والصناعات التحويلية', en: 'Petrochemicals & Manufacturing' },
  { ar: 'التجارة وإعادة التصدير', en: 'Trade & Re-Export' },
  { ar: 'مراكز البيانات والتكنولوجيا', en: 'Data Centers & Technology' },
];

export const COST_FACTORS_DATA: CostFactorItem[] = [
  {
    id: 'cost-land-allocation',
    category: { ar: 'تكلفة الأراضي وحق الانتفاع', en: 'Land Access & Usufruct Model' },
    sczoneRule: {
      ar: 'حق انتفاع يصل إلى 50 عامًا قابلة للتجديد؛ إمكانية تخصيص أراضٍ بمقابل رمزي أو مؤجل بقرار مجلس الوزراء (المادة 38 مكررًا أ)، ورد 50% من قيمة الأرض الصناعية وفق قانون 72/2017 إذا بدأ الإنتاج خلال عامين.',
      en: 'Up to 50-year renewable usufruct; potential nominal/deferred land allocation by Cabinet decision (Art. 38 bis A), plus 50% industrial land refund under Law 72/2017 if production starts within 2 years.',
    },
    jafzaRule: {
      ar: 'إيجار طويل الأجل للمنشآت والمستودعات والأراضي الصناعية الجاهزة داخل نطاق ميناء جبل علي؛ لا تتوفر بيانات منشورة عن منح أراضٍ مجانية أو استرداد نقدي.',
      en: 'Commercial long-term leasing of serviced plots, pre-built warehouses, and industrial units inside Jebel Ali Port; no published free-land grants or cash land refunds.',
    },
    investorImplication: {
      ar: 'تمنح SCZone ميزة قوية في خفض تكلفة الأرض للمشروعات الصناعية طويلة الأجل التي تبدأ الإنتاج خلال عامين، بينما توفر جافزا وحدات لوجستية وصناعية جاهزة للتشغيل الفوري.',
      en: 'SCZone favors capex-intensive industrial builds starting within 2 years; JAFZA minimizes setup lead time via turnkey leased facilities.',
    },
    dataGapNote: {
      ar: 'تعريفة سعر المتر السنوية الثابتة لحق الانتفاع أو الإيجار تتحدد تعاقديًا حسب المنطقة الفرعية ونوع المنشأة ولا تتوفر لها تعريفة موحدة منشورة لكل الأنشطة.',
      en: 'Fixed uniform per-sqm annual usufruct/lease tariffs vary by sub-zone and facility class and are not published as a single fixed table.',
    },
    sourceIds: ['sczone_law_83_2002', 'egypt_investment_law_72_2017', 'jafza_official'],
  },
  {
    id: 'cost-tax-structure',
    category: { ar: 'العبء الضريبي على الأرباح والمدخلات', en: 'Tax Burden on Profits & Inputs' },
    sczoneRule: {
      ar: 'خصم 50% من التكلفة الاستثمارية من صافي الربح الخاضع للضريبة (القطاع أ) بحد أقصى 80% من رأس المال المدفوع لمدة حتى 7 سنوات، و0% ضريبة قيمة مضافة على الصادرات، وإعفاء من الدمغة ورسوم التنمية وعوائد القروض.',
      en: '50% CAPEX deduction from taxable net profit (Sector A) capped at 80% paid-up capital for up to 7 years, 0% VAT on exports, plus stamp duty, development fee, and debt interest exemptions.',
    },
    jafzaRule: {
      ar: 'ضريبة شركات 0% مستمرة على الدخل المؤهل للشخص المؤهل في المنطقة الحرة (بشرط الجوهر الاقتصادي)، و9% على الدخل غير المؤهل منذ يونيو 2023، مع 0% ضريبة دخل شخصي.',
      en: 'Ongoing 0% corporate tax on Qualifying Income for Qualifying Free Zone Persons (economic substance required), 9% on non-qualifying income since June 2023, and 0% personal income tax.',
    },
    investorImplication: {
      ar: 'المشروعات ذات الإنفاق الرأسمالي الكبير (CAPEX) تستفيد بقوة من خصم 50% في SCZone خلال أول 7 سنوات، بينما تستفيد شركات التجارة والخدمات المؤهلة ذات الهوامش المستمرة من 0% الدائمة في جافزا.',
      en: 'Heavy-CAPEX plants leverage SCZone 50% investment deduction in Years 1–7, whereas asset-light trading/re-export hubs benefit from JAFZA ongoing 0% qualifying tax.',
    },
    sourceIds: ['egypt_investment_law_72_2017', 'sczone_law_83_2002', 'uae_corp_tax_47_2022'],
  },
  {
    id: 'cost-customs-clearance',
    category: { ar: 'التكاليف الجمركية وزمن الإفراج', en: 'Customs Duties & Clearance Friction' },
    sczoneRule: {
      ar: '0% جمارك وضرائب على المعدات والآلات والمواد الخام اللازمة للنشاط؛ عند البيع للسوق المحلي المصري تُفرض الجمارك على المكونات الأجنبية فقط. إدارة جمركية خاصة وفحص معملي في الموقع.',
      en: '0% customs/taxes on machinery, equipment, and raw materials for zone operations; domestic Egypt sales pay duties solely on imported foreign components, backed by dedicated zone customs.',
    },
    jafzaRule: {
      ar: 'أكبر منطقة جمركية مغلقة في الشرق الأوسط بمعاملة جمركية خاصة وخدمات جمركية داخلية (Onsite Customs) تقلص زمن الإفراج وتخفض التكلفة الإجرائية؛ تخضع المبيعات للسوق المحلي الإماراتي للرسوم المعتادة.',
      en: 'MENA largest closed customs zone with Onsite Customs clearance compressing turnaround time and administrative friction; mainland UAE releases incur standard customs duties.',
    },
    investorImplication: {
      ar: 'كلا المنطقتين تزيل الجمارك عن مدخلات التصدير، وتتميز SCZone بآلية احتساب الجمارك على المكون الأجنبي فقط عند البيع داخل مصر، فيما تتفوق جافزا في سرعة الإفراج والربط الجوي-البحري.',
      en: 'Both waive duties on export inputs; SCZone uniquely limits domestic duties to foreign component content, while JAFZA excels in rapid Onsite Customs turnaround.',
    },
    sourceIds: ['sczone_law_83_2002', 'jafza_official'],
  },
  {
    id: 'cost-utilities-training',
    category: { ar: 'الطاقة والمرافق والتدريب والتشغيل', en: 'Utilities, Training & Operating Costs' },
    sczoneRule: {
      ar: 'حوافز جوازية بقرار مجلس الوزراء (المادة 38 مكررًا أ): أسعار طاقة مخفضة، رد قيمة توصيل المرافق، تحمل حصة التأمينات الاجتماعية، ومساهمة الهيئة في تدريب العمالة الفنية المصرية. (تخضع لموافقة مجلس الوزراء ولا توجد تعريفة موحدة منشورة).',
      en: 'Discretionary Cabinet incentives (Art. 38 bis A): reduced energy tariffs, utility hookup refunds, temporary social insurance coverage, and technical labor training co-funding (subject to Cabinet approval; unit tariffs quoted per project).',
    },
    jafzaRule: {
      ar: 'خفض غير مباشر للتكاليف التشغيلية عبر منظومة ميناء جبل علي وDP World المتكاملة (تقليص تكلفة النقل البيني والتخزين والتأخير اللوجستي)؛ لا تتوفر منح نقدية حكومية مباشرة منشورة.',
      en: 'Indirect operational cost reduction via DP World port-to-warehouse integration (lowering drayage, demurrage, and inventory holding costs); no direct cash utility subsidies published.',
    },
    investorImplication: {
      ar: 'المشروعات كثيفة العمالة أو الطاقة قد تحقق وفرًا تشغيليًا كبيرًا في SCZone بعد استيفاء موافقات الدعم الجوازي، بينما تراهن جافزا على كفاءة سلسلة الإمداد وخفض تكاليف التأخير.',
      en: 'Labor- or energy-intensive plants can unlock cost relief in SCZone (subject to approval), while high-velocity supply chains gain efficiency in JAFZA.',
    },
    dataGapNote: {
      ar: 'لا تتوفر جداول أسعار طاقة موحدة أو سجل عام لقرارات الدعم النقدي/المرافق الممنوحة فعليًا بموجب المادة (38 مكررًا أ) في SCZone أو دعم حكومي مباشر في جافزا.',
      en: 'No uniform subsidized utility rate card or public registry of executed Art. 38 bis A cash/utility grants is published for SCZone or direct subsidies in JAFZA.',
    },
    sourceIds: ['egypt_investment_law_72_2017', 'sczone_law_83_2002', 'jafza_official'],
  },
  {
    id: 'cost-repatriation-licensing',
    category: { ar: 'تكاليف التأسيس والتراخيص وتحويل الأرباح', en: 'Licensing Friction & Repatriation' },
    sczoneRule: {
      ar: 'نظام الشباك الواحد داخل الهيئة، وإتاحة الرخصة الذهبية للمشروعات الاستراتيجية والقومية، وقيد استيراد/تصدير مباشر دون سجل المستوردين، وحماية ضد التأميم ومركز تسوية منازعات (60 يومًا).',
      en: 'Intra-authority One-Stop Shop licensing, Golden License for strategic projects, exemption from import/export registry barriers, anti-expropriation guarantees, and 60-day conciliation center.',
    },
    jafzaRule: {
      ar: 'تأسيس منظم سريع ضمن بيئة جافزا منذ 1985، ملكية أجنبية 100%، وحرية كاملة ومطلقة في تحويل رؤوس الأموال والأرباح دون قيود عملات أو تحويلات.',
      en: 'Streamlined JAFZA incorporation matured since 1985, 100% foreign ownership, and unrestricted capital and profit repatriation.',
    },
    investorImplication: {
      ar: 'جافزا توفر أعلى درجات اليقين الإجرائي وتحويل الأرباح الفوري بدون قيود، بينما تعالج SCZone التعقيد الإداري عبر الشباك الواحد والرخصة الذهبية للمشروعات الكبرى.',
      en: 'JAFZA offers frictionless capital repatriation and mature setup certainty; SCZone addresses administrative speed through One-Stop Shop and Golden License.',
    },
    sourceIds: ['sczone_law_83_2002', 'egypt_investment_law_72_2017', 'uae_corp_tax_47_2022', 'jafza_official'],
  },
];

export const TARGET_MARKETS_DATA: TargetMarketProfile[] = [
  {
    id: 'eu_africa_fta',
    label: { ar: 'أوروبا وأفريقيا وأسواق التجارة الحرة (EU · COMESA · QIZ)', en: 'Europe, Africa & FTA Markets (EU · COMESA · QIZ)' },
    description: {
      ar: 'الاستفادة من الإعفاءات الجمركية التفضيلية لاتفاقيات الشراكة الأوروبية والكوميسا وأغادير والكويز.',
      en: 'Leveraging preferential zero/reduced tariffs under EU Association, COMESA, GAFTA, Agadir, and QIZ agreements.',
    },
    sczoneAccess: {
      ar: 'نفاذ مباشر وتفضيلي من موانئ المتوسط والبحر الأحمر (شرق بورسعيد والسخنة) إلى سوق يتجاوز ملياري مستهلك.',
      en: 'Direct preferential FTA access via Mediterranean & Red Sea ports (East Port Said & Sokhna) reaching ~2B consumers.',
    },
    jafzaAccess: {
      ar: 'نفاذ ملاحي وتجاري عالمي واسع كمركز إعادة تصدير، لكنه لا يمنح شهادة المنشأ المصرية للاتفاقيات التفضيلية المذكورة.',
      en: 'Strong global maritime connectivity for re-export, without Egyptian origin FTA preferential status.',
    },
    advantageZone: 'sczone',
    sourceIds: ['mped_2025', 'sczone_law_83_2002'],
  },
  {
    id: 'mena_gcc',
    label: { ar: 'الشرق الأوسط ودول مجلس التعاون الخليجي (GCC)', en: 'Middle East & GCC Regional Distribution' },
    description: {
      ar: 'توزيع إقليمي سريع وخدمات إعادة تصدير وتخزين مجمعة لأسواق الخليج والشرق الأوسط.',
      en: 'High-velocity regional distribution, bonded warehousing, and re-export across the GCC and MENA.',
    },
    sczoneAccess: {
      ar: 'ربط بحري عبر البحر الأحمر وميناء السخنة (تشغيل DP World للحوضين 1 و2) واتفاقية تيسير التجارة العربية (GAFTA).',
      en: 'Red Sea maritime route via Sokhna Port (DP World Basins 1 & 2) plus GAFTA Arab trade agreement access.',
    },
    jafzaAccess: {
      ar: 'الموقع المرجعي الأول للخليج العربي بأكبر منطقة جمركية مغلقة وتواجد >100 شركة Fortune Global 500.',
      en: 'Premier Arabian Gulf hub featuring MENA largest closed customs zone and 100+ Fortune Global 500 regional HQs.',
    },
    advantageZone: 'jafza',
    sourceIds: ['jafza_official', 'mped_2025'],
  },
  {
    id: 'asia_global',
    label: { ar: 'التجارة العالمية بين الشرق والغرب وآسيا (Sea-Air)', en: 'East-West Global Trade & Asia (Sea-Air)' },
    description: {
      ar: 'تجميع الشحنات البحرية والجوية وإعادة التصدير السريع عبر الممرات الدولية.',
      en: 'Multimodal sea-to-air cargo consolidation and high-velocity global re-export corridors.',
    },
    sczoneAccess: {
      ar: 'ممر مباشر عبر قناة السويس (>12% من التجارة البحرية العالمية و30 ألف سفينة سنويًا) مع 6 موانئ ومطارين.',
      en: 'Direct adjacency to Suez Canal (>12% of global maritime trade, ~30k vessels/yr) with 6 ports and 2 airports.',
    },
    jafzaAccess: {
      ar: 'ممر بحري-جوي متكامل جاهز بين ميناء جبل علي ومطار آل مكتوم للشحن وخدمات جمركية فورية.',
      en: 'Turnkey Sea-Air Corridor linking Jebel Ali Port directly to Al Maktoum Cargo Airport with Onsite Customs.',
    },
    advantageZone: 'jafza',
    sourceIds: ['jafza_official', 'mped_2025'],
  },
  {
    id: 'egypt_domestic',
    label: { ar: 'السوق المحلي المصري (تصنيع وتوزيع)', en: 'Egyptian Domestic Market Access' },
    description: {
      ar: 'توجيه جزء من الإنتاج لتلبية الطلب المحلي داخل مصر إلى جانب التصدير.',
      en: 'Serving Egypt large domestic consumer/industrial demand alongside export flows.',
    },
    sczoneAccess: {
      ar: 'ميزة حاسمة: الإفراج للسوق المحلي المصري يخضع للجمارك على المكونات الأجنبية المستوردة فقط (المادتان 23 و42)، مما يدعم تعميق التصنيع المحلي.',
      en: 'Decisive advantage: domestic release pays customs solely on imported foreign component content (Art. 23 & 42), rewarding local value-add.',
    },
    jafzaAccess: {
      ar: 'يتطلب تصديرًا دوليًا وشحنًا بحريًا مع خضوع كامل للرسوم الجمركية عند دخول مصر ما لم تنطبق قواعد منشأ محددة.',
      en: 'Requires international freight and standard import clearance into Egypt.',
    },
    advantageZone: 'sczone',
    sourceIds: ['sczone_law_83_2002'],
  },
  {
    id: 'uae_mainland',
    label: { ar: 'السوق المحلي الإماراتي (UAE Mainland)', en: 'UAE Mainland Commercial Distribution' },
    description: {
      ar: 'توزيع سلع أو تقديم خدمات داخل البر الرئيسي لدولة الإمارات إلى جانب أنشطة المنطقة الحرة.',
      en: 'Distributing goods or services into UAE mainland territory alongside free zone operations.',
    },
    sczoneAccess: {
      ar: 'تصدير دولي عبر الموانئ مع إجراءات استيراد خارجية.',
      en: 'Cross-border maritime export subject to UAE import procedures.',
    },
    jafzaAccess: {
      ar: 'نفاذ فوري ومباشر جغرافياً داخل دبي مع مراعاة أن الدخل غير المؤهل أو معاملات البر الرئيسي تخضع لضريبة شركات 9% ورسوم الجمارك الاتحادية.',
      en: 'Direct geographical proximity in Dubai; note that non-qualifying mainland revenues incur 9% UAE corporate tax and applicable mainland customs.',
    },
    advantageZone: 'jafza',
    sourceIds: ['uae_corp_tax_47_2022', 'jafza_official'],
  },
];

export const ELIGIBLE_ACTIVITIES_DATA: EligibleActivityProfile[] = [
  {
    id: 'green_energy',
    label: { ar: 'الطاقة الخضراء والهيدروجين والألواح الشمسية', en: 'Green Energy, Hydrogen & Solar Manufacturing' },
    sczoneStatus: 'priority',
    jafzaStatus: 'eligible',
    sczoneCluster: {
      ar: 'العين السخنة وشرق بورسعيد (أولوية استراتيجية ضمن القطاعات الـ 21 المستهدفة)',
      en: 'Ain Sokhna & East Port Said (strategic priority among 21 target sectors)',
    },
    jafzaCluster: {
      ar: 'المنطقة الصناعية بجبل علي (تجميع وتوزيع معدات الطاقة النظيفة)',
      en: 'JAFZA Industrial Cluster (clean-tech equipment assembly & regional distribution)',
    },
    eligibilitySummary: {
      ar: 'تحظى مشروعات الهيدروجين الأخضر والطاقة الشمسية بأولوية قصوى في SCZone مع أهلية الرخصة الذهبية وحوافز المادة (38 مكررًا أ) وخصم القطاع أ (50% من التكلفة الاستثمارية).',
      en: 'Green hydrogen & solar are top-priority sectors in SCZone with Golden License eligibility, Art. 38 bis A support, and 50% Sector A capex tax deduction.',
    },
    sourceIds: ['mped_2025', 'egypt_investment_law_72_2017'],
  },
  {
    id: 'heavy_manufacturing',
    label: { ar: 'الصناعات التحويلية والثقيلة والبتروكيماويات', en: 'Heavy Manufacturing, Industrial & Petrochemicals' },
    sczoneStatus: 'priority',
    jafzaStatus: 'eligible',
    sczoneCluster: {
      ar: 'منطقة السخنة الصناعية (بما في ذلك تيدا مصر) وشرق بورسعيد',
      en: 'Ain Sokhna Industrial Zone (incl. TEDA Egypt) & East Port Said',
    },
    jafzaCluster: {
      ar: 'نطاق التصنيع الثقيل والخفيف في جبل علي',
      en: 'JAFZA Light & Heavy Manufacturing Zones',
    },
    eligibilitySummary: {
      ar: 'مشروعات البتروكيماويات والصناعات الثقيلة ذات الإنفاق الرأسمالي المرتفع تناسب مساحات SCZone (455 كم²) مع 0% جمارك على المعدات والخامات وخصم 50% ضريبي.',
      en: 'Capital-intensive manufacturing and petrochemicals fit SCZone 455 sq km industrial land scale, 0% equipment/input duties, and 50% capex tax relief.',
    },
    sourceIds: ['mped_2025', 'sczone_law_83_2002', 'jafza_official'],
  },
  {
    id: 'pharma_medical',
    label: { ar: 'الصناعات الدوائية واللقاحات والمستلزمات الطبية', en: 'Pharmaceuticals, Vaccines & Medical Devices' },
    sczoneStatus: 'priority',
    jafzaStatus: 'eligible',
    sczoneCluster: {
      ar: 'العين السخنة وشرق الإسماعيلية (وادي التكنولوجيا)',
      en: 'Ain Sokhna & East Ismailia (Technology Valley)',
    },
    jafzaCluster: {
      ar: 'مستودعات التبريد والتوزيع الدوائي في جافزا',
      en: 'JAFZA Cold-Chain & Pharma Distribution Hubs',
    },
    eligibilitySummary: {
      ar: 'يستفيد التصنيع الدوائي في SCZone من النفاذ للأسواق الأفريقية والأوروبية (COMESA/EU) ومنظومة الجمارك الخاصة للمدخلات، بينما تبرع جافزا في التوزيع الإقليمي السريع.',
      en: 'Pharma manufacturing in SCZone leverages Africa/EU FTA access and 0% input customs; JAFZA excels as a regional cold-chain distribution hub.',
    },
    sourceIds: ['mped_2025', 'sczone_historical_series', 'jafza_official'],
  },
  {
    id: 'trade_reexport',
    label: { ar: 'التجارة وإعادة التصدير والتوزيع الإقليمي', en: 'Trade, Re-Export & Regional Distribution' },
    sczoneStatus: 'eligible',
    jafzaStatus: 'priority',
    sczoneCluster: {
      ar: 'المناطق اللوجستية في شرق بورسعيد والعين السخنة',
      en: 'East Port Said & Ain Sokhna Logistics Zones',
    },
    jafzaCluster: {
      ar: 'أكبر منطقة جمركية مغلقة في الشرق الأوسط بجبل علي',
      en: 'JAFZA Closed Customs Zone (MENA Premier Re-Export Hub)',
    },
    eligibilitySummary: {
      ar: 'النشاط الأساسي والأكثر نضجًا في جافزا (11,000+ شركة) مع 0% ضريبة شركات على الدخل المؤهل وخدمات جمركية داخلية فورية وحرية كاملة لتحويل الأرباح.',
      en: 'Core flagship activity in JAFZA (11,000+ companies) combining 0% tax on Qualifying Income, Onsite Customs, and frictionless profit repatriation.',
    },
    sourceIds: ['jafza_official', 'uae_corp_tax_47_2022'],
  },
  {
    id: 'logistics_sea_air',
    label: { ar: 'الخدمات اللوجستية وسلاسل الإمداد والشحن', en: 'Logistics, Warehousing & Sea-Air Freight' },
    sczoneStatus: 'priority',
    jafzaStatus: 'priority',
    sczoneCluster: {
      ar: 'ميناء السخنة (تشغيل DP World للأحواض 1 و2) وشرق بورسعيد',
      en: 'Sokhna Port (DP World Basins 1 & 2) & East Port Said',
    },
    jafzaCluster: {
      ar: 'ممر ميناء جبل علي — مطار آل مكتوم الدولي للشحن',
      en: 'Jebel Ali Port — Al Maktoum Cargo Airport Sea-Air Corridor',
    },
    eligibilitySummary: {
      ar: 'نشاط مؤهل في المنطقتين؛ تتفوق جافزا في جاهزية الربط البحري-الجوي الفوري، بينما تمنح SCZone نفاذًا على محور قناة السويس (>12% من التجارة العالمية).',
      en: 'Eligible in both hubs; JAFZA leads in turnkey sea-air integration, while SCZone anchors Suez Canal maritime flows (>12% global trade).',
    },
    sourceIds: ['jafza_official', 'mped_2025'],
  },
  {
    id: 'tech_datacenters',
    label: { ar: 'مراكز البيانات والتكنولوجيا والمقار الإقليمية', en: 'Data Centers, Technology & Regional HQs' },
    sczoneStatus: 'priority',
    jafzaStatus: 'priority',
    sczoneCluster: {
      ar: 'شرق الإسماعيلية (وادي التكنولوجيا) والمناطق الخدمية',
      en: 'East Ismailia (Technology Valley) & Service Clusters',
    },
    jafzaCluster: {
      ar: 'مجمع المقار الإقليمية للشركات العالمية في جافزا (>100 Fortune 500)',
      en: 'JAFZA Multinational Regional HQ Cluster (>100 Fortune 500)',
    },
    eligibilitySummary: {
      ar: 'تستهدف SCZone مراكز البيانات ضمن القطاعات الخدمية الأربع، فيما توفر جافزا بيئة مقار إقليمية مكتملة مع 0% ضريبة دخل شخصي وجذب الكفاءات الدولية.',
      en: 'SCZone targets data centers among its 4 service sectors, while JAFZA provides a mature regional HQ ecosystem with 0% personal income tax.',
    },
    sourceIds: ['mped_2025', 'jafza_official', 'uae_corp_tax_47_2022'],
  },
  {
    id: 'textiles_consumer',
    label: { ar: 'المنسوجات وإطارات السيارات والسلع الاستهلاكية', en: 'Textiles, Automotive Tires & Consumer Goods' },
    sczoneStatus: 'priority',
    jafzaStatus: 'eligible',
    sczoneCluster: {
      ar: 'منطقة غرب القنطرة الصناعية (تجمع المنسوجات) والعين السخنة',
      en: 'West Qantara Industrial Zone (Textiles Cluster) & Ain Sokhna',
    },
    jafzaCluster: {
      ar: 'منطقة التعبئة والتجميع التصديري بجافزا',
      en: 'JAFZA Export Packaging & Assembly Units',
    },
    eligibilitySummary: {
      ar: 'تبرز غرب القنطرة في SCZone كمركز نشط لصناعات المنسوجات (52 مشروعًا ونحو 72 ألف وظيفة متوقعة) مستفيدة من التيسيرات المرتبطة بكثافة العمالة.',
      en: 'West Qantara in SCZone is an active textiles cluster (52 projects, ~72k jobs) well-suited to labor-intensive cost and land incentives.',
    },
    sourceIds: ['cabinet_media_2026', 'mped_2025', 'egypt_investment_law_72_2017'],
  },
  {
    id: 'maritime_services',
    label: { ar: 'الخدمات البحرية وتموين السفن وصيانتها', en: 'Maritime Services, Ship Supply & Bunkering' },
    sczoneStatus: 'priority',
    jafzaStatus: 'priority',
    sczoneCluster: {
      ar: 'موانئ شرق وغرب بورسعيد والأدبية والسخنة (6 موانئ)',
      en: 'East/West Port Said, Adabiya & Sokhna (6 Seaports)',
    },
    jafzaCluster: {
      ar: 'منظومة ميناء جبل علي وDP World للخدمات البحرية',
      en: 'Jebel Ali Port & DP World Maritime Cluster',
    },
    eligibilitySummary: {
      ar: 'تستفيد SCZone من مرور نحو 30 ألف سفينة سنويًا عبر قناة السويس، فيما تستفيد جافزا من أضخم ميناء حاويات ومركز خدمات بحرية في الشرق الأوسط.',
      en: 'SCZone serves ~30,000 canal transits/year across 6 ports; JAFZA leverages the Middle East largest container port and maritime service cluster.',
    },
    sourceIds: ['mped_2025', 'jafza_official'],
  },
];

export const OFFICIAL_DATA_GAPS_REGISTRY: DataGapItem[] = [
  {
    id: 'gap-land-utilities-tariffs',
    zoneScope: 'both',
    title: {
      ar: 'تعريفات حق الانتفاع الإيجارية الثابتة ووحدات الطاقة والمرافق',
      en: 'Fixed Per-Sqm Land Lease Tariffs & Standardized Utility Unit Rates',
    },
    reason: {
      ar: 'تُحدَّد تسعيرات حق الانتفاع أو الإيجار والمرافق تعاقديًا بحسب المنطقة الصناعية الفرعية ونوع المستودع/المصنع واستهلاك الطاقة دون نشر جدول تعريفة رقمي ثابت موحد للجميع.',
      en: 'Land usufruct/lease pricing and industrial utility tariffs are contracted per sub-zone, facility class, and load profile rather than published in a single flat fee table.',
    },
    impactOnDecision: {
      ar: 'يتطلب احتساب التدفقات النقدية النهائية في حاسبة الجدوى طلب عرض سعر رسمي (RFP) من الهيئة أو المطور الصناعي.',
      en: 'Final cash-flow modeling in the Feasibility Calculator requires plugging in official sub-zone RFP quotes.',
    },
    sourceIds: ['sczone_law_83_2002', 'jafza_official'],
  },
  {
    id: 'gap-discretionary-grants-registry',
    zoneScope: 'sczone',
    title: {
      ar: 'سجل القرارات الفعلية للمزايا الجوازية (المادة 38 مكررًا أ)',
      en: 'Public Registry of Executed Discretionary Grants (Law 83/2002 Art. 38 bis A)',
    },
    reason: {
      ar: 'رغم إجازة القانون منح طاقة مخفضة أو أراضٍ رمزية أو تحمل تأمينات بقرار مجلس الوزراء، لا يتوفر سجل عام تفصيلي يبيّن المبالغ المصروفة أو الموافقات الفردية.',
      en: 'While Cabinet may grant energy rebates, nominal land, or training/insurance support, no audited public registry discloses individual grant disbursements.',
    },
    impactOnDecision: {
      ar: 'تُعامَل هذه الحوافز في المنصة كحوافز مشروطة وغير مضمونة تلقائيًا ضمن التقييم التحوطي.',
      en: 'ZERRONM Invest conservatively treats these incentives as conditional rather than guaranteed automatic cash inflows.',
    },
    sourceIds: ['egypt_investment_law_72_2017', 'sczone_law_83_2002'],
  },
  {
    id: 'gap-sczone-actual-fdi-inflows',
    zoneScope: 'sczone',
    title: {
      ar: 'التدفقات النقدية الفعلية المحققة للاستثمار الأجنبي المباشر في SCZone',
      en: 'Isolated Actual Realized Cash FDI Inflows for SCZone',
    },
    reason: {
      ar: 'الأرقام الرسمية المنشورة تعبّر عن موافقات مبدئية أو عقود موقعة (12.96 مليار دولار) أو استثمارات مجتذبة (~15 مليار دولار) تشمل مساهمات محلية وأجنبية ولا تتضمن سلسلة تدفقات نقدية فعلية موحدة.',
      en: 'Published SCZone figures reflect preliminary approvals, signed contracts ($12.96B), or attracted totals (~$15B including domestic capital) rather than an audited cash-inflow FDI series.',
    },
    impactOnDecision: {
      ar: 'تُعرض المؤشرات في المنصة مفصولة حسب تعريفها الرسمي دون جمع أو حساب معدل نمو مضلل.',
      en: 'ZERRONM Invest separates every indicator by exact accounting definition without merging or deriving misleading CAGR figures.',
    },
    sourceIds: ['cabinet_dec_2025', 'dne_feb_2026', 'sczone_historical_series'],
  },
  {
    id: 'gap-jafza-annual-series',
    zoneScope: 'jafza',
    title: {
      ar: 'السلاسل الزمنية السنوية المفصولة لجافزا',
      en: 'Standalone Annual Time Series for JAFZA',
    },
    reason: {
      ar: 'تنشر جافزا مؤشرات مرجعية إجمالية (أكثر من 11,000 شركة، >130,000 وظيفة، ~23.9% من FDI دبي)، لكن لا تتوفر سلاسل سنوية تفصيلية مفصولة عن إجماليات إمارة دبي.',
      en: 'JAFZA publishes authoritative aggregate benchmarks (11,000+ firms, >130,000 jobs, ~23.9% of Dubai FDI) without standalone annual breakdowns separated from Dubai totals.',
    },
    impactOnDecision: {
      ar: 'تعتمد المقارنة الكمية على المؤشرات الإجمالية المنشورة وتُبيّن السنوات المفصولة كبيانات غير متاحة.',
      en: 'Quantitative comparisons rely on verified headline benchmarks while marking missing annual sub-series explicitly unavailable.',
    },
    sourceIds: ['jafza_official'],
  },
];

export const MICRO_INVESTMENT_CHANNELS = [
  {
    id: 'egypt_bank_cds',
    name: {
      ar: 'شهادات الادخار البنكية المعتمدة (البنك الأهلي / بنك مصر / البنوك المرخصة)',
      en: 'Regulated Bank Savings Certificates (NBE / Banque Misr / CBE Banks)',
    },
    regulator: {
      ar: 'البنك المركزي المصري (CBE)',
      en: 'Central Bank of Egypt (CBE)',
    },
    officialUrl: 'https://www.cbe.org.eg',
    supportedCurrencies: ['EGP', 'USD'],
    minAmountEgp: 1000,
    minAmountNote: {
      ar: 'تبدأ من 1,000 ج.م ومضاعفاتها في معظم الشهادات الرسمية — مناسبة تمامًا لـ 10,000 ج.م.',
      en: 'Starts from 1,000 EGP multiples in major public banks — fully accessible with 10,000 EGP.',
    },
    liquiditySummary: {
      ar: 'ربط لمدة 1 إلى 3 سنوات؛ يمكن الاسترداد بعد 6 أشهر وفق جدول استرداد البنك.',
      en: 'Typically 1–3 year tenor; early redemption allowed after 6 months per bank penalty schedule.',
    },
    riskLevel: 'low',
    shariaOptionAvailable: true,
    taxTreatment: {
      ar: 'تُعفى عوائد شهادات الادخار للأفراد من ضريبة الدخل وفق قانون الضريبة على الدخل المصري (تأكد من شروط كل شهادة عند الإصدار).',
      en: 'Individual bank deposit/CD interest is exempt under Egyptian Income Tax Law (confirm per product terms).',
    },
    whyRealAndVerified: {
      ar: 'لا نثبت نسبة فائدة محفوظة لأن البنوك تحدّث الشهادات تبعًا لقرارات لجنة السياسة النقدية بالبنك المركزي — استخدم الاستعلام الرسمي المباشر لجلب النسبة المعلنة اليوم.',
      en: 'No hardcoded yield is assumed because banks update certificate rates following CBE MPC decisions — use live official lookup for today’s published rate.',
    },
    officialLookupQuery:
      'أحدث أسعار الفائدة على شهادات الادخار في البنك الأهلي المصري وبنك مصر والبنك المركزي المصري الآن بالمصادر الرسمية',
    sourceId: 'cbe_official',
  },
  {
    id: 'fra_mutual_funds',
    name: {
      ar: 'صناديق الاستثمار المرخصة (النقدية · الذهب · الأسهم/الشريعة — FRA/EGX)',
      en: 'FRA-Licensed Mutual Funds (Money Market · Gold · Sharia Equity)',
    },
    regulator: {
      ar: 'الهيئة العامة للرقابة المالية (FRA) والبورصة المصرية (EGX)',
      en: 'Financial Regulatory Authority (FRA) & EGX',
    },
    officialUrl: 'https://fra.gov.eg',
    supportedCurrencies: ['EGP'],
    minAmountEgp: 500,
    minAmountNote: {
      ar: 'تقبل وثائق الصناديق النقدية أو صناديق الذهب أو المؤشرات من مبالغ صغيرة جدًا (أقل من 1,000 ج.م).',
      en: 'Money-market, gold ETF/mutual funds, and index funds accept small retail subscriptions under 1,000 EGP.',
    },
    liquiditySummary: {
      ar: 'سيولة عالية: استرداد يومي أو أسبوعي حسب نشرة الاكتتاب المعتمدة لكل صندوق.',
      en: 'High liquidity: daily or weekly NAV redemption depending on fund prospectus.',
    },
    riskLevel: 'moderate',
    shariaOptionAvailable: true,
    taxTreatment: {
      ar: 'تختلف المعاملة الضريبية بين الصناديق النقدية وصناديق الأسهم والذهب وفق قانون سوق المال 95/1992 وتعديلاته.',
      en: 'Tax treatment varies across money-market, equity, and gold funds under Capital Market Law 95/1992.',
    },
    whyRealAndVerified: {
      ar: 'تُقيّم يوميًا بسعر الوثيقة المعلن رسميًا ولا تضمن عائدًا ثابتًا — تحقق من نشرة الاكتتاب والرسوم الإدارية عبر موقع الرقابة المالية.',
      en: 'Priced daily at official NAV without guaranteed fixed coupons — review official FRA prospectus and management fees.',
    },
    officialLookupQuery:
      'أهم صناديق الاستثمار النقدية وصناديق الذهب وصناديق الشريعة المرخصة من الهيئة العامة للرقابة المالية في مصر والحد الأدنى للاكتتاب',
    sourceId: 'fra_egx_official',
  },
  {
    id: 'egypt_tbills',
    name: {
      ar: 'أذون الخزانة المصرية (آجال 3 – 12 شهرًا — البنك المركزي / وزارة المالية)',
      en: 'Egyptian Treasury Bills (3–12 Months — CBE / Ministry of Finance)',
    },
    regulator: {
      ar: 'البنك المركزي المصري ووزارة المالية المصرية',
      en: 'Central Bank of Egypt & Ministry of Finance',
    },
    officialUrl: 'https://www.cbe.org.eg',
    supportedCurrencies: ['EGP', 'USD'],
    minAmountEgp: 25000,
    minAmountNote: {
      ar: 'حد أدنى رسمي 25,000 جنيه مصري ومضاعفاتها في العطاءات الأولية بالبنوك (غير متاحة مباشرة لميزانية 10,000 ج.م، والبديل المطابق هو الصناديق النقدية).',
      en: 'Official primary auction minimum is 25,000 EGP multiples (exceeds a 10,000 EGP budget directly; use Money Market Funds instead).',
    },
    liquiditySummary: {
      ar: 'آجال 91، 182، 273، 364 يومًا مع إمكانية البيع في السوق الثانوي عبر البنك.',
      en: '91, 182, 273, or 364-day tenors with secondary-market liquidation via participating banks.',
    },
    riskLevel: 'low',
    shariaOptionAvailable: false,
    taxTreatment: {
      ar: 'يخضع عائد أذون الخزانة لضريبة قطعية 20% تُخصم من المنبع وفق القانون المصري.',
      en: 'Treasury Bill yields are subject to a 20% withholding tax deducted at source under Egyptian tax law.',
    },
    whyRealAndVerified: {
      ar: 'نتائج العطاءات تتغير أسبوعيًا وتُنشر رسميًا على موقع البنك المركزي المصري.',
      en: 'Weekly primary auction yields are published officially by the Central Bank of Egypt.',
    },
    officialLookupQuery:
      'نتائج آخر عطاء أذون خزانة البنك المركزي المصري والعائد قبل وبعد ضريبة الـ 20% وموعد التقديم',
    sourceId: 'cbe_official',
  },
  {
    id: 'regulated_gold',
    name: {
      ar: 'سبائك وعملات الذهب المدموغة أو صناديق الذهب المرخصة',
      en: 'Hallmarked Gold Bullion / Coins or FRA-Regulated Gold Funds',
    },
    regulator: {
      ar: 'مصلحة دمغ المصوغات والموازين / الهيئة العامة للرقابة المالية',
      en: 'Egypt Stamp & Weights Authority / FRA',
    },
    officialUrl: 'https://www.msit.gov.eg',
    supportedCurrencies: ['EGP', 'USD', 'AED'],
    minAmountEgp: 3500,
    minAmountNote: {
      ar: 'سبائك 1 جم و2.5 جم و5 جم أو وثائق صناديق الذهب تبدأ من بضع مئات من الجنيهات.',
      en: '1g/2.5g bullion bars or Gold Fund units start well below 10,000 EGP.',
    },
    liquiditySummary: {
      ar: 'قابل للتسييل الفوري بسعر السوق؛ مناسب للأفق متوسط وطويل الأجل بسبب فرق المصنعية.',
      en: 'Liquid at market spot price; best for medium/long horizons to absorb making & spread costs.',
    },
    riskLevel: 'moderate',
    shariaOptionAvailable: true,
    taxTreatment: {
      ar: 'أصل حفظ قيمة لا يدر دخلًا دوريًا؛ تختلف تكاليف المصنعية والدمغة حسب الوزن والجهة.',
      en: 'Non-yielding store of value; carries retail hallmarking/making charges on physical bars.',
    },
    whyRealAndVerified: {
      ar: 'يعتمد على السعر العالمي للأوقية وسعر الصرف الرسمي ولا يوزع عائدًا شهريًا ثابتًا.',
      en: 'Tracks global gold spot and FX without fixed interest payments.',
    },
    officialLookupQuery:
      'أسعار الذهب عيار 24 والسبائك في مصر اليوم وضوابط صناديق الذهب المرخصة من الرقابة المالية',
    sourceId: 'stamp_weights_egypt',
  },
  {
    id: 'msmeda_micro_enterprise',
    name: {
      ar: 'مشروع متناهي الصغر / تجارة إلكترونية مرخصة (قانون 152/2020 — MSMEDA)',
      en: 'Licensed Micro-Enterprise / Home-Based Commerce (Law 152/2020 — MSMEDA)',
    },
    regulator: {
      ar: 'جهاز تنمية المشروعات (MSMEDA) والهيئة العامة للاستثمار',
      en: 'MSMEDA & GAFI One-Stop Shop',
    },
    officialUrl: 'https://www.msmeda.org.eg',
    supportedCurrencies: ['EGP'],
    minAmountEgp: 5000,
    minAmountNote: {
      ar: 'متاح لبدء أنشطة خدمات، تجارة إلكترونية، أو حرف برأس مال 10,000 ج.م فأكثر مع إمكانية التمويل الميسّر.',
      en: 'Viable for small service/e-commerce/craft launches at 10,000 EGP+ with access to MSMEDA training and micro-loans.',
    },
    liquiditySummary: {
      ar: 'رأس المال يدور داخل النشاط التجاري؛ العائد يعتمد كليًا على مبيعاتك وإدارة المصاريف.',
      en: 'Capital is deployed into working stock/tools; returns depend directly on actual sales and OpEx discipline.',
    },
    riskLevel: 'high',
    shariaOptionAvailable: true,
    taxTreatment: {
      ar: 'يستفيد عند الترخيص الرسمي من المعاملة الضريبية المبسطة لقانون تنمية المشروعات 152/2020 وحوافز التسجيل الرسمي.',
      en: 'Eligible upon formal registration for simplified turnover-based MSME tax rules under Egypt Law 152/2020.',
    },
    whyRealAndVerified: {
      ar: 'المنصة لا تخترع لك أرباحًا للمشروع؛ أدخل مبيعاتك ومصاريفك المتوقعة في الحاسبة لحساب صافي ربحك وفترة الاسترداد بدقة.',
      en: 'We never invent business profits; enter your own realistic sales & costs in the Calculator to compute payback.',
    },
    officialLookupQuery:
      'تيسيرات وضرائب المشروعات متناهية الصغر قانون 152 لسنة 2020 وجهاز تنمية المشروعات MSMEDA مصر',
    sourceId: 'msmeda_official',
  },
  {
    id: 'uae_retail_regulated',
    name: {
      ar: 'أدوات الادخار والاستثمار المنظمة للأفراد في الإمارات (الصكوك الوطنية / الأسواق المالية)',
      en: 'UAE Regulated Retail Savings & Listed Funds (National Bonds / SCA)',
    },
    regulator: {
      ar: 'هيئة الأوراق المالية والسلع (SCA) ومصرف الإمارات المركزي (CBUAE)',
      en: 'Securities & Commodities Authority (SCA) & Central Bank of UAE',
    },
    officialUrl: 'https://www.sca.gov.ae',
    supportedCurrencies: ['AED', 'USD'],
    minAmountEgp: 1300,
    minAmountNote: {
      ar: 'تبدأ خطط الادخار في الصكوك الوطنية أو المنصات المرخصة بالدرهم من مبالغ شهرية صغيرة (نحو 100 درهم).',
      en: 'Regulated AED retail savings plans and listed ETFs accept small entry amounts starting around 100 AED.',
    },
    liquiditySummary: {
      ar: 'خطط مرنة أو تداول يومي في سوق دبي وأبوظبي المالي (DFM/ADX).',
      en: 'Flexible redemption plans or daily liquidity on DFM/ADX exchanges.',
    },
    riskLevel: 'low',
    shariaOptionAvailable: true,
    taxTreatment: {
      ar: '0% ضريبة دخل شخصي في دولة الإمارات للأفراد.',
      en: '0% UAE personal income tax on individual investment returns.',
    },
    whyRealAndVerified: {
      ar: 'مخصصة للمستثمرين المتعاملين بالدرهم الإماراتي؛ استعلم عن العوائد المعلنة حاليًا مباشرة من المصادر الرسمية.',
      en: 'Geared toward AED retail investors; check latest published yields via live official lookup.',
    },
    officialLookupQuery:
      'أحدث عوائد الصكوك الوطنية الإماراتي وبرامج الادخار المرخصة من هيئة الأوراق المالية والسلع الإمارات',
    sourceId: 'cbuae_sca_official',
  },
] as const;



