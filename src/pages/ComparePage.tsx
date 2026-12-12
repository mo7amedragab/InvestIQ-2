import React, { useEffect, useMemo, useState } from 'react';
import { useExplainSnapshot } from '../context/ExplainContext';
import {
  AlertTriangle,
  BookmarkPlus,
  Building2,
  Calculator,
  CheckCircle2,
  CheckSquare,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Globe2,
  Info,
  LogIn,
  Printer,
  Save,
  Scale,
  SlidersHorizontal,
  Square,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AnimatedIconBadge,
  MotionButton,
  SlidingTabPill,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';
import { SmartAICopilotCard } from '../components/SmartAICopilotCard';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import {
  COMPARISON_ROWS,
  COST_FACTORS_DATA,
  MICRO_INVESTMENT_CHANNELS,
  RESEARCH_SOURCES,
  TARGET_MARKETS_DATA,
} from '../data/researchData';
import {
  computeWeightedComparisonScores,
  DEFAULT_PRIORITIES,
  evaluateMicroInvestorOptions,
} from '../engine/decisionEngine';
import {
  formatFirestoreUiError,
  saveUserComparison,
  updateUserComparison,
  type SavedComparisonRecord,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import { ComparisonRow, InvestorPriorityKey, Language, PageId } from '../types';

interface ComparePageProps {
  lang: Language;
  loadedComparison?: SavedComparisonRecord | null;
  onComparisonSaved?: (cmp: SavedComparisonRecord) => void;
  onNavigate?: (page: PageId) => void;
}

type Dimension = ComparisonRow['dimension'];

const DIMENSION_LABELS: Record<Dimension, { ar: string; en: string }> = {
  tax: { ar: 'الحوافز الضريبية', en: 'Tax Incentives' },
  customs: { ar: 'الحوافز الجمركية', en: 'Customs Incentives' },
  legislative: { ar: 'التشريعية والإدارية', en: 'Legislative & Admin' },
  financial: { ar: 'الحوافز والتكاليف المالية', en: 'Financial Incentives & Costs' },
  geography: { ar: 'الموقع الجغرافي', en: 'Geography' },
  infrastructure: { ar: 'البنية التحتية', en: 'Infrastructure' },
  logistics: { ar: 'الخدمات اللوجستية', en: 'Logistics' },
  sectors: { ar: 'القطاعات الاستثمارية', en: 'Target Sectors' },
  indicators: { ar: 'مؤشرات الاستثمار', en: 'Investment Indicators' },
  data_quality: { ar: 'جودة البيانات وتحديثها', en: 'Data Quality & Recency' },
};

const ALL_DIMENSIONS = Object.keys(DIMENSION_LABELS) as Dimension[];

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

export const ComparePage: React.FC<ComparePageProps> = ({
  lang,
  loadedComparison,
  onComparisonSaved,
  onNavigate,
}) => {
  const { user, refreshWorkspaceData, recordActivity } = useAuth();
  const { scoringConfig, sources } = useCatalog();
  const { investorTier, setInvestorTier, profile, microProfile, updatePriority } =
    useInvestorProfile();

  const microEvaluations = useMemo(
    () => evaluateMicroInvestorOptions(microProfile),
    [microProfile]
  );

  const [selectedDimensions, setSelectedDimensions] =
    useState<Dimension[]>(ALL_DIMENSIONS);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'
  );
  const [showPriorityPanel, setShowPriorityPanel] = useState(false);
  const [sortByPriority, setSortByPriority] = useState(true);

  const [titleDirty, setTitleDirty] = useState(false);
  const [snapshotTitle, setSnapshotTitle] = useState(
    lang === 'ar' ? 'مقارنة SCZone مقابل JAFZA' : 'SCZone vs JAFZA Benchmark'
  );
  const [focusZone, setFocusZone] = useState<'sczone' | 'jafza' | 'balanced'>('balanced');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const activePriorities = useMemo(
    () => ({
      ...DEFAULT_PRIORITIES,
      ...(profile.priorities ?? {}),
    }),
    [profile.priorities]
  );

  const weightedComparison = useMemo(
    () => computeWeightedComparisonScores(activePriorities, profile, scoringConfig),
    [activePriorities, profile, scoringConfig]
  );

  useExplainSnapshot('compare', {
    screen: 'Priority-weighted comparison of SCZone and JAFZA',
    weights: activePriorities,
    sczoneWeighted: weightedComparison.sczoneWeightedPct,
    jafzaWeighted: weightedComparison.jafzaWeightedPct,
  });

  const radarData = useMemo(
    () =>
      weightedComparison.dimensions.map((d) => ({
        dimension: t(d.label, lang),
        SCZone: Math.round(d.sczoneRawScore * 10),
        JAFZA: Math.round(d.jafzaRawScore * 10),
      })),
    [weightedComparison.dimensions, lang]
  );

  useEffect(() => {
    if (!titleDirty && !loadedComparison) {
      setSnapshotTitle(
        lang === 'ar' ? 'مقارنة SCZone مقابل JAFZA' : 'SCZone vs JAFZA Benchmark'
      );
    }
  }, [lang, titleDirty, loadedComparison]);

  useEffect(() => {
    if (!loadedComparison) return;
    setTitleDirty(true);
    setSelectedDimensions(loadedComparison.selectedDimensions);
    setSnapshotTitle(loadedComparison.title);
    setFocusZone(loadedComparison.focusZone);
    setNotes(loadedComparison.notes);
    setSaveNotice(
      lang === 'ar'
        ? `تم تحميل لقطة المقارنة «${loadedComparison.title}».`
        : `Loaded comparison snapshot "${loadedComparison.title}".`
    );
  }, [loadedComparison, lang]);

  const toggleDimension = (dim: Dimension) => {
    setSelectedDimensions((prev) => {
      if (prev.includes(dim)) {
        return prev.length > 1 ? prev.filter((d) => d !== dim) : prev;
      }
      return [...prev, dim];
    });
  };

  const getRowPriorityWeight = (row: ComparisonRow) => {
    if (!row.priorityKeys || row.priorityKeys.length === 0) return 3;
    return Math.max(...row.priorityKeys.map((k) => activePriorities[k] ?? 3));
  };

  const visibleRows = useMemo(() => {
    const filtered = COMPARISON_ROWS.filter((r) =>
      selectedDimensions.includes(r.dimension)
    );
    if (!sortByPriority) return filtered;
    return [...filtered].sort((a, b) => getRowPriorityWeight(b) - getRowPriorityWeight(a));
  }, [selectedDimensions, sortByPriority, activePriorities]);

  const benchmarkChartData = [
    {
      zone: lang === 'ar' ? 'قناة السويس (2015)' : 'SCZone (2015)',
      companies: 457,
      jobsThousands: 121.5,
    },
    {
      zone: lang === 'ar' ? 'جبل علي (1985)' : 'JAFZA (1985)',
      companies: 11000,
      jobsThousands: 160,
    },
  ];

  const handleSaveSnapshot = async (mode: 'new' | 'update' = 'new') => {
    setSaveNotice(null);
    setSaveError(null);
    if (!user) {
      onNavigate?.('account');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: snapshotTitle,
        focusZone,
        selectedDimensions,
        notes,
      };
      if (mode === 'update' && loadedComparison) {
        const updated = await updateUserComparison(
          user.uid,
          loadedComparison.id,
          loadedComparison.createdAtMs,
          payload
        );
        onComparisonSaved?.(updated);
        await refreshWorkspaceData();
        setSaveNotice(
          lang === 'ar'
            ? `تم تحديث لقطة «${updated.title}» في حسابك.`
            : `Updated comparison snapshot "${updated.title}".`
        );
      } else {
        const created = await saveUserComparison(user.uid, payload);
        onComparisonSaved?.(created);
        await recordActivity({
          actionType: 'comparison_saved',
          title: payload.title,
          detail: `${payload.focusZone.toUpperCase()} (${payload.selectedDimensions.length} axes)`,
          targetPage: 'compare',
        });
        await refreshWorkspaceData();
        setSaveNotice(
          lang === 'ar'
            ? 'تم حفظ لقطة المقارنة في حسابك بنجاح.'
            : 'Comparison snapshot saved to your account.'
        );
      }
    } catch (err) {
      setSaveError(formatFirestoreUiError(err, lang));
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const headers = ['Priority Weight', 'Dimension', 'Criterion', 'SCZone', 'JAFZA', 'Analytical Note', 'Data Gap Note'];
    const rows = visibleRows.map((row) => [
      `${getRowPriorityWeight(row)}/5`,
      t(DIMENSION_LABELS[row.dimension], lang),
      t(row.criterion, lang),
      t(row.sczoneValue, lang),
      t(row.jafzaValue, lang),
      t(row.analyticalNote, lang),
      row.dataGapNote ? t(row.dataGapNote, lang) : '-',
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zerronm_invest_sczone_vs_jafza.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportMicroCsv = () => {
    const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = [
      'Channel',
      'Regulator',
      'Min EGP Equivalent',
      'Minimum Note',
      'Budget Fit',
      'Risk',
      'Liquidity',
      'Tax Rule',
    ];
    const rows = microEvaluations.map(({ channel, eligibleForBudget, fitScore }) => [
      t(channel.name, lang),
      t(channel.regulator, lang),
      `${channel.minAmountEgp.toLocaleString('en-US')} EGP`,
      t(channel.minAmountNote, lang),
      microProfile.budgetAmount > 0 ? `${eligibleForBudget ? 'Eligible' : 'Above Threshold'} (${fitScore}/100)` : 'No budget entered',
      channel.riskLevel,
      t(channel.liquiditySummary, lang),
      t(channel.taxTreatment, lang),
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zerronm_small_investor_channels_comparison.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Dual-Tier Switcher Strip */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-emerald-700">
            {lang === 'ar' ? 'نوع المقارنة النشطة' : 'Active Comparison Track'}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            {investorTier === 'micro_retail'
              ? lang === 'ar'
                ? `مقارنة 6 أوعية استثمارية رسمية (الحدود الدنيا من البنك المركزي وهيئة الرقابة المالية — ${MICRO_INVESTMENT_CHANNELS.length} قنوات)`
                : 'Comparing 6 regulated retail investment vehicles against official CBE, FRA & MSMEDA entry rules'
              : lang === 'ar'
                ? 'مقارنة مرجّحة بالأولويات بين المنطقة الاقتصادية لقناة السويس (SCZone) وجبل علي (JAFZA)'
                : 'Priority-weighted comparison between SCZone Egypt and JAFZA Dubai'}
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
            <span>{lang === 'ar' ? 'أوعية 10,000 ج.م+' : 'Small Capital (10K+)'}</span>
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
            <span>{lang === 'ar' ? 'SCZone مقابل JAFZA' : 'SCZone vs JAFZA'}</span>
          </button>
        </div>
      </div>

      {investorTier === 'micro_retail' ? (
        <div className="space-y-6">
          <section className="bg-[#0B192C] text-white rounded-2xl p-5 sm:p-6 border border-slate-800 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-amber-300">
                  {lang === 'ar'
                    ? 'مقارنة الأوعية الرسمية للمستثمر المبتدئ والصغير'
                    : 'Regulated Channels Matrix for Small & Beginner Investors'}
                </p>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  {microProfile.budgetAmount > 0
                    ? lang === 'ar'
                      ? `تقييم الأوعية لميزانيتك (${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency})`
                      : `Channel Eligibility for Your Budget (${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency})`
                    : lang === 'ar'
                      ? 'الحدود الدنيا والضرائب والسيولة لكل وعاء استثماري رسمي'
                      : 'Official Entry Thresholds, Taxes & Liquidity Across Regulated Channels'}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print">
                <MotionButton
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-300" />
                  <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={handleExportMicroCsv}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
                </MotionButton>
                {onNavigate && (
                  <MotionButton
                    type="button"
                    onClick={() => onNavigate('calculator')}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'حاسبة العائد' : 'Yield Calculator'}</span>
                  </MotionButton>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-300">
              {lang === 'ar'
                ? 'لا توجد أسعار فائدة محفوظة أو مضمونة هنا — يتم التحقق من العوائد اليومية والشهادات لحظيًا عبر الذكاء الاصطناعي المرتبط بالمصادر الرسمية.'
                : 'No static interest rates are pre-filled—verify live bank CDs, money market yields, and T-bill rates via grounded AI search.'}
            </p>
          </section>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#0B192C] text-white text-xs">
                    <th className="py-3.5 px-4 text-start font-semibold">
                      {lang === 'ar' ? 'الوعاء الاستثماري والجهة الرقابية' : 'Instrument & Regulator'}
                    </th>
                    <th className="py-3.5 px-4 text-start font-semibold">
                      {lang === 'ar' ? 'الحد الأدنى الرسمي للدخول' : 'Official Entry Minimum'}
                    </th>
                    <th className="py-3.5 px-4 text-start font-semibold">
                      {lang === 'ar' ? 'المخاطر والسيولة والشريعة' : 'Risk, Liquidity & Sharia'}
                    </th>
                    <th className="py-3.5 px-4 text-start font-semibold">
                      {lang === 'ar' ? 'الضريبة القانونية والمصدر' : 'Statutory Tax & Source'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {microEvaluations.map(({ channel, eligibleForBudget, fitScore, eligibilityReason }) => {
                    const src = RESEARCH_SOURCES[channel.sourceId];
                    return (
                      <tr key={channel.id} className="align-top hover:bg-slate-50/70">
                        <td className="py-4 px-4 space-y-1.5">
                          <p className="font-bold text-[#0B192C]">{t(channel.name, lang)}</p>
                          <p className="text-xs text-slate-600">{t(channel.regulator, lang)}</p>
                          {microProfile.budgetAmount > 0 && (
                            <p
                              className={`text-[11px] font-bold ${
                                eligibleForBudget ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {eligibleForBudget
                                ? lang === 'ar'
                                  ? `✓ مؤهل لميزانيتك (${fitScore}/100)`
                                  : `✓ Eligible (${fitScore}/100)`
                                : lang === 'ar'
                                  ? '⚠ أعلى من ميزانيتك الحالية'
                                  : '⚠ Above current budget'}
                            </p>
                          )}
                        </td>
                        <td className="py-4 px-4 space-y-1">
                          <p className="font-bold font-mono-num text-[#0B192C]">
                            {t(channel.minAmountNote, lang)}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">{t(eligibilityReason, lang)}</p>
                        </td>
                        <td className="py-4 px-4 space-y-1 text-xs text-slate-700">
                          <p>
                            <strong>{lang === 'ar' ? 'المخاطر:' : 'Risk:'}</strong>{' '}
                            {channel.riskLevel === 'low'
                              ? lang === 'ar'
                                ? 'منخفضة'
                                : 'Low'
                              : channel.riskLevel === 'moderate'
                                ? lang === 'ar'
                                  ? 'متوسطة'
                                  : 'Moderate'
                                : lang === 'ar'
                                  ? 'مرتفعة نسبيًا'
                                  : 'Elevated'}
                          </p>
                          <p>
                            <strong>{lang === 'ar' ? 'السيولة:' : 'Liquidity:'}</strong> {t(channel.liquiditySummary, lang)}
                          </p>
                          <p>
                            <strong>{lang === 'ar' ? 'التوافق الشرعي:' : 'Sharia:'}</strong>{' '}
                            {channel.shariaOptionAvailable
                              ? lang === 'ar'
                                ? 'متوفر خيار متوافق'
                                : 'Available'
                              : lang === 'ar'
                                ? 'تقليدي'
                                : 'Conventional'}
                          </p>
                        </td>
                        <td className="py-4 px-4 space-y-2 text-xs text-slate-700">
                          <p className="leading-relaxed">{t(channel.taxTreatment, lang)}</p>
                          <div className="flex flex-wrap gap-2">
                            {src && (
                              <a
                                href={src.url || channel.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span>{src.name[lang]}</span>
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {onNavigate && (
            <div className="no-print flex flex-wrap items-center justify-end gap-3">
              <MotionButton
                type="button"
                onClick={() => onNavigate('reports')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B192C] text-amber-300 text-xs font-bold cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>{lang === 'ar' ? 'فتح تقرير المستثمر الصغير الكامل' : 'Open Small Investor Report'}</span>
              </MotionButton>
            </div>
          )}

          <SmartAICopilotCard
            lang={lang}
            moduleContext="compare_micro"
            titleAr="مقارنة ذكية حية بين الأوعية الرسمية لمبلغك"
            titleEn="Live AI Comparison for Your Small-Capital Budget"
            subtitleAr="اسأل المحلل الذكي للمقارنة بين الشهادات البنكية وصناديق النقد والذهب أو التحقق من أحدث العوائد الرسمية."
            subtitleEn="Ask the grounded AI to compare bank CDs, money market funds, and gold or fetch live central bank rates."
            userInputsSummary={`Budget: ${microProfile.budgetAmount > 0 ? `${microProfile.budgetAmount} ${microProfile.currency}` : 'Not entered yet'}, Goal: ${microProfile.goal}, Liquidity: ${microProfile.liquidityNeed}, Sharia: ${microProfile.wantsIslamicSharia}`}
            officialLookupTopics={[
              {
                labelAr: 'أحدث عوائد الشهادات البنكية المصرية',
                labelEn: 'Latest Egyptian Bank CDs',
                topic: 'أحدث أسعار شهادات الادخار البنك الأهلي المصري وبنك مصر 2025 2026',
              },
              {
                labelAr: 'أسعار أذون الخزانة (ضريبة 20%)',
                labelEn: 'T-Bills Rate & 20% Tax',
                topic: 'متوسط عائد أذون الخزانة المصرية البنك المركزي المصري والحد الأدنى 25 ألف جنيه',
              },
            ]}
            quickPrompts={[
              {
                ar: 'لو معايا 10,000 جنيه، إيه الأفضل بين شهادة الادخار وصندوق الاستثمار النقدي؟',
                en: 'For 10,000 EGP, how do Bank CDs compare with Money Market Funds?',
                verifyWithSearch: true,
              },
            ]}
          />
        </div>
      ) : (
        <div className="space-y-6">
      {saveNotice && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2 text-xs sm:text-sm text-emerald-900"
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

      {/* Beginner-Friendly Quick Comparison Summary */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-emerald-700">
            {lang === 'ar' ? 'ملخص بسيط قبل التفاصيل' : 'Quick Summary for New Investors'}
          </p>
          <h2 className="text-base sm:text-lg font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'باختصار: أيهما أنسب لمشروعك — مصر (SCZone) أم دبي (JAFZA)؟'
              : 'In Short: Should You Pick Egypt (SCZone) or Dubai (JAFZA)?'}
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-2">
            <p className="font-bold text-[#0B192C]">
              {lang === 'ar' ? 'اختر قناة السويس (SCZone — مصر) إذا:' : 'Pick SCZone (Egypt) if:'}
            </p>
            <ul className="space-y-1.5 text-slate-700 text-xs leading-relaxed">
              <li>
                {lang === 'ar'
                  ? '• مشروعك صناعي أو إنتاجي وتحتاج تكاليف تشغيل وأجور وأرض أقل.'
                  : '• You are building a factory/production line and want lower rent, labor, and utility costs.'}
              </li>
              <li>
                {lang === 'ar'
                  ? '• تبيع داخل السوق المصري أو تصدّر لأفريقيا وأوروبا بدون جمارك.'
                  : '• You sell into Egypt or export duty-free to Africa & Europe.'}
              </li>
              <li>
                {lang === 'ar'
                  ? '• تستفيد من خصم ضريبي يصل إلى 50% من تكلفة التأسيس.'
                  : '• You want up to 50% CAPEX tax deductions over the first 7 years.'}
              </li>
            </ul>
          </div>

          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4 space-y-2">
            <p className="font-bold text-[#0B192C]">
              {lang === 'ar' ? 'اختر جبل علي (JAFZA — دبي) إذا:' : 'Pick JAFZA (Dubai, UAE) if:'}
            </p>
            <ul className="space-y-1.5 text-slate-700 text-xs leading-relaxed">
              <li>
                {lang === 'ar'
                  ? '• مشروعك تجاري أو لوجستي وتحتاج سرعة تأسيس وإعادة تصدير عالمية.'
                  : '• You run a trading, warehousing, or fast global re-export business.'}
              </li>
              <li>
                {lang === 'ar'
                  ? '• تحتاج ربطاً فورياً بين الميناء البحري والمطار (شحن بحري-جوي).'
                  : '• You need instant sea-to-air shipping connecting port and airport.'}
              </li>
              <li>
                {lang === 'ar'
                  ? '• تبحث عن ضريبة شركات 0% على الأنشطة المؤهلة وملكية أجنبية 100%.'
                  : '• You want 0% corporate tax on qualifying income and 100% foreign ownership.'}
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Priority-Weighted Comparison Banner */}
      <section className="bg-[#0B192C] text-white rounded-2xl p-5 sm:p-6 border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <SlidersHorizontal className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'المقارنة الديناميكية المرجّحة بأولويات ملفك الاستثماري'
                  : 'Priority-Driven Dynamic Comparison Engine'}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {lang === 'ar'
                ? 'ترجيح معايير SCZone وJAFZA وفق أوزان أولوياتك التسع'
                : 'SCZone vs. JAFZA Weighted by Your 9 Priorities'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="grid grid-cols-2 gap-3 bg-[#11233D] border border-slate-700 rounded-xl px-4 py-2.5 text-xs">
              <div>
                <p className="text-slate-400">SCZone</p>
                <p className="text-lg font-bold font-mono-num text-white">
                  {Math.round(weightedComparison.sczoneWeightedPct)}
                  <span className="text-[11px] font-normal text-slate-400">/100</span>
                </p>
              </div>
              <div className="border-s border-slate-700 ps-3">
                <p className="text-slate-400">JAFZA</p>
                <p className="text-lg font-bold font-mono-num text-emerald-300">
                  {Math.round(weightedComparison.jafzaWeightedPct)}
                  <span className="text-[11px] font-normal text-slate-400">/100</span>
                </p>
              </div>
            </div>

            <MotionButton
              type="button"
              onClick={() => setShowPriorityPanel((p) => !p)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 cursor-pointer no-print"
            >
              {showPriorityPanel
                ? lang === 'ar'
                  ? 'إخفاء أوزان الأولويات'
                  : 'Hide Priority Weights'
                : lang === 'ar'
                  ? 'تعديل أوزان الأولويات'
                  : 'Tune Priority Weights'}
            </MotionButton>
          </div>
        </div>

        {showPriorityPanel && (
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">
                {lang === 'ar'
                  ? 'عدّل أوزان الأولويات (1–5) ليتم إعادة احتساب الملاءمة وترتيب محاور المقارنة تلقائيًا:'
                  : 'Adjust any weight (1–5) to recompute priority fit and dynamically reorder comparison rows:'}
              </span>
              <button
                type="button"
                onClick={() => setSortByPriority((s) => !s)}
                className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer"
              >
                {sortByPriority ? (
                  <CheckSquare className="w-3.5 h-3.5" />
                ) : (
                  <Square className="w-3.5 h-3.5" />
                )}
                <span>
                  {lang === 'ar' ? 'ترتيب المحاور حسب أولويتي' : 'Sort Rows by Priority'}
                </span>
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {PRIORITY_KEYS.map((key) => {
                const w = activePriorities[key];
                return (
                  <div
                    key={key}
                    className="bg-[#11233D] border border-slate-700/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-200 font-medium truncate">
                      {t(UI_TEXT.priorities[key], lang)}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => updatePriority(key, num)}
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md text-[11px] font-mono-num font-bold cursor-pointer ${
                            w === num
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-800 text-slate-400 hover:text-white'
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
        )}
      </section>

      {/* Methodological Principle & Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-slate-100 text-[#0B192C] shrink-0 mt-0.5">
              <Scale className="w-4 h-4" />
            </AnimatedIconBadge>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'جدول المقارنة التفصيلي وإفصاح البيانات غير المتاحة'
                  : 'Detailed Comparison Matrix & Data-Gap Transparency'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                {lang === 'ar'
                  ? 'لا يُفسَّر غياب البيان على أنه عدم وجود للحافز؛ عند عدم توفر تعريفة موحدة أو سلسلة سنوية منشورة تُعرض ملحوظة «بيانات غير متاحة» بوضوح.'
                  : 'Absence of a published series is never treated as absence of an incentive; unpublished tariffs or annual series display explicit data-gap notes.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['table', 'cards'] as const).map((mode) => {
                const active = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`relative min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      active ? 'text-[#0B192C]' : 'text-slate-600 hover:text-[#0B192C]'
                    }`}
                  >
                    {active && <SlidingTabPill layoutId="compareViewModePill" />}
                    <span className="relative z-10">
                      {mode === 'table'
                        ? lang === 'ar'
                          ? 'جدول مقارن'
                          : 'Comparison Table'
                        : lang === 'ar'
                          ? 'بطاقات تفصيلية'
                          : 'Detailed Cards'}
                    </span>
                  </button>
                );
              })}
            </div>

            <MotionButton
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-700" />
              <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
            </MotionButton>
          </div>
        </div>

        {/* Dimension Selector */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'تحديد محاور المقارنة:' : 'Select Comparison Axes:'}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDimensions(ALL_DIMENSIONS)}
              className="min-h-[34px] text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              {lang === 'ar' ? 'تحديد الكل' : 'Select All'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_DIMENSIONS.map((dim, idx) => {
              const active = selectedDimensions.includes(dim);
              return (
                <MotionButton
                  key={dim}
                  type="button"
                  enterDelay={idx * 0.02}
                  onClick={() => toggleDimension(dim)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {active ? (
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>{t(DIMENSION_LABELS[dim], lang)}</span>
                </MotionButton>
              );
            })}
          </div>
        </div>

        {/* Save Comparison Snapshot Bar */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-2.5 items-center no-print">
          <input
            type="text"
            maxLength={140}
            value={snapshotTitle}
            onChange={(e) => {
              setTitleDirty(true);
              setSnapshotTitle(e.target.value);
            }}
            placeholder={lang === 'ar' ? 'عنوان لقطة المقارنة' : 'Comparison snapshot title'}
            className="sm:col-span-1 md:col-span-4 min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
          />
          <select
            value={focusZone}
            onChange={(e) =>
              setFocusZone(e.target.value as 'sczone' | 'jafza' | 'balanced')
            }
            aria-label={lang === 'ar' ? 'تركيز المقارنة' : 'Comparison Focus'}
            className="sm:col-span-1 md:col-span-2 min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
          >
            <option value="balanced">
              {lang === 'ar' ? 'مقارنة متوازنة' : 'Balanced'}
            </option>
            <option value="sczone">
              {lang === 'ar' ? 'تركيز SCZone' : 'SCZone Focus'}
            </option>
            <option value="jafza">
              {lang === 'ar' ? 'تركيز JAFZA' : 'JAFZA Focus'}
            </option>
          </select>
          <input
            type="text"
            maxLength={300}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              lang === 'ar' ? 'ملاحظات المستثمر (اختياري)...' : 'Investor notes (optional)...'
            }
            className={`sm:col-span-2 ${loadedComparison && user ? 'md:col-span-3' : 'md:col-span-4'} min-h-[44px] px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]`}
          />
          {loadedComparison && user ? (
            <div className="sm:col-span-2 md:col-span-3 flex gap-2">
              <MotionButton
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSnapshot('update')}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5 text-emerald-400" />
                <span>{lang === 'ar' ? 'تحديث' : 'Update'}</span>
              </MotionButton>
              <MotionButton
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSnapshot('new')}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                title={lang === 'ar' ? 'حفظ كنسخة جديدة' : 'Save as New Copy'}
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'جديد' : 'Copy'}</span>
              </MotionButton>
            </div>
          ) : (
            <MotionButton
              type="button"
              disabled={saving}
              onClick={() => void handleSaveSnapshot('new')}
              className="sm:col-span-2 md:col-span-2 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {user ? <BookmarkPlus className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
              <span>
                {saving
                  ? lang === 'ar'
                    ? 'حفظ...'
                    : 'Saving...'
                  : user
                    ? lang === 'ar'
                      ? 'حفظ اللقطة'
                      : 'Save Snapshot'
                    : lang === 'ar'
                      ? 'سجّل للحفظ'
                      : 'Sign In'}
              </span>
            </MotionButton>
          )}
        </div>
      </motion.div>

      {/* 9-Axis Radar & Priority Progress Indicators */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'خريطة الرادار المرجّحة عبر المحاور التسعة'
              : '9-Dimension Weighted Alignment Radar'}
          </h3>
          <p className="text-xs text-slate-500">
            {lang === 'ar'
              ? 'تمثيل بصري مقارن لأداء المنطقتين عبر الأبعاد الضريبية والجمركية واللوجستية والتشريعية.'
              : 'Visual comparison across tax, customs, financial, legal, cost, geography, infrastructure, logistics, and market access.'}
          </p>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="#CBD5E1" />
                <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 10, fill: '#334155' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9, fill: '#64748B' }} />
                <Radar name="SCZone" dataKey="SCZone" stroke="#0B192C" fill="#0B192C" fillOpacity={0.28} />
                <Radar name="JAFZA" dataKey="JAFZA" stroke="#059669" fill="#059669" fillOpacity={0.28} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3.5">
          <h3 className="text-sm font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'مؤشرات التقدم والنسبة المئوية لكل بُعد'
              : 'Per-Dimension Percentage Fit Indicators'}
          </h3>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pe-1">
            {weightedComparison.dimensions.map((d) => {
              const sczPct = Math.round(d.sczoneRawScore * 10);
              const jafPct = Math.round(d.jafzaRawScore * 10);
              return (
                <div key={d.key} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0B192C]">{t(d.label, lang)}</span>
                    <span className="font-mono-num text-[11px] text-slate-500">
                      {lang === 'ar' ? `الوزن ${d.weight}/5` : `Wt ${d.weight}/5`} · SCZ {sczPct}% / JAF {jafPct}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0B192C] rounded-full" style={{ width: `${sczPct}%` }} />
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${jafPct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pros & Cons Summary Cards per Zone */}
      <section className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#0B192C] border-b border-slate-100 pb-2.5">
            {lang === 'ar' ? 'ملخص المزايا والتحديات — SCZone (مصر)' : 'SCZone (Egypt) — Pros & Constraints'}
          </h3>
          <div className="space-y-2 text-xs">
            <p className="font-semibold text-emerald-700">{lang === 'ar' ? 'نقاط القوة:' : 'Strengths:'}</p>
            <ul className="space-y-1 text-slate-700">
              <li>• {lang === 'ar' ? 'حافز استثماري بخصم 50% من التكلفة الاستثمارية للقطاعات المؤهلة (قانون 72/2017).' : 'Up to 50% CAPEX tax deduction for qualifying sectors (Law 72/2017).'}</li>
              <li>• {lang === 'ar' ? 'تكلفة أراضٍ صناعية بحق انتفاع طويل الأجل وميزة تنافسية في العمالة والتصنيع للتصدير إلى أوروبا وأفريقيا.' : 'Long-term industrial land usufruct & competitive export access to EU/COMESA FTAs.'}</li>
            </ul>
            <p className="font-semibold text-amber-700 pt-1">{lang === 'ar' ? 'قيود ونواقص الإفصاح:' : 'Constraints & Data Gaps:'}</p>
            <ul className="space-y-1 text-slate-600">
              <li>• {lang === 'ar' ? 'تعريفات المرافق والتسعير القطاعي التفصيلي غير منشورة بجدول موحد عام (لا تتوفر بيانات كافية).' : 'Detailed itemized utility & land tariff schedules vary by sub-zone (Insufficient Data publicly).'}</li>
            </ul>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#0B192C] border-b border-slate-100 pb-2.5">
            {lang === 'ar' ? 'ملخص المزايا والتحديات — JAFZA (دبي)' : 'JAFZA (Dubai, UAE) — Pros & Constraints'}
          </h3>
          <div className="space-y-2 text-xs">
            <p className="font-semibold text-emerald-700">{lang === 'ar' ? 'نقاط القوة:' : 'Strengths:'}</p>
            <ul className="space-y-1 text-slate-700">
              <li>• {lang === 'ar' ? '0% ضريبة شركات على الدخل المؤهل في المنطقة الحرة و100% ملكية أجنبية وتحويل كامل للأرباح.' : '0% UAE corporate tax on Qualifying Income, 100% foreign ownership & unrestricted repatriation.'}</li>
              <li>• {lang === 'ar' ? 'أعلى تكامل بحري-جوي في المنطقة (ميناء جبل علي + مطار آل مكتوم) مع جمارك ميدانية فورية.' : 'Premier Sea-Air Multimodal Corridor with Onsite Customs clearance speed.'}</li>
            </ul>
            <p className="font-semibold text-amber-700 pt-1">{lang === 'ar' ? 'قيود ونواقص الإفصاح:' : 'Constraints & Data Gaps:'}</p>
            <ul className="space-y-1 text-slate-600">
              <li>• {lang === 'ar' ? 'المبيعات المباشرة لداخل السوق الإماراتي (Mainland) تخضع لرسوم جمركية وتصنيف ضريبي غير مؤهل (9%).' : 'Direct UAE mainland sales trigger customs duties and standard 9% corporate tax rules above threshold.'}</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Visual Benchmark Cards + Chart */}
      <StaggerSection className="grid lg:grid-cols-2 gap-6">
        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'مقارنة عدد الشركات المسجلة/العاملة (تراكمي حسب آخر بيان)'
              : 'Company Base Comparison (Latest Published Headline Figures)'}
          </h3>
          <p className="text-xs text-slate-500">
            {lang === 'ar'
              ? 'SCZone: 457 شركة مؤسسة (ديسمبر 2025) · JAFZA: أكثر من 11,000 شركة (منذ 1985).'
              : 'SCZone: 457 established firms (Dec 2025) · JAFZA: 11,000+ companies (since 1985).'}
          </p>
          <div className="h-56 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={benchmarkChartData} margin={{ top: 22, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="zone" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} tickFormatter={(v: number) => v.toLocaleString('en-US')} />
                <Tooltip formatter={(v) => [Number(v ?? 0).toLocaleString('en-US'), lang === 'ar' ? 'شركة' : 'Companies']} />
                <Bar
                  dataKey="companies"
                  name={lang === 'ar' ? 'عدد الشركات' : 'Companies'}
                  fill="#0B192C"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={64}
                >
                  <LabelList
                    dataKey="companies"
                    position="top"
                    formatter={(v) => Number(v ?? 0).toLocaleString('en-US')}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#0B192C' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'مقارنة فرص العمل المعلنة (بالألف — مع مراعاة اختلاف التعريف)'
              : 'Published Employment Figures (Thousands — Distinct Definitions)'}
          </h3>
          <p className="text-xs text-slate-500">
            {lang === 'ar'
              ? 'SCZone: ~121.5 ألف متوقعة من عقود 2025 · JAFZA: نحو 160 ألف وظيفة (مجلس الأعمال الأمريكي الإماراتي، سبتمبر 2025).'
              : 'SCZone: ~121.5k expected (Dec 2025 contracts) · JAFZA: nearly 160k jobs (US-UAE Business Council, Sept 2025).'}
          </p>
          <div className="h-56 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={benchmarkChartData} margin={{ top: 22, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="zone" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="k" />
                <Tooltip formatter={(v) => [`${Number(v ?? 0)}k`, lang === 'ar' ? 'فرص العمل' : 'Jobs']} />
                <Bar
                  dataKey="jobsThousands"
                  name={lang === 'ar' ? 'فرص العمل (بالألف)' : 'Jobs (Thousands)'}
                  fill="#15803D"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={64}
                >
                  <LabelList
                    dataKey="jobsThousands"
                    position="top"
                    formatter={(v) => `${Number(v ?? 0)}k`}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#15803D' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </StaggerCard>
      </StaggerSection>

      {/* Comparison Content (Table or Cards) */}
      {viewMode === 'table' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#0B192C] text-white text-xs">
                  <th className="py-3.5 px-4 text-start font-semibold w-52">
                    {lang === 'ar' ? 'محور المقارنة والأولوية' : 'Criterion & Priority'}
                  </th>
                  <th className="py-3.5 px-4 text-start font-semibold">
                    {t(UI_TEXT.common.sczoneShort, lang)}
                  </th>
                  <th className="py-3.5 px-4 text-start font-semibold">
                    {t(UI_TEXT.common.jafzaShort, lang)}
                  </th>
                  <th className="py-3.5 px-4 text-start font-semibold">
                    {lang === 'ar' ? 'الملاحظة التحليلية وفجوات البيانات' : 'Analytical Note & Data Gaps'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {visibleRows.map((row) => {
                  const rowWeight = getRowPriorityWeight(row);
                  const isHighPriority = rowWeight >= 4;
                  return (
                    <tr
                      key={row.id}
                      className={`align-top ${isHighPriority ? 'bg-emerald-50/25 hover:bg-emerald-50/40' : 'hover:bg-slate-50/70'}`}
                    >
                      <td className="py-4 px-4 font-bold text-[#0B192C]">
                        <p>{t(row.criterion, lang)}</p>
                        <p className="text-[11px] font-normal text-slate-500 mt-1">
                          {t(DIMENSION_LABELS[row.dimension], lang)} ·{' '}
                          <span className={isHighPriority ? 'font-bold text-emerald-700' : ''}>
                            {lang === 'ar' ? `أولوية ${rowWeight}/5` : `Priority ${rowWeight}/5`}
                          </span>
                        </p>
                      </td>
                      <td className="py-4 px-4 text-slate-700 leading-relaxed">
                        {t(row.sczoneValue, lang)}
                      </td>
                      <td className="py-4 px-4 text-slate-700 leading-relaxed">
                        {t(row.jafzaValue, lang)}
                      </td>
                      <td className="py-4 px-4 text-slate-600 text-xs leading-relaxed space-y-2">
                        <p>{t(row.analyticalNote, lang)}</p>
                        {row.dataGapNote && (
                          <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                            <span>
                              <strong className="font-semibold me-1">[{t(UI_TEXT.common.insufficientData, lang)}]</strong>
                              {t(row.dataGapNote, lang)}
                            </span>
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          {row.sourceIds
                            .map((id) => sources[id]?.name[lang])
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <StaggerSection className="space-y-4">
          {visibleRows.map((row) => {
            const rowWeight = getRowPriorityWeight(row);
            const isHighPriority = rowWeight >= 4;
            return (
              <StaggerCard
                key={row.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-[#0B192C]">
                    {t(row.criterion, lang)}
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    {t(DIMENSION_LABELS[row.dimension], lang)} ·{' '}
                    <span className={isHighPriority ? 'font-bold text-emerald-700' : ''}>
                      {lang === 'ar' ? `أولوية ${rowWeight}/5` : `Priority ${rowWeight}/5`}
                    </span>
                  </span>
                </div>
                <div className="grid md:grid-cols-2 gap-5">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <p className="text-xs font-bold text-[#0B192C]">
                      {t(UI_TEXT.common.sczoneShort, lang)}
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {t(row.sczoneValue, lang)}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <p className="text-xs font-bold text-[#0B192C]">
                      {t(UI_TEXT.common.jafzaShort, lang)}
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {t(row.jafzaValue, lang)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-xs text-slate-600 pt-1">
                  <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <p>{t(row.analyticalNote, lang)}</p>
                </div>
                {row.dataGapNote && (
                  <p className="text-xs text-amber-800 bg-amber-50/70 border border-amber-200 rounded-xl px-3 py-2 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>{t(row.dataGapNote, lang)}</span>
                  </p>
                )}
              </StaggerCard>
            );
          })}
        </StaggerSection>
      )}

      {/* Investment Cost & Facility Rules Comparison */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar'
                ? 'مقارنة التكاليف المرتبطة بالاستثمار والتسهيلات التشغيلية'
                : 'Investment-Related Costs & Operational Facility Rules'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'ar'
                ? 'تشمل الأراضي، الضرائب، الجمارك، المرافق والتدريب، وإجراءات التأسيس وتحويل الأرباح وفق النصوص الموثقة.'
                : 'Covers land usufruct, tax reliefs, customs friction, utility/training subsidies, and repatriation rules.'}
            </p>
          </div>
          {onNavigate && (
            <MotionButton
              type="button"
              onClick={() => onNavigate('advisor')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'اختبر مشروعك في المحلل' : 'Test in Project Fit'}</span>
            </MotionButton>
          )}
        </div>

        <div className="space-y-3">
          {COST_FACTORS_DATA.map((cost) => (
            <div key={cost.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0B192C]">{t(cost.category, lang)}</h4>
                <span className="text-[11px] text-slate-400">
                  {cost.sourceIds
                    .map((id) => sources[id]?.name[lang])
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <div className="grid md:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                  <p className="font-bold text-[#0B192C]">{t(UI_TEXT.common.sczoneShort, lang)}</p>
                  <p className="text-slate-700 leading-relaxed">{t(cost.sczoneRule, lang)}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                  <p className="font-bold text-emerald-800">{t(UI_TEXT.common.jafzaShort, lang)}</p>
                  <p className="text-slate-700 leading-relaxed">{t(cost.jafzaRule, lang)}</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                <span className="font-semibold text-[#0B192C]">
                  {lang === 'ar' ? 'الدلالة الاستثمارية: ' : 'Investor Takeaway: '}
                </span>
                {t(cost.investorImplication, lang)}
              </p>
              {cost.dataGapNote && (
                <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>{t(cost.dataGapNote, lang)}</span>
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Target Markets & Trade Agreements Comparison */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Globe2 className="w-5 h-5 text-emerald-700" />
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'مقارنة النفاذ إلى الأسواق المستهدفة واتفاقيات التجارة'
              : 'Target Market Access & Trade Agreement Comparison'}
          </h3>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {TARGET_MARKETS_DATA.map((mkt) => (
            <div key={mkt.id} className="border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0B192C]">{t(mkt.label, lang)}</h4>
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
              <p className="text-xs text-slate-600 leading-relaxed">{t(mkt.description, lang)}</p>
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
      </section>

      <SmartAICopilotCard
        lang={lang}
        moduleContext="compare_enterprise"
        titleAr="التحليل الذكي للفروق التشريعية والضريبية بين SCZone وJAFZA"
        titleEn="AI Copilot: SCZone vs. JAFZA Legal & Tax Comparison"
        subtitleAr="اسأل عن أي بند مقارنة أو تحقق مباشرة من اللوائح المحدثة لقانون 72/2017 وضريبة الشركات الإماراتية."
        subtitleEn="Audit any comparison axis or run live official checks on Egypt Law 72/2017 and UAE 0% QFZP rules."
        userInputsSummary={`SCZone Score: ${weightedComparison.sczoneWeightedPct}/100, JAFZA Score: ${weightedComparison.jafzaWeightedPct}/100, CAPEX: ${profile.capexUsd > 0 ? `$${profile.capexUsd} USD` : 'Not entered yet'}, Activity: ${profile.activityId}`}
        officialLookupTopics={[
          {
            labelAr: 'تحديثات حوافز قناة السويس (SCZone)',
            labelEn: 'SCZone Incentives & Tariffs',
            topic: 'حوافز المنطقة الاقتصادية لقناة السويس قانون 72 لسنة 2017 SCZone',
          },
          {
            labelAr: 'ضريبة 0% للشركات المؤهلة في JAFZA',
            labelEn: 'JAFZA QFZP 0% Tax Rules',
            topic: 'UAE Corporate Tax Qualifying Free Zone Person 0% JAFZA FTA',
          },
        ]}
        quickPrompts={[
          {
            ar: 'ما هي الفروق الحاسمة بين نظام الضرائب في قناة السويس ونظام 0% في جبل علي؟',
            en: 'What are the decisive differences between SCZone CAPEX tax deductions and JAFZA 0% QFZP tax?',
            verifyWithSearch: true,
          },
        ]}
      />
        </div>
      )}
    </div>
  );
};
