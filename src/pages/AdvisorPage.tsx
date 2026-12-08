import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookmarkPlus,
  BotMessageSquare,
  Building2,
  Calculator,
  CheckCircle2,
  CheckSquare,
  Compass,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  Globe2,
  HelpCircle,
  Info,
  Layers,
  LogIn,
  Printer,
  RefreshCw,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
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
import { DecisionReportView } from '../components/DecisionReportView';
import {
  AnimatedIconBadge,
  AnimatedNumber,
  EASE_EXPO,
  MotionButton,
  SlidingTabPill,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import {
  saveExtendedFieldsForAssessment,
  useInvestorProfile,
} from '../context/InvestorProfileContext';
import {
  ELIGIBLE_ACTIVITIES_DATA,
  RESEARCH_SOURCES,
  TARGET_MARKETS_DATA,
} from '../data/researchData';
import {
  analyzeProjectFit,
  compareDecisionScenarios,
  DEFAULT_PRIORITIES,
  PRIORITY_PRESETS,
} from '../engine/decisionEngine';
import {
  saveUserAssessment,
  updateUserAssessment,
  type SavedAssessmentRecord,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import {
  ActivityId,
  CalculatorSeedConfig,
  CurrencyCode,
  IncentiveApplicabilityStatus,
  InfrastructureNeedId,
  InvestorPriorityKey,
  InvestorProjectInput,
  Language,
  PageId,
  PrimaryGoalId,
  ProjectScaleId,
  TargetMarketId,
} from '../types';

interface AdvisorPageProps {
  lang: Language;
  loadedAssessment?: SavedAssessmentRecord | null;
  onAssessmentSaved?: (asmt: SavedAssessmentRecord) => void;
  onNavigate: (page: PageId) => void;
  onOpenInCalculator: (seed: CalculatorSeedConfig) => void;
  onOpenInAssistant: (initialPrompt: string) => void;
}

interface AiAdvisoryMemo {
  advisoryHeadline: string;
  recommendationSummary: string;
  keyDrivers: string[];
  complianceChecks: string[];
  strategicNextSteps: string[];
  sources: string[];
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

const PRESET_SCENARIOS: {
  id: string;
  label: { ar: string; en: string };
  localizedName: { ar: string; en: string };
  input: InvestorProjectInput;
}[] = [
  {
    id: 'green_export',
    label: {
      ar: 'مصنع طاقة خضراء للتصدير (SCZone)',
      en: 'Green Hydrogen / Solar Plant',
    },
    localizedName: {
      ar: 'منشأة تصدير الهيدروجين الأخضر والطاقة الشمسية',
      en: 'Green Hydrogen & Solar Export Facility',
    },
    input: {
      projectName: 'Green Hydrogen & Solar Export Facility',
      activityId: 'green_energy',
      primaryGoal: 'industrial_localization',
      targetMarkets: ['eu_africa_fta', 'mena_gcc'],
      capexUsd: 25000000,
      currency: 'USD',
      projectScale: 'mega_strategic',
      productsServices: 'Solar PV modules and green electrolyzer components for export',
      infrastructureNeed: 'industrial_land_port',
      expectedJobs: 240,
      productionWithinTwoYears: true,
      strategicGoldenLicense: true,
      importsHeavyEquipment: true,
      needsSeaAirCorridor: false,
      costSensitivity: 'capex_opex_relief',
      taxPriority: 'capex_deduction',
      freeZoneSubstanceReady: false,
      unrestrictedRepatriationPriority: false,
      priorities: { ...PRIORITY_PRESETS.industrial_capex.weights },
      customNotes: '',
    },
  },
  {
    id: 'gcc_reexport',
    label: {
      ar: 'مركز إعادة تصدير بحري-جوي (JAFZA)',
      en: 'GCC Sea-Air Re-Export Hub',
    },
    localizedName: {
      ar: 'مركز التوزيع وإعادة التصدير البحري-الجوي للخليج',
      en: 'Regional Sea-Air Distribution Hub',
    },
    input: {
      projectName: 'Regional Sea-Air Distribution Hub',
      activityId: 'trade_reexport',
      primaryGoal: 'reexport_hub',
      targetMarkets: ['mena_gcc', 'asia_global'],
      capexUsd: 3500000,
      currency: 'AED',
      projectScale: 'small_medium',
      productsServices: 'Regional bonded warehousing & sea-air re-export distribution',
      infrastructureNeed: 'sea_air_multimodal',
      expectedJobs: 35,
      productionWithinTwoYears: false,
      strategicGoldenLicense: false,
      importsHeavyEquipment: false,
      needsSeaAirCorridor: true,
      costSensitivity: 'speed_clearance',
      taxPriority: 'ongoing_zero_qualifying',
      freeZoneSubstanceReady: true,
      unrestrictedRepatriationPriority: true,
      priorities: { ...PRIORITY_PRESETS.trade_reexport_fast.weights },
      customNotes: '',
    },
  },
  {
    id: 'pharma_dual',
    label: {
      ar: 'مصنع أدوية إقليمي ومبيعات محلية',
      en: 'Regional Pharma & Medical Plant',
    },
    localizedName: {
      ar: 'مصنع الصناعات الدوائية والمستلزمات الطبية الإقليمي',
      en: 'Regional Pharmaceutical Manufacturing',
    },
    input: {
      projectName: 'Regional Pharmaceutical Manufacturing',
      activityId: 'pharma_medical',
      primaryGoal: 'domestic_egypt_access',
      targetMarkets: ['egypt_domestic', 'eu_africa_fta', 'mena_gcc'],
      capexUsd: 8000000,
      currency: 'USD',
      projectScale: 'large',
      productsServices: 'Sterile pharmaceuticals & cold-chain medical formulations',
      infrastructureNeed: 'industrial_land_port',
      expectedJobs: 140,
      productionWithinTwoYears: true,
      strategicGoldenLicense: false,
      importsHeavyEquipment: true,
      needsSeaAirCorridor: false,
      costSensitivity: 'balanced',
      taxPriority: 'balanced',
      freeZoneSubstanceReady: true,
      unrestrictedRepatriationPriority: true,
      priorities: { ...DEFAULT_PRIORITIES, tax: 4, customs: 4, market_access: 5 },
      customNotes: '',
    },
  },
];

const PRIMARY_GOALS: {
  id: PrimaryGoalId;
  label: { ar: string; en: string };
}[] = [
  {
    id: 'industrial_localization',
    label: { ar: 'التوطين الصناعي والتصنيع للتصدير', en: 'Industrial Localization & Export Mfg' },
  },
  {
    id: 'reexport_hub',
    label: { ar: 'مركز لوجستي لإعادة التصدير السريع', en: 'High-Velocity Re-Export & Logistics Hub' },
  },
  {
    id: 'domestic_egypt_access',
    label: { ar: 'خدمة السوق المصري مع التصدير الإقليمي', en: 'Egypt Domestic Market + Regional Export' },
  },
  {
    id: 'regional_hq',
    label: { ar: 'مقر إقليمي وإدارة عمليات متعددة الدول', en: 'Regional HQ & Multi-Country Distribution' },
  },
];

export const AdvisorPage: React.FC<AdvisorPageProps> = ({
  lang,
  loadedAssessment,
  onAssessmentSaved,
  onNavigate,
  onOpenInCalculator,
  onOpenInAssistant,
}) => {
  const { user, refreshWorkspaceData } = useAuth();
  const {
    profile: input,
    setProfile: setInput,
    updatePriority,
    applyPriorityPreset,
    loadFromAssessment,
  } = useInvestorProfile();

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const [viewMode, setViewMode] = useState<'analysis' | 'simulator' | 'report'>('analysis');

  // What-If Simulator states
  const [baselineInput, setBaselineInput] = useState<InvestorProjectInput>(() => ({ ...input }));
  const [whatIfInput, setWhatIfInput] = useState<InvestorProjectInput>(() => ({
    ...input,
    capexUsd: input.capexUsd * 2,
    needsSeaAirCorridor: !input.needsSeaAirCorridor,
  }));

  const [incentiveFilter, setIncentiveFilter] = useState<
    'all' | IncentiveApplicabilityStatus
  >('all');
  const [incentiveZoneFilter, setIncentiveZoneFilter] = useState<
    'all' | 'sczone' | 'jafza'
  >('all');
  const [detailTab, setDetailTab] = useState<'costs' | 'markets' | 'activity'>('costs');

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiMemo, setAiMemo] = useState<AiAdvisoryMemo | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!loadedAssessment) return;
    const merged = loadFromAssessment(loadedAssessment);
    setBaselineInput(merged);
    setWhatIfInput({ ...merged, capexUsd: merged.capexUsd * 2 });
    setAiMemo(null);
    setAiError(null);
    setSaveNotice(
      lang === 'ar'
        ? `تم تحميل تقييم المشروع «${loadedAssessment.projectName}» من محفظتك.`
        : `Loaded saved project assessment "${loadedAssessment.projectName}".`
    );
  }, [loadedAssessment, lang, loadFromAssessment]);

  const result = useMemo(() => analyzeProjectFit(input), [input]);
  const simComparison = useMemo(
    () => compareDecisionScenarios(baselineInput, whatIfInput),
    [baselineInput, whatIfInput]
  );

  const applicableCount = useMemo(
    () =>
      result.incentiveEvaluations.filter((e) => e.applicability === 'applicable')
        .length,
    [result.incentiveEvaluations]
  );

  const conditionalCount = useMemo(
    () =>
      result.incentiveEvaluations.filter((e) => e.applicability === 'conditional')
        .length,
    [result.incentiveEvaluations]
  );

  const filteredEvaluations = useMemo(() => {
    return result.incentiveEvaluations.filter((ev) => {
      if (
        incentiveFilter !== 'all' &&
        ev.applicability !== incentiveFilter
      ) {
        return false;
      }
      if (
        incentiveZoneFilter !== 'all' &&
        ev.incentive.zoneId !== incentiveZoneFilter
      ) {
        return false;
      }
      return true;
    });
  }, [result.incentiveEvaluations, incentiveFilter, incentiveZoneFilter]);

  const chartData = useMemo(
    () =>
      result.criteriaBreakdown.map((c) => ({
        name: t(c.label, lang),
        SCZone: c.sczoneScore,
        JAFZA: c.jafzaScore,
      })),
    [result.criteriaBreakdown, lang]
  );

  const simulatorChartData = useMemo(
    () => [
      {
        name: lang === 'ar' ? 'السيناريو الأساسي' : 'Baseline',
        SCZone: simComparison.baseline.sczoneTotalScore,
        JAFZA: simComparison.baseline.jafzaTotalScore,
      },
      {
        name: lang === 'ar' ? 'سيناريو المحاكاة' : 'What-If',
        SCZone: simComparison.simulated.sczoneTotalScore,
        JAFZA: simComparison.simulated.jafzaTotalScore,
      },
    ],
    [simComparison, lang]
  );

  const activePriorities = {
    ...DEFAULT_PRIORITIES,
    ...(input.priorities ?? {}),
  };

  const toggleMarket = (marketId: TargetMarketId) => {
    setInput((prev) => {
      const exists = prev.targetMarkets.includes(marketId);
      if (exists) {
        if (prev.targetMarkets.length <= 1) return prev;
        return {
          ...prev,
          targetMarkets: prev.targetMarkets.filter((m) => m !== marketId),
        };
      }
      return {
        ...prev,
        targetMarkets: [...prev.targetMarkets, marketId],
      };
    });
  };

  const applyPreset = (preset: (typeof PRESET_SCENARIOS)[number]) => {
    const nextInput = {
      ...preset.input,
      projectName: preset.localizedName[lang],
    };
    setInput(nextInput);
    setBaselineInput(nextInput);
    setAiMemo(null);
    setAiError(null);
    setSaveNotice(null);
    setSaveError(null);
  };

  const runQuickWhatIf = (kind: 'double_capex' | 'switch_trade' | 'swap_tax_logistics' | 'shift_eu_egypt' | 'toggle_sea_air') => {
    setBaselineInput({ ...input });
    setWhatIfInput(() => {
      const basePrio = { ...DEFAULT_PRIORITIES, ...(input.priorities ?? {}) };
      switch (kind) {
        case 'double_capex':
          return {
            ...input,
            capexUsd: Math.min(500000000, input.capexUsd * 2),
            projectScale: input.capexUsd * 2 >= 25000000 ? 'mega_strategic' : 'large',
            strategicGoldenLicense: true,
          };
        case 'switch_trade':
          return {
            ...input,
            activityId: 'trade_reexport',
            primaryGoal: 'reexport_hub',
            taxPriority: 'ongoing_zero_qualifying',
            costSensitivity: 'speed_clearance',
            needsSeaAirCorridor: true,
          };
        case 'swap_tax_logistics':
          return {
            ...input,
            priorities: {
              ...basePrio,
              tax: basePrio.tax >= 4 ? 1 : 5,
              logistics: basePrio.logistics >= 4 ? 1 : 5,
              legislative_admin: basePrio.logistics >= 4 ? 2 : 5,
            },
          };
        case 'shift_eu_egypt':
          return {
            ...input,
            targetMarkets: ['eu_africa_fta', 'egypt_domestic'],
            primaryGoal: 'domestic_egypt_access',
            needsSeaAirCorridor: false,
          };
        case 'toggle_sea_air':
          return {
            ...input,
            needsSeaAirCorridor: !input.needsSeaAirCorridor,
            infrastructureNeed: !input.needsSeaAirCorridor
              ? 'sea_air_multimodal'
              : 'industrial_land_port',
          };
      }
    });
  };

  const handleSaveAssessment = async (mode: 'new' | 'update' = 'new') => {
    setSaveNotice(null);
    setSaveError(null);
    if (!user) {
      onNavigate('account');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...input,
        recommendedZone: result.recommendedZone,
        sczoneScore: result.sczoneTotalScore,
        jafzaScore: result.jafzaTotalScore,
      };
      if (mode === 'update' && loadedAssessment) {
        const updated = await updateUserAssessment(
          user.uid,
          loadedAssessment.id,
          loadedAssessment.createdAtMs,
          payload
        );
        saveExtendedFieldsForAssessment(updated.id, input);
        onAssessmentSaved?.(updated);
        await refreshWorkspaceData();
        setSaveNotice(
          lang === 'ar'
            ? `تم تحديث تقييم «${updated.projectName}» في محفظتك بنجاح.`
            : `Updated saved assessment "${updated.projectName}".`
        );
      } else {
        const created = await saveUserAssessment(user.uid, payload);
        saveExtendedFieldsForAssessment(created.id, input);
        onAssessmentSaved?.(created);
        await refreshWorkspaceData();
        setSaveNotice(
          lang === 'ar'
            ? 'تم حفظ تقييم المشروع والتوصية في محفظتك بنجاح.'
            : 'Project assessment and recommendation saved to your portfolio.'
        );
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAiMemo = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          projectInput: input,
          summaryMetrics: {
            recommendedZone: result.recommendedZone,
            sczoneTotalScore: result.sczoneTotalScore,
            jafzaTotalScore: result.jafzaTotalScore,
            applicableCount,
            conditionalCount,
          },
        }),
      });
      const data = (await response.json()) as Partial<AiAdvisoryMemo> & {
        message?: string;
      };
      if (!response.ok) {
        setAiError(
          data.message ||
            (lang === 'ar'
              ? 'تعذر توليد المذكرة الاستشارية بالذكاء الاصطناعي حاليًا.'
              : 'Unable to generate AI executive advisory memo right now.')
        );
        return;
      }
      setAiMemo({
        advisoryHeadline: data.advisoryHeadline || '',
        recommendationSummary: data.recommendationSummary || '',
        keyDrivers: Array.isArray(data.keyDrivers) ? data.keyDrivers : [],
        complianceChecks: Array.isArray(data.complianceChecks)
          ? data.complianceChecks
          : [],
        strategicNextSteps: Array.isArray(data.strategicNextSteps)
          ? data.strategicNextSteps
          : [],
        sources: Array.isArray(data.sources) ? data.sources : [],
      });
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'حدث خطأ في الاتصال بالخادم.'
            : 'Network error while requesting advisory memo.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportCsv = () => {
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = [
      'Section',
      'Zone',
      'Item',
      'Applicability / Score',
      'Analytical Rationale / Conditions',
      'Source',
    ];
    const rows: (string | number)[][] = [
      [
        'Recommendation',
        result.recommendedZone.toUpperCase(),
        t(result.headline, lang),
        `SCZone ${result.sczoneTotalScore}/100 | JAFZA ${result.jafzaTotalScore}/100`,
        t(result.executiveSummary, lang),
        result.citedSources.map((s) => t(s.name, lang)).join('; '),
      ],
      ...result.criteriaBreakdown.map((c) => [
        'Score Breakdown',
        'SCZone vs JAFZA',
        t(c.label, lang),
        `SCZone ${c.sczoneScore}/${c.maxScore} | JAFZA ${c.jafzaScore}/${c.maxScore}`,
        t(c.rationale, lang),
        c.sourceIds.map((id) => RESEARCH_SOURCES[id]?.name[lang] ?? id).join('; '),
      ]),
      ...result.incentiveEvaluations.map((ev) => [
        'Incentive Evaluation',
        ev.incentive.zoneId.toUpperCase(),
        t(ev.incentive.name, lang),
        ev.applicability,
        `${t(ev.reason, lang)} | ${t(ev.actionNote, lang)}`,
        ev.source ? t(ev.source.name, lang) : ev.incentive.sourceId,
      ]),
    ];

    const csv = [
      headers.map(escape).join(','),
      ...rows.map((r) => r.map(escape).join(',')),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'investiq_project_fit_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleHandOffToAssistant = () => {
    const zoneLabel =
      result.recommendedZone === 'sczone'
        ? 'SCZone'
        : result.recommendedZone === 'jafza'
          ? 'JAFZA'
          : lang === 'ar'
            ? 'كلا المنطقتين (ملاءمة مزدوجة)'
            : 'Dual-Hub Fit (SCZone & JAFZA)';
    const prompt =
      lang === 'ar'
        ? `لدي مشروع «${input.projectName || t(result.activityProfile.label, lang)}» في نشاط ${t(result.activityProfile.label, lang)} باستثمار مبدئي $${input.capexUsd.toLocaleString('en-US')} و${input.expectedJobs} فرصة عمل، وأظهر التقييم ${zoneLabel} (SCZone: ${result.sczoneTotalScore}/100 مقابل JAFZA: ${result.jafzaTotalScore}/100). ما أهم الشروط الضريبية والجمركية التي يجب التحقق منها قبل التأسيس؟`
        : `I am evaluating "${input.projectName || t(result.activityProfile.label, lang)}" in ${t(result.activityProfile.label, lang)} with $${input.capexUsd.toLocaleString('en-US')} CAPEX and ${input.expectedJobs} jobs. The InvestIQ Fit Engine scored SCZone ${result.sczoneTotalScore}/100 vs JAFZA ${result.jafzaTotalScore}/100 (${zoneLabel}). Which statutory tax, customs, and compliance conditions should I verify next?`;
    onOpenInAssistant(prompt);
  };

  const renderApplicabilityBadge = (status: IncentiveApplicabilityStatus) => {
    if (status === 'applicable') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>{lang === 'ar' ? 'منطبق على مشروعك' : 'Applicable'}</span>
        </span>
      );
    }
    if (status === 'conditional') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
          <HelpCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>{lang === 'ar' ? 'منطبق بشروط' : 'Conditional'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>{lang === 'ar' ? 'غير منطبق / منتهٍ' : 'Not Applicable'}</span>
      </span>
    );
  };

  const eqBudgetText =
    input.currency === 'EGP'
      ? `≈ ${(input.capexUsd * 50).toLocaleString('en-US')} EGP`
      : input.currency === 'AED'
        ? `≈ ${(input.capexUsd * 3.6725).toLocaleString('en-US')} AED`
        : `$${input.capexUsd.toLocaleString('en-US')} USD`;

  return (
    <div className="space-y-6">
      {/* Executive Intro, Action Toolbar & 3-Mode Workspace Switcher */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: EASE_EXPO }}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AnimatedIconBadge className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 shrink-0 mt-0.5">
              <Compass className="w-5 h-5" />
            </AnimatedIconBadge>
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'الملف الاستثماري ومحرك التوصية ومحاكي القرار'
                  : 'Investor Profile, Decision Engine & What-If Simulator'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
                {lang === 'ar'
                  ? 'حدّد مواصفات مشروعك وأوزان الأولويات التسع (1–5) ليحلّل InvestIQ التوصية المرجّحة، ويختبر سيناريوهات «ماذا لو؟»، ويُصدر تقرير قرار من 8 أقسام.'
                  : 'Configure your project profile and 9 priority weights (1–5). InvestIQ computes priority-weighted fit, tests What-If scenarios, and exports an 8-section decision report.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <MotionButton
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-700" />
              <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
            </MotionButton>

            {loadedAssessment && user ? (
              <>
                <MotionButton
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveAssessment('update')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {saving
                      ? lang === 'ar'
                        ? 'جاري التحديث...'
                        : 'Updating...'
                      : lang === 'ar'
                        ? 'تحديث التقييم'
                        : 'Update Assessment'}
                  </span>
                </MotionButton>
                <MotionButton
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveAssessment('new')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'حفظ كنسخة جديدة' : 'Save New Copy'}</span>
                </MotionButton>
              </>
            ) : (
              <MotionButton
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAssessment('new')}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {user ? <BookmarkPlus className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
                <span>
                  {saving
                    ? lang === 'ar'
                      ? 'جاري الحفظ...'
                      : 'Saving...'
                    : user
                      ? lang === 'ar'
                        ? 'حفظ التقييم في المحفظة'
                        : 'Save to Portfolio'
                      : lang === 'ar'
                        ? 'سجّل الدخول للحفظ'
                        : 'Sign In to Save'}
                </span>
              </MotionButton>
            )}
          </div>
        </div>

        {/* Mode Switcher + Sample Scenarios */}
        <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto no-scrollbar">
            {(
              [
                {
                  id: 'analysis' as const,
                  icon: Compass,
                  ar: 'التوصية والتحليل المسبّب',
                  en: 'Profile & Recommendation',
                },
                {
                  id: 'simulator' as const,
                  icon: FlaskConical,
                  ar: 'محاكي القرار «ماذا لو؟»',
                  en: 'What-If Simulator',
                },
                {
                  id: 'report' as const,
                  icon: FileText,
                  ar: 'التقرير الاستثماري (8 أقسام)',
                  en: 'Decision Report (8 Sections)',
                },
              ]
            ).map((mode) => {
              const Icon = mode.icon;
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    if (mode.id === 'simulator') {
                      setBaselineInput({ ...input });
                    }
                    setViewMode(mode.id);
                  }}
                  className={`relative min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                    active ? 'text-[#0B192C]' : 'text-slate-600 hover:text-[#0B192C]'
                  }`}
                >
                  {active && <SlidingTabPill layoutId="advisorViewModePill" />}
                  <Icon className="w-3.5 h-3.5 relative z-10 text-emerald-700" />
                  <span className="relative z-10">{mode[lang]}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'سيناريوهات نموذجية:' : 'Sample Profiles:'}
            </span>
            {PRESET_SCENARIOS.map((preset) => (
              <MotionButton
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-[#0B192C] text-[#0B192C] hover:text-white border border-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label[lang]}
              </MotionButton>
            ))}
          </div>
        </div>
      </motion.section>

      {saveNotice && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2.5 text-xs sm:text-sm text-emerald-900"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{saveNotice}</span>
        </motion.div>
      )}

      {saveError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs sm:text-sm text-red-900">
          {saveError}
        </div>
      )}

      {/* VIEW MODE 3: 8-SECTION DECISION REPORT */}
      {viewMode === 'report' && (
        <DecisionReportView
          lang={lang}
          input={input}
          result={result}
          onOpenInCalculator={onOpenInCalculator}
        />
      )}

      {/* VIEW MODE 2: WHAT-IF DECISION SIMULATOR */}
      {viewMode === 'simulator' && (
        <div className="space-y-6">
          {/* Quick One-Click Test Scenarios */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700">
                  <FlaskConical className="w-4 h-4" />
                </AnimatedIconBadge>
                <div>
                  <h3 className="text-base font-bold text-[#0B192C]">
                    {lang === 'ar'
                      ? 'محاكي القرار «ماذا لو؟» — مقارنة السيناريو الأساسي بالسيناريو المعدّل'
                      : 'What-If Decision Simulator — Baseline vs. Mutated Scenario'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'جرّب تغيير رأس المال أو النشاط أو الأسواق أو الأولويات وشاهد أثر ذلك فورًا على انعكاس القرار والحوافز.'
                      : 'Test CAPEX, sector, market, or priority mutations to observe live verdict flips and shifted incentives.'}
                  </p>
                </div>
              </div>
              <MotionButton
                type="button"
                onClick={() => {
                  setBaselineInput({ ...input });
                  setWhatIfInput({ ...input });
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-emerald-700" />
                <span>{lang === 'ar' ? 'مزامنة مع ملفي النشط' : 'Sync with Active Profile'}</span>
              </MotionButton>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">
                {lang === 'ar' ? 'اختبارات سريعة بضغطة واحدة:' : 'One-Click Sensitivity Tests:'}
              </span>
              {[
                { id: 'double_capex' as const, ar: 'مضاعفة رأس المال ×2', en: 'Double CAPEX (2×)' },
                { id: 'switch_trade' as const, ar: 'التبديل إلى التجارة وإعادة التصدير', en: 'Switch to Trade & Re-Export' },
                { id: 'swap_tax_logistics' as const, ar: 'عكس أولوية الضرائب مقابل اللوجستيات', en: 'Swap Tax vs Logistics Weight' },
                { id: 'shift_eu_egypt' as const, ar: 'توجيه الأسواق لأوروبا/أفريقيا ومصر', en: 'Shift to EU/Africa & Egypt' },
                { id: 'toggle_sea_air' as const, ar: 'تبديل شرط الربط البحري-الجوي', en: 'Toggle Sea-Air Requirement' },
              ].map((btn) => (
                <MotionButton
                  key={btn.id}
                  type="button"
                  onClick={() => runQuickWhatIf(btn.id)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-[#0B192C] hover:text-white text-[#0B192C] border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {btn[lang]}
                </MotionButton>
              ))}
            </div>
          </section>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Scenario B Mutation Controls */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <h4 className="text-sm font-bold text-[#0B192C] border-b border-slate-100 pb-2.5">
                {lang === 'ar' ? 'تعديل متغيرات سيناريو المحاكاة (B)' : 'Edit What-If Scenario (B) Parameters'}
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'النشاط الاقتصادي (B)' : 'Activity (Scenario B)'}
                </label>
                <select
                  value={whatIfInput.activityId}
                  onChange={(e) =>
                    setWhatIfInput((prev) => ({
                      ...prev,
                      activityId: e.target.value as ActivityId,
                    }))
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                >
                  {ELIGIBLE_ACTIVITIES_DATA.map((a) => (
                    <option key={a.id} value={a.id}>
                      {t(a.label, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'رأس المال USD (B)' : 'CAPEX USD (B)'}
                  </label>
                  <input
                    type="number"
                    min={10000}
                    step={500000}
                    value={whatIfInput.capexUsd}
                    onChange={(e) =>
                      setWhatIfInput((prev) => ({
                        ...prev,
                        capexUsd: Math.max(10000, Number(e.target.value) || 10000),
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'أولوية الضريبة (B)' : 'Tax Priority (B)'}
                  </label>
                  <select
                    value={whatIfInput.taxPriority}
                    onChange={(e) =>
                      setWhatIfInput((prev) => ({
                        ...prev,
                        taxPriority: e.target.value as InvestorProjectInput['taxPriority'],
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                  >
                    <option value="capex_deduction">{lang === 'ar' ? 'خصم 50% CAPEX' : '50% CAPEX Deduction'}</option>
                    <option value="ongoing_zero_qualifying">{lang === 'ar' ? '0% مستمر مؤهل' : '0% Qualifying Tax'}</option>
                    <option value="balanced">{lang === 'ar' ? 'متوازن' : 'Balanced'}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  {lang === 'ar' ? 'الأسواق المستهدفة (B)' : 'Target Markets (B)'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TARGET_MARKETS_DATA.map((m) => {
                    const active = whatIfInput.targetMarkets.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          setWhatIfInput((prev) => {
                            const exists = prev.targetMarkets.includes(m.id);
                            if (exists && prev.targetMarkets.length <= 1) return prev;
                            return {
                              ...prev,
                              targetMarkets: exists
                                ? prev.targetMarkets.filter((x) => x !== m.id)
                                : [...prev.targetMarkets, m.id],
                            };
                          })
                        }
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                          active
                            ? 'bg-[#0B192C] text-white border-[#0B192C]'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {t(m.label, lang)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-600">
                  {lang === 'ar' ? 'تعديل أوزان الأولويات الحاسمة (B):' : 'Adjust Key Priority Weights (B):'}
                </p>
                {(['tax', 'logistics', 'operating_costs', 'market_access'] as const).map((pk) => {
                  const currentW = (whatIfInput.priorities ?? DEFAULT_PRIORITIES)[pk] ?? 3;
                  return (
                    <div key={pk} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700 font-medium">{t(UI_TEXT.priorities[pk], lang)}</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() =>
                              setWhatIfInput((prev) => ({
                                ...prev,
                                priorities: {
                                  ...DEFAULT_PRIORITIES,
                                  ...(prev.priorities ?? {}),
                                  [pk]: w,
                                },
                              }))
                            }
                            className={`w-7 h-7 rounded-md text-xs font-mono-num font-bold cursor-pointer ${
                              currentW === w
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  setWhatIfInput((prev) => ({
                    ...prev,
                    needsSeaAirCorridor: !prev.needsSeaAirCorridor,
                  }))
                }
                className={`w-full min-h-[40px] flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                  whatIfInput.needsSeaAirCorridor
                    ? 'bg-emerald-50 border-emerald-300 text-[#0B192C]'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {whatIfInput.needsSeaAirCorridor ? (
                  <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <span>{lang === 'ar' ? 'تفعيل شرط الربط البحري-الجوي (Sea-Air)' : 'Require Sea-Air Corridor'}</span>
              </button>

              <MotionButton
                type="button"
                onClick={() => {
                  setInput({ ...whatIfInput });
                  setViewMode('analysis');
                }}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {lang === 'ar'
                    ? 'اعتماد سيناريو المحاكاة (B) كملفي النشط'
                    : 'Apply Scenario (B) to Active Profile'}
                </span>
              </MotionButton>
            </section>

            {/* Simulator Comparison Output */}
            <div className="lg:col-span-7 space-y-5">
              <section className="bg-[#0B192C] text-white rounded-2xl p-6 border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-emerald-300">
                      {simComparison.zoneFlipped
                        ? lang === 'ar'
                          ? 'تنبيه تحول: انعكس القرار الاستثماري في هذا السيناريو!'
                          : 'Verdict Flipped under What-If Parameters!'
                        : lang === 'ar'
                          ? 'نتيجة المقارنة: التوصية الأساسية ثابتة'
                          : 'Verdict Unchanged Between Scenarios'}
                    </span>
                    <h4 className="text-lg font-bold text-white">
                      {lang === 'ar' ? 'الأساس: ' : 'Baseline: '}
                      {simComparison.baseline.recommendedZone.toUpperCase()}
                      <span className="mx-2 text-slate-400">→</span>
                      {lang === 'ar' ? 'المحاكاة: ' : 'What-If: '}
                      <span className="text-emerald-300">
                        {simComparison.simulated.recommendedZone.toUpperCase()}
                      </span>
                    </h4>
                  </div>

                  <div className="grid grid-cols-2 gap-3 bg-[#11233D] border border-slate-700 rounded-xl p-3 text-xs">
                    <div>
                      <p className="text-slate-400">Δ SCZone</p>
                      <p className="text-lg font-bold font-mono-num text-white">
                        {simComparison.sczoneDelta >= 0 ? `+${simComparison.sczoneDelta}` : simComparison.sczoneDelta}
                      </p>
                    </div>
                    <div className="border-s border-slate-700 ps-3">
                      <p className="text-slate-400">Δ JAFZA</p>
                      <p className="text-lg font-bold font-mono-num text-emerald-300">
                        {simComparison.jafzaDelta >= 0 ? `+${simComparison.jafzaDelta}` : simComparison.jafzaDelta}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-300 border-t border-slate-800 pt-3">
                  {simComparison.causalSummary.map((line, i) => (
                    <p key={i}>• {t(line, lang)}</p>
                  ))}
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <h4 className="text-sm font-bold text-[#0B192C]">
                  {lang === 'ar' ? 'مقارنة الدرجات الإجمالية بين السيناريوهين' : 'Baseline vs. What-If Total Score Comparison'}
                </h4>
                <div className="h-52 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={simulatorChartData} margin={{ top: 8, right: 12, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="SCZone" fill="#0B192C" radius={[4, 4, 0, 0]} maxBarSize={44} />
                      <Bar dataKey="JAFZA" fill="#15803D" radius={[4, 4, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  {simComparison.criterionDeltas.map((cd) => (
                    <div key={cd.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0B192C]">{t(cd.label, lang)}</span>
                      <span className="font-mono-num text-slate-600">
                        SCZ {cd.sczoneDelta >= 0 ? `+${cd.sczoneDelta}` : cd.sczoneDelta} · JAF {cd.jafzaDelta >= 0 ? `+${cd.jafzaDelta}` : cd.jafzaDelta}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {simComparison.shiftedIncentives.length > 0 && (
                <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <h4 className="text-sm font-bold text-[#0B192C]">
                    {lang === 'ar' ? 'الحوافز التي تغير انطباقها في هذا السيناريو' : 'Incentives Whose Eligibility Shifted'}
                  </h4>
                  <div className="space-y-2 text-xs">
                    {simComparison.shiftedIncentives.map((sh) => (
                      <div key={sh.incentiveId} className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#0B192C]">
                          {sh.zoneId.toUpperCase()} · {t(sh.name, lang)}
                        </span>
                        <span className="font-mono-num text-amber-900 font-semibold">
                          {sh.fromStatus} → {sh.toStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 1: INVESTOR PROFILE & ANALYTICAL RECOMMENDATION */}
      {viewMode === 'analysis' && (
        <>
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left: Complete Investor Profile Form */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-slate-100 text-[#0B192C]">
                    <SlidersHorizontal className="w-4 h-4" />
                  </AnimatedIconBadge>
                  <h3 className="text-base font-bold text-[#0B192C]">
                    {lang === 'ar' ? 'الملف الاستثماري وأولوياتك التسع' : 'Investor Profile & 9 Priorities'}
                  </h3>
                </div>
                <span className="text-xs font-mono-num font-semibold text-emerald-800">
                  {result.dataCompletenessPct}%
                </span>
              </div>

              {/* Completeness Bar */}
              <div className="space-y-1">
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${result.dataCompletenessPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  {lang === 'ar'
                    ? `اكتمال بيانات الملف الاستثماري: ${result.dataCompletenessPct}%`
                    : `Investor Profile Completeness: ${result.dataCompletenessPct}%`}
                </p>
              </div>

              <div className="space-y-4">
                {/* Project Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'اسم المشروع أو المبادرة' : 'Project Name'}
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={input.projectName}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, projectName: e.target.value }))
                    }
                    placeholder={
                      lang === 'ar' ? 'مثال: مصنع مكونات طاقة متجددة' : 'e.g., Clean-Tech Assembly Plant'
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>

                {/* Activity & Scale */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'النشاط الاقتصادي' : 'Economic Activity'}
                    </label>
                    <select
                      value={input.activityId}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          activityId: e.target.value as ActivityId,
                        }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    >
                      {ELIGIBLE_ACTIVITIES_DATA.map((act) => (
                        <option key={act.id} value={act.id}>
                          {t(act.label, lang)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'حجم المشروع' : 'Project Scale'}
                    </label>
                    <select
                      value={input.projectScale ?? 'large'}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          projectScale: e.target.value as ProjectScaleId,
                        }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    >
                      {(['small_medium', 'large', 'mega_strategic'] as const).map((sc) => (
                        <option key={sc} value={sc}>
                          {t(UI_TEXT.projectScales[sc], lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Products & Services Nature */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'طبيعة المنتجات أو الخدمات المستهدفة' : 'Target Products or Services'}
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={input.productsServices ?? ''}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, productsServices: e.target.value }))
                    }
                    placeholder={
                      lang === 'ar'
                        ? 'مثال: تصنيع ألواح شمسية / توزيع قطع غيار مبردة'
                        : 'e.g., Solar PV assembly / regional cold-chain distribution'
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>

                {/* Primary Operational Goal & Infrastructure Need */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'الهدف التشغيلي الأساسي' : 'Primary Objective'}
                    </label>
                    <select
                      value={input.primaryGoal}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          primaryGoal: e.target.value as PrimaryGoalId,
                        }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    >
                      {PRIMARY_GOALS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {t(g.label, lang)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'احتياج البنية والموانئ' : 'Infrastructure Need'}
                    </label>
                    <select
                      value={input.infrastructureNeed ?? 'industrial_land_port'}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          infrastructureNeed: e.target.value as InfrastructureNeedId,
                        }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    >
                      {(
                        [
                          'industrial_land_port',
                          'sea_air_multimodal',
                          'bonded_warehouse_logistics',
                          'utilities_special_approvals',
                        ] as const
                      ).map((inf) => (
                        <option key={inf} value={inf}>
                          {t(UI_TEXT.infrastructureNeeds[inf], lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Currency, CAPEX & Jobs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'عملة الجدوى' : 'Currency'}
                    </label>
                    <select
                      value={input.currency ?? 'USD'}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          currency: e.target.value as CurrencyCode,
                        }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    >
                      <option value="USD">USD</option>
                      <option value="EGP">EGP</option>
                      <option value="AED">AED</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'رأس المال (USD)' : 'CAPEX (USD)'}
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={10000}
                      step={100000}
                      value={input.capexUsd}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setInput((prev) => ({
                          ...prev,
                          capexUsd: Number.isFinite(val) ? Math.max(10000, val) : 10000,
                        }));
                      }}
                      className="w-full min-h-[44px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'العمالة المتوقعة' : 'Direct Jobs'}
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={50000}
                      value={input.expectedJobs}
                      onChange={(e) => {
                        const val = Math.round(Number(e.target.value));
                        setInput((prev) => ({
                          ...prev,
                          expectedJobs: Number.isFinite(val) ? Math.max(1, val) : 1,
                        }));
                      }}
                      className="w-full min-h-[44px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>
                </div>
                {input.currency && input.currency !== 'USD' && (
                  <p className="text-[11px] text-slate-500 font-mono-num">
                    {lang === 'ar'
                      ? `المعادل الاسترشادي للحاسبة: ${eqBudgetText} (يُستخدم لتوحيد عملة الجدوى)`
                      : `Indicative calculator equivalent: ${eqBudgetText}`}
                  </p>
                )}

                {/* Target Markets Multi-Select */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600">
                    {lang === 'ar'
                      ? 'الأسواق المستهدفة للتصدير أو البيع:'
                      : 'Target Sales & Export Markets:'}
                  </label>
                  <div className="space-y-1.5">
                    {TARGET_MARKETS_DATA.map((m) => {
                      const selected = input.targetMarkets.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMarket(m.id)}
                          className={`w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs text-start transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#0B192C] text-white border-[#0B192C]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {selected ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="font-medium leading-snug">{t(m.label, lang)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 9 Priority Weights Matrix (1–5) */}
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0B192C]">
                      {lang === 'ar'
                        ? 'ترتيب وأوزان الأولويات التسع (1 = منخفض · 5 = حاسم):'
                        : '9 Investor Priorities (1 = Low · 5 = Critical):'}
                    </p>
                    <div className="flex flex-wrap items-center gap-1">
                      {(['balanced', 'industrial_capex', 'trade_reexport_fast'] as const).map((pid) => (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => applyPriorityPreset(pid)}
                          className="px-2 py-1 rounded-md bg-slate-100 hover:bg-[#0B192C] hover:text-white text-[10px] font-semibold text-slate-700 transition-colors cursor-pointer"
                        >
                          {t(PRIORITY_PRESETS[pid].label, lang)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {PRIORITY_KEYS.map((key) => {
                      const val = activePriorities[key];
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5"
                        >
                          <span className="text-[11px] font-medium text-[#0B192C]">
                            {t(UI_TEXT.priorities[key], lang)}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {[1, 2, 3, 4, 5].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => updatePriority(key, num)}
                                className={`w-6 h-6 rounded text-[11px] font-mono-num font-bold transition-colors cursor-pointer ${
                                  val === num
                                    ? 'bg-[#0B192C] text-white'
                                    : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {num}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tax & Cost Priorities */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'الأولوية الضريبية' : 'Tax Structure Priority'}
                    </label>
                    <select
                      value={input.taxPriority}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          taxPriority: e.target.value as InvestorProjectInput['taxPriority'],
                        }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    >
                      <option value="capex_deduction">
                        {lang === 'ar' ? 'خصم رأسمالي 50% (7 سنوات)' : '50% CAPEX Deduction (7 yrs)'}
                      </option>
                      <option value="ongoing_zero_qualifying">
                        {lang === 'ar' ? '0% مستمر للدخل المؤهل' : 'Ongoing 0% Qualifying Income'}
                      </option>
                      <option value="balanced">
                        {lang === 'ar' ? 'تقييم متوازن' : 'Balanced Evaluation'}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'التكلفة مقابل السرعة' : 'Cost vs. Speed Sensitivity'}
                    </label>
                    <select
                      value={input.costSensitivity}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          costSensitivity: e.target.value as InvestorProjectInput['costSensitivity'],
                        }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    >
                      <option value="capex_opex_relief">
                        {lang === 'ar' ? 'خفض تكلفة الأرض والتشغيل' : 'Lower Land & Operating Cost'}
                      </option>
                      <option value="speed_clearance">
                        {lang === 'ar' ? 'سرعة التخليص والجاهزية' : 'Clearance Speed & Turnkey'}
                      </option>
                      <option value="balanced">
                        {lang === 'ar' ? 'توازن التكلفة والسرعة' : 'Balanced Cost & Speed'}
                      </option>
                    </select>
                  </div>
                </div>

                {/* Regulatory & Eligibility Checkboxes */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    {lang === 'ar'
                      ? 'معايير وشروط الأهلية التشغيلية:'
                      : 'Operational & Statutory Conditions:'}
                  </p>
                  {[
                    {
                      key: 'productionWithinTwoYears' as const,
                      label: {
                        ar: 'بدء الإنتاج الفعلي خلال سنتين (رد 50% من قيمة الأرض)',
                        en: 'Begin production within 2 years (50% land refund)',
                      },
                    },
                    {
                      key: 'importsHeavyEquipment' as const,
                      label: {
                        ar: 'استيراد آلات ومعدات وخامات إنتاجية (0% جمارك)',
                        en: 'Import machinery & raw materials (0% customs)',
                      },
                    },
                    {
                      key: 'strategicGoldenLicense' as const,
                      label: {
                        ar: 'مشروع استراتيجي مؤهل للرخصة الذهبية (SCZone)',
                        en: 'Strategic scale eligible for Golden License (SCZone)',
                      },
                    },
                    {
                      key: 'needsSeaAirCorridor' as const,
                      label: {
                        ar: 'حاجة جوهرية للربط البحري-الجوي الفوري (Sea-Air)',
                        en: 'Requires integrated Sea-Air corridor (JAFZA)',
                      },
                    },
                    {
                      key: 'freeZoneSubstanceReady' as const,
                      label: {
                        ar: 'جاهزية استيفاء الجوهر الاقتصادي الإماراتي (0% ضريبة)',
                        en: 'Ready for UAE economic substance (0% tax)',
                      },
                    },
                    {
                      key: 'unrestrictedRepatriationPriority' as const,
                      label: {
                        ar: 'أولوية قصوى لحرية تحويل الأرباح ورأس المال',
                        en: 'Top priority on unrestricted profit repatriation',
                      },
                    },
                  ].map((item) => {
                    const checked = input[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setInput((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key],
                          }))
                        }
                        className={`w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs text-start transition-colors cursor-pointer ${
                          checked
                            ? 'bg-emerald-50 border-emerald-300 text-[#0B192C]'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className="leading-snug">{t(item.label, lang)}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Notes */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'ملاحظات إضافية للمشروع (اختياري)' : 'Project Notes (Optional)'}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={input.customNotes}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, customNotes: e.target.value }))
                    }
                    placeholder={
                      lang === 'ar'
                        ? 'أي متطلبات مساحية أو تمويلية أو زمنية خاصة...'
                        : 'Any specific space, utility, or timeline requirements...'
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
              </div>
            </section>

            {/* Right: Analytical Recommendation & Priority Matrix Output */}
            <div className="lg:col-span-7 space-y-6">
              {result.isInconclusive && result.inconclusiveReason && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
                  <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">
                      {lang === 'ar'
                        ? 'تنبيه شفافية القرار: نتيجة أولية / غير حاسمة رقميًا'
                        : 'Decision Transparency Notice: Preliminary / Numerically Close'}
                    </p>
                    <p className="leading-relaxed">{t(result.inconclusiveReason, lang)}</p>
                  </div>
                </div>
              )}

              {/* Primary Recommendation Card */}
              <motion.section
                key={`${result.recommendedZone}-${result.sczoneTotalScore}-${result.jafzaTotalScore}`}
                initial={{ opacity: 0.92, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: EASE_EXPO }}
                className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-7 border border-slate-800 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-300">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>
                        {result.recommendedZone === 'sczone'
                          ? lang === 'ar'
                            ? 'توصية مسبّبة: قناة السويس (SCZone)'
                            : 'Evidence-Based Recommendation: SCZone'
                          : result.recommendedZone === 'jafza'
                            ? lang === 'ar'
                              ? 'توصية مسبّبة: جبل علي (JAFZA)'
                              : 'Evidence-Based Recommendation: JAFZA'
                            : lang === 'ar'
                              ? 'توصية مزدوجة متقاربة'
                              : 'Close Dual-Hub Fit'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-300">
                        {result.marginLevel === 'clear'
                          ? lang === 'ar'
                            ? 'فارق ملاءمة واضح'
                            : 'Clear Margin'
                          : result.marginLevel === 'moderate'
                            ? lang === 'ar'
                              ? 'تفوق متوسط'
                              : 'Moderate Edge'
                            : lang === 'ar'
                              ? 'مفاضلة متقاربة'
                              : 'Close Trade-off'}
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold leading-snug text-white">
                      {t(result.headline, lang)}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {t(result.executiveSummary, lang)}
                    </p>
                  </div>

                  {/* Dual Score Comparison Block */}
                  <div className="grid grid-cols-2 gap-3 shrink-0 bg-[#11233D] border border-slate-700/80 rounded-xl p-3.5 w-full sm:w-auto sm:min-w-[210px]">
                    <div className="space-y-0.5">
                      <p className="text-[11px] text-slate-400">SCZone</p>
                      <p className="text-2xl font-bold font-mono-num text-white">
                        <AnimatedNumber value={result.sczoneTotalScore} />
                        <span className="text-xs text-slate-400 font-normal">/100</span>
                      </p>
                    </div>
                    <div className="space-y-0.5 border-s border-slate-700 ps-3">
                      <p className="text-[11px] text-slate-400">JAFZA</p>
                      <p className="text-2xl font-bold font-mono-num text-emerald-300">
                        <AnimatedNumber value={result.jafzaTotalScore} />
                        <span className="text-xs text-slate-400 font-normal">/100</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Recommended Sub-Hub & Complementary Option */}
                <div className="grid sm:grid-cols-2 gap-3 pt-1">
                  <div className="bg-[#11233D] border border-slate-700/70 rounded-xl p-4 space-y-1">
                    <p className="text-[11px] font-semibold text-emerald-300">
                      {lang === 'ar' ? 'النطاق / المجمع المقترح داخل المنطقة' : 'Suggested Cluster / Sub-Hub'}
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-white leading-relaxed">
                      {t(result.recommendedSubHub, lang)}
                    </p>
                  </div>
                  <div className="bg-[#11233D] border border-slate-700/70 rounded-xl p-4 space-y-1">
                    <p className="text-[11px] font-semibold text-slate-300">
                      {lang === 'ar' ? 'الدور البديل أو المكمّل للمنطقة الأخرى' : 'Complementary Alternative Role'}
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {t(result.alternativeRoleNote, lang)}
                    </p>
                  </div>
                </div>

                {/* Downstream Platform Workflow Actions */}
                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
                  <MotionButton
                    type="button"
                    onClick={() => onOpenInCalculator(result.calculatorSeed)}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Calculator className="w-4 h-4" />
                    <span>
                      {lang === 'ar' ? 'نمذجة الجدوى في الحاسبة' : 'Model in Calculator'}
                    </span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </MotionButton>

                  <MotionButton
                    type="button"
                    onClick={() => setViewMode('report')}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>
                      {lang === 'ar' ? 'فتح التقرير المخصص (8 أقسام)' : 'Open 8-Section Report'}
                    </span>
                  </MotionButton>

                  <MotionButton
                    type="button"
                    disabled={aiLoading}
                    onClick={() => void handleGenerateAiMemo()}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#0B192C] hover:bg-slate-100 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <FileText className="w-4 h-4 text-emerald-700" />
                    <span>
                      {aiLoading
                        ? lang === 'ar'
                          ? 'جاري صياغة المذكرة...'
                          : 'Drafting AI Memo...'
                        : lang === 'ar'
                          ? 'توليد مذكرة استشارية AI'
                          : 'Generate AI Memo'}
                    </span>
                  </MotionButton>

                  <MotionButton
                    type="button"
                    onClick={handleHandOffToAssistant}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BotMessageSquare className="w-4 h-4 text-emerald-400" />
                    <span>
                      {lang === 'ar' ? 'مناقشة المستشار الذكي' : 'Discuss in AI Chat'}
                    </span>
                  </MotionButton>
                </div>
              </motion.section>

              {aiError && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2.5 text-xs sm:text-sm text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {aiMemo && (
                <motion.section
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-emerald-300 rounded-2xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-emerald-700">
                        {lang === 'ar' ? 'مذكرة تنفيذية مولّدة بالذكاء الاصطناعي' : 'AI-Drafted Executive Advisory Memo'}
                      </p>
                      <h4 className="text-base font-bold text-[#0B192C]">
                        {aiMemo.advisoryHeadline}
                      </h4>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {aiMemo.recommendationSummary}
                  </p>
                  <div className="grid md:grid-cols-3 gap-4 text-xs">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                      <p className="font-bold text-[#0B192C]">
                        {lang === 'ar' ? 'دوافع القرار' : 'Key Drivers'}
                      </p>
                      <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                        {aiMemo.keyDrivers.map((d, i) => (
                          <li key={i}>• {d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2">
                      <p className="font-bold text-amber-950">
                        {lang === 'ar' ? 'تحققات تنظيمية لازمة' : 'Compliance Checks'}
                      </p>
                      <ul className="space-y-1.5 text-amber-950 leading-relaxed">
                        {aiMemo.complianceChecks.map((c, i) => (
                          <li key={i}>• {c}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3.5 space-y-2">
                      <p className="font-bold text-emerald-950">
                        {lang === 'ar' ? 'الخطوات العملية التالية' : 'Next Steps'}
                      </p>
                      <ul className="space-y-1.5 text-emerald-950 leading-relaxed">
                        {aiMemo.strategicNextSteps.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  {aiMemo.sources.length > 0 && (
                    <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                      <span className="font-semibold text-slate-700">
                        {lang === 'ar' ? 'المصادر المستند إليها: ' : 'Cited Authorities: '}
                      </span>
                      {aiMemo.sources.join(' · ')}
                    </p>
                  )}
                </motion.section>
              )}

              {/* 4-Dimension Score Breakdown & Chart */}
              <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-emerald-700" />
                    <h3 className="text-base font-bold text-[#0B192C]">
                      {lang === 'ar'
                        ? 'تفصيل درجات الملاءمة عبر المحاور الأربعة (25 نقطة لكل محور)'
                        : 'Weighted Alignment Breakdown Across 4 Criteria (25 pts each)'}
                    </h3>
                  </div>
                </div>

                <div className="h-56 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
                      <YAxis domain={[0, 25]} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip formatter={(v) => [`${Number(v ?? 0)}/25`, undefined]} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="SCZone" fill="#0B192C" radius={[4, 4, 0, 0]} maxBarSize={36} />
                      <Bar dataKey="JAFZA" fill="#15803D" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  {result.criteriaBreakdown.map((c) => (
                    <div
                      key={c.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-[#0B192C]">{t(c.label, lang)}</h4>
                        <span className="text-[11px] font-mono-num text-slate-600 shrink-0">
                          {c.sczoneScore} vs {c.jafzaScore} /{c.maxScore}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="w-14 text-slate-600 font-semibold">SCZone</span>
                          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: Math.max(0.04, c.sczoneScore / c.maxScore) }}
                              transition={{ duration: 0.72, ease: EASE_EXPO }}
                              className="w-full h-full bg-[#0B192C] rounded-full will-change-transform"
                              style={{ transformOrigin: 'inline-start' }}
                            />
                          </div>
                          <span className="font-mono-num font-semibold text-[#0B192C]">
                            {c.sczoneScore}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="w-14 text-emerald-700 font-semibold">JAFZA</span>
                          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: Math.max(0.04, c.jafzaScore / c.maxScore) }}
                              transition={{ duration: 0.72, delay: 0.08, ease: EASE_EXPO }}
                              className="w-full h-full bg-emerald-600 rounded-full will-change-transform"
                              style={{ transformOrigin: 'inline-start' }}
                            />
                          </div>
                          <span className="font-mono-num font-semibold text-emerald-700">
                            {c.jafzaScore}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {t(c.rationale, lang)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 9-Priority Alignment Breakdown */}
              <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <h3 className="text-sm font-bold text-[#0B192C]">
                    {lang === 'ar'
                      ? 'تأثير أوزان أولوياتك التسع على التقييم المرجّح'
                      : 'How Your 9 Priority Weights Shaped the Score'}
                  </h3>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    SCZone {result.sczoneTotalScore} vs JAFZA {result.jafzaTotalScore}
                  </span>
                </div>
                <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                  {result.weightedDimensions.map((d) => (
                    <div
                      key={d.key}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#0B192C] truncate">{t(d.label, lang)}</span>
                        <span className="text-[11px] font-mono-num font-bold text-emerald-700 shrink-0">
                          ×{d.weight}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono-num text-slate-600">
                        SCZ {d.sczoneWeightedScore} · JAF {d.jafzaWeightedScore}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Reasons & Compliance Caveats */}
              <StaggerSection className="grid md:grid-cols-2 gap-4">
                <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center gap-2 text-[#0B192C] border-b border-slate-100 pb-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <h3 className="text-sm font-bold">
                      {lang === 'ar' ? 'أسباب التوصية المستندة للبيانات' : 'Why This Zone Fits Your Project'}
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {result.primaryReasons.map((reason, idx) => (
                      <div key={idx} className="space-y-1 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                        <p className="text-xs font-bold text-[#0B192C]">{t(reason.title, lang)}</p>
                        <p className="text-xs text-slate-600 leading-relaxed">{t(reason.detail, lang)}</p>
                        <p className="text-[11px] text-slate-400">
                          {reason.sourceIds
                            .map((id) => RESEARCH_SOURCES[id]?.name[lang])
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </StaggerCard>

                <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center gap-2 text-[#0B192C] border-b border-slate-100 pb-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <h3 className="text-sm font-bold">
                      {lang === 'ar' ? 'قيود واشتراطات يجب التحقق منها' : 'Key Caveats & Compliance Checks'}
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {result.caveatsAndRisks.map((caveat, idx) => (
                      <div key={idx} className="space-y-1 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                        <p className="text-xs font-bold text-[#0B192C]">{t(caveat.title, lang)}</p>
                        <p className="text-xs text-slate-600 leading-relaxed">{t(caveat.detail, lang)}</p>
                        <p className="text-[11px] text-slate-400">
                          {caveat.sourceIds
                            .map((id) => RESEARCH_SOURCES[id]?.name[lang])
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </StaggerCard>
              </StaggerSection>
            </div>
          </div>

          {/* Incentive-by-Incentive Condition Evaluation Section */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-700" />
                  <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                    {lang === 'ar'
                      ? 'تقييم الحوافز المناسبة ومدى انطباق شروطها على مشروعك'
                      : 'Tailored Incentive Eligibility & Condition Matching'}
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  {lang === 'ar'
                    ? `منطبق: ${applicableCount} · منطبق بشروط: ${conditionalCount} · إجمالي الحوافز المفحوصة: ${result.incentiveEvaluations.length}`
                    : `Applicable: ${applicableCount} · Conditional: ${conditionalCount} · Total evaluated: ${result.incentiveEvaluations.length}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                  {(['all', 'sczone', 'jafza'] as const).map((zf) => {
                    const active = incentiveZoneFilter === zf;
                    return (
                      <button
                        key={zf}
                        type="button"
                        onClick={() => setIncentiveZoneFilter(zf)}
                        className={`relative min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          active ? 'text-[#0B192C]' : 'text-slate-600 hover:text-[#0B192C]'
                        }`}
                      >
                        {active && <SlidingTabPill layoutId="advisorZoneFilterPill" />}
                        <span className="relative z-10">
                          {zf === 'all'
                            ? lang === 'ar'
                              ? 'المنطقتان'
                              : 'Both'
                            : zf === 'sczone'
                              ? 'SCZone'
                              : 'JAFZA'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <select
                  value={incentiveFilter}
                  onChange={(e) =>
                    setIncentiveFilter(
                      e.target.value as 'all' | IncentiveApplicabilityStatus
                    )
                  }
                  aria-label={lang === 'ar' ? 'تصفية حسب الانطباق' : 'Filter by applicability'}
                  className="min-h-[40px] px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-slate-50 text-[#0B192C]"
                >
                  <option value="all">
                    {lang === 'ar' ? 'كل الحالات' : 'All Statuses'}
                  </option>
                  <option value="applicable">
                    {lang === 'ar' ? 'منطبق مباشرة' : 'Applicable'}
                  </option>
                  <option value="conditional">
                    {lang === 'ar' ? 'منطبق بشروط' : 'Conditional'}
                  </option>
                  <option value="not_applicable">
                    {lang === 'ar' ? 'غير منطبق / منتهٍ' : 'Not Applicable'}
                  </option>
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {filteredEvaluations.map((ev) => (
                <div
                  key={ev.incentive.id}
                  className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3 flex flex-col justify-between bg-slate-50/40"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-bold text-[#0B192C]">
                          {ev.incentive.zoneId === 'sczone' ? 'SCZone' : 'JAFZA'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{t(UI_TEXT.categories[ev.incentive.category], lang)}</span>
                      </div>
                      {renderApplicabilityBadge(ev.applicability)}
                    </div>

                    <h4 className="text-sm font-bold text-[#0B192C]">
                      {t(ev.incentive.name, lang)}
                    </h4>

                    <p className="text-xs text-slate-700 leading-relaxed">
                      {t(ev.reason, lang)}
                    </p>

                    <div className="bg-white border border-slate-200/80 rounded-lg p-2.5 flex items-start gap-2 text-xs text-slate-600">
                      <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{t(ev.actionNote, lang)}</span>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>{t(ev.incentive.legalBasis, lang)}</span>
                    {ev.source && (
                      <span className="font-medium text-slate-600">
                        {t(ev.source.name, lang)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Matched Cost Factors, Target Markets & Eligible Activity Breakdown */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-700" />
                <h3 className="text-base font-bold text-[#0B192C]">
                  {lang === 'ar'
                    ? 'التكاليف المرتبطة بالاستثمار، الأسواق المستهدفة، وأهلية النشاط'
                    : 'Investment Costs, Target Markets & Activity Eligibility'}
                </h3>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'costs', ar: 'التكاليف والتسهيلات', en: 'Costs & Facilities' },
                    { id: 'markets', ar: 'الأسواق المستهدفة', en: 'Target Markets' },
                    { id: 'activity', ar: 'أهلية النشاط والمناطق', en: 'Activity & Hubs' },
                  ] as const
                ).map((tab) => {
                  const active = detailTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDetailTab(tab.id)}
                      className={`relative min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                        active ? 'text-[#0B192C]' : 'text-slate-600 hover:text-[#0B192C]'
                      }`}
                    >
                      {active && <SlidingTabPill layoutId="advisorDetailTabPill" />}
                      <span className="relative z-10">{tab[lang]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {detailTab === 'costs' && (
              <div className="space-y-3">
                {result.matchedCosts.map((cost) => (
                  <div
                    key={cost.id}
                    className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <h4 className="text-sm font-bold text-[#0B192C]">
                        {t(cost.category, lang)}
                      </h4>
                      <span className="text-[11px] text-slate-400">
                        {cost.sourceIds
                          .map((id) => RESEARCH_SOURCES[id]?.name[lang])
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                        <p className="font-bold text-[#0B192C]">SCZone</p>
                        <p className="text-slate-700 leading-relaxed">{t(cost.sczoneRule, lang)}</p>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                        <p className="font-bold text-emerald-800">JAFZA</p>
                        <p className="text-slate-700 leading-relaxed">{t(cost.jafzaRule, lang)}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <span className="font-semibold text-[#0B192C]">
                        {lang === 'ar' ? 'الأثر على المستثمر: ' : 'Investor Implication: '}
                      </span>
                      {t(cost.investorImplication, lang)}
                    </p>
                    {cost.dataGapNote && (
                      <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2">
                        {t(cost.dataGapNote, lang)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'markets' && (
              <div className="grid md:grid-cols-2 gap-4">
                {result.matchedMarkets.map((mkt) => (
                  <div
                    key={mkt.id}
                    className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Globe2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <h4 className="text-sm font-bold text-[#0B192C]">
                          {t(mkt.label, lang)}
                        </h4>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-800 shrink-0">
                        {mkt.advantageZone === 'sczone'
                          ? lang === 'ar'
                            ? 'أفضلية SCZone'
                            : 'SCZone Edge'
                          : mkt.advantageZone === 'jafza'
                            ? lang === 'ar'
                              ? 'أفضلية JAFZA'
                              : 'JAFZA Edge'
                            : lang === 'ar'
                              ? 'توازن نسبي'
                              : 'Balanced'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t(mkt.description, lang)}
                    </p>
                    <div className="space-y-2 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="font-bold text-[#0B192C]">SCZone: </span>
                        <span className="text-slate-700">{t(mkt.sczoneAccess, lang)}</span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="font-bold text-emerald-800">JAFZA: </span>
                        <span className="text-slate-700">{t(mkt.jafzaAccess, lang)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'activity' && (
              <div className="border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-700" />
                    <h4 className="text-sm font-bold text-[#0B192C]">
                      {t(result.activityProfile.label, lang)}
                    </h4>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="text-[#0B192C]">
                      SCZone:{' '}
                      {result.activityProfile.sczoneStatus === 'priority'
                        ? lang === 'ar'
                          ? 'أولوية استراتيجية'
                          : 'Priority'
                        : lang === 'ar'
                          ? 'مؤهل'
                          : 'Eligible'}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-emerald-800">
                      JAFZA:{' '}
                      {result.activityProfile.jafzaStatus === 'priority'
                        ? lang === 'ar'
                          ? 'أولوية رئيسية'
                          : 'Priority'
                        : lang === 'ar'
                          ? 'مؤهل'
                          : 'Eligible'}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {t(result.activityProfile.eligibilitySummary, lang)}
                </p>

                <div className="grid md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1">
                    <p className="font-bold text-[#0B192C]">
                      {lang === 'ar' ? 'الموقع الصناعي/الخدمي الأنسب في SCZone' : 'Target SCZone Cluster'}
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      {t(result.activityProfile.sczoneCluster, lang)}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1">
                    <p className="font-bold text-emerald-800">
                      {lang === 'ar' ? 'المجمع الأنسب في JAFZA' : 'Target JAFZA Cluster'}
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      {t(result.activityProfile.jafzaCluster, lang)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Cited Sources Registry */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#0B192C] border-b border-slate-100 pb-3">
              <FileText className="w-5 h-5 text-slate-600" />
              <h3 className="text-base font-bold">
                {lang === 'ar'
                  ? 'المصادر والتشريعات التي استند إليها التحليل والتوصية'
                  : 'Verified Sources & Statutes Supporting This Recommendation'}
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {result.citedSources.map((src) => (
                <div
                  key={src.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#0B192C]">
                      {t(src.name, lang)}
                    </p>
                    <p className="text-xs text-slate-600">{t(src.supports, lang)}</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
                    <span className="font-mono-num">
                      {t(UI_TEXT.common.lastVerified, lang)}: {src.lastVerified}
                    </span>
                    {src.url && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-medium"
                      >
                        <span>{lang === 'ar' ? 'رابط' : 'Link'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
