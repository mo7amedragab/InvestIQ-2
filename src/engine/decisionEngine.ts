import {
  COST_FACTORS_DATA,
  ELIGIBLE_ACTIVITIES_DATA,
  INCENTIVES_DATA,
  OFFICIAL_DATA_GAPS_REGISTRY,
  RESEARCH_SOURCES,
  TARGET_MARKETS_DATA,
} from '../data/researchData';
import { formatMoney } from '../utils/money';
import { DIMENSION_FORMULAS, factFor } from '../data/scoringFacts';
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
  PriorityDimensionScore,
  ProjectScaleId,
  ScoringConfigValues,
  ShiftedIncentiveSummary,
  SourceRef,
  WhatIfComparisonResult,
  ZoneId,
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

/** Project size band derived from the capital the investor actually entered. */
export function deriveProjectScale(capexUsd: number): ProjectScaleId {
  if (!Number.isFinite(capexUsd) || capexUsd < 5000000) return 'small_medium';
  if (capexUsd < 25000000) return 'large';
  return 'mega_strategic';
}

export const DEFAULT_INVESTOR_PROFILE: InvestorProjectInput = {
  projectName: '',
  activityId: 'green_energy',
  primaryGoal: 'industrial_localization',
  targetMarkets: [],
  capexUsd: 0,
  currency: 'USD',
  productsServices: '',
  infrastructureNeed: 'industrial_land_port',
  expectedJobs: 0,
  productionWithinTwoYears: false,
  strategicGoldenLicense: false,
  importsHeavyEquipment: false,
  needsSeaAirCorridor: false,
  costSensitivity: 'balanced',
  taxPriority: 'balanced',
  freeZoneSubstanceReady: false,
  unrestrictedRepatriationPriority: false,
  priorities: {
    tax: 4,
    customs: 4,
    financial: 4,
    legislative_admin: 3,
    operating_costs: 4,
    geography: 4,
    infrastructure: 5,
    logistics: 3,
    market_access: 4,
  },
  customNotes: '',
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

const DEFAULT_PRIORITY_LABELS: Record<InvestorPriorityKey, { ar: string; en: string }> = {
  tax: { ar: 'الضرائب', en: 'Tax' },
  customs: { ar: 'الجمارك', en: 'Customs' },
  financial: { ar: 'الحوافز المالية', en: 'Financial incentives' },
  legislative_admin: { ar: 'التشريعات والإجراءات', en: 'Legislative & administrative' },
  operating_costs: { ar: 'التكاليف التشغيلية', en: 'Operating costs' },
  geography: { ar: 'الموقع الجغرافي', en: 'Geography' },
  infrastructure: { ar: 'البنية التحتية', en: 'Infrastructure' },
  logistics: { ar: 'الخدمات اللوجستية', en: 'Logistics' },
  market_access: { ar: 'النفاذ للأسواق', en: 'Market access' },
};

export function computeWeightedComparisonScores(
  prioritiesInput?: Partial<Record<InvestorPriorityKey, number>>,
  _profile?: Partial<InvestorProjectInput>,
  scoringConfig?: ScoringConfigValues,
  options?: { incentives?: IncentiveItem[] }
): {
  dimensions: PriorityDimensionScore[];
  sczoneWeightedPct: number;
  jafzaWeightedPct: number;
  totalWeight: number;
  computedDimensionCount: number;
  totalDimensionCount: number;
  partialComparison: boolean;
} {
  const weights: Record<InvestorPriorityKey, number> = {
    ...DEFAULT_PRIORITIES,
    ...(prioritiesInput ?? {}),
  };

  const maxFor = (key: InvestorPriorityKey): number => {
    const a = factFor(key, 'sczone')?.scoreValue;
    const b = factFor(key, 'jafza')?.scoreValue;
    if (a === null || a === undefined || b === null || b === undefined) return 0;
    return Math.max(a, b);
  };

  const scoreFor = (key: InvestorPriorityKey, zone: ZoneId): number | null => {
    const fact = factFor(key, zone);
    if (!fact || fact.scoreValue === null) return null;
    const formula = DIMENSION_FORMULAS.find((f) => f.dimension === key);
    if (!formula) return null;
    return Number(formula.score(fact.scoreValue, { max: maxFor(key) }).toFixed(1));
  };

  const dimensionKeys: InvestorPriorityKey[] = [
    'tax',
    'customs',
    'financial',
    'legislative_admin',
    'operating_costs',
    'geography',
    'infrastructure',
    'logistics',
    'market_access',
  ];

  let totalWeight = 0;
  let sczWeightedSum = 0;
  let jafWeightedSum = 0;
  let computedDimensionCount = 0;

  const dimensions: PriorityDimensionScore[] = dimensionKeys.map((key) => {
    const label =
      DIMENSION_FORMULAS.find((f) => f.dimension === key)?.label ??
      DEFAULT_PRIORITY_LABELS[key];
    const baseW = Math.min(5, Math.max(1, Math.round(weights[key] ?? 3)));
    const sczScore = scoreFor(key, 'sczone');
    const jafScore = scoreFor(key, 'jafza');
    const computed = sczScore !== null && jafScore !== null;
    const scz = sczScore ?? 0;
    const jaf = jafScore ?? 0;
    const sczW = computed ? Number((scz * baseW).toFixed(1)) : 0;
    const jafW = computed ? Number((jaf * baseW).toFixed(1)) : 0;
    if (computed) {
      computedDimensionCount += 1;
      totalWeight += baseW;
      sczWeightedSum += sczW;
      jafWeightedSum += jafW;
    }
    return {
      key,
      label,
      weight: baseW,
      sczoneRawScore: scz,
      jafzaRawScore: jaf,
      sczoneWeightedScore: sczW,
      jafzaWeightedScore: jafW,
      computed,
      sczoneFact: factFor(key, 'sczone'),
      jafzaFact: factFor(key, 'jafza'),
      gapReason: computed ? undefined : (factFor(key, 'sczone')?.gapReason ?? factFor(key, 'jafza')?.gapReason),
    };
  });

  // A comparison built on only a couple of dimensions is a partial reading,
  // not a recommendation: below half coverage the app must not name a winner.
  const partialComparison = computedDimensionCount < 5;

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
    computedDimensionCount,
    totalDimensionCount: dimensionKeys.length,
    partialComparison,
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
  // No fallback market: an unselected market must not tilt the comparison.
  const effectiveMarkets = matchedMarkets;

  const {
    dimensions: weightedDimensions,
    sczoneWeightedPct,
    jafzaWeightedPct,
    computedDimensionCount,
    totalDimensionCount,
    partialComparison,
  } = computeWeightedComparisonScores(input.priorities, input, options?.scoringConfig, {
    incentives: options?.incentives,
  });

  const dimByKey = Object.fromEntries(
    weightedDimensions.map((d) => [d.key, d])
  ) as Record<InvestorPriorityKey, PriorityDimensionScore>;

  const avgGroup = (keys: InvestorPriorityKey[]) => {
    let wSum = 0;
    let sczSum = 0;
    let jafSum = 0;
    keys.forEach((k) => {
      const d = dimByKey[k];
      if (!d || d.computed === false) return;
      wSum += d.weight;
      sczSum += d.sczoneRawScore * d.weight;
      jafSum += d.jafzaRawScore * d.weight;
    });
    const hasData = wSum > 0;
    const safeW = Math.max(1, wSum);
    return {
      hasData,
      scz: hasData ? Math.min(25, Math.max(0, Number(((sczSum / (safeW * 10)) * 25).toFixed(1)))) : 0,
      jaf: hasData ? Math.min(25, Math.max(0, Number(((jafSum / (safeW * 10)) * 25).toFixed(1)))) : 0,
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

  const allCriteria: CriterionScoreBreakdown[] = [
    {
      id: 'tax_exemptions',
      label: { ar: 'الحوافز الضريبية والإعفاءات', en: 'Tax Incentives & Exemptions' },
      sczoneScore: Math.round(pTax.scz),
      jafzaScore: Math.round(pTax.jaf),
      maxScore: pTax.hasData ? 25 : 0,
      rationale: {
        ar:
          pTax.scz >= pTax.jaf
            ? `بأولوية ضريبية (${dimByKey.tax.weight}/5)، SCZone نسبة ضريبة الشركات فيها 22.5% ومعاها خصم 50% من التكلفة الاستثمارية لمدة 7 سنوات (قانون 72/2017، مادة 11 و12) — الخصم مش داخل في الدرجة.`
            : `بأولوية ضريبية (${dimByKey.tax.weight}/5)، جافزا نسبة الضريبة الافتراضية 9% على الدخل غير المؤهل؛ 0% متاحة بس لو المشروع استوفى شروط «الشخص المؤهل» في المنطقة الحرة، والاستيفاء مش متحقق في المنصة.`,
        en:
          pTax.scz >= pTax.jaf
            ? `With Tax priority (${dimByKey.tax.weight}/5), SCZone carries a 22.5% corporate tax rate plus a 50% investment-cost deduction for 7 years (Law 72/2017, Arts. 11–12) — the deduction is not part of the score.`
            : `With Tax priority (${dimByKey.tax.weight}/5), JAFZA's default rate is 9% on non-qualifying income; 0% applies only if the project meets the Qualifying Free Zone Person conditions, which the platform does not establish.`,
      },
      sourceIds: ['egypt_investment_law_72_2017', 'uae_corp_tax_47_2022', 'sczone_law_83_2002'],
    },
    {
      id: 'customs_markets',
      label: { ar: 'الجمارك والنفاذ للأسواق المستهدفة', en: 'Customs & Target Market Access' },
      sczoneScore: Math.round(pMkt.scz),
      jafzaScore: Math.round(pMkt.jaf),
      maxScore: pMkt.hasData ? 25 : 0,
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
      maxScore: pInf.hasData ? 25 : 0,
      rationale: {
        ar:
          pInf.jaf > pInf.scz
            ? 'الدرجة جاية من مؤشر أداء اللوجستيات الوطني 2023 (تقريب، مش رقم خاص بالمنطقة): الإمارات 4.0 مقابل مصر 3.1.'
            : 'الدرجة جاية من مؤشر أداء اللوجستيات الوطني 2023 (تقريب، مش رقم خاص بالمنطقة): مصر 3.1 مقابل الإمارات 4.0.',
        en:
          pInf.jaf > pInf.scz
            ? 'The score comes from the 2023 national logistics index used as a proxy, not a zone figure: UAE 4.0 vs Egypt 3.1.'
            : 'The score comes from the 2023 national logistics index used as a proxy, not a zone figure: Egypt 3.1 vs UAE 4.0.',
      },
      sourceIds: ['mped_2025', 'jafza_official'],
    },
    {
      id: 'costs_governance',
      label: { ar: 'التكاليف المالية والحوكمة الإدارية', en: 'Financial Costs & Admin Governance' },
      sczoneScore: Math.round(pCost.scz),
      jafzaScore: Math.round(pCost.jaf),
      maxScore: pCost.hasData ? 25 : 0,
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

  // Criteria whose dimensions have no published fact are not shown at all:
  // an honest gap is better than a zero that looks like a real score.
  const criteriaBreakdown = allCriteria.filter((criterion) => criterion.maxScore > 0);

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

  if (partialComparison) {
    caveatsAndRisks.push({
      title: { ar: 'المقارنة دي جزئية: أبعاد قليلة ليها رقم منشور', en: 'This comparison is partial: few dimensions have a published figure' },
      detail: {
        ar: `الدرجات محسوبة من ${computedDimensionCount} من ${totalDimensionCount} أبعاد بس. الأبعاد الباقية معروضة كـ«غير محسوب» بسبب عدم وجود رقم منشور، وده معناه إن المقارنة مش توصية نهائية.`,
        en: `Scores rest on ${computedDimensionCount} of ${totalDimensionCount} dimensions only. The rest are shown as "not computed" for lack of a published figure, which means this is not a final recommendation.`,
      },
      sourceIds: [],
    });
  }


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
        weightKeys: ['infrastructure', 'operating_costs'],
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
        weightKeys: ['tax', 'financial'],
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
        weightKeys: ['customs', 'market_access'],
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
          ar: 'تضم جافزا أكثر من 11,000 شركة من 150+ دولة (بينها 100+ شركة Fortune Global 500) وتوفر جاهزية فورية ضمن منظومة DP World.',
          en: 'JAFZA hosts 11,000+ firms from 150+ countries (incl. 100+ Fortune Global 500) with turnkey DP World port-to-warehouse integration.',
        },
        sourceIds: ['jafza_official'],
        weightKeys: ['logistics', 'market_access'],
      });
    }
    if (input.freeZoneSubstanceReady || input.taxPriority === 'ongoing_zero_qualifying') {
      primaryReasons.push({
        title: { ar: 'ضريبة شركات 0% مستمرة على الدخل المؤهل و0% دخل شخصي', en: 'Ongoing 0% Tax on Qualifying Income & 0% Personal Tax' },
        detail: {
          ar: 'لو المشروع استوفى شروط «الشخص المؤهل في المنطقة الحرة» (جوهر اقتصادي كافي، دخل مؤهل، قوائم مدققة، ملف تسعير تحويلي)، نسبة الضريبة على الدخل المؤهل تبقى 0% من غير حد 7 سنوات. الاستيفاء ده إقرار من المستثمر ومش متحقق في المنصة، والدرجة الحالية محسوبة على 9%.',
          en: 'If the project meets the Qualifying Free Zone Person conditions (adequate substance, qualifying income, audited statements, transfer pricing documentation), the rate on qualifying income is 0% with no 7-year cap. That qualification is the investor\'s own representation and is not verified by the platform; the current score uses 9%.',
        },
        sourceIds: ['uae_corp_tax_47_2022'],
        weightKeys: ['tax', 'legislative_admin'],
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
        weightKeys: ['logistics', 'geography', 'infrastructure'],
      });
    }
  }

  // Order the reasons by the priority weights that actually moved the score,
  // then lead with a reason built from the investor's own top priorities.
  const weightOfKeys = (keys?: InvestorPriorityKey[]) =>
    (keys ?? []).reduce((sum, key) => sum + (dimByKey[key]?.weight ?? 0), 0);
  primaryReasons.sort((a, b) => weightOfKeys(b.weightKeys) - weightOfKeys(a.weightKeys));

  const rankedPriorityKeys = (Object.keys(dimByKey) as InvestorPriorityKey[])
    .filter((key) => dimByKey[key]?.computed !== false)
    .filter((key) => (dimByKey[key]?.weight ?? 0) >= 3)
    .sort((a, b) => (dimByKey[b]?.weight ?? 0) - (dimByKey[a]?.weight ?? 0))
    .slice(0, 2);

  if (rankedPriorityKeys.length > 0) {
    const arLines = rankedPriorityKeys.map((key) => {
      const d = dimByKey[key];
      const leader = d.sczoneRawScore >= d.jafzaRawScore ? 'SCZone' : 'JAFZA';
      return `${d.label.ar} (وزن ${d.weight} من 5): SCZone ${d.sczoneRawScore.toFixed(1)} مقابل JAFZA ${d.jafzaRawScore.toFixed(1)}، والأفضل هنا ${leader}.`;
    });
    const enLines = rankedPriorityKeys.map((key) => {
      const d = dimByKey[key];
      const leader = d.sczoneRawScore >= d.jafzaRawScore ? 'SCZone' : 'JAFZA';
      return `${d.label.en} (weight ${d.weight}/5): SCZone ${d.sczoneRawScore.toFixed(1)} vs JAFZA ${d.jafzaRawScore.toFixed(1)}, ${leader} leads here.`;
    });
    primaryReasons.unshift({
      title: {
        ar: 'الأسباب اللي حرّكت النتيجة حسب أولوياتك',
        en: 'What moved your score, given your priorities',
      },
      detail: {
        ar: `أعلى أولويتين عندك: ${arLines.join(' ')} لو غيّرت الأوزان، الترتيب ده بيتغيّر معاه.`,
        en: `Your two heaviest priorities: ${enLines.join(' ')} Change the weights and this ordering changes with them.`,
      },
      sourceIds: [],
      weightKeys: rankedPriorityKeys,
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

  // Profile completeness & inconclusive handling
  const profileGaps: BilingualText[] = [];
  let filledChecks = 4; // activityId, primaryGoal, capexUsd, expectedJobs are pre-populated
  const totalChecks = 10;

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

  // A percentage of "profile completeness" was an invented measure; the report now
  // lists the missing fields themselves instead of a score.
  const dataCompletenessPct = 0;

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
  // The calculator is seeded with the rate that applies without a qualification
  // we cannot verify: 9% for JAFZA. A 0% qualifying rate is only true once QFZP
  // status is established, so it is left for the investor to enter explicitly.
  const suggestedTaxRate = targetZoneForCalc === 'jafza' ? 9 : 22.5;

  const baseCapex = Math.max(10000, input.capexUsd);
  const suggestedDurationYears = input.activityId === 'trade_reexport' ? 5 : 7;

  const outCurrency: CurrencyCode = input.currency ?? 'USD';
  const fx = FX_MULTIPLIER_FROM_USD[outCurrency] ?? 1;

  let headline =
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

  let executiveSummary =
    recommendedZone === 'sczone'
      ? {
          ar: `بناءً على بيانات مشروع «${input.projectName || activityProfile.label.ar}» وأوزان الأولويات التسع بحجم استثمار ${formatMoney(input.capexUsd, input.currency, 'ar')}، تتفوق SCZone (${sczoneTotalScore}/100 مقابل ${jafzaTotalScore}/100) بفضل مواءمة النشاط الصناعي، وخصم 50% من التكلفة الاستثمارية، وحزمة النفاذ لاتفاقيات التجارة الحرة أو السوق المصري.`,
          en: `Based on "${input.projectName || activityProfile.label.en}" (${formatMoney(input.capexUsd, input.currency, 'en')} CAPEX) and your 9 weighted priorities, SCZone leads (${sczoneTotalScore}/100 vs. ${jafzaTotalScore}/100) driven by industrial priority fit, 50% CAPEX tax deduction, and FTA/domestic access.`,
        }
      : recommendedZone === 'jafza'
        ? {
            ar: `بناءً على بيانات مشروع «${input.projectName || activityProfile.label.ar}» وأوزان الأولويات التسع، جافزا أعلى في الدرجة المحسوبة (${jafzaTotalScore}/100 مقابل ${sczoneTotalScore}/100) بفارق نسبة الضريبة (9% على الدخل غير المؤهل مقابل 22.5%) ومؤشر اللوجستيات والجمارك والبنية التحتية. النسبة 0% مش محسوبة لأن تأهيل المشروع كشخص مؤهل في المنطقة الحرة مش متحقق.`,
            en: `Based on "${input.projectName || activityProfile.label.en}" and your 9 weighted priorities, JAFZA scores higher on the computed dimensions (${jafzaTotalScore}/100 vs. ${sczoneTotalScore}/100), driven by the tax rate (9% on non-qualifying income vs 22.5%), the logistics index, customs and infrastructure. The 0% rate is not scored because the project's QFZP qualification is not established.`,
          }
        : {
            ar: `تتقارب ملاءمة المنطقتين لمشروعك (SCZone: ${sczoneTotalScore}/100 مقابل JAFZA: ${jafzaTotalScore}/100). إذا كانت أولويتك خفض التكلفة الرأسمالية والتصنيع للسوق الأوروبي/الأفريقي والمصري فاختر SCZone، وإذا كانت الأولوية لسرعة إعادة التصدير الخليجي والضريبة الصفرية الدائمة فاختر JAFZA.`,
            en: `Both hubs show close priority alignment (SCZone ${sczoneTotalScore}/100 vs. JAFZA ${jafzaTotalScore}/100). Prioritize SCZone for CAPEX relief and EU/Africa/Egypt manufacturing, or JAFZA for GCC/global Sea-Air re-export and ongoing 0% qualifying tax.`,
          };

  if (partialComparison) {
    headline = {
      ar: 'مقارنة جزئية — مش توصية نهائية',
      en: 'Partial Comparison — Not a Final Recommendation',
    };
    executiveSummary = {
      ar: `المقارنة دي مبنية على ${computedDimensionCount} من ${totalDimensionCount} أبعاد ليها رقم منشور بس (الضرائب واللوجستيات). النتيجة المحسوبة ${sczoneTotalScore}/100 لـ SCZone مقابل ${jafzaTotalScore}/100 لجافزا، والفرق جاي من نسبة الضريبة ومؤشر اللوجستيات الوطني. باقي الأبعاد مش محسوبة لعدم وجود رقم منشور، فمفيش توصية نهائية قبل ما تتغطى.`,
      en: `This comparison rests on only ${computedDimensionCount} of ${totalDimensionCount} dimensions that have a published figure (tax and logistics). The computed result is SCZone ${sczoneTotalScore}/100 vs JAFZA ${jafzaTotalScore}/100, driven by the tax rate and the national logistics index. The remaining dimensions are not computed for lack of a published figure, so there is no final recommendation until they are covered.`,
    };
  }

  if (!partialComparison) {
    const computedLabelsAr = weightedDimensions.filter((d) => d.computed).map((d) => d.label.ar).join('، ');
    const missingLabelsAr = weightedDimensions.filter((d) => !d.computed).map((d) => d.label.ar).join('، ');
    const computedLabelsEn = weightedDimensions.filter((d) => d.computed).map((d) => d.label.en).join(', ');
    const missingLabelsEn = weightedDimensions.filter((d) => !d.computed).map((d) => d.label.en).join(', ');
    executiveSummary = {
      ar: `${executiveSummary.ar} المقارنة مبنية على: ${computedLabelsAr}. ومش مبنية على: ${missingLabelsAr} — مفيش رقم منشور ليها، فمش داخلة في الترتيب.`,
      en: `${executiveSummary.en} The comparison rests on: ${computedLabelsEn}. It does not rest on: ${missingLabelsEn} — no published figure exists for them, so they are excluded from the ranking.`,
    };
  }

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
    scoringCoverage: {
      computed: computedDimensionCount,
      total: totalDimensionCount,
    },
    partialComparison,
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
      initialInvestment: Math.round(baseCapex * fx),
      taxRatePct: suggestedTaxRate,
      suggestedDurationYears,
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
      ar: `تعديل رأس المال الاستثماري من ${formatMoney(baselineInput.capexUsd, baselineInput.currency, 'ar')} إلى ${formatMoney(simulatedInput.capexUsd, simulatedInput.currency, 'ar')} غيّر جدوى خصم 50% CAPEX وأهلية الرخصة الذهبية.`,
      en: `Adjusting CAPEX from ${formatMoney(baselineInput.capexUsd, baselineInput.currency, 'en')} to ${formatMoney(simulatedInput.capexUsd, simulatedInput.currency, 'en')} impacted 50% CAPEX deduction impact and Golden License eligibility.`,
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
