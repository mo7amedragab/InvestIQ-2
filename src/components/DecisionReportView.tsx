import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookmarkPlus,
  Building2,
  Calculator,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  HelpCircle,
  Printer,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import {
  OFFICIAL_DATA_GAPS_REGISTRY,
  RESEARCH_SOURCES,
} from '../data/researchData';
import {
  DEFAULT_PRIORITIES,
  evaluateMicroInvestorOptions,
} from '../engine/decisionEngine';
import { formatFirestoreUiError, saveUserReport } from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import {
  CalculatorSeedConfig,
  InvestorPriorityKey,
  InvestorProjectInput,
  Language,
  PageId,
  VerificationBadge,
  ZoneRecommendationResult,
} from '../types';
import { MotionButton } from './MotionPrimitives';
import { SmartAICopilotCard } from './SmartAICopilotCard';
import { AiInPlatformPanel } from './AiInPlatformPanel';

interface DecisionReportViewProps {
  lang: Language;
  input: InvestorProjectInput;
  result: ZoneRecommendationResult;
  onOpenInCalculator: (seed: CalculatorSeedConfig) => void;
  onNavigate?: (page: PageId) => void;
}

const PRIORITY_KEYS: InvestorPriorityKey[] = [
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

function badgeClasses(badge: VerificationBadge): string {
  switch (badge) {
    case 'Verified':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Needs Review':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Demo Data':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    default:
      return 'bg-red-50 text-red-800 border-red-200';
  }
}

export const DecisionReportView: React.FC<DecisionReportViewProps> = ({
  lang,
  input,
  result,
  onOpenInCalculator,
  onNavigate,
}) => {
  const { user, profile, emailVerified, recordActivity, refreshWorkspaceData } = useAuth();
  const { sources, getIncentiveBadge } = useCatalog();
  const { investorTier, setInvestorTier, microProfile } = useInvestorProfile();
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const microEvaluations = useMemo(
    () => evaluateMicroInvestorOptions(microProfile),
    [microProfile]
  );
  const eligibleMicro = microEvaluations.filter((e) => e.eligibleForBudget);

  const priorities = { ...DEFAULT_PRIORITIES, ...(input.priorities ?? {}) };
  const generatedDate = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const applicableIncentives = result.incentiveEvaluations.filter(
    (e) => e.applicability === 'applicable'
  );
  const conditionalIncentives = result.incentiveEvaluations.filter(
    (e) => e.applicability === 'conditional'
  );

  const comparisonChartData = useMemo(
    () =>
      result.criteriaBreakdown.map((c) => ({
        name: t(c.label, lang),
        SCZone: c.sczoneScore,
        JAFZA: c.jafzaScore,
      })),
    [result.criteriaBreakdown, lang]
  );

  const buildReportPayload = () => ({
    platform: UI_TEXT.brand.name,
    tagline: t(UI_TEXT.brand.slogan, lang),
    generatedAt: new Date().toISOString(),
    section1_investorInfo: {
      name:
        profile?.displayName ||
        user?.displayName ||
        (lang === 'ar' ? 'مستثمر زائر' : 'Guest Investor'),
      email: user?.email || t(UI_TEXT.common.infoUnavailable, lang),
      companyName: profile?.companyName || t(UI_TEXT.common.infoUnavailable, lang),
      defaultCurrency: profile?.defaultCurrency || input.currency || 'USD',
    },
    section2_projectDetails: {
      projectName: input.projectName || t(result.activityProfile.label, lang),
      projectDescription: input.projectDescription?.trim() || t(UI_TEXT.common.infoUnavailable, lang),
      activity: t(result.activityProfile.label, lang),
      productsServices: input.productsServices?.trim() || t(UI_TEXT.common.infoUnavailable, lang),
      projectScale: input.projectScale ?? 'large',
      capexUsd: input.capexUsd,
      currency: input.currency ?? 'USD',
      expectedJobs: input.expectedJobs,
      primaryGoal: input.primaryGoal,
      targetMarkets: result.matchedMarkets.map((m) => t(m.label, lang)),
    },
    section3_projectRequirements: {
      infrastructureNeed: t(UI_TEXT.infrastructureNeeds[input.infrastructureNeed ?? 'industrial_land_port'], lang),
      transportRequirements: input.transportRequirements?.trim() || t(UI_TEXT.common.infoUnavailable, lang),
      shippingRequirements: input.shippingRequirements?.trim() || t(UI_TEXT.common.infoUnavailable, lang),
      portAccessNeed: input.portAccessNeed?.trim() || t(UI_TEXT.common.infoUnavailable, lang),
    },
    section4_investorPriorities: priorities,
    section5_comparisonResults: {
      sczoneTotalScore: result.sczoneTotalScore,
      jafzaTotalScore: result.jafzaTotalScore,
      criteriaBreakdown: result.criteriaBreakdown.map((c) => ({
        criterion: t(c.label, lang),
        sczoneScore: c.sczoneScore,
        jafzaScore: c.jafzaScore,
        maxScore: c.maxScore,
      })),
      weightedDimensions: result.weightedDimensions.map((d) => ({
        dimension: t(d.label, lang),
        weight: d.weight,
        sczoneRawScore: d.sczoneRawScore,
        jafzaRawScore: d.jafzaRawScore,
        sczoneWeightedScore: d.sczoneWeightedScore,
        jafzaWeightedScore: d.jafzaWeightedScore,
      })),
    },
    section6_relevantIncentives: result.incentiveEvaluations
      .filter((e) => e.applicability !== 'not_applicable')
      .map((e) => ({
        zone: e.incentive.zoneId.toUpperCase(),
        category: t(UI_TEXT.categories[e.incentive.category], lang),
        name: t(e.incentive.name, lang),
        applicability: e.applicability,
        badge: getIncentiveBadge(e.incentive),
        legalBasis: t(e.incentive.legalBasis, lang),
        effectivePeriod: `${e.incentive.effectiveStart || ''} -> ${e.incentive.effectiveEnd || 'Ongoing'}`,
        lastVerified: e.incentive.lastVerified,
      })),
    section7_prosAndConsPerZone: {
      sczone: {
        strengths: [
          lang === 'ar'
            ? 'خصم استثماري 50% (القطاع أ) وفق قانون 72/2017 وحق انتفاع 50 عامًا وإعفاء جمركي للمعدات الإنتاجية.'
            : '50% Sector A CAPEX deduction (Law 72/2017), 50-year land usufruct, and 0% customs on production machinery.',
          lang === 'ar'
            ? 'تكلفة عمالة وطاقة تنافسية واتفاقيات تجارة حرة مع أوروبا وأفريقيا (EU, COMESA, GAFTA).'
            : 'Competitive labor/utilities base and FTA export access to Europe, Africa, and Arab markets.',
        ],
        constraints: [
          lang === 'ar'
            ? 'سداد جمارك على المكون الأجنبي عند الإفراج للسوق المصري المحلي واستيفاء شروط الرخصة الذهبية.'
            : 'Customs apply on foreign component share upon Egypt mainland entry; Golden License needs strategic approval.',
        ],
      },
      jafza: {
        strengths: [
          lang === 'ar'
            ? 'ضريبة شركات 0% على الدخل المؤهل مع استمرارية تشغيلية وتكامل بحري-جوي فوري عبر ميناء جبل علي وآل مكتوم.'
            : '0% Corporate Tax on Qualifying Income with turnkey industrial/bonded warehouses and direct Sea-Air corridor.',
          lang === 'ar'
            ? 'سهولة التحويلات الرأسمالية وحرية التملك 100% وسرعة تخليص جمركي فائقة لأسواق الخليج وآسيا.'
            : 'Unrestricted profit repatriation, 100% ownership, and rapid customs clearance into GCC & Asia.',
        ],
        constraints: [
          lang === 'ar'
            ? 'استيفاء متطلبات الجوهر الاقتصادي (QFZP) ورسوم جمركية 5% غالبًا عند البيع للبر الرئيسي الإماراتي.'
            : 'Requires UAE QFZP substance compliance; UAE mainland distribution generally triggers 5% GCC customs duty.',
        ],
      },
    },
    section8_finalRecommendation: {
      recommendedZone: result.recommendedZone,
      sczoneScore: result.sczoneTotalScore,
      jafzaScore: result.jafzaTotalScore,
      recommendedSubHub: t(result.recommendedSubHub, lang),
      alternativeRoleNote: t(result.alternativeRoleNote, lang),
    },
    section9_recommendationExplanation: {
      headline: t(result.headline, lang),
      executiveSummary: t(result.executiveSummary, lang),
      isInconclusive: result.isInconclusive,
      inconclusiveReason: result.inconclusiveReason ? t(result.inconclusiveReason, lang) : null,
      primaryReasons: result.primaryReasons.map((r) => ({
        title: t(r.title, lang),
        detail: t(r.detail, lang),
      })),
    },
    section10_missingOrUnverifiedData: {
      profileCompletenessPct: result.dataCompletenessPct,
      profileGaps: result.profileGaps.map((g) => t(g, lang)),
      officialDataGaps: result.missingDataGaps.map((g) => ({
        title: t(g.title, lang),
        reason: t(g.reason, lang),
        impactOnDecision: t(g.impactOnDecision, lang),
      })),
    },
    section11_officialSourcesUsed: result.citedSources.map((s) => {
      const resolved = sources[s.id] ?? s;
      return {
        name: t(resolved.name, lang),
        yearOrDate: resolved.yearOrDate,
        lastVerified: resolved.lastVerified,
        url: resolved.url || null,
      };
    }),
  });

  const handleSaveReportToCloud = async () => {
    setSaveNotice(null);
    setSaveError(null);
    if (!user) {
      onNavigate?.('account');
      return;
    }
    if (!emailVerified) {
      setSaveError(
        lang === 'ar'
          ? 'يرجى تأكيد بريدك الإلكتروني في صفحة الحساب أولًا لحفظ التقرير.'
          : 'Please verify your email address in Account settings before saving reports.'
      );
      return;
    }
    setSaving(true);
    try {
      const projectName = input.projectName.trim() || t(result.activityProfile.label, lang);
      const reportTitle =
        lang === 'ar'
          ? `تقرير قرار: ${projectName}`
          : `Decision Report: ${projectName}`;
      await saveUserReport(user.uid, {
        title: reportTitle,
        projectName,
        activityId: input.activityId,
        recommendedZone: result.recommendedZone,
        sczoneScore: result.sczoneTotalScore,
        jafzaScore: result.jafzaTotalScore,
        lang,
        summaryHeadline: t(result.headline, lang),
        reportData: buildReportPayload(),
      });
      await recordActivity({
        actionType: 'report_saved',
        title: reportTitle,
        detail: `${result.recommendedZone.toUpperCase()} · SCZone ${result.sczoneTotalScore} vs JAFZA ${result.jafzaTotalScore}`,
        targetPage: 'reports',
      });
      await refreshWorkspaceData();
      setSaveNotice(
        lang === 'ar'
          ? 'تم حفظ التقرير المكون من 11 قسمًا في حسابك بنجاح.'
          : '11-section decision report saved to your account.'
      );
    } catch (err) {
      setSaveError(formatFirestoreUiError(err, lang));
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    const payload = buildReportPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zerronm_invest_11_section_decision_report.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportFullCsv = () => {
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = ['Section', 'Item', 'Zone / Value', 'Details / Constraints', 'Source / Verified'];
    const rows: (string | number)[][] = [
      [
        '1. Investor Information',
        profile?.displayName || user?.displayName || (lang === 'ar' ? 'مستثمر زائر' : 'Guest Investor'),
        user?.email || '-',
        profile?.companyName || '-',
        profile?.defaultCurrency || input.currency || 'USD',
      ],
      [
        '2. Project Details',
        input.projectName || t(result.activityProfile.label, lang),
        `${
          input.capexUsd > 0
            ? `$${input.capexUsd.toLocaleString('en-US')} USD (${input.currency ?? 'USD'})`
            : lang === 'ar'
              ? 'رأس المال غير محدد بعد'
              : 'CAPEX Not specified yet'
        } · ${input.expectedJobs} jobs`,
        `${t(result.activityProfile.label, lang)} | ${input.productsServices || '-'} | ${input.projectDescription || '-'}`,
        input.projectScale ?? 'large',
      ],
      [
        '3. Project Requirements',
        t(UI_TEXT.infrastructureNeeds[input.infrastructureNeed ?? 'industrial_land_port'], lang),
        input.portAccessNeed || '-',
        `Transport: ${input.transportRequirements || '-'} | Shipping: ${input.shippingRequirements || '-'}`,
        '-',
      ],
      ...PRIORITY_KEYS.map((k) => [
        '4. Investor Priorities',
        t(UI_TEXT.priorities[k], lang),
        `${priorities[k]}/5`,
        'Weight (1-5)',
        '-',
      ]),
      ...result.weightedDimensions.map((d) => [
        '5. Comparison Results',
        t(d.label, lang),
        `SCZone ${d.sczoneWeightedScore} vs JAFZA ${d.jafzaWeightedScore}`,
        `Raw: SCZone ${d.sczoneRawScore}/10 · JAFZA ${d.jafzaRawScore}/10 (Weight ${d.weight}/5)`,
        'Weighted Matrix',
      ]),
      ...result.incentiveEvaluations.map((ev) => [
        '6. Relevant Incentives',
        t(ev.incentive.name, lang),
        `${ev.incentive.zoneId.toUpperCase()} (${ev.applicability})`,
        `${t(ev.reason, lang)} | Restrictions: ${t(ev.incentive.restrictions, lang)}`,
        `${t(ev.incentive.legalBasis, lang)} (${ev.incentive.lastVerified})`,
      ]),
      ...result.primaryReasons.map((r) => [
        '7. Zone Pros & Cons (Advantages)',
        t(r.title, lang),
        result.recommendedZone.toUpperCase(),
        t(r.detail, lang),
        r.sourceIds.map((id) => (sources[id] ?? RESEARCH_SOURCES[id])?.name[lang] ?? id).join('; '),
      ]),
      ...result.caveatsAndRisks.map((c) => [
        '7. Zone Pros & Cons (Constraints)',
        t(c.title, lang),
        result.recommendedZone.toUpperCase(),
        t(c.detail, lang),
        c.sourceIds.map((id) => (sources[id] ?? RESEARCH_SOURCES[id])?.name[lang] ?? id).join('; '),
      ]),
      [
        '8. Final Recommendation',
        result.recommendedZone.toUpperCase(),
        `SCZone ${result.sczoneTotalScore}/100 | JAFZA ${result.jafzaTotalScore}/100`,
        t(result.recommendedSubHub, lang),
        t(result.alternativeRoleNote, lang),
      ],
      [
        '9. Explanation of Recommendation',
        t(result.headline, lang),
        result.isInconclusive ? 'Inconclusive / Close' : 'Clear Analytical Lead',
        t(result.executiveSummary, lang),
        result.inconclusiveReason ? t(result.inconclusiveReason, lang) : '-',
      ],
      ...result.missingDataGaps.map((g) => [
        '10. Missing / Unverified Data',
        t(g.title, lang),
        g.zoneScope.toUpperCase(),
        `${t(g.reason, lang)} | Impact: ${t(g.impactOnDecision, lang)}`,
        `${result.dataCompletenessPct}% Profile Completeness`,
      ]),
      ...result.citedSources.map((s) => {
        const resolved = sources[s.id] ?? s;
        return [
          '11. Official Sources Used',
          t(resolved.name, lang),
          resolved.yearOrDate,
          t(resolved.supports, lang),
          `${resolved.lastVerified}${resolved.url ? ` (${resolved.url})` : ''}`,
        ];
      }),
    ];

    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zerronm_invest_11_section_decision_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const scaleLabel = UI_TEXT.projectScales[input.projectScale ?? 'large'];
  const infraLabel = UI_TEXT.infrastructureNeeds[input.infrastructureNeed ?? 'industrial_land_port'];

  const buildMicroReportPayload = () => ({
    platform: UI_TEXT.brand.name,
    reportType: 'small_beginner_investor_decision_report',
    generatedAt: new Date().toISOString(),
    section1_profile: {
      investorName:
        microProfile.investorName.trim() ||
        profile?.displayName ||
        user?.displayName ||
        (lang === 'ar' ? 'مستثمر مبتدئ' : 'Beginner Investor'),
      budgetAmount: microProfile.budgetAmount,
      currency: microProfile.currency,
      goal: microProfile.goal,
      liquidityNeed: microProfile.liquidityNeed,
      riskTolerance: microProfile.riskTolerance,
      wantsIslamicSharia: microProfile.wantsIslamicSharia,
      businessIdea: microProfile.businessIdea?.trim() || null,
    },
    section2_statutoryThresholds: {
      egyptTBillsMinEgp: 25000,
      eligibleChannelsCount: eligibleMicro.length,
      totalEvaluatedCount: microEvaluations.length,
    },
    section3_rankedVehicles: microEvaluations.map((ev) => ({
      id: ev.channel.id,
      name: t(ev.channel.name, lang),
      regulator: t(ev.channel.regulator, lang),
      eligibleForBudget: ev.eligibleForBudget,
      fitScore: ev.fitScore,
      eligibilityReason: t(ev.eligibilityReason, lang),
      statutoryTaxNote: t(ev.channel.taxTreatment, lang),
      keyCaution: t(ev.keyCaution, lang),
    })),
    section4_nonFabricationNotice:
      lang === 'ar'
        ? 'لا يتم تخزين أي عوائد مستقبلية أو أسعار فائدة ثابتة داخل المنصة؛ يجب مطابقة العائد مع أحدث نشرة رسمية للبنك المركزي أو البنك المصدر قبل التنفيذ.'
        : 'No static future yields or rates are assumed; verify live rates from the Central Bank / issuing institution prior to execution.',
  });

  const handleSaveMicroReport = async () => {
    setSaveNotice(null);
    setSaveError(null);
    if (!user) {
      onNavigate?.('account');
      return;
    }
    if (!emailVerified) {
      setSaveError(
        lang === 'ar'
          ? 'يرجى تأكيد بريدك الإلكتروني في صفحة الحساب أولًا لحفظ التقرير.'
          : 'Please verify your email address in Account settings before saving reports.'
      );
      return;
    }
    setSaving(true);
    try {
      const budgetLabel =
        microProfile.budgetAmount > 0
          ? `${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}`
          : lang === 'ar'
            ? 'ميزانية غير محددة'
            : 'Unspecified Budget';
      const title =
        lang === 'ar'
          ? `تقرير المستثمر المبتدئ (${budgetLabel})`
          : `Small Investor Decision Report (${budgetLabel})`;
      const topScore = microEvaluations[0]?.fitScore ?? 0;
      await saveUserReport(user.uid, {
        title,
        projectName: microProfile.investorName.trim() || title,
        activityId: 'trade_reexport',
        recommendedZone: 'sczone',
        sczoneScore: topScore,
        jafzaScore: 0,
        lang,
        summaryHeadline:
          lang === 'ar'
            ? `${eligibleMicro.length} أوعية رسمية مؤهلة لمبلغ ${budgetLabel}`
            : `${eligibleMicro.length} regulated channels match ${budgetLabel}`,
        reportData: buildMicroReportPayload(),
      });
      await recordActivity({
        actionType: 'report_saved',
        title,
        detail: `${eligibleMicro.length}/${microEvaluations.length} regulated channels`,
        targetPage: 'reports',
      });
      await refreshWorkspaceData();
      setSaveNotice(
        lang === 'ar'
          ? 'تم حفظ تقرير المستثمر الصغير في حسابك بنجاح.'
          : 'Small Investor Decision Report saved to your account.'
      );
    } catch (err) {
      setSaveError(formatFirestoreUiError(err, lang));
    } finally {
      setSaving(false);
    }
  };

  const handleExportMicroJson = () => {
    const blob = new Blob([JSON.stringify(buildMicroReportPayload(), null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zerronm_small_investor_decision_report.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportMicroCsv = () => {
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = ['Section', 'Item', 'Value / Status', 'Tax & Caution', 'Regulator'];
    const rows: (string | number)[][] = [
      [
        '1. Investor Budget',
        microProfile.investorName.trim() || (lang === 'ar' ? 'مستثمر مبتدئ' : 'Beginner Investor'),
        microProfile.budgetAmount > 0
          ? `${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}`
          : 'Not entered',
        `Goal: ${microProfile.goal} | Liquidity: ${microProfile.liquidityNeed} | Sharia: ${microProfile.wantsIslamicSharia}`,
        '-',
      ],
      ...microEvaluations.map((ev) => [
        '2. Regulated Vehicle Evaluation',
        t(ev.channel.name, lang),
        ev.eligibleForBudget ? `Eligible (${ev.fitScore}/100)` : 'Above Budget Threshold',
        `${t(ev.channel.taxTreatment, lang)} | ${t(ev.keyCaution, lang)}`,
        t(ev.channel.regulator, lang),
      ]),
    ];
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zerronm_small_investor_decision_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Dual-Tier Report Selector */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-emerald-700">
            {lang === 'ar' ? 'تحديد نوع التقرير التنفيذي' : 'Select Decision Report Track'}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            {investorTier === 'micro_retail'
              ? lang === 'ar'
                ? 'تقرير المستثمر المبتدئ ورأس المال الصغير (من 10,000 ج.م+) — شامل فحص الحدود القانونية والضرائب والمصادر الرسمية.'
                : 'Beginner & Small-Capital Report (10,000 EGP+) — threshold audit, taxes & official portals.'
              : lang === 'ar'
                ? 'التقرير المؤسسي المكون من 11 قسمًا لمقارنة SCZone مقابل JAFZA للشركات والمصانع.'
                : 'Institutional 11-Section Decision Report comparing SCZone vs JAFZA.'}
          </p>
        </div>
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => setInvestorTier('micro_retail')}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              investorTier === 'micro_retail'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-700 hover:text-[#0B192C]'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تقرير 10,000 ج.م+' : 'Small Capital Report'}</span>
          </button>
          <button
            type="button"
            onClick={() => setInvestorTier('enterprise_zone')}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              investorTier === 'enterprise_zone'
                ? 'bg-[#0B192C] text-amber-300'
                : 'text-slate-700 hover:text-[#0B192C]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تقرير الشركات (11 قسمًا)' : 'Enterprise (11 Sections)'}</span>
          </button>
        </div>
      </div>

      <AiInPlatformPanel
        lang={lang}
        mode="report"
        currentPage="reports"
        figures={
          investorTier === 'micro_retail'
            ? {
                track: 'micro_retail',
                investorName: microProfile.investorName || null,
                budget: microProfile.budgetAmount,
                currency: microProfile.currency,
                goal: microProfile.goal,
                liquidity: microProfile.liquidityNeed,
                risk: microProfile.riskTolerance,
                shariaOnly: microProfile.wantsIslamicSharia,
                eligibleChannels: eligibleMicro.map((e) => ({
                  name: t(e.channel.name, lang),
                  regulator: t(e.channel.regulator, lang),
                  fitScore: e.fitScore,
                  minAmount: t(e.channel.minAmountNote, lang),
                  tax: t(e.channel.taxTreatment, lang),
                })),
                belowThreshold: microEvaluations
                  .filter((e) => !e.eligibleForBudget)
                  .map((e) => t(e.channel.name, lang)),
              }
            : {
                track: 'enterprise_zone',
                projectName: input.projectName || null,
                activity: t(result.activityProfile.label, lang),
                capex: input.capexUsd,
                currency: input.currency ?? 'USD',
                expectedJobs: input.expectedJobs,
                sczoneScore: result.sczoneTotalScore,
                jafzaScore: result.jafzaTotalScore,
                recommendation: result.recommendedZone,
                topCriteria: result.criteriaBreakdown.slice(0, 5).map((c) => ({
                  criterion: t(c.label, lang),
                  sczone: c.sczoneScore,
                  jafza: c.jafzaScore,
                })),
                applicableIncentives: applicableIncentives.map((e) => t(e.incentive.name, lang)),
                conditionalIncentives: conditionalIncentives.map((e) => t(e.incentive.name, lang)),
              }
        }
        titleAr="اكتب التقرير بالذكاء الاصطناعي من أرقام الشاشة"
        titleEn="Draft this report with AI from the figures on screen"
        subtitleAr="الذكاء الاصطناعي يصيغ مسودة تقرير من الأرقام اللي في التقرير ده، بدون ما يخترع أي رقم مش موجود."
        subtitleEn="The AI writes a report draft from the figures already on this report, without inventing figures."
        actionAr="اكتب المسودة"
        actionEn="Draft the report"
        requestAr="اكتب مسودة تقرير من الأرقام اللي فوق، بأقسام قصيرة: الملخص التنفيذي، المدخلات، النتائج، المخاطر، التوصية."
        requestEn="Draft the report from the figures above, in short sections: executive summary, inputs, results, risks, recommendation."
      />

      {investorTier === 'micro_retail' ? (
        <div className="space-y-6">
          <section className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-7 border border-slate-800 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-amber-300">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>{UI_TEXT.brand.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300">
                    {lang === 'ar'
                      ? 'تقرير قرار المستثمر المبتدئ والصغير'
                      : 'Beginner & Small-Capital Decision Report'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-slate-300">{generatedDate}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {microProfile.budgetAmount > 0
                    ? lang === 'ar'
                      ? `خطة توظيف رأس مال: ${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}`
                      : `Allocation Brief: ${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}`
                    : lang === 'ar'
                      ? 'تقرير الأوعية الاستثمارية الرسمية للمبتدئين'
                      : 'Official Retail Investment Channels Brief'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  {lang === 'ar'
                    ? 'تقرير موثق يطابق ميزانيتك مع الحدود الدنيا القانونية في البنك المركزي وهيئة الرقابة المالية وجهاز تنمية المشروعات، مع شفافية الضرائب وعدم اختراع أي عوائد.'
                    : 'Audited decision brief matching your capital against official CBE, FRA & MSMEDA thresholds, statutory taxes, and live AI source checks.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                <MotionButton
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveMicroReport()}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0B192C] text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>
                    {saving
                      ? lang === 'ar'
                        ? 'جاري الحفظ...'
                        : 'Saving...'
                      : user
                        ? lang === 'ar'
                          ? 'حفظ التقرير في الحساب'
                          : 'Save Report'
                        : lang === 'ar'
                          ? 'دخول للحفظ'
                          : 'Sign In to Save'}
                  </span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={handleExportMicroCsv}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0B192C] hover:bg-slate-100 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  <span>CSV</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={handleExportMicroJson}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5 text-emerald-400" />
                  <span>JSON</span>
                </MotionButton>
              </div>
            </div>
          </section>

          {saveNotice && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2 text-xs sm:text-sm text-emerald-900 no-print">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{saveNotice}</span>
            </div>
          )}
          {saveError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs sm:text-sm text-red-900 no-print">
              {saveError}
            </div>
          )}

          {/* Micro Section 1: Investor & Budget Profile */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
                  1
                </span>
                <h3 className="text-base font-bold text-[#0B192C]">
                  {lang === 'ar' ? 'ملف المستثمر والميزانية المُدخلة' : 'Investor Budget & Preferences'}
                </h3>
              </div>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('advisor')}
                  className="no-print text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  {lang === 'ar' ? 'تعديل الميزانية' : 'Edit Budget'}
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                <p className="text-slate-500">{lang === 'ar' ? 'رأس المال المتاح' : 'Available Capital'}</p>
                <p className="font-bold font-mono-num text-[#0B192C]">
                  {microProfile.budgetAmount > 0
                    ? `${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}`
                    : lang === 'ar'
                      ? 'لم يُدخل بعد'
                      : 'Not entered yet'}
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                <p className="text-slate-500">{lang === 'ar' ? 'الهدف الاستثماري' : 'Goal'}</p>
                <p className="font-bold text-[#0B192C]">{microProfile.goal.replace(/_/g, ' ')}</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                <p className="text-slate-500">{lang === 'ar' ? 'السيولة المطلوبة' : 'Liquidity Need'}</p>
                <p className="font-bold text-[#0B192C]">{microProfile.liquidityNeed.replace(/_/g, ' ')}</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                <p className="text-slate-500">{lang === 'ar' ? 'تفضيل الشريعة والمخاطر' : 'Sharia & Risk'}</p>
                <p className="font-bold text-[#0B192C]">
                  {microProfile.wantsIslamicSharia
                    ? lang === 'ar'
                      ? 'متوافق مع الشريعة'
                      : 'Sharia-Compliant'
                    : lang === 'ar'
                      ? 'الكل'
                      : 'All'}{' '}
                  · {microProfile.riskTolerance}
                </p>
              </div>
            </div>
          </section>

          {/* Micro Section 2: Statutory Threshold Audit */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
                2
              </span>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'فحص الحدود الدنيا القانونية لميزانيتك' : 'Statutory Threshold & Eligibility Audit'}
              </h3>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950 leading-relaxed space-y-1.5">
              <p className="font-bold">
                {microProfile.budgetAmount > 0
                  ? lang === 'ar'
                    ? `بميزانية ${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}: يتوافق معك ${eligibleMicro.length} أوعية رسمية من أصل ${microEvaluations.length}.`
                    : `With ${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}: ${eligibleMicro.length} of ${microEvaluations.length} regulated vehicles accept your entry amount.`
                  : lang === 'ar'
                    ? 'تنبيه: لم يتم إدخال رأس المال الفعلي بعد؛ أدخل مبلغك (مثلاً 10,000 ج.م) في مستشار الاستثمار الصغير لتحديد الأهلية الدقيقة.'
                    : 'Note: Enter your exact budget (e.g., 10,000 EGP) in the Small Investor Advisor to run exact threshold checks.'}
              </p>
              <p>
                {lang === 'ar'
                  ? 'قاعدة مرجعية: شهادات الادخار تبدأ من 1,000 ج.م ومضاعفاتها، وصناديق الاستثمار تبدأ غالبًا من أقل من 1,000 ج.م، بينما أذون الخزانة المصرية تتطلب 25,000 ج.م كحد أدنى مع ضريبة 20% على العائد.'
                  : 'Statutory Rule: Bank CDs start from 1,000 EGP, FRA funds accept <1,000 EGP tickets, whereas Egypt T-Bills require 25,000 EGP minimum and carry 20% withholding tax on yield.'}
              </p>
            </div>
          </section>

          {/* Micro Section 3: Ranked Vehicles & Taxes */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
                  3
                </span>
                <h3 className="text-base font-bold text-[#0B192C]">
                  {lang === 'ar' ? 'ترتيب الأوعية الاستثمارية الرسمية وضرائبها' : 'Ranked Regulated Instruments & Statutory Taxes'}
                </h3>
              </div>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('calculator')}
                  className="no-print inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'احسب العائد والتضخم' : 'Calculate Net Yield'}</span>
                </button>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-3.5 text-xs">
              {microEvaluations.map((ev) => (
                <div
                  key={ev.channel.id}
                  className={`border rounded-xl p-4 space-y-2 ${
                    ev.eligibleForBudget
                      ? 'border-emerald-200 bg-emerald-50/35'
                      : 'border-amber-200 bg-amber-50/35'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-[#0B192C]">{t(ev.channel.name, lang)}</p>
                      <p className="text-[11px] text-slate-600">{t(ev.channel.regulator, lang)}</p>
                    </div>
                    <span className="font-mono-num font-bold text-[#0B192C]">
                      {ev.fitScore}/100
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{t(ev.eligibilityReason, lang)}</p>
                  <p className="text-[11px] text-slate-600">
                    <strong>{lang === 'ar' ? 'الضريبة:' : 'Tax:'}</strong> {t(ev.channel.taxTreatment, lang)}
                  </p>
                  <p className="text-[11px] text-amber-900">
                    <strong>{lang === 'ar' ? 'تنبيه:' : 'Caution:'}</strong> {t(ev.keyCaution, lang)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Micro Section 4: Official Regulatory Sources */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
                4
              </span>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'المصادر التنظيمية الرسمية الموثقة' : 'Verified Official Regulatory Sources'}
              </h3>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {['cbe_official', 'fra_egx_official', 'msmeda_official', 'stamp_weights_egypt', 'cbuae_sca_official']
                .map((id) => RESEARCH_SOURCES[id])
                .filter(Boolean)
                .map((src) => (
                  <div key={src.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0B192C]">{t(src.name, lang)}</p>
                      <p className="text-slate-600">{t(src.supports, lang)}</p>
                    </div>
                    {src.url && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'المصدر الرسمي' : 'Official Portal'}</span>
                      </a>
                    )}
                  </div>
                ))}
            </div>
          </section>

          <SmartAICopilotCard
            lang={lang}
            moduleContext="report_micro"
            titleAr="مراجعة ذكية لتقرير المستثمر المبتدئ واستعلام حي عن العوائد"
            titleEn="AI Copilot Review for Your Small Investor Report"
            subtitleAr="اطلب من الذكاء الاصطناعي تدقيق خطة توزيع مبلغك أو التحقق لحظيًا من أحدث شهادات الادخار وأسعار الذهب الرسمية."
            subtitleEn="Have the grounded AI audit your allocation plan or pull today's official central-bank yields."
            userInputsSummary={`Budget: ${microProfile.budgetAmount} ${microProfile.currency}, Eligible count: ${eligibleMicro.length}/${microEvaluations.length}, Goal: ${microProfile.goal}, Sharia: ${microProfile.wantsIslamicSharia}`}
            officialLookupTopics={[
              {
                labelAr: 'تحديث عائد الشهادات وأذون الخزانة اليوم',
                labelEn: 'Verify Live Bank CD & T-Bill Rates',
                topic: 'أحدث أسعار فائدة شهادات البنوك المصرية وأذون الخزانة اليوم البنك المركزي المصري',
              },
            ]}
            quickPrompts={[
              {
                ar: 'راجع التقرير واقترح خطة تنفيذ عملية في 3 خطوات لمبلغي بدون اختراع أرقام.',
                en: 'Review this report and suggest a 3-step execution checklist for my budget without guessing rates.',
                verifyWithSearch: true,
              },
            ]}
          />
        </div>
      ) : (
        <div className="space-y-6">
      {/* ZERRONM Invest Report Branding & Toolbar Header */}
      <section className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-7 border border-slate-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-amber-300">
              <FileText className="w-4 h-4 shrink-0" />
              <span>{UI_TEXT.brand.name}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-300">
                {lang === 'ar'
                  ? 'التقرير الاستثماري التنفيذي المكون من 11 قسمًا'
                  : '11-Section Investment Decision Report'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-slate-300">{generatedDate}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {input.projectName.trim() || t(result.activityProfile.label, lang)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
              {lang === 'ar'
                ? 'تقرير استثماري شامل يوثق بيانات المستثمر والمشروع، المتطلبات اللوجستية، الأولويات التسع، المقارنة المرجحة، الحوافز، المزايا والقيود، التوصية المفسرة، فجوات البيانات، والمصادر الرسمية.'
                : 'Comprehensive decision report documenting investor profile, project requirements, 9 priority weights, weighted scoring, incentives, zone pros/cons, causal rationale, missing data, and official sources.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <MotionButton
              type="button"
              disabled={saving}
              onClick={() => void handleSaveReportToCloud()}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0B192C] text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? lang === 'ar'
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : user
                    ? lang === 'ar'
                      ? 'حفظ التقرير في الحساب'
                      : 'Save Report'
                    : lang === 'ar'
                      ? 'دخول لحفظ التقرير'
                      : 'Sign In to Save'}
              </span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={handleExportFullCsv}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0B192C] hover:bg-slate-100 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={handleExportJson}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-emerald-400" />
              <span>{lang === 'ar' ? 'تصدير JSON' : 'Export JSON'}</span>
            </MotionButton>
          </div>
        </div>
      </section>

      {saveNotice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2 text-xs sm:text-sm text-emerald-900 no-print">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {saveError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs sm:text-sm text-red-900 no-print">
          {saveError}
        </div>
      )}

      {/* Section 1: Investor Information */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
            1
          </span>
          <h3 className="text-base font-bold text-[#0B192C] flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-700" />
            <span>{lang === 'ar' ? 'بيانات المستثمر ومقدّم الطلب' : 'Investor Information'}</span>
          </h3>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'اسم المستثمر' : 'Investor Name'}</p>
            <p className="font-bold text-[#0B192C]">
              {profile?.displayName ||
                user?.displayName ||
                (lang === 'ar' ? 'مستثمر زائر (وضع التقييم الحر)' : 'Guest Investor (Unauthenticated)')}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'الجهة / الشركة' : 'Company / Entity'}</p>
            <p className="font-bold text-[#0B192C]">
              {profile?.companyName?.trim() || t(UI_TEXT.common.infoUnavailable, lang)}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'البريد الإلكتروني' : 'Contact Email'}</p>
            <p className="font-mono-num font-semibold text-[#0B192C] truncate">
              {user?.email || t(UI_TEXT.common.infoUnavailable, lang)}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'حالة التوثيق والعملة' : 'Account & Currency'}</p>
            <p className="font-bold text-[#0B192C]">
              {user
                ? emailVerified
                  ? lang === 'ar'
                    ? 'حساب موثق'
                    : 'Verified'
                  : lang === 'ar'
                    ? 'بانتظار تأكيد البريد'
                    : 'Pending Verification'
                : lang === 'ar'
                  ? 'جلسة محلية'
                  : 'Local Session'}{' '}
              · {profile?.defaultCurrency || input.currency || 'USD'}
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Project Details */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
            2
          </span>
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar' ? 'تفاصيل المشروع الاستثماري' : 'Project Details'}
          </h3>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'النشاط الاقتصادي' : 'Economic Activity'}</p>
            <p className="font-bold text-[#0B192C]">{t(result.activityProfile.label, lang)}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'حجم المشروع' : 'Project Scale'}</p>
            <p className="font-bold text-[#0B192C]">{t(scaleLabel, lang)}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'رأس المال والعملة' : 'Capital & Currency'}</p>
            <p className="font-bold font-mono-num text-[#0B192C]">
              {input.capexUsd > 0
                ? `$${input.capexUsd.toLocaleString('en-US')} USD · ${input.currency ?? 'USD'}`
                : lang === 'ar'
                  ? `غير محدد بعد · ${input.currency ?? 'USD'}`
                  : `Not specified yet · ${input.currency ?? 'USD'}`}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'العمالة المباشرة المتوقعة' : 'Expected Direct Jobs'}</p>
            <p className="font-bold font-mono-num text-[#0B192C]">{input.expectedJobs}</p>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-3.5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'وصف المشروع' : 'Project Description'}</p>
            <p className="font-medium text-slate-800 leading-relaxed">
              {input.projectDescription?.trim() || t(UI_TEXT.common.infoUnavailable, lang)}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'المنتجات أو الخدمات' : 'Products / Services'}</p>
            <p className="font-medium text-slate-800 leading-relaxed">
              {input.productsServices?.trim() || t(UI_TEXT.common.infoUnavailable, lang)}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'الأسواق المستهدفة' : 'Target Markets'}</p>
            <p className="font-medium text-slate-800 leading-relaxed">
              {result.matchedMarkets.map((m) => t(m.label, lang)).join(' · ')}
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Project Requirements */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
            3
          </span>
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'المتطلبات التشغيلية والموانئ والنقل والبنية التحتية'
              : 'Project Operational, Transport, Shipping & Infrastructure Requirements'}
          </h3>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'احتياج البنية التحتية' : 'Infrastructure Need'}</p>
            <p className="font-semibold text-[#0B192C] leading-relaxed">{t(infraLabel, lang)}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'متطلبات النقل' : 'Transportation Requirements'}</p>
            <p className="font-medium text-slate-800 leading-relaxed">
              {input.transportRequirements?.trim() || t(UI_TEXT.common.infoUnavailable, lang)}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'متطلبات الشحن' : 'Shipping Requirements'}</p>
            <p className="font-medium text-slate-800 leading-relaxed">
              {input.shippingRequirements?.trim() || t(UI_TEXT.common.infoUnavailable, lang)}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'متطلبات الميناء' : 'Port Access Requirements'}</p>
            <p className="font-medium text-slate-800 leading-relaxed">
              {input.portAccessNeed?.trim() ||
                (input.needsSeaAirCorridor
                  ? lang === 'ar'
                    ? 'ربط بحري-جوي متكامل'
                    : 'Integrated Sea-Air Multimodal Access'
                  : t(UI_TEXT.common.infoUnavailable, lang))}
            </p>
          </div>
        </div>
      </section>

      {/* Section 4: Investor Priorities */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
              4
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'أولويات المستثمر التسع المرجّحة' : 'Investor Priorities (9 Weighted Criteria)'}
            </h3>
          </div>
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
            <span>{lang === 'ar' ? 'مقياس 1 إلى 5' : 'Scale 1 to 5'}</span>
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRIORITY_KEYS.map((key) => {
            const w = priorities[key];
            return (
              <div
                key={key}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <span className="text-xs font-medium text-[#0B192C]">
                  {t(UI_TEXT.priorities[key], lang)}
                </span>
                <span className="text-xs font-bold font-mono-num text-emerald-800 shrink-0">
                  {w} / 5
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 5: Comparison Results (Visual Chart + Weighted Matrix) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
              5
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar'
                ? 'نتائج المقارنة المرجّحة والتمثيل البياني'
                : 'Comparison Results & Weighted Matrix'}
            </h3>
          </div>
          <div className="text-xs font-bold font-mono-num text-[#0B192C]">
            SCZone {result.sczoneTotalScore}/100 <span aria-hidden="true">·</span> JAFZA {result.jafzaTotalScore}/100
          </div>
        </div>

        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonChartData} margin={{ top: 8, right: 12, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
              <YAxis domain={[0, 25]} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip formatter={(v) => [`${Number(v ?? 0)}/25`, undefined]} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="SCZone" fill="#0B192C" radius={[4, 4, 0, 0]} maxBarSize={36} />
              <Bar dataKey="JAFZA" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-3 text-start font-semibold">{lang === 'ar' ? 'البُعد التحليلي' : 'Dimension'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{lang === 'ar' ? 'الوزن' : 'Weight'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">SCZone ({lang === 'ar' ? 'خام / مرجّح' : 'Raw / Weighted'})</th>
                <th className="py-2.5 px-3 text-start font-semibold">JAFZA ({lang === 'ar' ? 'خام / مرجّح' : 'Raw / Weighted'})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.weightedDimensions.map((d) => (
                <tr key={d.key} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-medium text-[#0B192C]">{t(d.label, lang)}</td>
                  <td className="py-2.5 px-3 font-mono-num text-slate-700">{d.weight}/5</td>
                  <td className="py-2.5 px-3 font-mono-num text-[#0B192C]">
                    {d.sczoneRawScore}/10 · <span className="font-bold">{d.sczoneWeightedScore}</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-emerald-800">
                    {d.jafzaRawScore}/10 · <span className="font-bold">{d.jafzaWeightedScore}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 6: Relevant Incentives */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
              6
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'الحوافز ذات الصلة وحالة انطباقها' : 'Relevant Incentives & Eligibility Status'}
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            {lang === 'ar'
              ? `منطبق: ${applicableIncentives.length} · مشروط: ${conditionalIncentives.length}`
              : `Applicable: ${applicableIncentives.length} · Conditional: ${conditionalIncentives.length}`}
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-3.5">
          {result.incentiveEvaluations.map((ev) => {
            const badge = getIncentiveBadge(ev.incentive);
            return (
              <div key={ev.incentive.id} className="border border-slate-200 rounded-xl p-4 space-y-2 text-xs bg-slate-50/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-600">
                      {ev.incentive.zoneId === 'sczone' ? 'SCZone' : 'JAFZA'} · {t(UI_TEXT.categories[ev.incentive.category], lang)}
                    </span>
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${badgeClasses(badge)}`}>
                      {t(UI_TEXT.verificationBadges[badge], lang)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B192C]">
                    {ev.applicability === 'applicable' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    ) : ev.applicability === 'conditional' ? (
                      <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>
                      {ev.applicability === 'applicable'
                        ? lang === 'ar'
                          ? 'منطبق'
                          : 'Applicable'
                        : ev.applicability === 'conditional'
                          ? lang === 'ar'
                            ? 'مشروط'
                            : 'Conditional'
                          : lang === 'ar'
                            ? 'غير منطبق'
                            : 'Not Applicable'}
                    </span>
                  </span>
                </div>
                <p className="font-bold text-[#0B192C] text-sm">{t(ev.incentive.name, lang)}</p>
                <p className="text-slate-600 leading-relaxed">{t(ev.reason, lang)}</p>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/80">
                  {t(ev.incentive.legalBasis, lang)} · {ev.incentive.effectiveStart || '-'} →{' '}
                  {ev.incentive.effectiveEnd === 'Ongoing' || !ev.incentive.effectiveEnd
                    ? lang === 'ar'
                      ? 'ساري'
                      : 'Ongoing'
                    : ev.incentive.effectiveEnd}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 7: Pros & Cons of Each Zone */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
            7
          </span>
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'المميزات والقيود لكل منطقة (SCZone مقابل JAFZA)'
              : 'Pros & Cons of Each Investment Zone (SCZone vs. JAFZA)'}
          </h3>
        </div>
        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
            <h4 className="font-bold text-sm text-[#0B192C] border-b border-slate-200 pb-2">
              {t(UI_TEXT.common.sczoneShort, lang)}
            </h4>
            <div className="space-y-1.5">
              <p className="font-semibold text-emerald-800 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'نقاط القوة والمميزات' : 'Key Strengths & Pros'}</span>
              </p>
              <ul className="space-y-1 text-slate-700 leading-relaxed list-disc list-inside">
                <li>
                  {lang === 'ar'
                    ? 'خصم 50% من التكلفة الاستثمارية للقطاع (أ) بموجب قانون 72/2017 وحق انتفاع 50 عامًا.'
                    : '50% Sector A investment cost tax deduction (Law 72/2017) & 50-year renewable usufruct.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? '0% جمارك على المعدات والآلات وخامات الإنتاج ونفاذ باتفاقيات التجارة الحرة لأوروبا وأفريقيا.'
                    : '0% customs on imported production equipment and FTA export access to EU, COMESA & GAFTA.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'ميزة تنافسية عالية في تكاليف العمالة والمرافق للمشروعات الصناعية كثيفة الأصول.'
                    : 'Competitive labor, land, and industrial utilities cost structure for asset-heavy manufacturing.'}
                </li>
              </ul>
            </div>
            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <p className="font-semibold text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'القيود والاعتبارات' : 'Constraints & Cons'}</span>
              </p>
              <ul className="space-y-1 text-slate-700 leading-relaxed list-disc list-inside">
                <li>
                  {lang === 'ar'
                    ? 'خضوع المكون الأجنبي للجمارك عند البيع للسوق المصري المحلي واشتراط موافقات للرخصة الذهبية.'
                    : 'Customs duties apply on foreign inputs sold to Egypt domestic market; Golden License requires strategic vetting.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'لا تتوافر بيانات تفصيلية موحدة للتسعير التعاقدي لكل قطعة أرض دون التفاوض المباشر مع الهيئة.'
                    : 'Plot-specific industrial utility & land lease tariffs require direct SCZone quotation.'}
                </li>
              </ul>
            </div>
          </div>

          <div className="border border-emerald-200 rounded-xl p-4 space-y-3 bg-emerald-50/30">
            <h4 className="font-bold text-sm text-emerald-900 border-b border-emerald-200 pb-2">
              {t(UI_TEXT.common.jafzaShort, lang)}
            </h4>
            <div className="space-y-1.5">
              <p className="font-semibold text-emerald-800 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'نقاط القوة والمميزات' : 'Key Strengths & Pros'}</span>
              </p>
              <ul className="space-y-1 text-slate-700 leading-relaxed list-disc list-inside">
                <li>
                  {lang === 'ar'
                    ? '0% ضريبة شركات على الدخل المؤهل وتملك أجنبي 100% وحرية كاملة لتحويل الأرباح ورأس المال.'
                    : '0% Corporate Tax on Qualifying Income, 100% foreign ownership & unrestricted profit repatriation.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'تكامل بحري-جوي مباشر بين ميناء جبل علي ومطار آل مكتوم ومستودعات لوجستية جاهزة.'
                    : 'Direct Sea-Air logistics corridor linking Jebel Ali Port & Al Maktoum Airport with turnkey warehouses.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'مركز إقليمي مثالي لأسواق الخليج وآسيا وسرعة تأسيس وتشغيل وإفراج جمركي عالية.'
                    : 'Premier GCC/Asia re-export hub with rapid licensing and digital customs clearance.'}
                </li>
              </ul>
            </div>
            <div className="space-y-1.5 pt-2 border-t border-emerald-200">
              <p className="font-semibold text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'القيود والاعتبارات' : 'Constraints & Cons'}</span>
              </p>
              <ul className="space-y-1 text-slate-700 leading-relaxed list-disc list-inside">
                <li>
                  {lang === 'ar'
                    ? 'يتطلب الحفاظ على 0% ضريبة استيفاء معايير الجوهر الاقتصادي (QFZP)؛ والدخل غير المؤهل يخضع لـ 9%.'
                    : 'Requires strict UAE QFZP substance compliance; non-qualifying income is taxed at 9% UAE CIT.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'ارتفاع نسبي في تكاليف الإيجار والعمالة مقارنة بالمناطق الصناعية منخفضة التكلفة مع 5% جمارك للبر الرئيسي.'
                    : 'Higher facility/talent operating costs; 5% GCC duty generally applies when selling to UAE mainland.'}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Final Recommendation */}
      <section className="bg-[#0B192C] text-white rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-amber-400 text-[#0B192C] text-xs font-bold font-mono-num flex items-center justify-center">
              8
            </span>
            <h3 className="text-base font-bold text-white">
              {lang === 'ar' ? 'التوصية النهائية والمجمع المقترح' : 'Final Recommendation'}
            </h3>
          </div>
          <MotionButton
            type="button"
            onClick={() => onOpenInCalculator(result.calculatorSeed)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer no-print"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'نمذجة الجدوى المالية' : 'Model in Calculator'}</span>
          </MotionButton>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-[#11233D] border border-slate-700 rounded-xl p-4 space-y-1">
            <p className="text-slate-400">{lang === 'ar' ? 'الوجهة الموصى بها' : 'Recommended Zone'}</p>
            <p className="text-lg font-bold text-amber-300">
              {result.recommendedZone === 'sczone'
                ? 'SCZone (Egypt)'
                : result.recommendedZone === 'jafza'
                  ? 'JAFZA (Dubai, UAE)'
                  : lang === 'ar'
                    ? 'توازن مزدوج (SCZone / JAFZA)'
                    : 'Dual-Hub Fit'}
            </p>
          </div>
          <div className="bg-[#11233D] border border-slate-700 rounded-xl p-4 space-y-1">
            <p className="text-slate-400">{lang === 'ar' ? 'النطاق المقترح' : 'Suggested Hub / Cluster'}</p>
            <p className="font-semibold text-white leading-relaxed">{t(result.recommendedSubHub, lang)}</p>
          </div>
          <div className="bg-[#11233D] border border-slate-700 rounded-xl p-4 space-y-1">
            <p className="text-slate-400">{lang === 'ar' ? 'الدور البديل المكمّل' : 'Complementary Role'}</p>
            <p className="text-slate-300 leading-relaxed">{t(result.alternativeRoleNote, lang)}</p>
          </div>
        </div>
      </section>

      {/* Section 9: Explanation of the Recommendation */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
            9
          </span>
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar' ? 'التفسير التحليلي للتوصية' : 'Explanation of the Recommendation'}
          </h3>
        </div>

        {result.isInconclusive && result.inconclusiveReason && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{t(result.inconclusiveReason, lang)}</span>
          </div>
        )}

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold">
            <Compass className="w-4 h-4" />
            <span>{t(result.headline, lang)}</span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{t(result.executiveSummary, lang)}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-3.5 text-xs">
          {result.primaryReasons.map((r, i) => (
            <div key={i} className="bg-emerald-50/40 border border-emerald-200 rounded-xl p-3.5 space-y-1">
              <p className="font-bold text-[#0B192C] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>{t(r.title, lang)}</span>
              </p>
              <p className="text-slate-700 leading-relaxed">{t(r.detail, lang)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 10: Missing or Unverified Data */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
              10
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'البيانات الناقصة أو غير الموثقة' : 'Missing or Unverified Data'}
            </h3>
          </div>
          <span className="text-xs font-mono-num font-semibold text-slate-600">
            {lang === 'ar'
              ? `اكتمال ملف المشروع: ${result.dataCompletenessPct}%`
              : `Profile Completeness: ${result.dataCompletenessPct}%`}
          </span>
        </div>

        {result.profileGaps.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5 text-xs text-amber-950">
            <p className="font-bold">
              {lang === 'ar' ? 'بيانات ناقصة في مدخلات المستثمر:' : 'Incomplete Investor Profile Inputs:'}
            </p>
            <ul className="space-y-1">
              {result.profileGaps.map((gap, idx) => (
                <li key={idx}>• {t(gap, lang)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-3.5 text-xs">
          {(result.missingDataGaps.length > 0 ? result.missingDataGaps : OFFICIAL_DATA_GAPS_REGISTRY).map(
            (gap) => (
              <div key={gap.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0B192C]">{t(gap.title, lang)}</span>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    {gap.zoneScope === 'both'
                      ? 'SCZone · JAFZA'
                      : gap.zoneScope === 'sczone'
                        ? 'SCZone'
                        : 'JAFZA'}
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">{t(gap.reason, lang)}</p>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/80">
                  <Scale className="w-3 h-3 inline me-1 text-emerald-700" />
                  {t(gap.impactOnDecision, lang)}
                </p>
              </div>
            )
          )}
        </div>
      </section>

      {/* Section 11: Official Sources Used */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-bold font-mono-num flex items-center justify-center">
            11
          </span>
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar' ? 'المصادر الرسمية المعتمدة' : 'Official Sources Used'}
          </h3>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {result.citedSources.map((src) => {
            const resolved = sources[src.id] ?? src;
            return (
              <div key={resolved.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#0B192C]">{t(resolved.name, lang)}</p>
                  <p className="text-slate-600">{t(resolved.supports, lang)}</p>
                </div>
                <div className="flex items-center gap-3 text-slate-500 shrink-0">
                  <span className="font-mono-num">
                    {t(UI_TEXT.common.lastVerified, lang)}: {resolved.lastVerified}
                  </span>
                  {resolved.url && (
                    <a
                      href={resolved.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold"
                    >
                      <span>{lang === 'ar' ? 'رابط رسمي' : 'Official Link'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <SmartAICopilotCard
        lang={lang}
        moduleContext="report_enterprise"
        titleAr="التدقيق الذكي للتقرير التنفيذي المكون من 11 قسمًا"
        titleEn="AI Executive Audit of Your 11-Section Decision Report"
        subtitleAr="اسأل الذكاء الاصطناعي عن فجوات البيانات أو اطلب التحقق المباشر من آخر التحديثات التشريعية لقرارك."
        subtitleEn="Audit missing data impacts or verify latest statutory amendments for SCZone & JAFZA before final sign-off."
        userInputsSummary={`Recommended: ${result.recommendedZone}, SCZone ${result.sczoneTotalScore}/100, JAFZA ${result.jafzaTotalScore}/100, CAPEX: ${input.capexUsd > 0 ? `$${input.capexUsd} USD` : 'Not specified yet'}, Activity: ${input.activityId}`}
        officialLookupTopics={[
          {
            labelAr: 'تحديثات قانون 72/2017 والمنطقة الاقتصادية',
            labelEn: 'SCZone Law 72/2017 Amendments',
            topic: 'تعديلات قانون الاستثمار 72 لسنة 2017 المنطقة الاقتصادية لقناة السويس SCZone',
          },
          {
            labelAr: 'تحديثات ضريبة الشركات الإماراتية JAFZA',
            labelEn: 'UAE JAFZA QFZP Tax Guidance',
            topic: 'Federal Tax Authority UAE Free Zone Person 0% corporate tax JAFZA',
          },
        ]}
        quickPrompts={[
          {
            ar: 'ما هي أهم الخطوات الإجرائية والأوراق الرسمية لتقليص فجوات البيانات قبل التأسيس؟',
            en: 'What official steps and documents are needed to resolve the remaining data gaps before incorporation?',
            verifyWithSearch: true,
          },
        ]}
      />
        </div>
      )}
    </div>
  );
};
