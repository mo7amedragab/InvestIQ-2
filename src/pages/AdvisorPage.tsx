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
  Wallet,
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
import { SmartAICopilotCard } from '../components/SmartAICopilotCard';
import { MicroDecisionSimulator } from '../components/MicroDecisionSimulator';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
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
  evaluateMicroInvestorOptions,
  PRIORITY_PRESETS,
} from '../engine/decisionEngine';
import {
  formatFirestoreUiError,
  saveUserAssessment,
  saveUserSimulation,
  updateUserAssessment,
  type SavedAssessmentRecord,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import {
import { aiFetch } from '../lib/aiFetch';
  ActivityId,
  CalculatorSeedConfig,
  CurrencyCode,
  IncentiveApplicabilityStatus,
  InfrastructureNeedId,
  InvestorPriorityKey,
  InvestorProjectInput,
  Language,
  MicroGoalId,
  MicroLiquidityId,
  MicroRiskTolerance,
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
  initialViewMode?: { mode: 'analysis' | 'simulator' | 'report'; seq: number } | null;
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
      capexUsd: 0,
      currency: 'USD',
      projectScale: 'mega_strategic',
      productsServices: 'Solar PV modules and green electrolyzer components for export',
      infrastructureNeed: 'industrial_land_port',
      expectedJobs: 0,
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
      capexUsd: 0,
      currency: 'AED',
      projectScale: 'small_medium',
      productsServices: 'Regional bonded warehousing & sea-air re-export distribution',
      infrastructureNeed: 'sea_air_multimodal',
      expectedJobs: 0,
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
      capexUsd: 0,
      currency: 'USD',
      projectScale: 'large',
      productsServices: 'Sterile pharmaceuticals & cold-chain medical formulations',
      infrastructureNeed: 'industrial_land_port',
      expectedJobs: 0,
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
  initialViewMode,
}) => {
  const { user, emailVerified, refreshWorkspaceData, recordActivity } = useAuth();
  const { incentives, scoringConfig, sources } = useCatalog();
  const {
    investorTier,
    setInvestorTier,
    microProfile,
    setMicroProfile,
    profile: input,
    setProfile: setInput,
    updatePriority,
    applyPriorityPreset,
    loadFromAssessment,
  } = useInvestorProfile();

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const [viewMode, setViewMode] = useState<'analysis' | 'simulator' | 'report'>(
    initialViewMode?.mode ?? 'analysis'
  );
  const [guidedMode, setGuidedMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('zerronm_advisor_guided');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [simpleFocus, setSimpleFocus] = useState<'cost' | 'speed' | 'egypt_market' | 'balanced'>('balanced');

  const toggleGuidedMode = (next: boolean) => {
    setGuidedMode(next);
    try {
      window.localStorage.setItem('zerronm_advisor_guided', String(next));
    } catch {
      // ignore
    }
  };

  const lastViewSeedSeqRef = React.useRef<number>(initialViewMode?.seq ?? 0);

  useEffect(() => {
    if (initialViewMode && initialViewMode.seq !== lastViewSeedSeqRef.current) {
      lastViewSeedSeqRef.current = initialViewMode.seq;
      if (initialViewMode.mode === 'simulator') {
        setBaselineInput({ ...input });
      }
      setViewMode(initialViewMode.mode);
    }
  }, [initialViewMode, input]);

  // What-If Simulator states
  const [baselineInput, setBaselineInput] = useState<InvestorProjectInput>(() => ({ ...input }));
  const [whatIfInput, setWhatIfInput] = useState<InvestorProjectInput>(() => ({
    ...input,
    capexUsd: input.capexUsd > 0 ? input.capexUsd * 2 : 0,
    needsSeaAirCorridor: !input.needsSeaAirCorridor,
  }));

  const [incentiveFilter, setIncentiveFilter] = useState<
    'all' | IncentiveApplicabilityStatus
  >('all');
  const [incentiveZoneFilter, setIncentiveZoneFilter] = useState<
    'all' | 'sczone' | 'jafza'
  >('all');
  const [detailTab, setDetailTab] = useState<'costs' | 'markets' | 'activity'>('costs');
  const [sortPrioritiesByRank, setSortPrioritiesByRank] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [indicativeEgpRate, setIndicativeEgpRate] = useState<string>('50');
  const [capexDraft, setCapexDraft] = useState<string>(
    input.capexUsd > 0 ? String(input.capexUsd) : ''
  );
  const [whatIfCapexDraft, setWhatIfCapexDraft] = useState<string>(
    input.capexUsd > 0 ? String(input.capexUsd * 2) : ''
  );
  const [microBudgetDraft, setMicroBudgetDraft] = useState<string>(
    microProfile.budgetAmount > 0 ? String(microProfile.budgetAmount) : ''
  );

  useEffect(() => {
    setCapexDraft(input.capexUsd > 0 ? String(input.capexUsd) : '');
  }, [input.capexUsd]);

  useEffect(() => {
    setWhatIfCapexDraft(whatIfInput.capexUsd > 0 ? String(whatIfInput.capexUsd) : '');
  }, [whatIfInput.capexUsd]);

  useEffect(() => {
    setMicroBudgetDraft(microProfile.budgetAmount > 0 ? String(microProfile.budgetAmount) : '');
  }, [microProfile.budgetAmount]);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiMemo, setAiMemo] = useState<AiAdvisoryMemo | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!loadedAssessment) return;
    const merged = loadFromAssessment(loadedAssessment);
    setBaselineInput(merged);
    setWhatIfInput({
      ...merged,
      capexUsd: merged.capexUsd > 0 ? merged.capexUsd * 2 : 0,
    });
    setAiMemo(null);
    setAiError(null);
    setSaveNotice(
      lang === 'ar'
        ? `تم تحميل تقييم المشروع «${loadedAssessment.projectName}» من محفظتك.`
        : `Loaded saved project assessment "${loadedAssessment.projectName}".`
    );
  }, [loadedAssessment, lang, loadFromAssessment]);

  const [simSaving, setSimSaving] = useState(false);

  const result = useMemo(
    () => analyzeProjectFit(input, { incentives, scoringConfig, sources }),
    [input, incentives, scoringConfig, sources]
  );
  const microEvaluations = useMemo(
    () => evaluateMicroInvestorOptions(microProfile),
    [microProfile]
  );
  const simComparison = useMemo(
    () => compareDecisionScenarios(baselineInput, whatIfInput, { incentives, scoringConfig, sources }),
    [baselineInput, whatIfInput, incentives, scoringConfig, sources]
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
            capexUsd: input.capexUsd > 0 ? Math.min(500000000, input.capexUsd * 2) : 0,
            projectScale:
              input.capexUsd > 0
                ? input.capexUsd * 2 >= 25000000
                  ? 'mega_strategic'
                  : 'large'
                : 'mega_strategic',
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
    if (!emailVerified) {
      setSaveError(
        lang === 'ar'
          ? 'يرجى تأكيد بريدك الإلكتروني من صفحة الحساب أولًا لتفعيل الحفظ السحابي.'
          : 'Please verify your email address in Account settings first to enable cloud saves.'
      );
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
        await recordActivity({
          actionType: 'profile_saved',
          title: updated.projectName,
          detail: `SCZone ${result.sczoneTotalScore} · JAFZA ${result.jafzaTotalScore}`,
          targetPage: 'advisor',
        });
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
        await recordActivity({
          actionType: 'profile_saved',
          title: created.projectName,
          detail: `SCZone ${result.sczoneTotalScore} · JAFZA ${result.jafzaTotalScore}`,
          targetPage: 'advisor',
        });
        await refreshWorkspaceData();
        setSaveNotice(
          lang === 'ar'
            ? 'تم حفظ تقييم المشروع والتوصية في محفظتك بنجاح.'
            : 'Project assessment and recommendation saved to your portfolio.'
        );
      }
    } catch (err) {
      setSaveError(formatFirestoreUiError(err, lang));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSimulation = async () => {
    setSaveNotice(null);
    setSaveError(null);
    if (!user) {
      onNavigate('account');
      return;
    }
    if (!emailVerified) {
      setSaveError(
        lang === 'ar'
          ? 'يرجى تأكيد بريدك الإلكتروني من صفحة الحساب أولًا لحفظ نتائج المحاكاة.'
          : 'Please verify your email address in Account settings first to save simulations.'
      );
      return;
    }
    setSimSaving(true);
    try {
      const simTitle =
        whatIfInput.projectName.trim() ||
        input.projectName.trim() ||
        t(simComparison.simulated.activityProfile.label, lang);
      await saveUserSimulation(user.uid, {
        title: `${simTitle} — What-If`,
        baselineZone: simComparison.baseline.recommendedZone,
        simulatedZone: simComparison.simulated.recommendedZone,
        baselineSczoneScore: simComparison.baseline.sczoneTotalScore,
        baselineJafzaScore: simComparison.baseline.jafzaTotalScore,
        simulatedSczoneScore: simComparison.simulated.sczoneTotalScore,
        simulatedJafzaScore: simComparison.simulated.jafzaTotalScore,
        zoneFlipped: simComparison.zoneFlipped,
        scenarioSummary: {
          activityId: whatIfInput.activityId,
          capexUsd: whatIfInput.capexUsd,
          expectedJobs: whatIfInput.expectedJobs,
          primaryGoal: whatIfInput.primaryGoal,
          needsSeaAirCorridor: whatIfInput.needsSeaAirCorridor,
        },
        notes: simComparison.causalSummary.map((line) => t(line, lang)).join(' | ').slice(0, 950),
      });
      await recordActivity({
        actionType: 'simulation_saved',
        title: simTitle,
        detail: `${simComparison.baseline.recommendedZone.toUpperCase()} → ${simComparison.simulated.recommendedZone.toUpperCase()}`,
        targetPage: 'simulator',
      });
      await refreshWorkspaceData();
      setSaveNotice(
        lang === 'ar'
          ? 'تم حفظ نتيجة محاكاة «ماذا لو؟» في سجل المحفظة بنجاح.'
          : 'Saved What-If simulation result to your account.'
      );
    } catch (err) {
      setSaveError(formatFirestoreUiError(err, lang));
    } finally {
      setSimSaving(false);
    }
  };

  const handleGenerateAiMemo = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await aiFetch('/api/ai/recommend', {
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
    link.setAttribute('download', 'zerronm_invest_project_fit_report.csv');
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
    const budgetLabelAr =
      input.capexUsd > 0 ? `$${input.capexUsd.toLocaleString('en-US')}` : 'غير محدد بعد';
    const budgetLabelEn =
      input.capexUsd > 0 ? `$${input.capexUsd.toLocaleString('en-US')} CAPEX` : 'unspecified CAPEX';
    const prompt =
      lang === 'ar'
        ? `لدي مشروع «${input.projectName || t(result.activityProfile.label, lang)}» في نشاط ${t(result.activityProfile.label, lang)} برأس مال (${budgetLabelAr}) و${input.expectedJobs} فرصة عمل، وأظهر التقييم ${zoneLabel} (SCZone: ${result.sczoneTotalScore}/100 مقابل JAFZA: ${result.jafzaTotalScore}/100). ما أهم الشروط الضريبية والجمركية التي يجب التحقق منها قبل التأسيس؟`
        : `I am evaluating "${input.projectName || t(result.activityProfile.label, lang)}" in ${t(result.activityProfile.label, lang)} with ${budgetLabelEn} and ${input.expectedJobs} jobs. The ZERRONM Invest Engine scored SCZone ${result.sczoneTotalScore}/100 vs JAFZA ${result.jafzaTotalScore}/100 (${zoneLabel}). Which statutory tax, customs, and compliance conditions should I verify next?`;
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

  const parsedEgpFx =
    indicativeEgpRate.trim().length > 0 && Number.isFinite(Number(indicativeEgpRate)) && Number(indicativeEgpRate) > 0
      ? Number(indicativeEgpRate)
      : 50;

  const eqBudgetText =
    input.capexUsd <= 0
      ? lang === 'ar'
        ? 'لم يُدخل رأس المال بعد'
        : 'CAPEX not entered yet'
      : input.currency === 'EGP'
        ? `≈ ${(input.capexUsd * parsedEgpFx).toLocaleString('en-US', { maximumFractionDigits: 0 })} EGP`
        : input.currency === 'AED'
          ? `≈ ${(input.capexUsd * 3.6725).toLocaleString('en-US', { maximumFractionDigits: 0 })} AED`
          : `$${input.capexUsd.toLocaleString('en-US')} USD`;

  const microInputsSummary = [
    `Tier: micro_retail`,
    `Investor: ${microProfile.investorName.trim() || 'Unspecified'}`,
    `Budget: ${microProfile.budgetAmount > 0 ? `${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}` : 'Not entered yet'}`,
    `Goal: ${microProfile.goal}`,
    `Liquidity: ${microProfile.liquidityNeed}`,
    `Risk: ${microProfile.riskTolerance}`,
    `Sharia Preferred: ${microProfile.wantsIslamicSharia ? 'Yes' : 'No'}`,
    `Business Idea: ${microProfile.businessIdea.trim() || 'None'}`,
    `Top Match: ${microEvaluations[0]?.channel.name.en ?? 'None'} (${microEvaluations[0]?.fitScore ?? 0}/100)`,
  ].join(' | ');

  const enterpriseInputsSummary = [
    `Tier: enterprise_zone`,
    `Project: ${input.projectName.trim() || t(result.activityProfile.label, 'en')}`,
    `Activity: ${t(result.activityProfile.label, 'en')}`,
    `Scale: ${input.projectScale}`,
    `CAPEX: ${input.capexUsd > 0 ? `$${input.capexUsd.toLocaleString('en-US')}` : 'Not entered yet'} (${input.currency})`,
    `Jobs: ${input.expectedJobs}`,
    `Primary Goal: ${input.primaryGoal}`,
    `Markets: ${input.targetMarkets.join(', ')}`,
    `Scores: SCZone ${result.sczoneTotalScore}/100 vs JAFZA ${result.jafzaTotalScore}/100 (Rec: ${result.recommendedZone})`,
  ].join(' | ');

  const resolvedCalculatorSeed = useMemo<CalculatorSeedConfig>(() => {
    const base = result.calculatorSeed;
    if ((input.currency ?? 'USD') !== 'EGP' || parsedEgpFx === 50) return base;
    const ratio = parsedEgpFx / 50;
    return {
      ...base,
      initialInvestment: Math.round(base.initialInvestment * ratio),
      suggestedAnnualRevenue:
        typeof base.suggestedAnnualRevenue === 'number'
          ? Math.round(base.suggestedAnnualRevenue * ratio)
          : undefined,
      suggestedAnnualOpex:
        typeof base.suggestedAnnualOpex === 'number'
          ? Math.round(base.suggestedAnnualOpex * ratio)
          : undefined,
    };
  }, [result.calculatorSeed, input.currency, parsedEgpFx]);

  return (
    <div className="space-y-6">
      {/* Dual-Tier Mode Switcher Strip */}
      <section className="no-print bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 inline-flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </span>
          <div>
            <p className="text-xs sm:text-sm font-bold text-[#0B192C]">
              {lang === 'ar' ? 'نطاق التقييم الاستثماري' : 'Investor Track'}
            </p>
            <p className="text-[11px] text-slate-500">
              {lang === 'ar'
                ? 'اختر مسارك: من 10,000 ج.م للمبتدئين أو تقييم المصانع والشركات بملايين الدولارات'
                : 'Choose your track: 10,000 EGP+ retail/beginner or multi-million zone enterprises'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setInvestorTier('micro_retail');
              if (viewMode === 'simulator') setViewMode('analysis');
            }}
            className={`flex-1 sm:flex-initial min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              investorTier === 'micro_retail'
                ? 'bg-[#0B192C] text-amber-300 shadow-xs'
                : 'text-slate-600 hover:text-[#0B192C]'
            }`}
          >
            {lang === 'ar' ? 'مستثمر صغير / مبتدئ (10,000+ ج.م)' : 'Beginner / Small (10k EGP+)'}
          </button>
          <button
            type="button"
            onClick={() => setInvestorTier('enterprise_zone')}
            className={`flex-1 sm:flex-initial min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              investorTier === 'enterprise_zone'
                ? 'bg-[#0B192C] text-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-[#0B192C]'
            }`}
          >
            {lang === 'ar' ? 'شركات ومصانع (SCZone & JAFZA)' : 'Enterprise Zones'}
          </button>
        </div>
      </section>

      {/* Executive Intro, Action Toolbar & Mode Switcher */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: EASE_EXPO }}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AnimatedIconBadge className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 shrink-0 mt-0.5">
              {investorTier === 'micro_retail' ? (
                <Wallet className="w-5 h-5" />
              ) : (
                <Compass className="w-5 h-5" />
              )}
            </AnimatedIconBadge>
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-[#0B192C]">
                {investorTier === 'micro_retail'
                  ? lang === 'ar'
                    ? 'مستشار المستثمر الصغير والمبتدئ (بدءًا من 10,000 ج.م)'
                    : 'Small & Beginner Investor Advisor (Starting 10,000 EGP+)'
                  : lang === 'ar'
                    ? 'الملف الاستثماري ومحرك التوصية ومحاكي القرار'
                    : 'Investor Profile, Decision Engine & What-If Simulator'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
                {investorTier === 'micro_retail'
                  ? lang === 'ar'
                    ? 'أدخل ميزانيتك الفعلية وهدفك ومستوى السيولة والمخاطرة ليطابق ZERRONM Invest ميزانيتك مع القنوات التنظيمية المرخصة رسميًا فقط دون أي أرقام محفوظة أو عوائد مختلقة.'
                    : 'Enter your actual capital, goal, liquidity need, and risk tolerance to match officially regulated vehicles with zero hardcoded returns.'
                  : lang === 'ar'
                    ? 'حدّد مواصفات مشروعك وأوزان الأولويات التسع (1–5) ليحلّل ZERRONM Invest التوصية المرجّحة، ويختبر سيناريوهات «ماذا لو؟»، ويُصدر تقرير قرار شامل من 11 قسمًا.'
                    : 'Configure your project profile and 9 priority weights (1–5). ZERRONM Invest computes priority-weighted fit, tests What-If scenarios, and exports an 11-section decision report.'}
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

            {investorTier === 'enterprise_zone' && (
              <>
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
              </>
            )}
          </div>
        </div>

        {/* Mode Switcher + Enterprise Templates */}
        <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto no-scrollbar">
              {(investorTier === 'micro_retail'
                ? ([
                    {
                      id: 'analysis' as const,
                      icon: Wallet,
                      ar: 'توصية الميزانية والقنوات',
                      en: 'Budget & Vehicle Match',
                    },
                    {
                      id: 'report' as const,
                      icon: FileText,
                      ar: 'تقرير المستثمر الصغير',
                      en: 'Small Investor Report',
                    },
                  ] as const)
                : ([
                    {
                      id: 'analysis' as const,
                      icon: Compass,
                      ar: 'مشروعك والتوصية',
                      en: 'Project & Advice',
                    },
                    {
                      id: 'simulator' as const,
                      icon: FlaskConical,
                      ar: 'تجربة «ماذا لو؟»',
                      en: 'What-If Simulator',
                    },
                    {
                      id: 'report' as const,
                      icon: FileText,
                      ar: 'التقرير الكامل',
                      en: 'Full Report',
                    },
                  ] as const)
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

            {investorTier === 'enterprise_zone' && viewMode === 'analysis' && (
              <div className="inline-flex items-center p-1 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => toggleGuidedMode(true)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    guidedMode
                      ? 'bg-[#0B192C] text-amber-300'
                      : 'text-slate-700 hover:text-[#0B192C]'
                  }`}
                >
                  {lang === 'ar' ? 'الوضع السهل (للمبتدئين)' : 'Simple Guide'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleGuidedMode(false)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    !guidedMode
                      ? 'bg-[#0B192C] text-amber-300'
                      : 'text-slate-700 hover:text-[#0B192C]'
                  }`}
                >
                  {lang === 'ar' ? 'الوضع المتقدم' : 'Advanced Form'}
                </button>
              </div>
            )}
          </div>

          {investorTier === 'enterprise_zone' && (!guidedMode || viewMode !== 'analysis') && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">
                {lang === 'ar' ? 'قوالب قطاعات (بدون أرقام محفوظة):' : 'Sector Templates (No Saved Budgets):'}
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
          )}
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

      {/* VIEW MODE 3: DECISION REPORT (SUPPORTS BOTH MICRO_RETAIL & ENTERPRISE_ZONE) */}
      {viewMode === 'report' && (
        <DecisionReportView
          lang={lang}
          input={input}
          result={result}
          onNavigate={onNavigate}
          onOpenInCalculator={(seed) =>
            onOpenInCalculator(
              seed === result.calculatorSeed ? resolvedCalculatorSeed : seed
            )
          }
        />
      )}

      {/* MICRO_RETAIL: REAL DECISION SIMULATOR (runs on the investor's own numbers) */}
      {investorTier === 'micro_retail' && viewMode === 'simulator' && (
        <MicroDecisionSimulator lang={lang} />
      )}

      {/* MICRO_RETAIL: SMALL & BEGINNER INVESTOR ADVISOR */}
      {investorTier === 'micro_retail' && viewMode !== 'report' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Micro Investor Input Form */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 inline-flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#0B192C]">
                    {lang === 'ar' ? 'بيانات ميزانيتك وأهدافك' : 'Your Budget & Preferences'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'ar'
                      ? 'لا توجد أرقام مفروضة — أدخل المبلغ الفعلي المتاح معك'
                      : 'No assumed amounts — enter your actual available capital'}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'اسم المستثمر أو الخطة (اختياري)' : 'Investor or Plan Name (optional)'}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={microProfile.investorName}
                  onChange={(e) =>
                    setMicroProfile((prev) => ({ ...prev, investorName: e.target.value }))
                  }
                  placeholder={lang === 'ar' ? 'مثال: خطة ادخار واستثمار 2026' : 'e.g., Personal Savings Plan 2026'}
                  className="w-full min-h-[42px] px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'المبلغ المتاح للاستثمار' : 'Available Capital'}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000}
                    value={microBudgetDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setMicroBudgetDraft(raw);
                      const val = Number(raw);
                      if (raw.trim() === '') {
                        setMicroProfile((prev) => ({ ...prev, budgetAmount: 0 }));
                      } else if (Number.isFinite(val) && val >= 0) {
                        setMicroProfile((prev) => ({ ...prev, budgetAmount: val }));
                      }
                    }}
                    placeholder={lang === 'ar' ? 'مثال: 10000' : 'e.g., 10000'}
                    className="w-full min-h-[42px] px-3 py-2 text-xs sm:text-sm font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'العملة' : 'Currency'}
                  </label>
                  <select
                    value={microProfile.currency}
                    onChange={(e) =>
                      setMicroProfile((prev) => ({
                        ...prev,
                        currency: e.target.value as CurrencyCode,
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  >
                    <option value="EGP">EGP</option>
                    <option value="AED">AED</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMicroProfile((prev) => ({ ...prev, budgetAmount: 10000, currency: 'EGP' }));
                    setMicroBudgetDraft('10000');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-semibold text-amber-900 cursor-pointer"
                >
                  {lang === 'ar' ? 'تطبيق 10,000 ج.م كميزانية' : 'Set 10,000 EGP'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMicroProfile((prev) => ({ ...prev, budgetAmount: 25000, currency: 'EGP' }));
                    setMicroBudgetDraft('25000');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                >
                  {lang === 'ar' ? 'تطبيق 25,000 ج.م (حد أذون الخزانة)' : 'Set 25,000 EGP (T-Bill min)'}
                </button>
              </div>

              {microProfile.currency === 'EGP' &&
                microProfile.budgetAmount > 0 &&
                microProfile.budgetAmount < 25000 && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 leading-relaxed flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      {lang === 'ar'
                        ? 'ملاحظة تنظيمية: أذون الخزانة المصرية تشترط حدًا أدنى 25,000 ج.م ومضاعفاتها، لذا يُظهر المحرك بدائل تبدأ فعليًا من أقل من ذلك (الشهادات البنكية، الصناديق النقدية بالـ FRA، أو الذهب المدموغ).'
                        : 'Regulatory note: Egyptian T-Bills require a 25,000 EGP minimum, so alternatives available below 25,000 EGP (Bank CDs, FRA Money Market Funds, Hallmarked Gold) are prioritized.'}
                    </span>
                  </div>
                )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'الهدف الأساسي من الاستثمار' : 'Primary Investment Goal'}
                </label>
                <select
                  value={microProfile.goal}
                  onChange={(e) =>
                    setMicroProfile((prev) => ({ ...prev, goal: e.target.value as MicroGoalId }))
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                >
                  <option value="capital_preservation_income">
                    {lang === 'ar' ? 'حفظ رأس المال وعائد دوري ثابت' : 'Capital Preservation & Regular Income'}
                  </option>
                  <option value="balanced_growth">
                    {lang === 'ar' ? 'نمو متوازن بسيولة مرنة' : 'Balanced Growth & Flexible Liquidity'}
                  </option>
                  <option value="inflation_hedge">
                    {lang === 'ar' ? 'التحوط ضد التضخم وحفظ القوة الشرائية' : 'Inflation Hedge & Value Preservation'}
                  </option>
                  <option value="micro_business_launch">
                    {lang === 'ar' ? 'بدء مشروع تجاري أو خدمي صغير' : 'Launch a Micro Business / Venture'}
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'احتياج السيولة (متى تحتاج المال؟)' : 'Liquidity Horizon'}
                  </label>
                  <select
                    value={microProfile.liquidityNeed}
                    onChange={(e) =>
                      setMicroProfile((prev) => ({
                        ...prev,
                        liquidityNeed: e.target.value as MicroLiquidityId,
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                  >
                    <option value="anytime">{lang === 'ar' ? 'سحب في أي وقت / يوميًا' : 'Anytime / Daily'}</option>
                    <option value="short_6_12m">{lang === 'ar' ? 'من 6 إلى 12 شهرًا' : '6–12 Months'}</option>
                    <option value="long_3y_plus">{lang === 'ar' ? '3 سنوات فأكثر' : '3+ Years'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'تحمّل المخاطرة' : 'Risk Tolerance'}
                  </label>
                  <select
                    value={microProfile.riskTolerance}
                    onChange={(e) =>
                      setMicroProfile((prev) => ({
                        ...prev,
                        riskTolerance: e.target.value as MicroRiskTolerance,
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                  >
                    <option value="low">{lang === 'ar' ? 'منخفض (أولوية الأمان)' : 'Low (Safety First)'}</option>
                    <option value="moderate">{lang === 'ar' ? 'متوسط ومتوازن' : 'Moderate'}</option>
                    <option value="high">{lang === 'ar' ? 'مرتفع (مشروع/نمو)' : 'High (Growth/Business)'}</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setMicroProfile((prev) => ({
                    ...prev,
                    wantsIslamicSharia: !prev.wantsIslamicSharia,
                  }))
                }
                className={`w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs text-start transition-colors cursor-pointer ${
                  microProfile.wantsIslamicSharia
                    ? 'bg-emerald-50 border-emerald-300 text-[#0B192C]'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {microProfile.wantsIslamicSharia ? (
                  <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <span>
                  {lang === 'ar'
                    ? 'تفضيل الأوعية المتوافقة مع الضوابط الشرعية'
                    : 'Prefer Sharia-Compliant Vehicles'}
                </span>
              </button>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'فكرة مشروع صغير أو ملاحظات (اختياري)' : 'Small Business Idea or Notes (optional)'}
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={microProfile.businessIdea}
                  onChange={(e) =>
                    setMicroProfile((prev) => ({ ...prev, businessIdea: e.target.value }))
                  }
                  placeholder={
                    lang === 'ar'
                      ? 'مثال: تجارة إلكترونية في مستلزمات التعبئة أو ادخار منتظم لشراء شهادة...'
                      : 'e.g., E-commerce packaging resale or monthly savings toward a CD...'
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                <MotionButton
                  type="button"
                  onClick={() => onNavigate('calculator')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] text-xs font-bold cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'حاسبة العائد والتضخم' : 'Yield Calculator'}</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => setViewMode('report')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{lang === 'ar' ? 'فتح التقرير الكامل' : 'Open Full Report'}</span>
                </MotionButton>
              </div>
            </section>

            {/* Right: Evaluated Regulated Channels */}
            <div className="lg:col-span-7 space-y-4">
              {microProfile.budgetAmount <= 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'ar'
                      ? 'لم تدخل مبلغ رأس المال بعد — تُرتَّب القنوات أدناه حسب هدفك والسيولة والمخاطرة، وعند إدخال المبلغ (مثل 10,000 ج.م) سيتم فحص الحد الأدنى القانوني لكل أداة تلقائيًا.'
                      : 'No capital entered yet — vehicles below are ranked by your goal, liquidity, and risk. Enter your amount (e.g., 10,000 EGP) to validate official minimum thresholds.'}
                  </span>
                </div>
              )}

              {microEvaluations.map((ev, index) => (
                <article
                  key={ev.channel.id}
                  className={`rounded-2xl border p-5 space-y-3 ${
                    index === 0 && ev.eligibleForBudget
                      ? 'bg-[#0B192C] text-white border-slate-800'
                      : 'bg-white border-slate-200 text-[#0B192C]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span
                          className={
                            index === 0 && ev.eligibleForBudget
                              ? 'text-amber-300'
                              : 'text-emerald-700'
                          }
                        >
                          #{index + 1} · {ev.channel.regulator[lang]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            ev.eligibleForBudget
                              ? index === 0
                                ? 'text-emerald-300'
                                : 'text-emerald-700'
                              : 'text-amber-600'
                          }
                        >
                          {ev.eligibleForBudget
                            ? lang === 'ar'
                              ? 'مؤهل لميزانيتك'
                              : 'Eligible for Budget'
                            : lang === 'ar'
                              ? 'أقل من الحد الأدنى الرسمي'
                              : 'Below Official Minimum'}
                        </span>
                      </div>
                      <h4 className="text-base font-bold">{ev.channel.name[lang]}</h4>
                    </div>

                    <div
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono-num font-bold ${
                        index === 0 && ev.eligibleForBudget
                          ? 'bg-white/10 text-amber-300 border border-white/15'
                          : 'bg-slate-100 text-[#0B192C]'
                      }`}
                    >
                      {ev.fitScore}/100
                    </div>
                  </div>

                  <p
                    className={`text-xs leading-relaxed ${
                      index === 0 && ev.eligibleForBudget ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {ev.eligibilityReason[lang]}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                    <div
                      className={`rounded-xl p-3 border ${
                        index === 0 && ev.eligibleForBudget
                          ? 'bg-white/5 border-white/10 text-slate-200'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <p className="font-bold mb-0.5">
                        {lang === 'ar' ? 'الحد الأدنى والسيولة:' : 'Minimum & Liquidity:'}
                      </p>
                      <p>
                        {ev.channel.minAmountNote[lang]} — {ev.channel.liquiditySummary[lang]}
                      </p>
                    </div>
                    <div
                      className={`rounded-xl p-3 border ${
                        index === 0 && ev.eligibleForBudget
                          ? 'bg-white/5 border-white/10 text-slate-200'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <p className="font-bold mb-0.5">
                        {lang === 'ar' ? 'المعاملة الضريبية والتحقق:' : 'Tax & Regulation:'}
                      </p>
                      <p>{ev.channel.taxTreatment[lang]}</p>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
                      index === 0 && ev.eligibleForBudget
                        ? 'bg-amber-500/15 border border-amber-400/30 text-amber-100'
                        : 'bg-amber-50/70 border border-amber-200 text-amber-950'
                    }`}
                  >
                    <span>
                      <strong>{lang === 'ar' ? 'تنبيه:' : 'Caution:'}</strong> {ev.keyCaution[lang]}
                    </span>
                    <a
                      href={ev.channel.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 font-bold hover:underline shrink-0 ${
                        index === 0 && ev.eligibleForBudget ? 'text-amber-300' : 'text-emerald-800'
                      }`}
                    >
                      <span>{lang === 'ar' ? 'البوابة الرسمية' : 'Official Portal'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <SmartAICopilotCard
            lang={lang}
            moduleContext="micro_investor_advisor"
            titleAr="المحلل الذكي للمستثمر الصغير والمبتدئ (بحث حي في المصادر الرسمية)"
            titleEn="Small & Beginner Investor AI Copilot (Live Official Portal Lookup)"
            subtitleAr="اسأل عن كيفية توزيع ميزانيتك الفعلية أو استعلم مباشرًة عن أحدث عوائد البنوك وأذون الخزانة وأسعار الذهب والضوابط القانونية."
            subtitleEn="Ask how to structure your actual budget or pull live official CBE bank rates, Ministry of Finance T-Bills, or gold references."
            userInputsSummary={microInputsSummary}
            officialLookupTopics={[
              {
                labelAr: 'فائدة البنك المركزي وشهادات البنوك المصرية اليوم',
                labelEn: 'Live CBE Policy Rate & Egypt Bank CDs',
                topic: 'Central Bank of Egypt CBE current policy interest rate and NBE Banque Misr certificates of deposit yield',
              },
              {
                labelAr: 'أذون الخزانة المصرية اليوم وضريبة 20%',
                labelEn: 'Egypt T-Bills Auctions & 20% Tax',
                topic: 'Egypt Ministry of Finance CBE treasury bills latest auction yields 25000 EGP minimum and 20% withholding tax',
              },
              {
                labelAr: 'سعر جرام الذهب عيار 24 و21 وصناديق الذهب',
                labelEn: 'Egypt Gold Prices & FRA Gold Funds',
                topic: 'Egypt official 24k 21k gold gram price today and FRA regulated gold investment funds',
              },
              {
                labelAr: 'خيارات الادخار المرخصة بالدرهم في الإمارات',
                labelEn: 'UAE CBUAE Retail Savings & National Bonds',
                topic: 'UAE CBUAE retail savings certificates and National Bonds Sukuk options for small investors',
              },
            ]}
            quickPrompts={[
              {
                ar: 'معايا الميزانية المدخلة حاليًا — ما التوزيع الآمن بين السيولة والعائد بدون مخاطر غير مبررة؟',
                en: 'Given my entered budget, how do I balance liquidity and regulated yield safely?',
                verifyWithSearch: true,
              },
              {
                ar: 'لو بدأت مشروعًا صغيرًا عبر جهاز تنمية المشروعات، ما المستندات والتمويل الرسمي المتاح؟',
                en: 'What official MSMEDA financing and licensing steps apply to a micro enterprise?',
                verifyWithSearch: true,
              },
            ]}
          />
        </div>
      )}

      {/* VIEW MODE 2: WHAT-IF DECISION SIMULATOR (ENTERPRISE ZONE) */}
      {investorTier === 'enterprise_zone' && viewMode === 'simulator' && (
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'البنية التحتية والموانئ (B)' : 'Infrastructure & Port Need (B)'}
                  </label>
                  <select
                    value={whatIfInput.infrastructureNeed ?? 'industrial_land_port'}
                    onChange={(e) =>
                      setWhatIfInput((prev) => ({
                        ...prev,
                        infrastructureNeed: e.target.value as InfrastructureNeedId,
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                  >
                    {(Object.keys(UI_TEXT.infrastructureNeeds) as InfrastructureNeedId[]).map(
                      (infraId) => (
                        <option key={infraId} value={infraId}>
                          {t(UI_TEXT.infrastructureNeeds[infraId], lang)}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'رأس المال USD (B)' : 'CAPEX USD (B)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={whatIfCapexDraft}
                    placeholder={lang === 'ar' ? 'أدخل رأس المال بالدولار' : 'Enter CAPEX in USD'}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setWhatIfCapexDraft(raw);
                      if (raw.trim() === '') {
                        setWhatIfInput((prev) => ({ ...prev, capexUsd: 0 }));
                        return;
                      }
                      const parsedVal = Number(raw);
                      if (Number.isFinite(parsedVal) && parsedVal >= 0) {
                        setWhatIfInput((prev) => ({
                          ...prev,
                          capexUsd: parsedVal,
                        }));
                      }
                    }}
                    onBlur={() => {
                      if (whatIfCapexDraft.trim() === '') {
                        setWhatIfInput((prev) => ({ ...prev, capexUsd: 0 }));
                        return;
                      }
                      const parsedVal = Number(whatIfCapexDraft);
                      const normalized =
                        Number.isFinite(parsedVal) && parsedVal >= 0 ? parsedVal : 0;
                      setWhatIfCapexDraft(normalized > 0 ? String(normalized) : '');
                      setWhatIfInput((prev) => ({ ...prev, capexUsd: normalized }));
                    }}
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

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'حجم المشروع (B)' : 'Project Scale (B)'}
                    </label>
                    <select
                      value={whatIfInput.projectScale ?? 'large'}
                      onChange={(e) =>
                        setWhatIfInput((prev) => ({
                          ...prev,
                          projectScale: e.target.value as ProjectScaleId,
                        }))
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                    >
                      {(['small_medium', 'large', 'mega_strategic'] as const).map((sc) => (
                        <option key={sc} value={sc}>
                          {t(UI_TEXT.projectScales[sc], lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'العمالة المتوقعة (B)' : 'Expected Jobs (B)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50000}
                      value={whatIfInput.expectedJobs > 0 ? whatIfInput.expectedJobs : ''}
                      placeholder="0"
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw.trim() === '') {
                          setWhatIfInput((prev) => ({ ...prev, expectedJobs: 0 }));
                          return;
                        }
                        const val = Math.round(Number(raw));
                        setWhatIfInput((prev) => ({
                          ...prev,
                          expectedJobs: Number.isFinite(val) ? Math.max(0, val) : 0,
                        }));
                      }}
                      className="w-full min-h-[42px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'الهدف التشغيلي (B)' : 'Primary Objective (B)'}
                  </label>
                  <select
                    value={whatIfInput.primaryGoal}
                    onChange={(e) =>
                      setWhatIfInput((prev) => ({
                        ...prev,
                        primaryGoal: e.target.value as PrimaryGoalId,
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
                  >
                    {PRIMARY_GOALS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {t(g.label, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-600">
                    {lang === 'ar' ? 'تعديل أوزان الأولويات الحاسمة (B):' : 'Adjust Key Priority Weights (B):'}
                  </p>
                  {(['tax', 'logistics', 'operating_costs', 'market_access', 'infrastructure'] as const).map((pk) => {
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <MotionButton
                    type="button"
                    onClick={() => {
                      setInput({ ...whatIfInput });
                      setViewMode('analysis');
                    }}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? 'اعتماد كملف نشط'
                        : 'Apply as Active Profile'}
                    </span>
                  </MotionButton>

                  <MotionButton
                    type="button"
                    disabled={simSaving}
                    onClick={() => void handleSaveSimulation()}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <BookmarkPlus className="w-4 h-4 text-amber-300" />
                    <span>
                      {simSaving
                        ? lang === 'ar'
                          ? 'جاري الحفظ...'
                          : 'Saving...'
                        : user
                          ? lang === 'ar'
                            ? 'حفظ نتيجة المحاكاة'
                            : 'Save Simulation'
                          : lang === 'ar'
                            ? 'دخول للحفظ'
                            : 'Sign In to Save'}
                    </span>
                  </MotionButton>
                </div>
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

          <SmartAICopilotCard
            lang={lang}
            moduleContext="enterprise_simulator"
            titleAr="المحلل الذكي لنتائج محاكاة «ماذا لو؟»"
            titleEn="What-If Decision Sensitivity AI Copilot"
            subtitleAr="اسأل الذكاء الاصطناعي عن أثر تغيير رأس المال أو الممر البحري-الجوي على الضرائب والجمارك بناءً على النصوص القانونية."
            subtitleEn="Ask how CAPEX or Sea-Air corridor changes affect statutory taxes and incentives under SCZone/JAFZA law."
            userInputsSummary={`${enterpriseInputsSummary} | Simulator Baseline=${simComparison.baseline.recommendedZone} (${simComparison.baseline.sczoneTotalScore}/${simComparison.baseline.jafzaTotalScore}) -> Simulated=${simComparison.simulated.recommendedZone} (${simComparison.simulated.sczoneTotalScore}/${simComparison.simulated.jafzaTotalScore})`}
            quickPrompts={[
              {
                ar: 'اشرح لماذا تغيّر أو استقر القرار بين السيناريو الأساسي وسيناريو المحاكاة وفقًا للقانون؟',
                en: 'Explain why the baseline vs. what-if recommendation flipped or held under statutory rules.',
                verifyWithSearch: true,
              },
            ]}
          />
        </div>
      )}

      {/* VIEW MODE 1: INVESTOR PROFILE & ANALYTICAL RECOMMENDATION (ENTERPRISE ZONE) */}
      {investorTier === 'enterprise_zone' && viewMode === 'analysis' && guidedMode && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: 3-Step Friendly Wizard */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            {/* Step Progress Pills */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                {([
                  { step: 1 as const, ar: '1. فكرة مشروعك', en: '1. Project Idea' },
                  { step: 2 as const, ar: '2. الميزانية والبيع', en: '2. Budget & Markets' },
                  { step: 3 as const, ar: '3. إيه أهم حاجة لك؟', en: '3. Main Goal' },
                ]).map((s) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setWizardStep(s.step)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      wizardStep === s.step
                        ? 'bg-[#0B192C] text-amber-300'
                        : wizardStep > s.step
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s[lang]}
                  </button>
                ))}
              </div>
              <span className="text-xs font-mono-num text-slate-500">
                {wizardStep}/3
              </span>
            </div>

            {wizardStep === 1 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                    {lang === 'ar'
                      ? 'الخطوة 1: احكِ لنا عن مشروعك ببساطة'
                      : 'Step 1: What kind of business are you starting?'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'مش محتاج تكتب دراسة جدوى، بس اختر المجال الأقرب لفكرتك.'
                      : 'No complex paperwork needed—just pick the closest business category.'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {lang === 'ar' ? 'اسم مشروعك (اختياري)' : 'Project Name (optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={input.projectName}
                    onChange={(e) => setInput((prev) => ({ ...prev, projectName: e.target.value }))}
                    placeholder={lang === 'ar' ? 'مثال: مصنع تعبئة أو شركة تجارة' : 'e.g., Small Packaging Factory or Trading Co.'}
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'اختر مجال المشروع:' : 'Choose your business field:'}
                  </label>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {ELIGIBLE_ACTIVITIES_DATA.map((act) => {
                      const active = input.activityId === act.id;
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() =>
                            setInput((prev) => ({
                              ...prev,
                              activityId: act.id,
                            }))
                          }
                          className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0B192C] text-white border-[#0B192C]'
                              : 'bg-slate-50 hover:bg-slate-100 text-[#0B192C] border-slate-200'
                          }`}
                        >
                          <p className="text-xs sm:text-sm font-bold leading-snug">
                            {t(act.label, lang)}
                          </p>
                          <p className={`text-[11px] mt-1 leading-relaxed ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                            {t(act.eligibilitySummary, lang).slice(0, 95)}...
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <MotionButton
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>{lang === 'ar' ? 'التالي: الميزانية والأسواق' : 'Next: Budget & Markets'}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </MotionButton>
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                    {lang === 'ar'
                      ? 'الخطوة 2: ميزانيتك التقريبية وهتبيع لمين؟'
                      : 'Step 2: What is your budget & who are your customers?'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'اختر الميزانية الأقرب لك؛ مش لازم رقم دقيق 100%.'
                      : 'Pick the closest budget tier—no exact financial model required yet.'}
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'تصنيف حجم المشروع ورأس المال الفعلي:' : 'Project Scale & Your Actual Capital:'}
                  </label>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          scale: 'small_medium' as ProjectScaleId,
                          ar: 'مشروع صغير / متوسط',
                          en: 'Small / Medium Enterprise',
                        },
                        {
                          scale: 'large' as ProjectScaleId,
                          ar: 'مصنع / شركة كبرى',
                          en: 'Large Industrial / Hub',
                        },
                        {
                          scale: 'mega_strategic' as ProjectScaleId,
                          ar: 'مشروع استراتيجي ضخم (مؤهل للرخصة الذهبية)',
                          en: 'Mega Strategic (Golden License Track)',
                        },
                      ] as const
                    ).map((tier) => {
                      const active = (input.projectScale ?? 'large') === tier.scale;
                      return (
                        <button
                          key={tier.scale}
                          type="button"
                          onClick={() =>
                            setInput((prev) => ({
                              ...prev,
                              projectScale: tier.scale,
                              strategicGoldenLicense:
                                tier.scale === 'mega_strategic' ? true : prev.strategicGoldenLicense,
                            }))
                          }
                          className={`p-3 rounded-xl border text-xs font-bold text-start transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0B192C] text-amber-300 border-[#0B192C]'
                              : 'bg-slate-50 hover:bg-slate-100 text-[#0B192C] border-slate-200'
                          }`}
                        >
                          {tier[lang]}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {lang === 'ar' ? 'رأس المال الفعلي بالدولار (أدخله بنفسك):' : 'Actual CAPEX in USD:'}
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={50000}
                        value={capexDraft}
                        placeholder={lang === 'ar' ? 'أدخل رأس المال بالدولار...' : 'Enter USD CAPEX...'}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setCapexDraft(raw);
                          if (raw.trim() === '') {
                            setInput((prev) => ({ ...prev, capexUsd: 0 }));
                            return;
                          }
                          const val = Number(raw);
                          if (Number.isFinite(val) && val >= 0) {
                            setInput((prev) => ({ ...prev, capexUsd: val }));
                          }
                        }}
                        className="w-full min-h-[42px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {lang === 'ar' ? 'العملة المفضلة:' : 'Preferred Currency:'}
                      </label>
                      <select
                        value={input.currency ?? 'USD'}
                        onChange={(e) =>
                          setInput((prev) => ({
                            ...prev,
                            currency: e.target.value as CurrencyCode,
                          }))
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="EGP">{lang === 'ar' ? 'EGP (جنيه مصري)' : 'EGP'}</option>
                        <option value="AED">{lang === 'ar' ? 'AED (درهم إماراتي)' : 'AED'}</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'لمن ستبيع منتجاتك أو خدماتك؟ (يمكنك اختيار أكثر من سوق)' : 'Where are your target customers?'}
                  </label>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {TARGET_MARKETS_DATA.map((m) => {
                      const selected = input.targetMarkets.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMarket(m.id)}
                          className={`min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-xl border text-xs text-start transition-colors cursor-pointer ${
                            selected
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {selected ? (
                            <CheckSquare className="w-4 h-4 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="font-semibold leading-snug">{t(m.label, lang)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {lang === 'ar' ? 'السابق' : 'Back'}
                  </button>
                  <MotionButton
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>{lang === 'ar' ? 'التالي: أهم أولوية لك' : 'Next: Your Top Priority'}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </MotionButton>
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                    {lang === 'ar'
                      ? 'الخطوة 3: إيه أهم حاجة بتدور عليها لمشروعك؟'
                      : 'Step 3: What matters most for your business?'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'اختيارك هيضبط أوزان المقارنة الـ 9 تلقائياً بدون تعقيد.'
                      : 'Your choice automatically configures all 9 priority weights for you.'}
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        id: 'cost' as const,
                        arTitle: 'أقل تكلفة وتشغيل وخصومات ضريبية',
                        enTitle: 'Lowest Operating Costs & Tax Breaks',
                        arDesc: 'يناسب المصانع والمشاريع اللي عايزة تقلل مصاريف العمالة والأرض والضرائب.',
                        enDesc: 'Ideal if minimizing rent, labor, utilities, and upfront tax bills is #1.',
                        apply: () => {
                          applyPriorityPreset('industrial_capex');
                          setInput((prev) => ({
                            ...prev,
                            primaryGoal: 'industrial_localization',
                            costSensitivity: 'capex_opex_relief',
                            taxPriority: 'capex_deduction',
                            needsSeaAirCorridor: false,
                          }));
                        },
                      },
                      {
                        id: 'speed' as const,
                        arTitle: 'سرعة التأسيس والتصدير العالمي (0% ضريبة)',
                        enTitle: 'Fast Setup & Global Re-Export (0% Tax)',
                        arDesc: 'يناسب التجارة الإلكترونية وإعادة التصدير والشركات اللي محتاجة سرعة شحن بحري وجوي.',
                        enDesc: 'Ideal for trading, logistics, sea-air shipping, and 100% foreign ownership.',
                        apply: () => {
                          applyPriorityPreset('trade_reexport_fast');
                          setInput((prev) => ({
                            ...prev,
                            primaryGoal: 'reexport_hub',
                            costSensitivity: 'speed_clearance',
                            taxPriority: 'ongoing_zero_qualifying',
                            needsSeaAirCorridor: true,
                          }));
                        },
                      },
                      {
                        id: 'egypt_market' as const,
                        arTitle: 'البيع جوه السوق المصري + التصدير',
                        enTitle: 'Sell Inside Egypt + Regional Export',
                        arDesc: 'لو عملاؤك الأساسيين في مصر مع فرصة التصدير لأفريقيا وأوروبا بدون جمارك.',
                        enDesc: 'Best if serving Egypt’s domestic market while exporting to Africa & EU.',
                        apply: () => {
                          setInput((prev) => ({
                            ...prev,
                            primaryGoal: 'domestic_egypt_access',
                            targetMarkets: Array.from(new Set([...prev.targetMarkets, 'egypt_domestic'])),
                            priorities: {
                              ...DEFAULT_PRIORITIES,
                              market_access: 5,
                              operating_costs: 4,
                              tax: 4,
                            },
                          }));
                        },
                      },
                      {
                        id: 'balanced' as const,
                        arTitle: 'توازن شامل بين كل العوامل',
                        enTitle: 'Balanced Across Costs & Speed',
                        arDesc: 'يقيّم المنطقتين بتوازن عادل لو لسه بتستكشف الخيارين.',
                        enDesc: 'Evaluates Egypt and Dubai evenly while you explore both options.',
                        apply: () => {
                          applyPriorityPreset('balanced');
                          setInput((prev) => ({
                            ...prev,
                            costSensitivity: 'balanced',
                            taxPriority: 'balanced',
                          }));
                        },
                      },
                    ]
                  ).map((opt) => {
                    const active = simpleFocus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSimpleFocus(opt.id);
                          opt.apply();
                        }}
                        className={`p-4 rounded-xl border text-start transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0B192C] text-white border-[#0B192C]'
                            : 'bg-slate-50 hover:bg-slate-100 text-[#0B192C] border-slate-200'
                        }`}
                      >
                        <p className="text-xs sm:text-sm font-bold leading-snug">
                          {lang === 'ar' ? opt.arTitle : opt.enTitle}
                        </p>
                        <p className={`text-[11px] mt-1.5 leading-relaxed ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                          {lang === 'ar' ? opt.arDesc : opt.enDesc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {lang === 'ar' ? 'السابق' : 'Back'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleGuidedMode(false)}
                    className="text-xs font-semibold text-emerald-700 hover:text-[#0B192C] cursor-pointer"
                  >
                    {lang === 'ar'
                      ? 'عايز تعدّل التفاصيل الدقيقة بنفسك؟ افتح الوضع المتقدم'
                      : 'Want fine-grained control? Open Advanced Form'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Right: Live Plain-Language Recommendation Result */}
          <section className="lg:col-span-5 bg-[#0B192C] text-white border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5 border-b border-white/10 pb-4">
              <p className="text-xs font-bold text-amber-300">
                {lang === 'ar' ? 'النتيجة الفورية لمشروعك' : 'Your Live Recommendation'}
              </p>
              <h3 className="text-xl font-bold text-white leading-snug">
                {result.recommendedZone === 'sczone'
                  ? lang === 'ar'
                    ? 'الأفضل لمشروعك: قناة السويس — مصر (SCZone)'
                    : 'Best Match: SCZone (Egypt)'
                  : result.recommendedZone === 'jafza'
                    ? lang === 'ar'
                      ? 'الأفضل لمشروعك: جبل علي — دبي (JAFZA)'
                      : 'Best Match: JAFZA (Dubai, UAE)'
                    : lang === 'ar'
                      ? 'المنطقتان متقاربتان جدًا لمشروعك'
                      : 'Both Zones Score Very Closely'}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t(result.executiveSummary, lang)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/8 border border-white/10 p-3.5 text-center">
                <p className="text-[11px] text-slate-300">
                  {lang === 'ar' ? 'توافق مصر (SCZone)' : 'SCZone Fit'}
                </p>
                <p className="text-2xl font-bold font-mono-num text-emerald-300 mt-1">
                  {result.sczoneTotalScore}/100
                </p>
              </div>
              <div className="rounded-xl bg-white/8 border border-white/10 p-3.5 text-center">
                <p className="text-[11px] text-slate-300">
                  {lang === 'ar' ? 'توافق دبي (JAFZA)' : 'JAFZA Fit'}
                </p>
                <p className="text-2xl font-bold font-mono-num text-amber-300 mt-1">
                  {result.jafzaTotalScore}/100
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-emerald-300">
                {lang === 'ar' ? 'لماذا هذه النتيجة؟' : 'Why this result?'}
              </p>
              <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                {result.primaryReasons.slice(0, 3).map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">{t(r.title, lang)}:</strong> {t(r.detail, lang)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {result.missingDataGaps.length > 0 && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 p-3 text-[11px] text-amber-200 leading-relaxed">
                <strong>{lang === 'ar' ? 'معلومة مهمة:' : 'Note:'}</strong>{' '}
                {t(result.missingDataGaps[0].reason, lang)}
              </div>
            )}

            <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <MotionButton
                type="button"
                onClick={() => onOpenInCalculator(resolvedCalculatorSeed)}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] text-xs font-bold cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'احسب الأرباح المتوقعة' : 'Estimate Profits'}</span>
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('incentives')}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'شوف الإعفاءات المتاحة' : 'View Incentives'}</span>
              </MotionButton>
              <MotionButton
                type="button"
                onClick={handleHandOffToAssistant}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold cursor-pointer"
              >
                <BotMessageSquare className="w-3.5 h-3.5 text-amber-300" />
                <span>{lang === 'ar' ? 'اسأل المساعد الذكي' : 'Ask AI Assistant'}</span>
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => setViewMode('report')}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-300" />
                <span>{lang === 'ar' ? 'اطلع على التقرير الكامل' : 'View Full Report'}</span>
              </MotionButton>
            </div>
          </section>
        </div>
      )}

      {investorTier === 'enterprise_zone' && viewMode === 'analysis' && guidedMode && (
        <SmartAICopilotCard
          lang={lang}
          moduleContext="enterprise_guided_advisor"
          titleAr="المحلل الذكي للوضع السهل (تحقق فوري من قوانين SCZone و JAFZA)"
          titleEn="Guided Enterprise AI Copilot (Live SCZone & JAFZA Verification)"
          subtitleAr="تأكد من أي اشتراطات حالية للتراخيص أو الحوافز الضريبية أو الرسوم الجمركية مباشرة من البوابات الرسمية."
          subtitleEn="Verify current licensing requirements, tax rules, or customs regimes directly from official portals."
          userInputsSummary={enterpriseInputsSummary}
          officialLookupTopics={[
            {
              labelAr: 'حوافز قانون الاستثمار 72/2017 والرخصة الذهبية',
              labelEn: 'Egypt Law 72/2017 & SCZone Incentives',
              topic: 'SCZone Egypt Law 83/2002 and Investment Law 72/2017 50% Sector A deduction and Golden License latest status',
            },
            {
              labelAr: 'نظام الضريبة 0% للكيانات المؤهلة في جافزا',
              labelEn: 'JAFZA UAE 0% Qualifying Free Zone Tax',
              topic: 'UAE Federal Corporate Tax 0% Qualifying Free Zone Person rules in JAFZA Dubai',
            },
          ]}
        />
      )}

      {investorTier === 'enterprise_zone' && viewMode === 'analysis' && !guidedMode && (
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

                {/* Project Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'وصف المشروع ونموذج التشغيل' : 'Project Description & Operating Model'}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1200}
                    value={input.projectDescription ?? ''}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, projectDescription: e.target.value }))
                    }
                    placeholder={
                      lang === 'ar'
                        ? 'صف فكرة المشروع ومراحله وسلسلة الإمداد المستهدفة...'
                        : 'Describe your project scope, production stages, and supply chain...'
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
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

                {/* Transport, Shipping & Port Access Requirements */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'متطلبات النقل البري/الداخلي' : 'Transportation Requirements'}
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={input.transportRequirements ?? ''}
                      onChange={(e) =>
                        setInput((prev) => ({ ...prev, transportRequirements: e.target.value }))
                      }
                      placeholder={lang === 'ar' ? 'شاحنات مبردة / سكك حديدية' : 'Fleet / rail / highways'}
                      className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'متطلبات الشحن والتخليص' : 'Shipping Requirements'}
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={input.shippingRequirements ?? ''}
                      onChange={(e) =>
                        setInput((prev) => ({ ...prev, shippingRequirements: e.target.value }))
                      }
                      placeholder={lang === 'ar' ? 'حاويات 40 قدم / شحن جوي' : 'FCL containers / air freight'}
                      className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'متطلبات الوصول للموانئ' : 'Port Access Requirements'}
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={input.portAccessNeed ?? ''}
                      onChange={(e) =>
                        setInput((prev) => ({ ...prev, portAccessNeed: e.target.value }))
                      }
                      placeholder={lang === 'ar' ? 'رصيف حاويات عميق / رورو' : 'Deep-water berth / Ro-Ro'}
                      className="w-full min-h-[42px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    />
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
                      min={0}
                      step={100000}
                      value={capexDraft}
                      placeholder={lang === 'ar' ? 'أدخل رأس المال...' : 'Enter CAPEX...'}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setCapexDraft(raw);
                        if (raw.trim() === '') {
                          setInput((prev) => ({ ...prev, capexUsd: 0 }));
                          return;
                        }
                        const val = Number(raw);
                        if (Number.isFinite(val) && val >= 0) {
                          setInput((prev) => ({
                            ...prev,
                            capexUsd: val,
                          }));
                        }
                      }}
                      onBlur={() => {
                        if (capexDraft.trim() === '') {
                          setInput((prev) => ({ ...prev, capexUsd: 0 }));
                          return;
                        }
                        const val = Number(capexDraft);
                        const normalized = Number.isFinite(val) && val >= 0 ? val : 0;
                        setCapexDraft(normalized > 0 ? String(normalized) : '');
                        setInput((prev) => ({ ...prev, capexUsd: normalized }));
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
                      min={0}
                      max={50000}
                      value={input.expectedJobs > 0 ? input.expectedJobs : ''}
                      placeholder="0"
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw.trim() === '') {
                          setInput((prev) => ({ ...prev, expectedJobs: 0 }));
                          return;
                        }
                        const val = Math.round(Number(raw));
                        setInput((prev) => ({
                          ...prev,
                          expectedJobs: Number.isFinite(val) ? Math.max(0, val) : 0,
                        }));
                      }}
                      className="w-full min-h-[44px] px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>
                </div>
                {input.currency && input.currency !== 'USD' && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span className="font-mono-num">
                      {lang === 'ar'
                        ? `المعادل الاسترشادي للحاسبة: ${eqBudgetText} (يُستخدم لتوحيد عملة الجدوى)`
                        : `Indicative calculator equivalent: ${eqBudgetText} (verify live bank/CBE rate)`}
                    </span>
                    {input.currency === 'EGP' && (
                      <label className="inline-flex items-center gap-1.5 font-mono-num">
                        <span>1 USD ≈</span>
                        <input
                          type="number"
                          min={1}
                          step="0.5"
                          value={indicativeEgpRate}
                          onChange={(e) => setIndicativeEgpRate(e.target.value)}
                          className="w-16 px-2 py-0.5 text-[11px] bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0B192C]"
                        />
                        <span>EGP</span>
                      </label>
                    )}
                  </div>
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

                {/* 9 Priority Weights Matrix (1–5) + Live Importance Ranking */}
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0B192C]">
                      {lang === 'ar'
                        ? 'ترتيب وأوزان الأولويات التسع (1 = منخفض · 5 = حاسم):'
                        : '9 Investor Priorities (1 = Low · 5 = Critical):'}
                    </p>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSortPrioritiesByRank((prev) => !prev)}
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer border ${
                          sortPrioritiesByRank
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {lang === 'ar' ? 'ترتيب حسب الأهمية' : 'Sort by Rank'}
                      </button>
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
                    {(() => {
                      const rankedKeys = [...PRIORITY_KEYS].sort(
                        (a, b) => activePriorities[b] - activePriorities[a]
                      );
                      const displayKeys = sortPrioritiesByRank ? rankedKeys : PRIORITY_KEYS;
                      return displayKeys.map((key) => {
                        const val = activePriorities[key];
                        const rankNum = rankedKeys.indexOf(key) + 1;
                        return (
                          <div
                            key={key}
                            className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1 rounded bg-white border border-slate-200 text-[10px] font-mono-num font-bold text-slate-600 shrink-0">
                                #{rankNum}
                              </span>
                              <span className="text-[11px] font-medium text-[#0B192C] truncate">
                                {t(UI_TEXT.priorities[key], lang)}
                              </span>
                            </div>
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
                      });
                    })()}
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
                    onClick={() => onOpenInCalculator(resolvedCalculatorSeed)}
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
                    onClick={() => onNavigate('reports')}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-amber-300" />
                    <span>
                      {lang === 'ar' ? 'فتح التقرير الشامل (11 قسمًا)' : 'Open 11-Section Report'}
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

          <SmartAICopilotCard
            lang={lang}
            moduleContext="enterprise_advisor_advanced"
            titleAr="المحلل الذكي للتدقيق التنظيمي والضريبي (بحث حي بالمصادر الرسمية)"
            titleEn="Enterprise Regulatory & Tax Verification AI Copilot"
            subtitleAr="تحقق من أحدث تعديلات قانون الاستثمار المصري وضريبة الشركات الإماراتية ورسوم المناطق الحرة مباشرة من المصادر الرسمية."
            subtitleEn="Verify current Egypt Investment Law amendments, UAE QFZP corporate tax rules, and free zone fee schedules from official sources."
            userInputsSummary={enterpriseInputsSummary}
            officialLookupTopics={[
              {
                labelAr: 'تعديلات قانون 72/2017 والمنطقة الاقتصادية لقناة السويس',
                labelEn: 'SCZone & Egypt Law 72/2017 Updates',
                topic: 'SCZone Egypt official investment incentives Law 83/2002 and Law 72/2017',
              },
              {
                labelAr: 'قواعد الدخل المؤهل 0% في جافزا دبي',
                labelEn: 'JAFZA UAE 0% Qualifying Free Zone Rules',
                topic: 'UAE Ministry of Finance Qualifying Free Zone Person 0% corporate tax JAFZA requirements',
              },
            ]}
          />
        </>
      )}
    </div>
  );
};
