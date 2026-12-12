import React, { useMemo, useState } from 'react';
import { useExplainSnapshot } from '../context/ExplainContext';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  Building2,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileText,
  FlaskConical,
  FolderKanban,
  LogIn,
  Scale,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import {
  COMPARISON_ROWS,
  DEMO_USER_PROJECTS,
  ELIGIBLE_ACTIVITIES_DATA,
  INDICATOR_OBSERVATIONS,
} from '../data/researchData';
import { formatMoney } from '../utils/money';
import { evaluateCapitalGate } from '../data/capitalRequirements';
import { ResultGateCard } from '../components/ResultGateCard';
import { analyzeProjectFit, DEFAULT_PRIORITIES, deriveProjectScale } from '../engine/decisionEngine';
import { evaluateMicroInvestorOptions } from '../engine/microChannels';
import {
  type SavedAssessmentRecord,
  type SavedComparisonRecord,
  type SavedProjectRecord,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import {
  CalculatorSeedConfig,
  DemoProjectSummary,
  InvestorPriorityKey,
  Language,
  PageId,
} from '../types';
import {
  AnimatedIconBadge,
  AnimatedNumber,
  MetricProgressTrack,
  MotionButton,
  RevealBlock,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';

interface DashboardPageProps {
  lang: Language;
  onNavigate: (page: PageId) => void;
  onOpenAdvisorMode?: (mode: 'analysis' | 'simulator' | 'report') => void;
  onLoadProject?: (proj: SavedProjectRecord) => void;
  onLoadComparison?: (cmp: SavedComparisonRecord) => void;
  onLoadAssessment?: (asmt: SavedAssessmentRecord) => void;
  onOpenSeedInCalculator?: (seed: CalculatorSeedConfig) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  lang,
  onNavigate,
  onOpenAdvisorMode,
  onLoadProject,
  onLoadComparison,
  onLoadAssessment,
  onOpenSeedInCalculator,
}) => {
  const { user, profile: userProfile, projects, comparisons, assessments, simulations, reports } = useAuth();
  const { zones, incentives, scoringConfig, sources, regulations } = useCatalog();
  const { profile, microProfile } = useInvestorProfile();
  const microEvaluations =
    microProfile.budgetAmount === null
      ? []
      : evaluateMicroInvestorOptions({
          budgetAmount: microProfile.budgetAmount,
          currency: microProfile.currency,
        });
  const [demoProjects, setDemoProjects] = useState<DemoProjectSummary[]>(DEMO_USER_PROJECTS);
  const [simpleMode, setSimpleMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('zerronm_simple_mode');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const toggleSimpleMode = (next: boolean) => {
    setSimpleMode(next);
    try {
      window.localStorage.setItem('zerronm_simple_mode', String(next));
    } catch {
      // ignore
    }
  };
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const activeFit = useMemo(
    () => analyzeProjectFit(profile, { incentives, scoringConfig, sources }),
    [profile, incentives, scoringConfig, sources]
  );
  const activeActivity =
    ELIGIBLE_ACTIVITIES_DATA.find((a) => a.id === profile.activityId) ??
    ELIGIBLE_ACTIVITIES_DATA[0];
  const mergedWeights = { ...DEFAULT_PRIORITIES, ...(profile.priorities ?? {}) };
  const topPriorityKey = (Object.keys(mergedWeights) as InvestorPriorityKey[]).reduce((best, k) =>
    mergedWeights[k] > mergedWeights[best] ? k : best
  , 'tax' as InvestorPriorityKey);

  useExplainSnapshot('dashboard', {
    screen: 'Investor dashboard overview',
    projectName: profile.projectName,
    capitalUsd: profile.capexUsd,
    recommendedZone: activeFit.recommendedZone,
    sczoneScore: activeFit.sczoneTotalScore,
    jafzaScore: activeFit.jafzaTotalScore,
  });

  const sczoneBillionSeries = INDICATOR_OBSERVATIONS.filter(
    (o) =>
      o.zoneId === 'sczone' &&
      o.valueNumeric !== null &&
      (o.metricType === 'approved_projects' ||
        o.metricType === 'confirmed_contracts' ||
        o.metricType === 'attracted_investments')
  ).map((o) => ({
    label: o.dateLabel[lang],
    value: o.valueNumeric,
    definition: o.metricLabel[lang],
  }));

  const historicalCount = incentives.filter((i) => i.status === 'historical').length;
  const verifyCount = incentives.filter((i) => i.status === 'needs_verification').length;

  const openAdvisorTab = (mode: 'analysis' | 'simulator' | 'report') => {
    if (mode === 'simulator') {
      onNavigate('simulator');
      return;
    }
    if (mode === 'report') {
      onNavigate('reports');
      return;
    }
    if (onOpenAdvisorMode) {
      onOpenAdvisorMode(mode);
    } else {
      onNavigate('advisor');
    }
  };

  const capitalGate = evaluateCapitalGate(profile, lang);
  const answersOk = (() => {
    try {
      const raw = window.localStorage.getItem('zerronm_wizard_answers_v1');
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { sector?: boolean; budget?: boolean };
      return Boolean(parsed?.sector && parsed?.budget);
    } catch {
      return false;
    }
  })();
  const showScores = answersOk && capitalGate.ok;
  const nextStep = !capitalGate.ok
    ? {
        ar: `ميزانيتك (${formatMoney(profile.capexUsd, profile.currency, lang)}) أقل من الحد المنشور الوحيد المتاح (${capitalGate.thresholdText}). اقرأ المتطلبات المنشورة للمنطقتين والبدائل العملية قبل أي قرار.`,
        en: `Your budget (${formatMoney(profile.capexUsd, profile.currency, lang)}) is below the only published requirement available (${capitalGate.thresholdText}). Read the zones' published requirements and the realistic options before deciding.`,
        cta: { ar: 'شوف البدائل', en: 'See the options' },
        page: 'advisor' as const,
      }
    : !answersOk || !profile.projectName.trim()
      ? {
          ar: 'لسه مفيش مشروع متسجل. ابدأ من «ابدأ مشروعك» واكتب فكرتك وميزانيتك، وبعدها كل حاجة هنا هتبقى مبنية على مشروعك.',
          en: 'No project yet. Start from "Start your project", enter your idea and budget, and everything here becomes based on your project.',
          cta: { ar: 'ابدأ مشروعك', en: 'Start your project' },
          page: 'advisor' as const,
        }
      : reports.length === 0
        ? {
            ar: 'النتيجة جاهزة لكن مفيش تقرير محفوظ. احفظ تقرير القرار عشان ترجع له أو تطبعه أو تشاركه.',
            en: 'The result is ready but no report is saved. Save the decision report so you can return to it, print it or share it.',
            cta: { ar: 'افتح تقرير القرار', en: 'Open the decision report' },
            page: 'reports' as const,
          }
        : simulations.length === 0
          ? {
              ar: 'عندك تقرير محفوظ. جرّب تغيّر رقم واحد (الميزانية أو العمالة) في محاكي القرار وشوف النتيجة بتتغيّر إزاي.',
              en: 'You have a saved report. Change one number (budget or jobs) in the decision simulator and see how the result moves.',
              cta: { ar: 'افتح محاكي القرار', en: 'Open the simulator' },
              page: 'simulator' as const,
            }
          : {
              ar: 'كل حاجة محفوظة. الخطوة اللي بعدها: نمذجة الأرباح في حاسبة الأرباح بأرقام مبيعاتك ومصاريفك الحقيقية.',
              en: 'Everything is saved. Next: model profitability in the profit calculator with your real sales and cost numbers.',
              cta: { ar: 'افتح حاسبة الأرباح', en: 'Open the calculator' },
              page: 'calculator' as const,
            };

  return (
    <div className="space-y-6">
      {/* Next step */}
      <div className="bg-warn-soft border border-warn-line rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-bold text-warn-ink">
            {lang === 'ar' ? 'الخطوة اللي بعدها' : 'Your next step'}
          </p>
          <p className="text-xs sm:text-sm text-warn-ink leading-relaxed">{nextStep[lang]}</p>
        </div>
        <MotionButton
          type="button"
          onClick={() => onNavigate(nextStep.page)}
          className="shrink-0 min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand hover:bg-[#16294a] text-xs font-bold text-amber-300 cursor-pointer"
        >
          <span>{nextStep.cta[lang]}</span>
          <ArrowIcon className="w-3.5 h-3.5" />
        </MotionButton>
      </div>

      {/* Executive Welcome Hero Matching PDF Dashboard (Page 12-13) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-brand text-white border border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300">
              <span>ZERRONM Invest</span>
              <span aria-hidden="true" className="text-ink-subtle">·</span>
              <span className="text-emerald-300">
                {lang === 'ar'
                  ? 'شريكك الاستثماري الذكي'
                  : 'Your Global Investment Partner'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {userProfile?.displayName || user?.displayName
                ? lang === 'ar'
                  ? `مرحبًا ${userProfile?.displayName || user?.displayName} — قارن واختر الوجهة الأنسب لمشروعك`
                  : `Welcome, ${userProfile?.displayName || user?.displayName} — Smart Investment Command Center`
                : lang === 'ar'
                  ? 'قارن، حلّل، واختر الوجهة الاستثمارية الأنسب لمشروعك'
                  : 'Compare, Analyze, Choose the Best Investment Destination'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              {t(UI_TEXT.common.partial2026Note, lang)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-1 rounded-xl bg-white/10 border border-white/15 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => toggleSimpleMode(true)}
                className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  simpleMode ? 'bg-amber-400 text-ink' : 'text-slate-200 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'الوضع السهل' : 'Simple View'}
              </button>
              <button
                type="button"
                onClick={() => toggleSimpleMode(false)}
                className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  !simpleMode ? 'bg-amber-400 text-ink' : 'text-slate-200 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'تحليل متقدم' : 'Full Analytics'}
              </button>
            </div>
            {!user && (
              <MotionButton
                type="button"
                onClick={() => onNavigate('account')}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-300" />
                <span>{t(UI_TEXT.common.signIn, lang)}</span>
              </MotionButton>
            )}
            <MotionButton
              type="button"
              onClick={() => openAdvisorTab('analysis')}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-warn-soft0 hover:bg-amber-400 text-ink text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>{lang === 'ar' ? 'ابدأ مشروعك الآن' : 'Start Your Analysis'}</span>
            </MotionButton>
          </div>
        </div>

        {/* 4-Step Investment Journey Stepper (PDF Page 13 Dashboard Layout) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-4 border-t border-white/10">
          {[
            {
              step: '01',
              label: { ar: 'الملف الاستثماري', en: 'Profile' },
              sub: { ar: 'بيانات المشروع والأولويات', en: 'Project & Priorities' },
              onClick: () => openAdvisorTab('analysis'),
            },
            {
              step: '02',
              label: { ar: 'المقارنة والتحليل', en: 'Analysis' },
              sub: { ar: 'SCZone مقابل JAFZA', en: 'Priority-Weighted Matrix' },
              onClick: () => onNavigate('compare'),
            },
            {
              step: '03',
              label: { ar: 'المحاكاة والنتائج', en: 'Results' },
              sub: { ar: 'اختبار سيناريوهات «ماذا لو؟»', en: 'What-If Simulator' },
              onClick: () => onNavigate('simulator'),
            },
            {
              step: '04',
              label: { ar: 'التقرير المخصص', en: 'Report' },
              sub: { ar: 'تقرير من 11 قسمًا ومصادر', en: '11-Section Decision Brief' },
              onClick: () => onNavigate('reports'),
            },
          ].map((st) => (
            <button
              key={st.step}
              type="button"
              onClick={st.onClick}
              className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-start transition-colors cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-amber-400 text-ink text-[11px] font-mono-num font-bold inline-flex items-center justify-center shrink-0">
                {st.step}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{t(st.label, lang)}</p>
                <p className="text-[10px] text-slate-300 truncate">{t(st.sub, lang)}</p>
              </div>
            </button>
          ))}
        </div>
      </motion.div>

      {simpleMode ? (
        <div className="space-y-6">
          {/* Plain-Language Current Project Recommendation */}
          <section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-4">
            {!showScores && (
              <ResultGateCard
                lang={lang}
                variant={answersOk ? 'capital' : 'empty'}
                gate={capitalGate}
                onStart={() => onNavigate('advisor')}
              />
            )}
            <div
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line-soft pb-4 ${showScores ? '' : 'hidden'}`}
            >
              <div className="space-y-1">
                <p className="text-xs font-bold text-success">
                  {lang === 'ar' ? 'النتيجة السريعة لمشروعك الحالي' : 'Quick Summary for Your Project'}
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-ink">
                  {activeFit.partialComparison
                    ? lang === 'ar'
                      ? `النتيجة المحسوبة: ${activeFit.scoringCoverage?.computed ?? 0} من ${activeFit.scoringCoverage?.total ?? 9} أبعاد — مفيش ترتيب بين المنطقتين`
                      : `Computed result: ${activeFit.scoringCoverage?.computed ?? 0} of ${activeFit.scoringCoverage?.total ?? 9} dimensions — no ranking between the zones`
                    : activeFit.recommendedZone === 'sczone'
                    ? lang === 'ar'
                      ? 'الأنسب حاليًا: قناة السويس — مصر (SCZone)'
                      : 'Best Fit Right Now: SCZone (Egypt)'
                    : activeFit.recommendedZone === 'jafza'
                      ? lang === 'ar'
                        ? 'الأنسب حاليًا: جبل علي — دبي (JAFZA)'
                        : 'Best Fit Right Now: JAFZA (Dubai, UAE)'
                        : lang === 'ar'
                          ? 'النتيجة متقاربة جدًا بين مصر ودبي'
                          : 'Close Match Between Egypt (SCZone) & Dubai (JAFZA)'}
                </h3>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {t(activeFit.executiveSummary, lang)}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-xl bg-surface-2 border border-line text-center">
                  <p className="text-[11px] text-ink-subtle">{lang === 'ar' ? 'مصر (SCZone)' : 'SCZone'}</p>
                  <p className="text-lg font-bold font-mono-num text-success">
                    {activeFit.sczoneTotalScore}/100
                  </p>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-surface-2 border border-line text-center">
                  <p className="text-[11px] text-ink-subtle">{lang === 'ar' ? 'دبي (JAFZA)' : 'JAFZA'}</p>
                  <p className="text-lg font-bold font-mono-num text-warn">
                    {activeFit.jafzaTotalScore}/100
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted ${showScores ? '' : 'hidden'}`}
            >
              <span>
                {lang === 'ar' ? 'النشاط:' : 'Business:'}{' '}
                <strong className="text-ink">{t(activeActivity.label, lang)}</strong>
                {' · '}
                {lang === 'ar' ? 'الميزانية:' : 'Budget:'}{' '}
                <strong className="text-ink font-mono-num">
                  {formatMoney(profile.capexUsd, profile.currency, lang)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => openAdvisorTab('analysis')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand hover:bg-brand-3 text-white font-semibold cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
                <span>{lang === 'ar' ? 'تعديل بيانات مشروعي ببساطة' : 'Edit My Project Simply'}</span>
              </button>
            </div>
          </section>

          {/* 4 Simple Beginner Action Cards */}
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              {
                icon: UserCheck,
                title: { ar: '1. حدّد فكرة مشروعك وميزانيتك', en: '1. Describe Your Project' },
                desc: {
                  ar: 'أجب على 3 أسئلة سهلة عن نوع شغلك وميزانيتك وهنقولك أي مكان أنسب لك فورًا.',
                  en: 'Answer 3 simple questions about your business and budget to get an instant recommendation.',
                },
                cta: { ar: 'ابدأ الدليل السهل', en: 'Start Guided Wizard' },
                onClick: () => openAdvisorTab('analysis'),
              },
              {
                icon: Scale,
                title: { ar: '2. قارن بين مصر ودبي بلغة واضحة', en: '2. Simple Egypt vs. Dubai Comparison' },
                desc: {
                  ar: 'اعرف الفرق بين قناة السويس وجبل علي في الضرائب، التكاليف، والمميزات بدون تعقيد.',
                  en: 'See how SCZone and JAFZA differ in taxes, costs, and setup speed in plain language.',
                },
                cta: { ar: 'افتح المقارنة السريعة', en: 'Open Comparison' },
                onClick: () => onNavigate('compare'),
              },
              {
                icon: Calculator,
                title: { ar: '3. احسب أرباحك وهترجع فلوسك امتى', en: '3. Estimate Profit & Payback' },
                desc: {
                  ar: 'اكتب ميزانيتك والمبيعات والمصاريف المتوقعة وشوف صافي الربح السنوي ببساطة.',
                  en: 'Enter budget, expected sales, and expenses to see yearly net profit and payback time.',
                },
                cta: { ar: 'افتح الحاسبة البسيطة', en: 'Open Simple Calculator' },
                onClick: () => onNavigate('calculator'),
              },
              {
                icon: Compass,
                title: { ar: '4. مش فاهم حاجة؟ اسأل المساعد الذكي', en: '4. Confused? Ask AI Assistant' },
                desc: {
                  ar: 'اسأل أي سؤال بطريقتك العادية زي "أبدأ بكام؟" أو "إيه الفرق في الضرائب؟" وهيرد عليك ببساطة.',
                  en: 'Ask any question in everyday words and get clear, source-backed answers.',
                },
                cta: { ar: 'دردش مع المساعد', en: 'Chat with AI' },
                onClick: () => onNavigate('assistant'),
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.cta.en}
                  className="bg-surface border border-line hover:border-warn-line rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-brand text-amber-300 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-ink">{t(card.title, lang)}</h3>
                    <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                      {t(card.desc, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={card.onClick}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-success hover:text-ink cursor-pointer"
                  >
                    <span>{t(card.cta, lang)}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="bg-surface-3 border border-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              {lang === 'ar'
                ? 'أنت الآن في الوضع السهل المصمم لتبسيط كل الأرقام. يمكنك فتح المؤشرات التفصيلية والرسوم البيانية الكاملة في أي وقت.'
                : 'You are viewing Simple Mode. Switch to Full Analytics anytime for detailed KPIs, charts, and sample models.'}
            </p>
            <button
              type="button"
              onClick={() => toggleSimpleMode(false)}
              className="min-h-[38px] px-4 py-2 rounded-xl bg-surface border border-slate-300 hover:bg-surface-2 text-xs font-bold text-ink whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'ar' ? 'عرض التحليلات والرسوم المتقدمة' : 'Show Full Analytics & Charts'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">

      {/* Active Investor Profile & Live Priority Verdict Strip */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-brand text-white rounded-2xl p-5 sm:p-6 border border-slate-800 space-y-4"
      >
        {!showScores && (
          <ResultGateCard
            lang={lang}
            variant={answersOk ? 'capital' : 'empty'}
            gate={capitalGate}
            onStart={() => onNavigate('advisor')}
          />
        )}
        <div
          className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${showScores ? '' : 'hidden'}`}
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'الملف الاستثماري النشط والتوصية الفورية'
                  : 'Active Investor Profile & Live Recommendation'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-slate-300">
                {lang === 'ar' ? 'حقول الملف الناقصة' : 'Missing profile fields'} {activeFit.profileGaps?.length ?? 0}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white">
              {profile.projectName.trim()
                ? `${profile.projectName.trim()} — ${t(activeFit.headline, lang)}`
                : t(activeFit.headline, lang)}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>{t(activeActivity.label, lang)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {lang === 'ar' ? 'رأس المال:' : 'CAPEX:'}{' '}
                {formatMoney(profile.capexUsd, profile.currency, lang)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {UI_TEXT.projectScales[deriveProjectScale(profile.capexUsd)][lang]}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'ar' ? 'أعلى أولوية:' : 'Top Priority:'}{' '}
                {UI_TEXT.priorities[topPriorityKey][lang]} ({mergedWeights[topPriorityKey]}/5)
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs">
              <span className="text-slate-300">SCZone</span>{' '}
              <span className="font-bold font-mono-num text-emerald-300">
                {activeFit.sczoneTotalScore}/100
              </span>
              <span className="mx-2 text-ink-subtle">vs</span>
              <span className="text-slate-300">JAFZA</span>{' '}
              <span className="font-bold font-mono-num text-amber-300">
                {activeFit.jafzaTotalScore}/100
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
          <MotionButton
            type="button"
            onClick={() => onNavigate('advisor')}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-success-soft0 text-white text-xs font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              {lang === 'ar' ? 'تعديل الملف والمحاكي What-If' : 'Edit Profile & What-If Simulator'}
            </span>
          </MotionButton>
          <MotionButton
            type="button"
            onClick={() => onNavigate('compare')}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5 text-emerald-300" />
            <span>{lang === 'ar' ? 'المقارنة المرجّحة بالأولويات' : 'Priority Comparison'}</span>
          </MotionButton>
          <MotionButton
            type="button"
            onClick={() => onNavigate('incentives')}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-300" />
            <span>{lang === 'ar' ? 'الحوافز المطابقة للملف' : 'Matched Incentives'}</span>
          </MotionButton>
          {onOpenSeedInCalculator && (
            <MotionButton
              type="button"
              onClick={() => onOpenSeedInCalculator(activeFit.calculatorSeed)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 text-emerald-300" />
              <span>{lang === 'ar' ? 'حساب الجدوى بالعملة النشطة' : 'Model Financial Feasibility'}</span>
            </MotionButton>
          )}
        </div>
      </motion.section>

      {/* 6 Core Platform Services Grid with Gold Geometric Line Icons (PDF Pages 12–13) */}
      <StaggerSection className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(
          [
            {
              key: 'profile',
              icon: UserCheck,
              title: { ar: 'الملف الاستثماري للمستخدم', en: 'Investor Profile' },
              desc: {
                ar: 'إدخال بيانات المشروع والعملة والموانئ وترتيب الأولويات التسع حسب الأهمية.',
                en: 'Set project activity, scale, capital, markets, ports, and 9 priority weights.',
              },
              cta: { ar: 'تعديل الملف الاستثماري', en: 'Open Profile' },
              onClick: () => openAdvisorTab('analysis'),
            },
            {
              key: 'compare',
              icon: Scale,
              title: { ar: 'المقارنة الاستثمارية الذكية', en: 'Smart Investment Comparison' },
              desc: {
                ar: 'مقارنة مرجحة بين SCZone وJAFZA تتغير ديناميكيًا وفق أوزان أولويات مشروعك.',
                en: 'Dynamic comparison adapting live to your project priority weights.',
              },
              cta: { ar: 'قارن الآن', en: 'Compare Zones' },
              onClick: () => onNavigate('compare'),
            },
            {
              key: 'simulator',
              icon: FlaskConical,
              title: { ar: 'محاكي القرار الاستثماري', en: 'Investment Decision Simulator' },
              desc: {
                ar: 'اختبار سيناريوهات «ماذا لو؟» (رأس المال، النشاط، الأسواق، الأولويات، الميناء).',
                en: 'Test What-If assumptions and inspect live recommendation & score shifts.',
              },
              cta: { ar: 'افتح المحاكي', en: 'Launch Simulator' },
              onClick: () => onNavigate('simulator'),
            },
            {
              key: 'incentives',
              icon: BadgePercent,
              title: { ar: 'مكتشف الحوافز الذكي', en: 'Smart Incentive Finder' },
              desc: {
                ar: `${incentives.length} حافزًا في 5 تصنيفات بـ 9 حقول تشمل شروط الاستفادة والسند القانوني والمراجعة.`,
                en: `${incentives.length} incentives across 5 pillars with 9 audited fields, legal basis & terms.`,
              },
              cta: { ar: 'استكشف الحوافز', en: 'Explore Incentives' },
              onClick: () => onNavigate('incentives'),
            },
            {
              key: 'assistant',
              icon: Compass,
              title: { ar: 'المساعد الاستثماري الذكي', en: 'AI Investment Assistant' },
              desc: {
                ar: 'تحليل مستند لقاعدة البيانات الموثقة مع عرض المصادر والإفصاح عن نقص البيانات.',
                en: 'Source-grounded AI chat with citations and explicit data-gap disclosures.',
              },
              cta: { ar: 'بدء المحادثة', en: 'Chat Now' },
              onClick: () => onNavigate('assistant'),
            },
            {
              key: 'report',
              icon: FileText,
              title: { ar: 'التقارير الاستثمارية الشاملة', en: 'Investment Decision Reports' },
              desc: {
                ar: 'تقرير شامل من 11 قسمًا يضم النتائج والحوافز والقيود والمصادر قابل للحفظ والطباعة.',
                en: 'Printable & saved 11-section executive report with sources and gap disclosures.',
              },
              cta: { ar: 'افتح التقارير (11 قسمًا)', en: 'Open Decision Reports' },
              onClick: () => onNavigate('reports'),
            },
          ] as const
        ).map((svc) => {
          const Icon = svc.icon;
          return (
            <StaggerCard
              key={svc.key}
              className="bg-surface border border-line hover:border-warn-line/90 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-brand border border-amber-400/50 text-amber-300 flex items-center justify-center">
                  <Icon className="w-4 h-4" strokeWidth={1.85} />
                </div>
                <h3 className="text-sm font-bold text-ink">{t(svc.title, lang)}</h3>
                <p className="text-xs text-ink-muted leading-relaxed">{t(svc.desc, lang)}</p>
              </div>
              <MotionButton
                type="button"
                onClick={svc.onClick}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-success hover:text-ink cursor-pointer"
              >
                <span>{t(svc.cta, lang)}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </MotionButton>
            </StaggerCard>
          );
        })}
      </StaggerSection>

      {/* 4 Required KPI Cards */}
      <StaggerSection className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-subtle">
            <span>
              {lang === 'ar' ? 'محفظة حسابك الاستثمارية' : 'Your Portfolio Activity'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-surface-3 text-ink">
              <Building2 className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-ink font-mono-num">
            <AnimatedNumber value={projects.length + assessments.length} />
          </p>
          <p className="text-xs text-ink-muted">
            {lang === 'ar'
              ? `${comparisons.length} مقارنات · ${simulations.length} محاكاة · ${reports.length} تقارير`
              : `${comparisons.length} comparisons · ${simulations.length} simulations · ${reports.length} reports`}
          </p>
          <MetricProgressTrack ratio={0.85} colorClass="bg-brand" delay={0.08} />
        </StaggerCard>

        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-subtle">
            <span>
              {lang === 'ar' ? 'عدد الحوافز المسجلة' : 'Documented Incentives'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-success-soft text-success">
              <BadgePercent className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-ink font-mono-num">
            <AnimatedNumber value={incentives.length} />
          </p>
          <p className="text-xs text-ink-muted">
            {lang === 'ar'
              ? `عبر 5 تصنيفات · ${verifyCount} قيد المراجعة · ${historicalCount} تاريخي`
              : `Across 5 pillars · ${verifyCount} review · ${historicalCount} historical`}
          </p>
          <MetricProgressTrack ratio={0.78} colorClass="bg-emerald-600" delay={0.14} />
        </StaggerCard>

        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-subtle">
            <span>{lang === 'ar' ? 'ميزانية المستثمر الصغير' : 'Small Investor Budget'}</span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-warn-soft text-warn-ink">
              <Wallet className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-ink font-mono-num" dir="ltr">
            {microProfile.budgetAmount === null
              ? '—'
              : new Intl.NumberFormat('en-US').format(microProfile.budgetAmount)}
          </p>
          <p className="text-xs text-ink-muted">
            {microProfile.budgetAmount === null
              ? lang === 'ar'
                ? 'لم تُدخل ميزانية بعد؛ أدخلها في حاسبة المستثمر الصغير'
                : 'No budget entered yet; add it in the small investor calculator'
              : lang === 'ar'
                ? `${microProfile.currency} · ${microEvaluations.filter((item) => item.eligibleForBudget === true).length} قناة تغطيها ميزانيتك`
                : `${microProfile.currency} · ${microEvaluations.filter((item) => item.eligibleForBudget === true).length} channels your budget reaches`}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-subtle">
            <span>
              {lang === 'ar' ? 'المؤشرات والمنطقتان' : 'Zones & Indicators'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-success-soft text-success">
              <TrendingUp className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-ink font-mono-num">
            <AnimatedNumber value={INDICATOR_OBSERVATIONS.length} />
          </p>
          <p className="text-xs text-ink-muted">
            {lang === 'ar'
              ? `${Object.keys(zones).length} مناطق اقتصادية · ${regulations.length} تشريع مضاف`
              : `${Object.keys(zones).length} economic zones · ${regulations.length} custom bulletins`}
          </p>
          <MetricProgressTrack ratio={0.92} colorClass="bg-success-soft0" delay={0.2} />
        </StaggerCard>

        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-subtle">
            <span>
              {lang === 'ar' ? 'أقدم مصدر معروض' : 'Oldest source in view'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-surface-3 text-ink-muted">
              <CalendarClock className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-sm font-bold text-ink font-mono-num">
            {lang === 'ar' ? 'مفيش تاريخ نشر معروض' : 'No publication date in view'}
          </p>
          <p className="text-xs text-ink-muted">
            {lang === 'ar'
              ? 'التاريخ بيتعرض مع كل رقم منشور في مكانه'
              : 'Each published figure carries its own date where it appears'}
          </p>
          <MetricProgressTrack ratio={0.95} colorClass="bg-warn-soft0" delay={0.26} />
        </StaggerCard>
      </StaggerSection>

      {/* Main Content Split: Chart + Latest Comparisons */}
      <RevealBlock className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line-soft pb-4">
            <div>
              <h3 className="text-base font-bold text-ink">
                {lang === 'ar'
                  ? 'المؤشرات المالية المعلنة في SCZone (مليار دولار)'
                  : 'SCZone Published Investment Figures (USD Billion)'}
              </h3>
              <p className="text-xs text-ink-subtle mt-0.5">
                {lang === 'ar'
                  ? 'تنبيه منهجي: الأرقام ذات تعريفات مختلفة (تقديرات، معتمد، عقود مؤكدة، مجتذبة) ولا تمثل سلسلة نمو موحدة.'
                  : 'Methodological note: Figures use distinct definitions (preliminary, approved, contracted, attracted) and are not a single growth series.'}
              </p>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('indicators')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-success hover:text-success-ink whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{lang === 'ar' ? 'التفاصيل والفلاتر' : 'Full Indicators'}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </MotionButton>
          </div>

          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sczoneBillionSeries}
                margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={50}
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="B" />
                <Tooltip
                  formatter={(value) => [
                    `$${value ?? ''}B`,
                    lang === 'ar' ? 'القيمة المعلنة' : 'Reported Value',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" fill="#0B192C" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="text-xs text-ink-subtle">
            {lang === 'ar'
              ? 'ملاحظة: تُعرض مؤشرات جافزا الرسمية الإجمالية في صفحة المؤشرات؛ ولا تتوفر سلاسل سنوية مفصولة حاليًا.'
              : 'Note: JAFZA headline official metrics appear in the Indicators view; standalone annual series are not publicly disclosed.'}
          </p>
        </div>

        <div className="lg:col-span-5 bg-surface border border-line rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-line-soft pb-4">
              <div>
                <h3 className="text-base font-bold text-ink">
                  {lang === 'ar' ? 'أبرز محاور المقارنة الحالية' : 'Latest Zone Comparison Snapshot'}
                </h3>
                <p className="text-xs text-ink-subtle mt-0.5">
                  {lang === 'ar'
                    ? `${COMPARISON_ROWS.length} محاور مقارنة موثقة`
                    : `${COMPARISON_ROWS.length} documented comparison axes`}
                </p>
              </div>
              <MotionButton
                type="button"
                onClick={() => onNavigate('compare')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-success hover:text-success-ink whitespace-nowrap cursor-pointer"
              >
                <span>{lang === 'ar' ? 'فتح المقارنة' : 'Open'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </MotionButton>
            </div>

            <div className="divide-y divide-line-soft">
              {COMPARISON_ROWS.slice(0, 4).map((row) => (
                <div key={row.id} className="py-3 space-y-1">
                  <p className="text-xs font-semibold text-ink">
                    {t(row.criterion, lang)}
                  </p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {t(row.analyticalNote, lang)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <MotionButton
            type="button"
            onClick={() => onNavigate('assistant')}
            className="w-full min-h-[42px] py-2.5 px-4 rounded-xl border border-line hover:bg-surface-2 text-xs font-semibold text-ink transition-colors cursor-pointer"
          >
            {lang === 'ar'
              ? 'اسأل المساعد الذكي ZERRONM Invest AI عن الفروق'
              : 'Ask ZERRONM Invest AI about zone differences'}
          </MotionButton>
        </div>
      </RevealBlock>

      {/* Authenticated Investor Portfolio (when signed in) */}
      {user && (
        <section className="bg-surface border border-success-line rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line-soft pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-success" />
                <h3 className="text-base font-bold text-ink">
                  {lang === 'ar' ? 'محفظتك الاستثمارية المحفوظة' : 'Your Saved Investor Portfolio'}
                </h3>
                <span className="text-xs font-semibold text-success-ink bg-success-soft px-2 py-0.5 rounded">
                  {assessments.length} {lang === 'ar' ? 'تقييمات' : 'assessments'} ·{' '}
                  {projects.length} {lang === 'ar' ? 'مشاريع' : 'projects'} · {comparisons.length}{' '}
                  {lang === 'ar' ? 'مقارنات' : 'comparisons'}
                </span>
              </div>
              <p className="text-xs text-ink-subtle">
                {lang === 'ar'
                  ? 'بياناتك الحقيقية المحفوظة في السحابة الخاصة بحسابك.'
                  : 'Your real cloud-persisted models and benchmark snapshots.'}
              </p>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('account')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer"
            >
              <span>{lang === 'ar' ? 'إدارة المحفظة' : 'Manage Portfolio'}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </MotionButton>
          </div>

          {projects.length === 0 ? (
            <p className="text-xs text-ink-muted">
              {lang === 'ar'
                ? 'لا توجد مشاريع محفوظة في حسابك بعد. افتح الحاسبة المالية واحفظ أول دراسة جدوى.'
                : 'No saved projects yet. Open the Financial Calculator to save your first scenario.'}
            </p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {projects.slice(0, 3).map((proj) => (
                <div
                  key={proj.id}
                  className="border border-line rounded-xl p-4 space-y-2.5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-ink-subtle">
                      <span className="font-bold text-ink">{proj.zoneId.toUpperCase()}</span>
                      <span className="font-mono-num">{proj.currency}</span>
                    </div>
                    <p className="text-sm font-bold text-ink mt-1 truncate">{proj.name}</p>
                    <p className="text-xs text-success font-mono-num mt-1">
                      NPV: {proj.currency} {proj.npv.toLocaleString('en-US', { maximumFractionDigits: 0 })} · ROI: {proj.roiPct.toFixed(1)}%
                    </p>
                  </div>
                  {onLoadProject && (
                    <MotionButton
                      type="button"
                      onClick={() => onLoadProject(proj)}
                      className="min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-3 hover:bg-surface-3 text-xs font-semibold text-ink cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'فتح في الحاسبة' : 'Load in Calculator'}</span>
                    </MotionButton>
                  )}
                </div>
              ))}
            </div>
          )}

          {assessments.length > 0 && onLoadAssessment && (
            <div className="pt-2 border-t border-line-soft flex flex-wrap gap-2">
              {assessments.slice(0, 3).map((asmt) => (
                <MotionButton
                  key={asmt.id}
                  type="button"
                  onClick={() => onLoadAssessment(asmt)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success-soft/70 border border-success-line hover:bg-emerald-100 text-xs font-medium text-ink cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-success" />
                  <span>{asmt.projectName}</span>
                  <span className="font-mono-num text-[11px] text-success-ink">
                    ({asmt.recommendedZone.toUpperCase()})
                  </span>
                </MotionButton>
              ))}
            </div>
          )}

          {comparisons.length > 0 && onLoadComparison && (
            <div className="pt-2 border-t border-line-soft flex flex-wrap gap-2">
              {comparisons.slice(0, 3).map((cmp) => (
                <MotionButton
                  key={cmp.id}
                  type="button"
                  onClick={() => onLoadComparison(cmp)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line hover:bg-surface-2 text-xs font-medium text-ink cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5 text-success" />
                  <span>{cmp.title}</span>
                </MotionButton>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Investor Virtual Sample Models */}
      <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line-soft pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <FolderKanban className="w-4 h-4 text-ink" />
              <h3 className="text-base font-bold text-ink">
                {lang === 'ar'
                  ? 'نماذج استرشادية لهيكلة المشاريع'
                  : 'Illustrative Project Sample Models'}
              </h3>
              <span className="text-xs font-semibold text-warn-ink bg-warn-soft border border-warn-line px-2 py-0.5 rounded">
                {t(UI_TEXT.common.demoBadge, lang)}
              </span>
            </div>
            <p className="text-xs text-ink-subtle">
              {lang === 'ar'
                ? 'نماذج توضيحية لهيكلة المشاريع؛ يمكنك مسحها أو تشغيل الحاسبة المالية وحفظ مشروعك الفعلي في حسابك.'
                : 'Illustrative models showing structure; clear them or launch the Calculator to save your own scenario.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {demoProjects.length > 0 && (
              <MotionButton
                type="button"
                onClick={() => setDemoProjects([])}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line hover:bg-surface-2 text-xs font-medium text-ink-muted transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'مسح النماذج' : 'Clear Samples'}</span>
              </MotionButton>
            )}
            <MotionButton
              type="button"
              onClick={() => onNavigate('calculator')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'تشغيل الحاسبة المالية' : 'Open Calculator'}
            </MotionButton>
          </div>
        </div>

        {demoProjects.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <AlertCircle className="w-6 h-6 text-ink-subtle mx-auto" />
            <p className="text-sm text-ink-muted">
              {lang === 'ar'
                ? 'تم مسح النماذج الاسترشادية. ابدأ بنمذجة مشروعك مباشرة عبر الحاسبة الاستثمارية.'
                : 'Sample models cleared. Launch the Investment Calculator to model a new project.'}
            </p>
            <MotionButton
              type="button"
              onClick={() => setDemoProjects(DEMO_USER_PROJECTS)}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-line text-xs font-semibold text-ink hover:bg-surface-2 cursor-pointer"
            >
              {lang === 'ar' ? 'استعادة النماذج الاسترشادية' : 'Restore Sample Models'}
            </MotionButton>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-ink-subtle">
                  <th className="py-2.5 text-start font-semibold">
                    {lang === 'ar' ? 'اسم المشروع' : 'Project Name'}
                  </th>
                  <th className="py-2.5 text-start font-semibold">
                    {lang === 'ar' ? 'المنطقة المستهدفة' : 'Target Zone'}
                  </th>
                  <th className="py-2.5 text-start font-semibold">
                    {lang === 'ar' ? 'القطاع' : 'Sector'}
                  </th>
                  <th className="py-2.5 text-end font-semibold">
                    {lang === 'ar' ? 'رأس المال التقديري' : 'Est. Capital'}
                  </th>
                  <th className="py-2.5 text-end font-semibold">
                    {lang === 'ar' ? 'المدة' : 'Horizon'}
                  </th>
                  <th className="py-2.5 text-end font-semibold no-print">
                    {lang === 'ar' ? 'إجراء' : 'Action'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {demoProjects.map((proj) => {
                  return (
                    <tr key={proj.id} className="hover:bg-surface-2/70">
                      <td className="py-3 font-medium text-ink">
                        {t(proj.name, lang)}
                      </td>
                      <td className="py-3 text-ink-muted">
                        {proj.zoneId === 'sczone'
                          ? t(UI_TEXT.common.sczoneShort, lang)
                          : t(UI_TEXT.common.jafzaShort, lang)}
                      </td>
                      <td className="py-3 text-ink-muted">{t(proj.sector, lang)}</td>
                      <td className="py-3 text-end font-mono-num text-ink">
                        {formatMoney(proj.capitalUSD, 'USD', lang)}
                      </td>
                      <td className="py-3 text-end font-mono-num text-ink-muted">
                        {proj.durationYears} {lang === 'ar' ? 'سنوات' : 'yrs'}
                      </td>
                      <td className="py-3 text-end no-print">
                        <MotionButton
                          type="button"
                          onClick={() =>
                            onOpenSeedInCalculator?.({
                              name: t(proj.name, lang),
                              zoneId: proj.zoneId,
                              sector: t(proj.sector, lang),
                              currency: 'USD',
                              initialInvestment: proj.capitalUSD,
                              taxRatePct: proj.zoneId === 'jafza' ? 0 : 22.5,
                              suggestedDurationYears: proj.durationYears,
                              useSectorAShield: proj.zoneId === 'sczone',
                            })
                          }
                          className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-success-soft hover:bg-emerald-100 text-success-ink border border-success-line text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Calculator className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'نمذجة' : 'Model'}</span>
                        </MotionButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </div>
      )}
    </div>
  );
};
