import {
  COST_FACTORS_DATA,
  ELIGIBLE_ACTIVITIES_DATA,
  INCENTIVES_DATA,
  MICRO_INVESTMENT_CHANNELS,
  OFFICIAL_DATA_GAPS_REGISTRY,
  RESEARCH_SOURCES,
  TARGET_MARKETS_DATA,
} from '../data/researchData';
import {
  BilingualText,
  CriterionScoreBreakdown,
  CurrencyCode,
  DataGapItem,
  IncentiveApplicabilityStatus,
  IncentiveEvaluation,
  IncentiveItem,
  InvestorPriorityKey,
  InvestorProjectInput,
  MicroChannelEvaluation,
  MicroInvestmentChannel,
  MicroInvestorInput,
  PriorityDimensionScore,
  ScoringConfigValues,
  ShiftedIncentiveSummary,
  SourceRef,
  WhatIfComparisonResult,
  ZoneRecommendationResult,
} from '../types';

export const DEFAULT_PRIORITIES: Record<InvestorPriorityKey, number> = {
  tax: 3,
  customs: 3,
  financial: 3,
  legislative_admin: 3,
  operating_costs: 3,
  geography: 3,
  infrastructure: 3,
  logistics: 3,
  market_access: 3,
};

export const PRIORITY_PRESETS: Record<
  'balanced' | 'industrial_capex' | 'trade_reexport_fast',
  {
    label: BilingualText;
    weights: Record<InvestorPriorityKey, number>;
  }
> = {
  balanced: {
    label: { ar: 'توازن شامل للأولويات', en: 'Balanced Priorities' },
    weights: { ...DEFAULT_PRIORITIES },
  },
  industrial_capex: {
    label: { ar: 'التصنيع وخفض الرأسمال والطاقة', en: 'Industrial Scale & CAPEX Relief' },
    weights: {
      tax: 4,
      customs: 4,
      financial: 5,
      legislative_admin: 3,
      operating_costs: 5,
      geography: 4,
      infrastructure: 5,
      logistics: 3,
      market_access: 4,
    },
  },
  trade_reexport_fast: {
    label: { ar: 'سرعة التصدير البحري-الجوي والضريبة 0%', en: 'Fast Re-Export & 0% Tax' },
    weights: {
      tax: 5,
      customs: 4,
      financial: 2,
      legislative_admin: 5,
      operating_costs: 2,
      geography: 4,
      infrastructure: 4,
      logistics: 5,
      market_access: 4,
    },
  },
};

export const DEFAULT_INVESTOR_PROFILE: InvestorProjectInput = {
  projectName: '',
  activityId: 'green_energy',
  primaryGoal: 'industrial_localization',
  targetMarkets: ['eu_africa_fta'],
  capexUsd: 0,
  currency: 'USD',
  projectScale: 'large',
  productsServices: '',
  infrastructureNeed: 'industrial_land_port',
  expectedJobs: 0,
  productionWithinTwoYears: true,
  strategicGoldenLicense: false,
  importsHeavyEquipment: true,
  needsSeaAirCorridor: false,
  costSensitivity: 'balanced',
  taxPriority: 'balanced',
  freeZoneSubstanceReady: true,
  unrestrictedRepatriationPriority: false,
  priorities: { ...DEFAULT_PRIORITIES },
  customNotes: '',
};

export const DEFAULT_MICRO_PROFILE: MicroInvestorInput = {
  investorName: '',
  budgetAmount: 0,
  currency: 'EGP',
  goal: 'capital_preservation_income',
  liquidityNeed: 'short_6_12m',
  riskTolerance: 'low',
  businessIdea: '',
  wantsIslamicSharia: false,
};

const FX_MULTIPLIER_FROM_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EGP: 50,
  AED: 3.6725,
};

function evaluateSingleIncentive(
  inc: IncentiveItem,
  input: InvestorProjectInput,
  sourcesMap: Record<string, SourceRef> = RESEARCH_SOURCES
): IncentiveEvaluation {
  const source = sourcesMap[inc.sourceId] ?? RESEARCH_SOURCES[inc.sourceId];
  const isIndustrialOrEnergy =
    input.activityId === 'green_energy' ||
    input.activityId === 'heavy_manufacturing' ||
    input.activityId === 'pharma_medical' ||
    input.activityId === 'textiles_consumer';
  const isTradingOrLogistics =
    input.activityId === 'trade_reexport' ||
    input.activityId === 'logistics_sea_air' ||
    input.activityId === 'maritime_services';
  const targetsEgyptDomestic =
    input.targetMarkets.includes('egypt_domestic') ||
    input.primaryGoal === 'domestic_egypt_access';
  const targetsUaeMainland = input.targetMarkets.includes('uae_mainland');

  switch (inc.id) {
    case 'scz-tax-72-2017': {
      if (
        isIndustrialOrEnergy ||
        input.activityId === 'tech_datacenters' ||
        input.activityId === 'maritime_services' ||
        input.taxPriority === 'capex_deduction'
      ) {
        return {
          incentive: inc,
          source,
          applicability: 'applicable',
          reason: {
            ar: 'ينطبق على مشروعك كمشروع استثماري جديد في القطاعات الإنتاجية/الاستراتيجية داخل القطاع (أ)؛ يسمح بخصم 50% من التكلفة الاستثمارية من صافي الأرباح الخاضعة للضريبة حتى 80% من رأس المال المدفوع ولمدة 7 سنوات.',
            en: 'Applies to your project as a new productive/priority Sector A investment; allows deducting 50% of investment costs from taxable net profit up to 80% of paid-up capital for up to 7 years.',
          },
          actionNote: {
            ar: 'يتطلب التحقق الدوري من التوافق مع تعديلات قانون 72/2017 ودليل GAFI وتحديد رأس المال المدفوع.',
            en: 'Requires periodic confirmation under Law 72/2017 & GAFI guide and paid-up capital structuring.',
          },
        };
      }
      return {
        incentive: inc,
        source,
        applicability: 'conditional',
        reason: {
          ar: 'منطبق مبدئيًا للمشروعات الجديدة في القطاع (أ)، لكن أثره يتناسب طرديًا مع حجم الإنفاق الرأسمالي (CAPEX) والأرباح التشغيلية خلال أول 7 سنوات.',
          en: 'Available for new Sector A projects, though financial impact scales with capital expenditure and taxable profit in Years 1–7.',
        },
        actionNote: {
          ar: 'راجع جدوى الخصم مقارنة بنظام 0% في جافزا إذا كان المشروع خفيف الأصول.',
          en: 'Compare capex deduction benefit against JAFZA 0% regime if the venture is asset-light.',
        },
      };
    }

    case 'scz-tax-37-38-historical': {
      return {
        incentive: inc,
        source,
        applicability: 'not_applicable',
        reason: {
          ar: 'غير منطبق: تم إيقاف العمل بالسعر الضريبي الموحد 10% وضريبة الأجور 5% للمشروعات المؤسسة بعد 23 يونيو 2015 بموجب المادة (38 مكررًا).',
          en: 'Not applicable: The 10% corporate and 5% payroll tax regime was suspended for entities formed after 23 June 2015 under Art. 38 bis.',
        },
        actionNote: {
          ar: 'تُطبَّق الضريبة العامة مع الاستفادة من خصم 50% (القطاع أ) بموجب قانون 72/2017.',
          en: 'General corporate tax applies alongside Law 72/2017 Sector A investment deductions.',
        },
      };
    }

    case 'scz-tax-39-40-41': {
      const hasExports = !targetsEgyptDomestic || input.targetMarkets.length > 1;
      return {
        incentive: inc,
        source,
        applicability: hasExports ? 'applicable' : 'conditional',
        reason: {
          ar: hasExports
            ? 'ينطبق على النشاط المرخص داخل SCZone: إعفاء من ضرائب الدمغة ورسوم تنمية الموارد وعوائد القروض والسندات، مع 0% ضريبة قيمة مضافة على الصادرات.'
            : 'تنطبق إعفاءات الدمغة وعوائد القروض داخل المنطقة، أما ميزة 0% قيمة مضافة فتقتصر على الصادرات لا المبيعات المحلية داخل مصر.',
          en: hasExports
            ? 'Applies to licensed intra-SCZone activities: exempts stamp duty, development fees, and debt interest, plus 0% VAT on exports.'
            : 'Stamp duty & debt-interest exemptions apply inside the zone, whereas 0% VAT applies only to exports, not Egyptian domestic sales.',
        },
        actionNote: {
          ar: 'احرص على توثيق التوافق الضريبي الدوري مع مصلحة الضرائب عند التأسيس.',
          en: 'Verify current tax compliance procedures at incorporation.',
        },
      };
    }

    case 'scz-customs-42': {
      if (targetsEgyptDomestic && !input.importsHeavyEquipment) {
        return {
          incentive: inc,
          source,
          applicability: 'conditional',
          reason: {
            ar: 'تُعفى المعدات والمواد الخام عند الاستيراد للمنطقة (0%)، ولكن عند بيع منتجاتك للسوق المحلي المصري تُستحق الجمارك على المكونات الأجنبية المستوردة فقط (المادتان 23 و42).',
            en: '0% customs applies on imports into SCZone, but releasing finished goods into Egypt domestic market triggers duties on imported foreign component content (Art. 23 & 42).',
          },
          actionNote: {
            ar: 'تعميق المكون المحلي يخفض العبء الجمركي عند البيع داخل السوق المصري.',
            en: 'Higher local-content share minimizes customs payable upon Egyptian domestic release.',
          },
        };
      }
      return {
        incentive: inc,
        source,
        applicability: 'applicable',
        reason: {
          ar: input.importsHeavyEquipment
            ? 'منطبق بقوة لمشروعك: إعفاء 0% من الجمارك وضرائب الواردات على الآلات والمعدات والمواد الخام وقطع الغيار اللازمة للنشاط داخل SCZone.'
            : 'منطبق على مستلزمات التشغيل والواردات الإنتاجية داخل المنطقة الاقتصادية مع معاملة جمركية خاصة.',
          en: input.importsHeavyEquipment
            ? 'Strongly applicable: 0% customs and import taxes on machinery, equipment, raw materials, and spare parts required for SCZone operations.'
            : 'Applies to operational inputs imported into the economic zone under its special customs regime.',
        },
        actionNote: {
          ar: targetsEgyptDomestic
            ? 'تذكر أن المكونات الأجنبية فقط تخضع للجمارك عند الإفراج للسوق المحلي المصري.'
            : 'الصادرات للخارج تستفيد من 0% جمارك واتفاقيات التجارة الحرة (COMESA / EU / GAFTA).',
          en: targetsEgyptDomestic
            ? 'Note that only imported foreign components incur duty on domestic Egypt sales.'
            : 'Exports benefit from 0% duties plus FTA market access (COMESA / EU / GAFTA).',
        },
      };
    }

    case 'scz-legislative-guarantees': {
      return {
        incentive: inc,
        source,
        applicability: 'applicable',
        reason: {
          ar: 'منطبق بالكامل: ضمانات تشريعية ضد التأميم أو المصادرة، ملكية أجنبية 100% (باستثناء الأنشطة المقصورة على المصريين)، وحق انتفاع بالأراضي حتى 50 عامًا قابلة للتجديد.',
          en: 'Fully applicable: anti-expropriation and anti-nationalization guarantees, 100% foreign ownership (excluding reserved activities), and renewable 50-year land usufruct.',
        },
        actionNote: {
          ar: 'تحقق من عقود الانتفاع وملاءمة هيكل الشركة (شركة مساهمة أو ذات مسؤولية محدودة).',
          en: 'Confirm usufruct terms and corporate legal vehicle (LLC or JSC) at setup.',
        },
      };
    }

    case 'scz-admin-onestop-golden': {
      const qualifiesGolden =
        input.strategicGoldenLicense ||
        input.projectScale === 'mega_strategic' ||
        input.capexUsd >= 5000000;
      return {
        incentive: inc,
        source,
        applicability: qualifiesGolden ? 'applicable' : 'conditional',
        reason: {
          ar: qualifiesGolden
            ? 'منطبق بقوة: يشمل الشباك الواحد داخل الهيئة، الاستيراد والتصدير دون القيد بسجل المستوردين، مركز التسوية (60 يومًا)، وأهلية التقدم للرخصة الذهبية بحجم مشروعك.'
            : 'تيسير الشباك الواحد والإعفاء من قيد سجل المستوردين منطبقان تلقائيًا، بينما تتطلب الرخصة الذهبية استيفاء معايير الأهمية الاستراتيجية وموافقة مجلس الوزراء.',
          en: qualifiesGolden
            ? 'Strongly applicable: includes intra-authority One-Stop Shop, import/export registry waiver, 60-day conciliation center, and Golden License eligibility for strategic scale.'
            : 'One-Stop Shop and importers registry exemption apply automatically, while Golden License requires Cabinet approval for strategic/national criteria.',
        },
        actionNote: {
          ar: 'قدّم ملف التأسيس عبر وحدة الشباك الواحد لـ SCZone مع مستندات الجدوى للرخصة الذهبية إذا انطبقت.',
          en: 'Route incorporation via SCZone One-Stop Shop and submit Golden License dossier if qualifying.',
        },
      };
    }

    case 'scz-financial-38bis-a': {
      return {
        incentive: inc,
        source,
        applicability: 'conditional',
        reason: {
          ar: input.productionWithinTwoYears
            ? 'مشروعك يبدأ الإنتاج خلال عامين مما يؤهله لشرط المدة في رد 50% من قيمة الأرض الصناعية (قانون 72/2017)، كما يتوافق مع أهلية تيسيرات الطاقة والمرافق والتدريب (المادة 38 مكررًا أ).'
            : 'يتطلب الاستفادة من رد 50% من قيمة الأرض بدء الإنتاج خلال عامين، كما أن حوافز الطاقة والمرافق والتأمينات جوازية بموافقة مجلس الوزراء ولا تُمنح تلقائيًا.',
          en: input.productionWithinTwoYears
            ? 'Starting production within 2 years satisfies the timeline for Law 72/2017 50% industrial land refund, while Cabinet energy/utility/training grants (Art. 38 bis A) remain discretionary.'
            : 'The 50% industrial land refund requires starting production within 2 years, and Art. 38 bis A energy/utility/insurance incentives require discretionary Cabinet approval.',
        },
        actionNote: {
          ar: 'يجب تقديم ملف التكاليف والعمالة والجدول الزمني رسميًا للهيئة لاستصدار قرار المنح.',
          en: 'Submit formal CAPEX, headcount, and launch schedule to SCZone to apply for discretionary grants.',
        },
      };
    }

    case 'jafza-tax-50yr-historical': {
      return {
        incentive: inc,
        source,
        applicability: 'not_applicable',
        reason: {
          ar: 'غير منطبق: انتهى العمل بالإعفاء الشامل التاريخي (50 عامًا) في 31 مايو 2023 وحلّ محله نظام ضريبة الشركات الاتحادي (47/2022) المشروط بالدخل المؤهل.',
          en: 'Not applicable: The blanket 50-year corporate tax holiday was superseded on 31 May 2023 by UAE Federal Decree-Law 47/2022 Qualifying Income rules.',
        },
        actionNote: {
          ar: 'تخضع المشروعات الجديدة حاليًا لمعايير الشخص المؤهل في المنطقة الحرة (0% / 9%).',
          en: 'New entities are governed by the Qualifying Free Zone Person regime (0% / 9%).',
        },
      };
    }

    case 'jafza-tax-corp-0-9': {
      if (input.freeZoneSubstanceReady && !targetsUaeMainland) {
        return {
          incentive: inc,
          source,
          applicability: 'applicable',
          reason: {
            ar: 'منطبق بقوة: باستيفاء شروط الجوهر الاقتصادي في جافزا وتوجيه النشاط للتصدير/الأنشطة المؤهلة، يخضع الدخل المؤهل لضريبة شركات 0% مع 0% ضريبة دخل شخصي.',
            en: 'Strongly applicable: Meeting economic substance in JAFZA on qualifying export/logistics activities secures 0% corporate tax on Qualifying Income plus 0% personal tax.',
          },
          actionNote: {
            ar: 'تأكد من استيفاء متطلبات الجوهر الاقتصادي (مكتب، موظفين، مصاريف تشغيلية) وفق ضوابط الهيئة الاتحادية للضرائب.',
            en: 'Maintain adequate UAE economic substance (premises, staff, operating spend) per FTA guidelines.',
          },
        };
      }
      return {
        incentive: inc,
        source,
        applicability: 'conditional',
        reason: {
          ar: targetsUaeMainland
            ? 'منطبق بشروط: الدخل المؤهل داخل المنطقة الحرة يخضع لـ 0%، أما الإيرادات غير المؤهلة أو تعاملات البر الرئيسي الإماراتي خارج الحدود المؤهلة فتخضع لضريبة شركات 9%.'
            : 'يتطلب الحصول على 0% استيفاء شروط الشخص المؤهل في المنطقة الحرة والجوهر الاقتصادي؛ وإلا يطبق معدل 9% على الدخل غير المؤهل.',
          en: targetsUaeMainland
            ? 'Conditional: Qualifying Free Zone income is taxed at 0%, while non-qualifying UAE mainland revenues are taxed at 9%.'
            : 'Requires meeting Qualifying Free Zone Person and economic substance conditions; otherwise 9% corporate tax applies to non-qualifying income.',
        },
        actionNote: {
          ar: 'افصل حسابيًا بين المعاملات المؤهلة وغير المؤهلة لتعظيم الاستفادة من نسبة 0%.',
          en: 'Structure qualifying vs. non-qualifying revenue streams carefully with a UAE tax advisor.',
        },
      };
    }

    case 'jafza-customs-onsite': {
      if (isTradingOrLogistics || input.needsSeaAirCorridor || input.importsHeavyEquipment) {
        return {
          incentive: inc,
          source,
          applicability: targetsUaeMainland ? 'conditional' : 'applicable',
          reason: {
            ar: targetsUaeMainland
              ? 'منطبق على البضائع الداخلة والمُعاد تصديرها داخل النطاق الجمركي المغلق؛ أما البضائع المفرج عنها إلى البر الرئيسي الإماراتي فتخضع للرسوم الجمركية المعتادة.'
              : 'منطبق بالكامل: معاملة جمركية خاصة داخل أكبر منطقة جمركية مغلقة بالمنطقة مع تخليص جمركي فوري في الموقع (Onsite Customs).',
            en: targetsUaeMainland
              ? 'Applies inside JAFZA closed customs zone for transit/re-export; releases into UAE mainland incur standard customs duties.'
              : 'Fully applicable: special customs regime inside MENA largest closed customs zone with Onsite Customs clearance.',
          },
          actionNote: {
            ar: 'يختصر زمن الإفراج الجمركي للشحن البحري والجوي عبر مطار آل مكتوم وميناء جبل علي.',
            en: 'Minimizes customs turnaround across Jebel Ali Port and Al Maktoum Cargo Airport.',
          },
        };
      }
      return {
        incentive: inc,
        source,
        applicability: 'applicable',
        reason: {
          ar: 'منطبق على عمليات الاستيراد والتخزين وإعادة التصدير داخل النطاق الجمركي المغلق في جافزا.',
          en: 'Applies to import, warehousing, and re-export activities inside JAFZA closed customs perimeter.',
        },
        actionNote: {
          ar: 'البضائع المفرج عنها للسوق الإماراتي المحلي تخضع للرسوم الجمركية الاتحادية.',
          en: 'Goods entering UAE mainland remain subject to federal customs tariffs.',
        },
      };
    }

    case 'jafza-legislative-100': {
      return {
        incentive: inc,
        source,
        applicability: 'applicable',
        reason: {
          ar: 'منطبق بالكامل للمستثمر الأجنبي: ملكية أجنبية 100% دون الحاجة لشريك محلي، وحرية مطلقة لتحويل رأس المال والأرباح ضمن قانون دبي 2/1986 المعدل بـ 19/2021.',
          en: 'Fully applicable to foreign investors: 100% foreign equity without a local sponsor and unrestricted capital/profit repatriation under Dubai Law 2/1986 (amended by 19/2021).',
        },
        actionNote: {
          ar: 'يلزم الالتزام بأنواع التراخيص المعتمدة لدى هيئة جافزا (تجاري، صناعي، لوجستي، أو خدمي).',
          en: 'Operate within approved JAFZA license categories (trading, industrial, logistics, or service).',
        },
      };
    }

    case 'jafza-admin-digital-onsite': {
      return {
        incentive: inc,
        source,
        applicability: targetsUaeMainland ? 'conditional' : 'applicable',
        reason: {
          ar: targetsUaeMainland
            ? 'نافذة التأسيس والتراخيص الموحدة بجافزا تقلص زمن البدء داخل المنطقة الحرة، بينما يتطلب التوزيع المباشر في البر الرئيسي الإماراتي ترتيبًا تجاريًا منفصلًا.'
            : 'منطبق بالكامل: إجراءات ترخيص وتأسيس رقمية مبسطة تحت مظلة هيئة جافزا وتكامل مباشر مع خدمات الجمارك والميناء.',
          en: targetsUaeMainland
            ? 'JAFZA unified digital portal streamlines free-zone setup, while direct UAE mainland distribution requires separate onshore commercial arrangements.'
            : 'Fully applicable: streamlined JAFZA digital incorporation and integrated port/customs licensing workflows.',
        },
        actionNote: {
          ar: 'اختر فئة الترخيص الملائمة (صناعي، تجاري، لوجستي، أو خدمي) عبر البوابة الموحدة.',
          en: 'Select the matching JAFZA license class (Industrial, Trading, Logistics, or Service) on the portal.',
        },
      };
    }

    case 'jafza-financial-ecosystem': {
      return {
        incentive: inc,
        source,
        applicability:
          input.costSensitivity === 'capex_opex_relief' ? 'conditional' : 'applicable',
        reason: {
          ar:
            input.costSensitivity === 'capex_opex_relief'
              ? 'ميزة جافزا تتركز في خفض تكلفة وزمن سلاسل الإمداد عبر منظومة DP World، لكنها لا تقدم منحًا نقدية مباشرة أو استردادًا لقيمة الأراضي كما في SCZone.'
              : 'منطبق تشغيليًا: بيئة متكاملة ضمن ميناء جبل علي وDP World تخفض تكاليف النقل البيني والتأخير وسلاسل الإمداد مقارنة بالمناطق غير المتكاملة.',
          en:
            input.costSensitivity === 'capex_opex_relief'
              ? 'JAFZA reduces supply-chain friction via DP World port integration, though no direct cash grants or land refunds are published as in SCZone.'
              : 'Operationally applicable: DP World port-to-warehouse integration reduces drayage, dwell time, and supply-chain overhead.',
        },
        actionNote: {
          ar: 'احتسب رسوم الإيجار والتراخيص التجارية في جافزا مقابل وفورات زمن الشحن والتخليص.',
          en: 'Weigh JAFZA commercial lease/license costs against logistics velocity savings.',
        },
      };
    }

    default: {
      const activityMatched =
        !inc.applicableActivities ||
        inc.applicableActivities.length === 0 ||
        inc.applicableActivities.includes(input.activityId);
      const isActiveStatus = inc.status === 'verified_active';
      return {
        incentive: inc,
        source,
        applicability:
          inc.status === 'historical'
            ? 'not_applicable'
            : activityMatched && isActiveStatus
              ? 'applicable'
              : 'conditional',
        reason: {
          ar: activityMatched
            ? inc.eligibility.ar || 'ينطبق وفق شروط النشاط والجهة المختصة.'
            : 'خاضع لملاءمة النشاط الاقتصادي وموافقة الهيئة المختصة.',
          en: activityMatched
            ? inc.eligibility.en || 'Matches project sector eligibility subject to authority approval.'
            : 'Conditional on sector classification and formal zone authority verification.',
        },
        actionNote: {
          ar: inc.restrictions.ar || 'راجع البوابة الرسمية قبل اتخاذ القرار النهائي.',
          en: inc.restrictions.en || 'Confirm latest circular on the official portal.',
        },
      };
    }
  }
}

export function computeWeightedComparisonScores(
  prioritiesInput?: Partial<Record<InvestorPriorityKey, number>>,
  profile?: Partial<InvestorProjectInput>,
  scoringConfig?: ScoringConfigValues
): {
  dimensions: PriorityDimensionScore[];
  sczoneWeightedPct: number;
  jafzaWeightedPct: number;
  totalWeight: number;
} {
  const weights: Record<InvestorPriorityKey, number> = {
    ...DEFAULT_PRIORITIES,
    ...(prioritiesInput ?? {}),
  };

  const clampTen = (v: number) => Math.min(10, Math.max(1, Number(v.toFixed(1))));

  const capex = profile?.capexUsd ?? 0;
  const jobs = profile?.expectedJobs ?? 0;
  const activity = profile?.activityId ?? 'green_energy';
  const markets = profile?.targetMarkets ?? ['eu_africa_fta'];
  const goal = profile?.primaryGoal ?? 'industrial_localization';
  const scale = profile?.projectScale ?? 'large';
  const infraNeed = profile?.infrastructureNeed ?? 'industrial_land_port';
  const substanceReady = profile?.freeZoneSubstanceReady ?? true;
  const twoYears = profile?.productionWithinTwoYears ?? true;
  const golden = profile?.strategicGoldenLicense ?? false;
  const seaAir = profile?.needsSeaAirCorridor ?? false;
  const repatriation = profile?.unrestrictedRepatriationPriority ?? false;
  const heavyImport = profile?.importsHeavyEquipment ?? true;
  const taxPref = profile?.taxPriority ?? 'balanced';
  const costPref = profile?.costSensitivity ?? 'balanced';

  const isIndustrial =
    activity === 'green_energy' ||
    activity === 'heavy_manufacturing' ||
    activity === 'pharma_medical' ||
    activity === 'textiles_consumer';

  // 1. Tax
  let taxScz = 6.2 + (capex >= 5000000 || taxPref === 'capex_deduction' ? 2.4 : 0.6) + (isIndustrial ? 0.6 : 0);
  let taxJaf = 6.6 + (substanceReady ? 2.1 : 0.4) + (taxPref === 'ongoing_zero_qualifying' ? 1.1 : 0) - (markets.includes('uae_mainland') ? 1.3 : 0);

  // 2. Customs
  let cusScz = 6.8 + (heavyImport ? 1.6 : 0.5) + (markets.includes('eu_africa_fta') ? 1.0 : 0);
  let cusJaf = 7.4 + (markets.includes('mena_gcc') || markets.includes('asia_global') ? 1.4 : 0.5) - (markets.includes('uae_mainland') ? 0.9 : 0);

  // 3. Financial Incentives
  let finScz = 6.6 + (twoYears ? 1.4 : 0.2) + (jobs >= 100 ? 0.9 : 0) + (costPref === 'capex_opex_relief' ? 0.8 : 0);
  let finJaf = 5.4 + (costPref === 'speed_clearance' ? 1.3 : 0.4);

  // 4. Legislative & Administrative
  let legScz = 6.3 + (golden || scale === 'mega_strategic' ? 1.6 : 0.5);
  let legJaf = 8.4 + (repatriation ? 1.2 : 0.4);

  // 5. Operating Costs
  let opScz = 7.1 + (isIndustrial ? 1.2 : 0.3) + (jobs >= 150 ? 0.9 : 0.2) + (costPref === 'capex_opex_relief' ? 0.6 : 0);
  let opJaf = 6.4 + (costPref === 'speed_clearance' ? 1.6 : 0.3);

  // 6. Geography
  let geoScz = 7.8 + (markets.includes('eu_africa_fta') || markets.includes('egypt_domestic') ? 1.4 : 0.2);
  let geoJaf = 7.8 + (markets.includes('mena_gcc') || markets.includes('asia_global') ? 1.4 : 0.2);

  // 7. Infrastructure
  let infScz = 7.2 + (scale !== 'small_medium' && isIndustrial ? 1.5 : 0.4) + (infraNeed === 'industrial_land_port' ? 0.9 : 0);
  let infJaf = 7.8 + (seaAir || infraNeed === 'sea_air_multimodal' ? 1.5 : 0.4) + (infraNeed === 'bonded_warehouse_logistics' ? 0.9 : 0);

  // 8. Logistics
  let logScz = 6.8 + (activity === 'maritime_services' ? 1.4 : 0.4);
  let logJaf = 8.5 + (seaAir || activity === 'trade_reexport' || activity === 'logistics_sea_air' ? 1.2 : 0.4);

  // 9. Market Access
  let mktScz =
    5.6 +
    (markets.includes('eu_africa_fta') ? 2.1 : 0) +
    (markets.includes('egypt_domestic') || goal === 'domestic_egypt_access' ? 2.3 : 0) +
    (goal === 'industrial_localization' ? 0.7 : 0);
  let mktJaf =
    5.8 +
    (markets.includes('mena_gcc') ? 2.0 : 0) +
    (markets.includes('asia_global') ? 1.5 : 0) +
    (markets.includes('uae_mainland') ? 1.0 : 0) +
    (goal === 'reexport_hub' || goal === 'regional_hq' ? 0.9 : 0);

  const incMult = scoringConfig?.incentiveWeightMultiplier ?? 1;
  const logMult = scoringConfig?.logisticsWeightMultiplier ?? 1;
  const infMult = scoringConfig?.infrastructureWeightMultiplier ?? 1;

  const rawRows: Array<{
    key: InvestorPriorityKey;
    label: BilingualText;
    scz: number;
    jaf: number;
    mult?: number;
  }> = [
    { key: 'tax', label: { ar: 'الإعفاءات والخصومات الضريبية', en: 'Tax Incentives & Deductions' }, scz: clampTen(taxScz), jaf: clampTen(taxJaf), mult: incMult },
    { key: 'customs', label: { ar: 'الجمارك والاستيراد/التصدير', en: 'Customs & Input Exemptions' }, scz: clampTen(cusScz), jaf: clampTen(cusJaf), mult: incMult },
    { key: 'financial', label: { ar: 'الحوافز المالية والأراضي والتدريب', en: 'Financial, Land & Training Support' }, scz: clampTen(finScz), jaf: clampTen(finJaf), mult: incMult },
    { key: 'legislative_admin', label: { ar: 'التشريعات والتسهيلات الإدارية والتحويلات', en: 'Legal, Admin Speed & Repatriation' }, scz: clampTen(legScz), jaf: clampTen(legJaf) },
    { key: 'operating_costs', label: { ar: 'التكاليف التشغيلية والطاقة والعمالة', en: 'Operating, Energy & Labor Costs' }, scz: clampTen(opScz), jaf: clampTen(opJaf) },
    { key: 'geography', label: { ar: 'الموقع الاستراتيجي والممر الملاحي', en: 'Geographic Location & Trade Corridor' }, scz: clampTen(geoScz), jaf: clampTen(geoJaf) },
    { key: 'infrastructure', label: { ar: 'البنية التحتية والموانئ والمساحات', en: 'Ports, Land Scale & Infrastructure' }, scz: clampTen(infScz), jaf: clampTen(infJaf), mult: infMult },
    { key: 'logistics', label: { ar: 'الخدمات اللوجستية وسرعة الإفراج', en: 'Logistics Velocity & Clearance' }, scz: clampTen(logScz), jaf: clampTen(logJaf), mult: logMult },
    { key: 'market_access', label: { ar: 'النفاذ للأسواق المستهدفة واتفاقيات التجارة', en: 'Target Market Access & FTAs' }, scz: clampTen(mktScz), jaf: clampTen(mktJaf) },
  ];

  let totalWeight = 0;
  let sczWeightedSum = 0;
  let jafWeightedSum = 0;

  const dimensions: PriorityDimensionScore[] = rawRows.map((row) => {
    const baseW = Math.min(5, Math.max(1, Math.round(weights[row.key] ?? 3)));
    const w = Number((baseW * (row.mult ?? 1)).toFixed(2));
    totalWeight += w;
    const sczW = Number((row.scz * w).toFixed(1));
    const jafW = Number((row.jaf * w).toFixed(1));
    sczWeightedSum += sczW;
    jafWeightedSum += jafW;
    return {
      key: row.key,
      label: row.label,
      weight: baseW,
      sczoneRawScore: row.scz,
      jafzaRawScore: row.jaf,
      sczoneWeightedScore: sczW,
      jafzaWeightedScore: jafW,
    };
  });

  const safeWeight = Math.max(1, totalWeight);
  const clampPct = (v: number) => Math.min(100, Math.max(0, Number(v.toFixed(1))));
  const sczoneWeightedPct = clampPct(
    (sczWeightedSum / (safeWeight * 10)) * 100 + (scoringConfig?.sczoneCalibration ?? 0)
  );
  const jafzaWeightedPct = clampPct(
    (jafWeightedSum / (safeWeight * 10)) * 100 + (scoringConfig?.jafzaCalibration ?? 0)
  );

  return {
    dimensions,
    sczoneWeightedPct,
    jafzaWeightedPct,
    totalWeight: safeWeight,
  };
}

export interface DecisionAnalysisOptions {
  incentives?: IncentiveItem[];
  scoringConfig?: ScoringConfigValues;
  sources?: Record<string, SourceRef>;
}

export function analyzeProjectFit(
  input: InvestorProjectInput,
  options?: DecisionAnalysisOptions
): ZoneRecommendationResult {
  const activityProfile =
    ELIGIBLE_ACTIVITIES_DATA.find((a) => a.id === input.activityId) ??
    ELIGIBLE_ACTIVITIES_DATA[0];

  const matchedMarkets = TARGET_MARKETS_DATA.filter((m) =>
    input.targetMarkets.includes(m.id)
  );
  const effectiveMarkets =
    matchedMarkets.length > 0 ? matchedMarkets : [TARGET_MARKETS_DATA[0]];

  const { dimensions: weightedDimensions, sczoneWeightedPct, jafzaWeightedPct } =
    computeWeightedComparisonScores(input.priorities, input, options?.scoringConfig);

  const dimByKey = Object.fromEntries(
    weightedDimensions.map((d) => [d.key, d])
  ) as Record<InvestorPriorityKey, PriorityDimensionScore>;

  const avgGroup = (keys: InvestorPriorityKey[]) => {
    let wSum = 0;
    let sczSum = 0;
    let jafSum = 0;
    keys.forEach((k) => {
      const d = dimByKey[k];
      wSum += d.weight;
      sczSum += d.sczoneRawScore * d.weight;
      jafSum += d.jafzaRawScore * d.weight;
    });
    const safeW = Math.max(1, wSum);
    return {
      scz: Math.min(25, Math.max(0, Number(((sczSum / (safeW * 10)) * 25).toFixed(1)))),
      jaf: Math.min(25, Math.max(0, Number(((jafSum / (safeW * 10)) * 25).toFixed(1)))),
    };
  };

  const pTax = avgGroup(['tax']);
  const pMkt = avgGroup(['customs', 'market_access']);
  const pInf = avgGroup(['infrastructure', 'logistics', 'geography']);
  const pCost = avgGroup(['financial', 'operating_costs', 'legislative_admin']);

  const sczoneTotalScore = Math.round(sczoneWeightedPct);
  const jafzaTotalScore = Math.round(jafzaWeightedPct);
  const diff = Math.abs(sczoneTotalScore - jafzaTotalScore);

  const recommendedZone: ZoneRecommendationResult['recommendedZone'] =
    diff <= 5 ? 'dual_fit' : sczoneTotalScore > jafzaTotalScore ? 'sczone' : 'jafza';

  const marginLevel: ZoneRecommendationResult['marginLevel'] =
    diff >= 12 ? 'clear' : diff >= 6 ? 'moderate' : 'close';

  const criteriaBreakdown: CriterionScoreBreakdown[] = [
    {
      id: 'tax_exemptions',
      label: { ar: 'الحوافز الضريبية والإعفاءات', en: 'Tax Incentives & Exemptions' },
      sczoneScore: Math.round(pTax.scz),
      jafzaScore: Math.round(pTax.jaf),
      maxScore: 25,
      rationale: {
        ar:
          pTax.scz >= pTax.jaf
            ? `بأولوية ضريبية (${dimByKey.tax.weight}/5)، يعزز حجم الاستثمار أو التوجه الصناعي أثر خصم 50% من التكلفة الاستثمارية في SCZone (القطاع أ لمدة 7 سنوات) مع إعفاءات الدمغة.`
            : `بأولوية ضريبية (${dimByKey.tax.weight}/5)، يمنح الجوهر الاقتصادي والتوجه التصديري جافزا أفضلية مستمرة عبر ضريبة 0% على الدخل المؤهل و0% دخل شخصي.`,
        en:
          pTax.scz >= pTax.jaf
            ? `With Tax priority (${dimByKey.tax.weight}/5), CAPEX scale maximizes SCZone Sector A 50% deduction (up to 7 yrs) alongside stamp duty exemptions.`
            : `With Tax priority (${dimByKey.tax.weight}/5), economic substance unlocks JAFZA ongoing 0% Corporate Tax on Qualifying Income plus 0% personal tax.`,
      },
      sourceIds: ['egypt_investment_law_72_2017', 'uae_corp_tax_47_2022', 'sczone_law_83_2002'],
    },
    {
      id: 'customs_markets',
      label: { ar: 'الجمارك والنفاذ للأسواق المستهدفة', en: 'Customs & Target Market Access' },
      sczoneScore: Math.round(pMkt.scz),
      jafzaScore: Math.round(pMkt.jaf),
      maxScore: 25,
      rationale: {
        ar:
          pMkt.scz >= pMkt.jaf
            ? 'الأسواق المستهدفة (أوروبا/أفريقيا/السوق المصري) تستفيد مباشرة من اتفاقيات التجارة الحرة لـ SCZone واحتساب الجمارك على المكون الأجنبي فقط عند البيع المحلي.'
            : 'أسواق الخليج وإعادة التصدير العالمية بين الشرق والغرب تمنح جافزا ميزة واضحة عبر أكبر منطقة جمركية مغلقة وخدمات Onsite Customs.',
        en:
          pMkt.scz >= pMkt.jaf
            ? 'Your target markets (EU/Africa FTAs or Egypt domestic) align with SCZone ~2B FTA reach and foreign-component-only domestic customs.'
            : 'GCC and global East-West re-export targets favor JAFZA closed customs zone and Onsite Customs clearance.',
      },
      sourceIds: ['sczone_law_83_2002', 'mped_2025', 'jafza_official'],
    },
    {
      id: 'infrastructure_logistics',
      label: { ar: 'البنية التحتية والخدمات اللوجستية', en: 'Infrastructure & Logistics Fit' },
      sczoneScore: Math.round(pInf.scz),
      jafzaScore: Math.round(pInf.jaf),
      maxScore: 25,
      rationale: {
        ar:
          pInf.jaf > pInf.scz
            ? 'الاحتياج إلى سرعة الربط البحري-الجوي (Sea-Air Corridor) أو منظومة المقار والتوزيع يرفع ملاءمة ميناء جبل علي ومطار آل مكتوم للشحن.'
            : 'تناسب مساحات SCZone الصناعية (455 كم²) وشبكة الموانئ الستة (بما فيها السخنة بإدارة DP World) متطلبات التوطين والإنتاج.',
        en:
          pInf.jaf > pInf.scz
            ? 'Need for integrated Sea-Air freight or multinational hub density aligns strongly with Jebel Ali Port and Al Maktoum Cargo Airport.'
            : 'SCZone 455 sq km industrial clusters and 6 seaports (including DP World Sokhna) directly support industrial localization scale.',
      },
      sourceIds: ['mped_2025', 'jafza_official'],
    },
    {
      id: 'costs_governance',
      label: { ar: 'التكاليف المالية والحوكمة الإدارية', en: 'Financial Costs & Admin Governance' },
      sczoneScore: Math.round(pCost.scz),
      jafzaScore: Math.round(pCost.jaf),
      maxScore: 25,
      rationale: {
        ar:
          pCost.scz >= pCost.jaf
            ? 'بدء الإنتاج خلال عامين (رد 50% من قيمة الأرض) وكثافة العمالة أو الرخصة الذهبية تمنح SCZone ميزة في خفض التكلفة التأسيسية والتشغيلية.'
            : 'الأولوية القصوى لسرعة التأسيس والنافذة الإدارية الموحدة وحرية تحويل الأرباح واستقرار التشريعات منذ 1985 ترجّح كفة جافزا.',
        en:
          pCost.scz >= pCost.jaf
            ? '2-year production launch (50% land refund), labor scale, and Golden License give SCZone stronger upfront/operating cost relief.'
            : 'Priority on rapid portal licensing, unrestricted profit repatriation, and four-decade regulatory continuity favors JAFZA.',
      },
      sourceIds: ['egypt_investment_law_72_2017', 'sczone_law_83_2002', 'jafza_official', 'uae_corp_tax_47_2022'],
    },
  ];

  const activeIncentives = options?.incentives ?? INCENTIVES_DATA;
  const activeSources = options?.sources ?? RESEARCH_SOURCES;

  const incentiveEvaluations = activeIncentives.map((inc) =>
    evaluateSingleIncentive(inc, input, activeSources)
  );
  const orderWeight: Record<IncentiveApplicabilityStatus, number> = {
    applicable: 0,
    conditional: 1,
    not_applicable: 2,
  };
  incentiveEvaluations.sort(
    (a, b) => orderWeight[a.applicability] - orderWeight[b.applicability]
  );

  const primaryReasons: ZoneRecommendationResult['primaryReasons'] = [];
  const caveatsAndRisks: ZoneRecommendationResult['caveatsAndRisks'] = [];

  if (recommendedZone === 'sczone' || recommendedZone === 'dual_fit') {
    if (
      input.activityId === 'green_energy' ||
      input.activityId === 'heavy_manufacturing' ||
      input.activityId === 'pharma_medical' ||
      input.activityId === 'textiles_consumer'
    ) {
      primaryReasons.push({
        title: { ar: 'تطابق قوي مع القطاعات الصناعية الـ 21 في SCZone', en: 'Strong Fit with SCZone 21 Priority Sectors' },
        detail: {
          ar: `يندرج نشاط «${activityProfile.label.ar}» ضمن الأولويات التنموية لـ SCZone، مما يدعم الحصول على أراضٍ صناعية بحق انتفاع 50 عامًا وإعفاء جمركي 0% على الآلات والخامات.`,
          en: `"${activityProfile.label.en}" aligns with SCZone core industrial priorities, supporting 50-year land usufruct and 0% customs on machinery and raw materials.`,
        },
        sourceIds: ['mped_2025', 'sczone_law_83_2002'],
      });
    }
    if (input.productionWithinTwoYears || input.capexUsd >= 5000000) {
      primaryReasons.push({
        title: { ar: 'تعظيم الاستفادة من خصم 50% CAPEX ورد 50% من الأرض', en: 'High Value from 50% CAPEX Deduction & Land Refund' },
        detail: {
          ar: 'يتيح قانون 72/2017 خصم 50% من التكلفة الاستثمارية من صافي الأرباح (حتى 80% من رأس المال المدفوع لـ 7 سنوات)، ورد 50% من قيمة الأرض الصناعية عند التشغيل خلال عامين.',
          en: 'Law 72/2017 enables a 50% investment cost tax deduction (up to 80% paid-up capital for 7 yrs) and a 50% industrial land refund if production begins within 2 years.',
        },
        sourceIds: ['egypt_investment_law_72_2017'],
      });
    }
    if (input.targetMarkets.includes('eu_africa_fta') || input.targetMarkets.includes('egypt_domestic')) {
      primaryReasons.push({
        title: { ar: 'ميزة النفاذ التفضيلي لاتفاقيات التجارة الحرة والسوق المصري', en: 'Preferential FTA Reach & Domestic Component Rule' },
        detail: {
          ar: 'تتيح SCZone نفاذًا جمركيًا تفضيليًا لأكثر من ملياري مستهلك (EU / COMESA / GAFTA / QIZ)، مع فرض الجمارك على المكون الأجنبي فقط عند البيع داخل مصر.',
          en: 'SCZone unlocks FTA access to ~2B consumers (EU / COMESA / GAFTA / QIZ) while limiting Egyptian domestic-sale customs strictly to imported foreign components.',
        },
        sourceIds: ['mped_2025', 'sczone_law_83_2002'],
      });
    }
  }

  if (recommendedZone === 'jafza' || recommendedZone === 'dual_fit') {
    if (
      input.activityId === 'trade_reexport' ||
      input.activityId === 'logistics_sea_air' ||
      input.activityId === 'tech_datacenters' ||
      input.primaryGoal === 'reexport_hub' ||
      input.primaryGoal === 'regional_hq'
    ) {
      primaryReasons.push({
        title: { ar: 'منظومة جافزا الرائدة لإعادة التصدير والمقار الإقليمية', en: 'JAFZA Flagship Re-Export & Regional HQ Ecosystem' },
        detail: {
          ar: 'تضم جافزا أكثر من 11,000 شركة من 157 دولة (بينها 100+ شركة Fortune 500، سبتمبر 2025) وتوفر جاهزية فورية ضمن منظومة DP World.',
          en: 'JAFZA hosts 11,000+ firms from 157 countries (incl. 100+ Fortune 500, Sept 2025) with turnkey DP World port-to-warehouse integration.',
        },
        sourceIds: ['jafza_official'],
      });
    }
    if (input.freeZoneSubstanceReady || input.taxPriority === 'ongoing_zero_qualifying') {
      primaryReasons.push({
        title: { ar: 'ضريبة شركات 0% مستمرة على الدخل المؤهل و0% دخل شخصي', en: 'Ongoing 0% Tax on Qualifying Income & 0% Personal Tax' },
        detail: {
          ar: 'بموجب المرسوم بقانون اتحادي 47/2022، تستفيد الشركات المؤهلة المستوفية للجوهر الاقتصادي من 0% ضريبة شركات على الدخل المؤهل دون حد زمني بـ 7 سنوات.',
          en: 'Under UAE Decree-Law 47/2022, Qualifying Free Zone Persons with economic substance retain 0% corporate tax on Qualifying Income beyond fixed 7-year windows.',
        },
        sourceIds: ['uae_corp_tax_47_2022'],
      });
    }
    if (input.needsSeaAirCorridor || input.targetMarkets.includes('mena_gcc') || input.unrestrictedRepatriationPriority) {
      primaryReasons.push({
        title: { ar: 'سرعة الربط البحري-الجوي (Sea-Air) وحرية تحويل الأرباح', en: 'Turnkey Sea-Air Corridor & Unrestricted Repatriation' },
        detail: {
          ar: 'الربط المباشر بين ميناء جبل علي ومطار آل مكتوم للشحن مع خدمات Onsite Customs وحرية تحويل رؤوس الأموال والأرباح دون قيود يقلل مخاطر وزمن الإمداد.',
          en: 'Direct adjacency between Jebel Ali Port and Al Maktoum Cargo Airport with Onsite Customs and unrestricted capital repatriation minimizes operational friction.',
        },
        sourceIds: ['jafza_official', 'uae_corp_tax_47_2022'],
      });
    }
  }

  if (primaryReasons.length < 2) {
    primaryReasons.push({
      title: { ar: 'توازن المزايا التنظيمية والجمركية في المنطقتين', en: 'Balanced Customs & Regulatory Alignment' },
      detail: {
        ar: 'تمنح كلتا المنطقتين ملكية أجنبية 100% وإطارًا جمركيًا خاصًا، مع تفوق SCZone في المساحة والخصم الرأسمالي وتفوق جافزا في النضج اللوجستي.',
        en: 'Both zones permit 100% foreign ownership and special customs treatment; SCZone excels in industrial scale & capex deductions while JAFZA excels in logistics velocity.',
      },
      sourceIds: ['sczone_law_83_2002', 'jafza_official'],
    });
  }

  if (recommendedZone === 'sczone' || recommendedZone === 'dual_fit') {
    caveatsAndRisks.push({
      title: { ar: 'الحوافز المالية الإضافية (المادة 38 مكررًا أ) جوازية وليست تلقائية', en: 'Art. 38 bis A Financial Grants Are Discretionary' },
      detail: {
        ar: 'تخفيض أسعار الطاقة ورد المرافق ودعم التأمينات يتطلب قرارًا من مجلس الوزراء بعد بدء التشغيل، كما يجب التحقق الدوري من القواعد الضريبية اللاحقة.',
        en: 'Discounted energy, utility refunds, and social-insurance support require discretionary Cabinet approval; verify active tax circulars prior to commitment.',
      },
      sourceIds: ['egypt_investment_law_72_2017', 'sczone_law_83_2002'],
    });
    if (input.targetMarkets.includes('egypt_domestic')) {
      caveatsAndRisks.push({
        title: { ar: 'ضوابط الإفراج الجمركي للسوق المحلي المصري', en: 'Domestic Market Customs on Foreign Components' },
        detail: {
          ar: 'المبيعات المتجهة للسوق المصري تخضع للجمارك على المكونات الأجنبية المستوردة ولا تشملها نسبة 0% قيمة مضافة المخصصة للصادرات.',
          en: 'Goods entering Egypt mainland incur customs on imported foreign component content and do not qualify for 0% export VAT.',
        },
        sourceIds: ['sczone_law_83_2002'],
      });
    }
  }

  if (recommendedZone === 'jafza' || recommendedZone === 'dual_fit') {
    caveatsAndRisks.push({
      title: { ar: 'ضوابط الجوهر الاقتصادي وضريبة 9% على الدخل غير المؤهل', en: 'Economic Substance & 9% Tax on Non-Qualifying Income' },
      detail: {
        ar: 'الإعفاء 0% منذ يونيو 2023 مشروط بالحفاظ على الجوهر الاقتصادي وحصر الإيراد في الأنشطة المؤهلة؛ أي دخل غير مؤهل أو بيع غير مؤهل للبر الرئيسي يخضع لضريبة 9%.',
        en: 'The 0% rate since June 2023 requires strict UAE economic substance and Qualifying Income compliance; non-qualifying revenues incur 9% corporate tax.',
      },
      sourceIds: ['uae_corp_tax_47_2022'],
    });
    caveatsAndRisks.push({
      title: { ar: 'غياب المنح النقدية المباشرة وتفاصيل السلاسل السنوية المفصولة', en: 'No Published Direct Cash Subsidies & Aggregate Indicators' },
      detail: {
        ar: 'لا تنشر جافزا برنامج منح نقدية أو خصم أراضٍ مباشر، كما أن تعريفة الإيجارات والتراخيص الفعلية تتطلب عرض أسعار رسمي حسب المساحة ونوع النشاط.',
        en: 'JAFZA does not publish direct cash subsidies or free-land refunds, and exact unit lease/licensing schedules require an official quote.',
      },
      sourceIds: ['jafza_official'],
    });
  }

  // Profile completeness & inconclusive handling (strict zero-default check)
  const profileGaps: BilingualText[] = [];
  let filledChecks = 2; // activityId & primaryGoal are selected
  const totalChecks = 10;

  if (input.capexUsd > 0) filledChecks += 1;
  else {
    profileGaps.push({
      ar: 'لم يتم إدخال رأس المال الفعلي للمشروع بعد — أدخل ميزانيتك بدقة للحصول على تقييم مالي موثق.',
      en: 'Actual project budget/CAPEX has not been entered yet — enter your real capital for accurate evaluation.',
    });
  }

  if (input.expectedJobs > 0) filledChecks += 1;

  if (input.projectName.trim().length > 0) filledChecks += 1;
  else {
    profileGaps.push({
      ar: 'لم يتم إدخال اسم محدد للمشروع في الملف الاستثماري.',
      en: 'Specific project name is not specified yet in the Investor Profile.',
    });
  }

  if (input.productsServices && input.productsServices.trim().length > 0) filledChecks += 1;
  else {
    profileGaps.push({
      ar: 'لم يتم تحديد وصف المنتجات أو الخدمات المستهدفة للتصنيف الدقيق للنشاط والجمارك.',
      en: 'Products/services description is blank; specifying core SKUs/services improves tariff & qualification matching.',
    });
  }

  if (input.projectDescription && input.projectDescription.trim().length > 0) filledChecks += 1;
  if (input.transportRequirements?.trim() || input.shippingRequirements?.trim() || input.portAccessNeed?.trim()) {
    filledChecks += 1;
  }

  if (input.targetMarkets.length > 0) filledChecks += 1;
  else {
    profileGaps.push({
      ar: 'لم يتم اختيار أسواق مستهدفة محددة.',
      en: 'No target geographic markets were selected.',
    });
  }

  if (input.projectScale && input.infrastructureNeed) filledChecks += 1;

  const dataCompletenessPct = Math.round((filledChecks / totalChecks) * 100);

  const missingDataGaps: DataGapItem[] = OFFICIAL_DATA_GAPS_REGISTRY.filter((gap) => {
    if (gap.id === 'gap-discretionary-grants-registry' && recommendedZone === 'jafza' && diff >= 12) {
      return false;
    }
    return true;
  });

  const competingObjectives =
    input.targetMarkets.includes('egypt_domestic') &&
    (input.needsSeaAirCorridor || input.targetMarkets.includes('mena_gcc'));

  const isInconclusive =
    profileGaps.length >= 2 || (diff <= 4 && competingObjectives);

  const inconclusiveReason: BilingualText | undefined = isInconclusive
    ? profileGaps.length >= 2
      ? {
          ar: 'النتيجة أولية فقط لعدم اكتمال بيانات الملف الاستثماري (اسم المشروع أو وصف المنتجات/الخدمات). أكمل الحقول لرفع دقة الحسم.',
          en: 'Preliminary result only: Investor Profile fields (project name or products/services scope) are incomplete. Complete all fields to sharpen the verdict.',
        }
      : {
          ar: 'النتيجة غير حاسمة رقميًا بسبب تقارب الدرجات وتعارض الأهداف المكانية (الجمع بين السوق المصري والربط الجوي-الخليجي). قد يناسبك نموذج التشغيل المزدوج.',
          en: 'Numerically close trade-off caused by competing spatial goals (Egyptian domestic access + Sea-Air GCC hub). A Dual-Hub architecture should be evaluated.',
        }
    : undefined;

  const citedIds = new Set<string>();
  criteriaBreakdown.forEach((c) => c.sourceIds.forEach((id) => citedIds.add(id)));
  primaryReasons.forEach((r) => r.sourceIds.forEach((id) => citedIds.add(id)));
  caveatsAndRisks.forEach((c) => c.sourceIds.forEach((id) => citedIds.add(id)));
  missingDataGaps.forEach((g) => g.sourceIds.forEach((id) => citedIds.add(id)));
  activityProfile.sourceIds.forEach((id) => citedIds.add(id));
  effectiveMarkets.forEach((m) => m.sourceIds.forEach((id) => citedIds.add(id)));

  const citedSources = Array.from(citedIds)
    .map((id) => activeSources[id] ?? RESEARCH_SOURCES[id])
    .filter((s): s is SourceRef => Boolean(s));

  const targetZoneForCalc = recommendedZone === 'jafza' ? 'jafza' : 'sczone';
  const useSectorAShield =
    targetZoneForCalc === 'sczone' &&
    (input.activityId !== 'trade_reexport' || input.taxPriority === 'capex_deduction');
  const suggestedTaxRate =
    targetZoneForCalc === 'jafza'
      ? input.freeZoneSubstanceReady && !input.targetMarkets.includes('uae_mainland')
        ? 0
        : 9
      : 22.5;

  const baseCapex = Math.max(0, input.capexUsd);
  const outCurrency: CurrencyCode = input.currency ?? 'USD';
  const fx = FX_MULTIPLIER_FROM_USD[outCurrency] ?? 1;

  const headline =
    recommendedZone === 'sczone'
      ? {
          ar: 'التوصية الأساسية: المنطقة الاقتصادية لقناة السويس (SCZone)',
          en: 'Primary Recommendation: Suez Canal Economic Zone (SCZone)',
        }
      : recommendedZone === 'jafza'
        ? {
            ar: 'التوصية الأساسية: المنطقة الحرة بجبل علي (JAFZA)',
            en: 'Primary Recommendation: Jebel Ali Free Zone (JAFZA)',
          }
        : {
            ar: 'توصية متقاربة: ملاءمة مزدوجة مع أولوية تشغيلية حسب اختيارك',
            en: 'Dual-Hub Fit: Close Trade-Off Between SCZone & JAFZA',
          };

  const budgetNoteAr =
    input.capexUsd > 0
      ? `بحجم استثمار $${input.capexUsd.toLocaleString('en-US')}`
      : 'بحسب نوع النشاط المختار (لم يُدخل رأس المال بعد)';
  const budgetNoteEn =
    input.capexUsd > 0
      ? `($${input.capexUsd.toLocaleString('en-US')} CAPEX)`
      : '(budget not yet entered)';

  const executiveSummary =
    recommendedZone === 'sczone'
      ? {
          ar: `بناءً على بيانات مشروع «${input.projectName || activityProfile.label.ar}» وأوزان الأولويات التسع ${budgetNoteAr}، تتفوق SCZone (${sczoneTotalScore}/100 مقابل ${jafzaTotalScore}/100) بفضل مواءمة النشاط الصناعي، وخصم 50% من التكلفة الاستثمارية، وحزمة النفاذ لاتفاقيات التجارة الحرة أو السوق المصري.`,
          en: `Based on "${input.projectName || activityProfile.label.en}" ${budgetNoteEn} and your 9 weighted priorities, SCZone leads (${sczoneTotalScore}/100 vs. ${jafzaTotalScore}/100) driven by industrial priority fit, 50% CAPEX tax deduction, and FTA/domestic access.`,
        }
      : recommendedZone === 'jafza'
        ? {
            ar: `بناءً على بيانات مشروع «${input.projectName || activityProfile.label.ar}» وأوزان الأولويات التسع ${budgetNoteAr}، تتفوق جافزا (${jafzaTotalScore}/100 مقابل ${sczoneTotalScore}/100) بفضل نظام ضريبة 0% على الدخل المؤهل، ومنظومة الربط البحري-الجوي وخدمات Onsite Customs، وحرية تحويل الأرباح.`,
            en: `Based on "${input.projectName || activityProfile.label.en}" ${budgetNoteEn} and your 9 weighted priorities, JAFZA leads (${jafzaTotalScore}/100 vs. ${sczoneTotalScore}/100) via 0% Qualifying Income tax, turnkey Sea-Air Onsite Customs integration, and unrestricted profit repatriation.`,
          }
        : {
            ar: `تتقارب ملاءمة المنطقتين لمشروعك (SCZone: ${sczoneTotalScore}/100 مقابل JAFZA: ${jafzaTotalScore}/100). إذا كانت أولويتك خفض التكلفة الرأسمالية والتصنيع للسوق الأوروبي/الأفريقي والمصري فاختر SCZone، وإذا كانت الأولوية لسرعة إعادة التصدير الخليجي والضريبة الصفرية الدائمة فاختر JAFZA.`,
            en: `Both hubs show close priority alignment (SCZone ${sczoneTotalScore}/100 vs. JAFZA ${jafzaTotalScore}/100). Prioritize SCZone for CAPEX relief and EU/Africa/Egypt manufacturing, or JAFZA for GCC/global Sea-Air re-export and ongoing 0% qualifying tax.`,
          };

  const recommendedSubHub =
    recommendedZone === 'jafza'
      ? activityProfile.jafzaCluster
      : activityProfile.sczoneCluster;

  const alternativeRoleNote =
    recommendedZone === 'sczone'
      ? {
          ar: `دور بديل أو مكمّل لـ JAFZA: يمكن استخدام جافزا كمركز توزيع ومقر إقليمي لمبيعات الخليج وآسيا (${activityProfile.jafzaCluster.ar}) مع تركيز التصنيع في SCZone.`,
          en: `Complementary JAFZA role: JAFZA (${activityProfile.jafzaCluster.en}) can serve as a regional GCC/Asia distribution & HQ hub paired with manufacturing in SCZone.`,
        }
      : {
          ar: `دور بديل أو مكمّل لـ SCZone: إذا احتجت مستقبلاً للتوسع الصناعي كثيف المساحة أو التصدير بتعريفة تفضيلية لأوروبا وأفريقيا، تبرز ${activityProfile.sczoneCluster.ar}.`,
          en: `Complementary SCZone role: If future expansion requires large industrial land or EU/Africa FTA origin access, consider ${activityProfile.sczoneCluster.en}.`,
        };

  return {
    recommendedZone,
    marginLevel,
    sczoneTotalScore,
    jafzaTotalScore,
    headline,
    executiveSummary,
    recommendedSubHub,
    alternativeRoleNote,
    criteriaBreakdown,
    weightedDimensions,
    primaryReasons,
    caveatsAndRisks,
    incentiveEvaluations,
    matchedCosts: COST_FACTORS_DATA,
    matchedMarkets: effectiveMarkets,
    activityProfile,
    citedSources,
    dataCompletenessPct,
    profileGaps,
    missingDataGaps,
    isInconclusive,
    inconclusiveReason,
    calculatorSeed: {
      name: input.projectName.trim() || activityProfile.label.en,
      zoneId: targetZoneForCalc,
      sector: activityProfile.label.en,
      currency: outCurrency,
      initialInvestment: baseCapex > 0 ? Math.round(baseCapex * fx) : 0,
      taxRatePct: suggestedTaxRate,
      useSectorAShield,
    },
  };
}

export function compareDecisionScenarios(
  baselineInput: InvestorProjectInput,
  simulatedInput: InvestorProjectInput,
  options?: DecisionAnalysisOptions
): WhatIfComparisonResult {
  const baseline = analyzeProjectFit(baselineInput, options);
  const simulated = analyzeProjectFit(simulatedInput, options);

  const zoneFlipped = baseline.recommendedZone !== simulated.recommendedZone;
  const sczoneDelta = Number((simulated.sczoneTotalScore - baseline.sczoneTotalScore).toFixed(1));
  const jafzaDelta = Number((simulated.jafzaTotalScore - baseline.jafzaTotalScore).toFixed(1));

  const criterionDeltas = simulated.criteriaBreakdown.map((simC) => {
    const baseC =
      baseline.criteriaBreakdown.find((c) => c.id === simC.id) ?? simC;
    return {
      id: simC.id,
      label: simC.label,
      sczoneDelta: Number((simC.sczoneScore - baseC.sczoneScore).toFixed(1)),
      jafzaDelta: Number((simC.jafzaScore - baseC.jafzaScore).toFixed(1)),
    };
  });

  const baseEvalMap = new Map(
    baseline.incentiveEvaluations.map((e) => [e.incentive.id, e])
  );
  const shiftedIncentives: ShiftedIncentiveSummary[] = [];

  simulated.incentiveEvaluations.forEach((simEval) => {
    const baseEval = baseEvalMap.get(simEval.incentive.id);
    if (baseEval && baseEval.applicability !== simEval.applicability) {
      shiftedIncentives.push({
        incentiveId: simEval.incentive.id,
        name: simEval.incentive.name,
        zoneId: simEval.incentive.zoneId,
        fromStatus: baseEval.applicability,
        toStatus: simEval.applicability,
      });
    }
  });

  const causalSummary: BilingualText[] = [];

  if (baselineInput.activityId !== simulatedInput.activityId) {
    causalSummary.push({
      ar: `تغيير النشاط الاقتصادي من «${baseline.activityProfile.label.ar}» إلى «${simulated.activityProfile.label.ar}» أعاد توزيع أولوية البنية التحتية والحوافز القطاعية.`,
      en: `Switching sector from "${baseline.activityProfile.label.en}" to "${simulated.activityProfile.label.en}" shifted sectoral cluster and infrastructure alignment.`,
    });
  }

  if (baselineInput.capexUsd !== simulatedInput.capexUsd) {
    causalSummary.push({
      ar: `تعديل رأس المال الاستثماري من $${baselineInput.capexUsd.toLocaleString('en-US')} إلى $${simulatedInput.capexUsd.toLocaleString('en-US')} غيّر جدوى خصم 50% CAPEX وأهلية الرخصة الذهبية.`,
      en: `Adjusting CAPEX from $${baselineInput.capexUsd.toLocaleString('en-US')} to $${simulatedInput.capexUsd.toLocaleString('en-US')} impacted 50% CAPEX deduction impact and Golden License eligibility.`,
    });
  }

  if (baselineInput.needsSeaAirCorridor !== simulatedInput.needsSeaAirCorridor) {
    causalSummary.push({
      ar: simulatedInput.needsSeaAirCorridor
        ? 'تفعيل شرط الشحن البحري-الجوي الفوري (Sea-Air Corridor) رفع نقاط ميناء جبل علي ومطار آل مكتوم في جافزا.'
        : 'إلغاء اشتراط الممر البحري-الجوي خفّض أفضلية جافزا اللوجستية وأبرز مساحات الموانئ الستة في SCZone.',
      en: simulatedInput.needsSeaAirCorridor
        ? 'Enabling immediate Sea-Air Corridor requirements boosted JAFZA Jebel Ali Port & Al Maktoum Cargo Airport score.'
        : 'Removing the strict Sea-Air requirement reduced JAFZA logistics premium and favored SCZone 6-port industrial scale.',
    });
  }

  const baseMarkets = [...baselineInput.targetMarkets].sort().join(',');
  const simMarkets = [...simulatedInput.targetMarkets].sort().join(',');
  if (baseMarkets !== simMarkets) {
    causalSummary.push({
      ar: 'تعديل الأسواق المستهدفة غيّر وزن اتفاقيات التجارة الحرة / السوق المصري لصالح SCZone مقابل مركز إعادة التصدير الخليجي/الآسيوي في جافزا.',
      en: 'Changing target markets re-balanced Egypt/EU-Africa FTA preferences against GCC/Asia re-export reach.',
    });
  }

  if (sczoneDelta !== 0 || jafzaDelta !== 0) {
    causalSummary.push({
      ar: `صافي التغير في التقييم العام: SCZone (${sczoneDelta >= 0 ? `+${sczoneDelta}` : sczoneDelta} نقطة) مقابل JAFZA (${jafzaDelta >= 0 ? `+${jafzaDelta}` : jafzaDelta} نقطة)${zoneFlipped ? ' — مما أدى إلى انعكاس التوصية النهائية.' : '.'}`,
      en: `Net score shift: SCZone (${sczoneDelta >= 0 ? `+${sczoneDelta}` : sczoneDelta} pts) vs. JAFZA (${jafzaDelta >= 0 ? `+${jafzaDelta}` : jafzaDelta} pts)${zoneFlipped ? ' — triggering a verdict flip.' : '.'}`,
    });
  }

  if (causalSummary.length === 0) {
    causalSummary.push({
      ar: 'لم تتغير المدخلات الرئيسية بين السيناريو الأساسي وسيناريو المحاكاة.',
      en: 'Core scenario parameters remained unchanged between Baseline and What-If runs.',
    });
  }

  return {
    baseline,
    simulated,
    zoneFlipped,
    sczoneDelta,
    jafzaDelta,
    criterionDeltas,
    shiftedIncentives,
    causalSummary,
  };
}

export function evaluateMicroInvestorOptions(input: MicroInvestorInput): MicroChannelEvaluation[] {
  const budgetEgpEquivalent =
    input.currency === 'EGP'
      ? input.budgetAmount
      : input.currency === 'AED'
        ? input.budgetAmount * (50 / 3.6725)
        : input.budgetAmount * 50;

  return (MICRO_INVESTMENT_CHANNELS as unknown as MicroInvestmentChannel[])
    .map((channel) => {
      const currencySupported =
        channel.supportedCurrencies.includes(input.currency) || input.currency === 'USD';
      const meetsMin = budgetEgpEquivalent >= channel.minAmountEgp;
      let score = 55;

      if (!meetsMin && input.budgetAmount > 0) {
        score -= 38;
      } else if (meetsMin) {
        score += 15;
      }

      if (input.currency === 'AED' && channel.id === 'uae_retail_regulated') {
        score += 25;
      } else if (input.currency === 'EGP' && channel.id === 'uae_retail_regulated') {
        score -= 22;
      }

      if (input.goal === 'capital_preservation_income') {
        if (channel.id === 'egypt_bank_cds' || channel.id === 'uae_retail_regulated') score += 20;
        if (channel.id === 'egypt_tbills') score += 16;
        if (channel.id === 'fra_mutual_funds') score += 12;
        if (channel.id === 'msmeda_micro_enterprise') score -= 18;
      } else if (input.goal === 'balanced_growth') {
        if (channel.id === 'fra_mutual_funds') score += 22;
        if (channel.id === 'egypt_bank_cds' || channel.id === 'uae_retail_regulated') score += 10;
        if (channel.id === 'regulated_gold') score += 8;
      } else if (input.goal === 'inflation_hedge') {
        if (channel.id === 'regulated_gold') score += 26;
        if (channel.id === 'fra_mutual_funds') score += 16;
      } else if (input.goal === 'micro_business_launch') {
        if (channel.id === 'msmeda_micro_enterprise') score += 28;
        if (channel.id === 'fra_mutual_funds') score += 6;
      }

      if (input.liquidityNeed === 'anytime') {
        if (channel.id === 'fra_mutual_funds' || channel.id === 'regulated_gold') score += 12;
        if (channel.id === 'egypt_bank_cds') score -= 10;
      } else if (input.liquidityNeed === 'long_3y_plus') {
        if (channel.id === 'egypt_bank_cds' || channel.id === 'regulated_gold') score += 10;
      }

      if (input.riskTolerance === 'low') {
        if (channel.riskLevel === 'low') score += 12;
        if (channel.riskLevel === 'high') score -= 22;
      } else if (input.riskTolerance === 'high') {
        if (channel.riskLevel === 'high' || channel.riskLevel === 'moderate') score += 10;
      }

      if (input.wantsIslamicSharia && !channel.shariaOptionAvailable) {
        score -= 35;
      }

      if (!currencySupported) score -= 15;

      const clampedScore = Math.min(98, Math.max(12, Math.round(score)));

      const eligibleForBudget = input.budgetAmount <= 0 ? true : meetsMin;

      const eligibilityReason: BilingualText = !eligibleForBudget
        ? {
            ar: `المبلغ المدخل (${input.budgetAmount.toLocaleString('en-US')} ${input.currency}) أقل من الحد الأدنى الرسمي لهذه الأداة (${channel.minAmountEgp.toLocaleString('en-US')} ج.م). البديل المناسب لميزانيتك هو الصناديق النقدية أو الشهادات المرخصة.`,
            en: `Entered budget (${input.budgetAmount.toLocaleString('en-US')} ${input.currency}) is below the official ${channel.minAmountEgp.toLocaleString('en-US')} EGP minimum for this vehicle.`,
          }
        : {
            ar: `ميزانيتك متوافقة مع الحد الأدنى الرسمي (${channel.minAmountEgp.toLocaleString('en-US')} ج.م فأكثر) وتخضع لإشراف ${channel.regulator.ar}.`,
            en: `Your budget meets the official entry threshold (${channel.minAmountEgp.toLocaleString('en-US')} EGP+) under ${channel.regulator.en}.`,
          };

      const keyCaution: BilingualText =
        channel.id === 'egypt_tbills'
          ? {
              ar: 'يخضع العائد لضريبة 20% من المنبع ولا يُقبل في العطاء الأولي بأقل من 25,000 ج.م.',
              en: 'Subject to 20% withholding tax and 25,000 EGP primary auction minimum.',
            }
          : channel.id === 'msmeda_micro_enterprise'
            ? {
                ar: 'العائد غير مضمون ويتطلب دراسة تكاليف التشغيل والمبيعات الواقعية عبر الحاسبة.',
                en: 'Returns are not guaranteed and require realistic sales/OpEx validation in the Calculator.',
              }
            : channel.id === 'regulated_gold'
              ? {
                  ar: 'لا يدر عائدًا دوريًا ويتحمل مصنعية الشراء، لذا يُفضل للاحتفاظ المتوسط/الطويل.',
                  en: 'Generates no coupon income and carries making spreads; suited to medium/long holding.',
                }
              : {
                  ar: 'النسب والعوائد متغيرة وتُصدر دوريًا من الجهة الرسمية — تحقق من السعر المنشور اليوم قبل التنفيذ.',
                  en: 'Rates change periodically — verify today’s official published terms before committing.',
                };

      return {
        channel,
        eligibleForBudget,
        fitScore: clampedScore,
        eligibilityReason,
        keyCaution,
      };
    })
    .sort((a, b) => {
      if (a.eligibleForBudget !== b.eligibleForBudget) return a.eligibleForBudget ? -1 : 1;
      return b.fitScore - a.fitScore;
    });
}

