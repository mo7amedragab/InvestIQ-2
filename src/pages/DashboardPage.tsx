import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  BookOpen,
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
  ELIGIBLE_ACTIVITIES_DATA,
  INDICATOR_OBSERVATIONS,
} from '../data/researchData';
import {
  analyzeProjectFit,
  DEFAULT_PRIORITIES,
  evaluateMicroInvestorOptions,
} from '../engine/decisionEngine';
import {
  type SavedAssessmentRecord,
  type SavedComparisonRecord,
  type SavedProjectRecord,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import {
  CalculatorSeedConfig,
  InvestorPriorityKey,
  Language,
  PageId,
} from '../types';
import { SmartAICopilotCard } from '../components/SmartAICopilotCard';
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
  const { investorTier, setInvestorTier, profile, microProfile } = useInvestorProfile();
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
  const microEvaluations = useMemo(
    () => evaluateMicroInvestorOptions(microProfile),
    [microProfile]
  );
  const eligibleMicroCount = microEvaluations.filter((e) => e.eligibleForBudget).length;
  const activeActivity =
    ELIGIBLE_ACTIVITIES_DATA.find((a) => a.id === profile.activityId) ??
    ELIGIBLE_ACTIVITIES_DATA[0];
  const mergedWeights = { ...DEFAULT_PRIORITIES, ...(profile.priorities ?? {}) };
  const topPriorityKey = (Object.keys(mergedWeights) as InvestorPriorityKey[]).reduce((best, k) =>
    mergedWeights[k] > mergedWeights[best] ? k : best
  , 'tax' as InvestorPriorityKey);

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

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero Matching PDF Dashboard (Page 12-13) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#0B192C] text-white border border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300">
              <span>ZERRONM Invest</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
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
                onClick={() => setInvestorTier('micro_retail')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  investorTier === 'micro_retail'
                    ? 'bg-emerald-500 text-white'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'مبتدئ (10,000+)' : 'Small (10K+)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setInvestorTier('enterprise_zone')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  investorTier === 'enterprise_zone'
                    ? 'bg-amber-400 text-[#0B192C]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'شركات ومصانع' : 'Enterprise'}</span>
              </button>
            </div>
            {investorTier === 'enterprise_zone' && (
              <div className="inline-flex items-center p-1 rounded-xl bg-white/10 border border-white/15 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => toggleSimpleMode(true)}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    simpleMode ? 'bg-amber-400 text-[#0B192C]' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {lang === 'ar' ? 'الوضع السهل' : 'Simple View'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleSimpleMode(false)}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    !simpleMode ? 'bg-amber-400 text-[#0B192C]' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {lang === 'ar' ? 'تحليل متقدم' : 'Full Analytics'}
                </button>
              </div>
            )}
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
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>
                {investorTier === 'micro_retail'
                  ? lang === 'ar'
                    ? 'افتح مستشار الـ 10,000 ج.م+'
                    : 'Open Small Investor Advisor'
                  : lang === 'ar'
                    ? 'ابدأ مشروعك الآن'
                    : 'Start Your Analysis'}
              </span>
            </MotionButton>
          </div>
        </div>

        {/* 4-Step Investment Journey Stepper (PDF Page 13 Dashboard Layout) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-4 border-t border-white/10">
          {(investorTier === 'micro_retail'
            ? [
                {
                  step: '01',
                  label: { ar: 'تحديد الميزانية', en: 'Budget Setup' },
                  sub: { ar: 'ابدأ من 10,000 ج.م فأكثر', en: 'Start from 10,000 EGP+' },
                  onClick: () => openAdvisorTab('analysis'),
                },
                {
                  step: '02',
                  label: { ar: 'مقارنة الأوعية', en: 'Compare Vehicles' },
                  sub: { ar: 'شهادات، صناديق، ذهب، تمويل', en: 'CDs, Funds, Gold, MSMEDA' },
                  onClick: () => onNavigate('compare'),
                },
                {
                  step: '03',
                  label: { ar: 'حاسبة العائد والتضخم', en: 'Yield & Inflation' },
                  sub: { ar: 'استعلام عائد رسمي حي', en: 'Live Official Rate Check' },
                  onClick: () => onNavigate('calculator'),
                },
                {
                  step: '04',
                  label: { ar: 'تقرير المستثمر الصغير', en: 'Beginner Report' },
                  sub: { ar: 'توصية + ضرائب + مصادر', en: 'Action Plan & Official Links' },
                  onClick: () => onNavigate('reports'),
                },
              ]
            : [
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
              ]
          ).map((st) => (
            <button
              key={st.step}
              type="button"
              onClick={st.onClick}
              className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-start transition-colors cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-amber-400 text-[#0B192C] text-[11px] font-mono-num font-bold inline-flex items-center justify-center shrink-0">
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

      {investorTier === 'micro_retail' ? (
        <div className="space-y-6">
          {/* Small & Beginner Investor Live Summary */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-emerald-700">
                  {lang === 'ar'
                    ? 'لوحة المستثمر المبتدئ ورأس المال الصغير'
                    : 'Beginner & Small-Capital Command Center'}
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-[#0B192C]">
                  {microProfile.budgetAmount > 0
                    ? lang === 'ar'
                      ? `رأس مالك المُدخل: ${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency} — ${eligibleMicroCount} أوعية رسمية مؤهلة`
                      : `Your Budget: ${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency} — ${eligibleMicroCount} Regulated Vehicles Eligible`
                    : lang === 'ar'
                      ? 'أدخل رأس مالك الفعلي (مثلاً 10,000 ج.م) لتظهر الأوعية المؤهلة لك'
                      : 'Enter Your Exact Capital (e.g., 10,000 EGP) to Match Regulated Channels'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {lang === 'ar'
                    ? 'لا نضع أرقامًا محفوظة أو عوائد وهمية — جميع الحدود الدنيا والضرائب مأخوذة من البنك المركزي وهيئة الرقابة المالية وجهاز تنمية المشروعات، مع استعلام حي عن أحدث الأسعار.'
                    : 'Zero pre-filled projections or guessed returns—entry thresholds and taxes follow CBE, FRA, and MSMEDA regulations with live official yield lookups.'}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <p className="text-[11px] text-emerald-800">{lang === 'ar' ? 'مؤهلة لميزانيتك' : 'Eligible Now'}</p>
                  <p className="text-lg font-bold font-mono-num text-emerald-700">
                    {microProfile.budgetAmount > 0 ? `${eligibleMicroCount}/${microEvaluations.length}` : '—'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                {lang === 'ar' ? 'المبلغ الحالي:' : 'Current Capital:'}{' '}
                <strong className="text-[#0B192C] font-mono-num">
                  {microProfile.budgetAmount > 0
                    ? `${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}`
                    : lang === 'ar'
                      ? 'لم يُدخل بعد'
                      : 'Not entered yet'}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => openAdvisorTab('analysis')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white font-semibold cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
                <span>{lang === 'ar' ? 'إدخال/تعديل ميزانيتي' : 'Set My Small Capital'}</span>
              </button>
            </div>
          </section>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              {
                icon: Wallet,
                title: { ar: '1. مستشار الاستثمار الصغير (10,000 ج.م+)', en: '1. Small Investor Advisor (10,000 EGP+)' },
                desc: {
                  ar: 'أدخل مبلغك واختر هدفك والسيولة المطلوبة لتعرف أي قنوات تقبل ميزانيتك (وما هي القنوات التي تتطلب حدًا أعلى مثل أذون الخزانة 25,000 ج.م).',
                  en: 'Enter your exact budget, goal, and liquidity window to check official eligibility across 6 regulated channels.',
                },
                cta: { ar: 'افتح مستشار المبتدئين', en: 'Open Small Advisor' },
                onClick: () => openAdvisorTab('analysis'),
              },
              {
                icon: Calculator,
                title: { ar: '2. حاسبة العائد والتضخم والضرائب', en: '2. Live Yield & Inflation Calculator' },
                desc: {
                  ar: 'استعلم عبر الذكاء الاصطناعي عن أحدث فائدة منشورة من البنك المركزي أو صناديق النقد، ثم احسب صافي ربحك بعد الضريبة والتضخم بدقة.',
                  en: 'Fetch latest official CBE/bank rates via Search Grounding and calculate exact net yield after tax and inflation.',
                },
                cta: { ar: 'افتح حاسبة العائد', en: 'Open Yield Calculator' },
                onClick: () => onNavigate('calculator'),
              },
              {
                icon: Scale,
                title: { ar: '3. مقارنة القنوات الاستثمارية الموثقة', en: '3. Regulated Channels Comparison' },
                desc: {
                  ar: 'قارن الشهادات البنكية، صناديق الاستثمار، الذهب المدموغ، مشروع قانون 152/2020، والسندات الوطنية من حيث الحد الأدنى والضرائب.',
                  en: 'Compare bank CDs, FRA funds, hallmarked gold, MSMEDA Law 152/2020 micro-business, and UAE retail bonds side by side.',
                },
                cta: { ar: 'قارن الأوعية الرسمية', en: 'Compare Channels' },
                onClick: () => onNavigate('compare'),
              },
              {
                icon: FileText,
                title: { ar: '4. تقرير قرار المستثمر الصغير + دليل المصطلحات', en: '4. Small Investor Report & Glossary' },
                desc: {
                  ar: 'اطبع تقريرًا منظمًا بميزانيتك ومصادرك الرسمية أو تصفح دليل المصطلحات السهل (ROI، العائد الحقيقي، التضخم) بالعامية والفصحى.',
                  en: 'Export your tailored small-investor decision brief or browse plain-language definitions in the Beginner Guide.',
                },
                cta: { ar: 'افتح تقرير المستثمر الصغير', en: 'Open Decision Report' },
                onClick: () => onNavigate('reports'),
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.cta.en}
                  className="bg-white border border-slate-200 hover:border-emerald-300 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-amber-300 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#0B192C]">{t(card.title, lang)}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t(card.desc, lang)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={card.onClick}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-[#0B192C] cursor-pointer"
                  >
                    <span>{t(card.cta, lang)}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              {lang === 'ar'
                ? 'هل تريد التخطيط لمشروع صناعي أو تجاري أكبر في قناة السويس أو جبل علي؟ يمكنك التبديل لوضع الشركات في أي وقت.'
                : 'Planning a larger industrial or trading project in SCZone or JAFZA? Switch to Corporate Zone track anytime.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('glossary')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100/80 text-xs font-bold text-[#0B192C] whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-700" />
                <span>{lang === 'ar' ? 'دليل المستثمر المبتدئ' : 'Beginner Terms Guide'}</span>
              </button>
              <button
                type="button"
                onClick={() => setInvestorTier('enterprise_zone')}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-[#0B192C] text-amber-300 text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                {lang === 'ar' ? 'التبديل لوضع الشركات والمصانع' : 'Switch to Enterprise Track'}
              </button>
            </div>
          </div>

          <SmartAICopilotCard
            lang={lang}
            moduleContext="dashboard_micro"
            titleAr="المحلل الذكي للمستثمر المبتدئ"
            titleEn="AI Copilot for Small & Beginner Investors"
            subtitleAr="اسأل عن كيفية توزيع مبلغك أو تحقق مباشرة من أحدث أسعار الشهادات والأذون الرسمية."
            subtitleEn="Ask how to structure your budget or query latest official central-bank yields."
            userInputsSummary={
              microProfile.budgetAmount > 0
                ? `Budget: ${microProfile.budgetAmount} ${microProfile.currency}, Goal: ${microProfile.goal}, Liquidity: ${microProfile.liquidityNeed}, Risk: ${microProfile.riskTolerance}, Sharia: ${microProfile.wantsIslamicSharia}`
                : 'No budget entered yet in Small Investor track.'
            }
            officialLookupTopics={[
              {
                labelAr: 'أحدث شهادات الادخار المصرية',
                labelEn: 'Latest Egyptian Bank CDs',
                topic: 'أحدث أسعار فائدة شهادات الادخار البنك الأهلي المصري وبنك مصر 2025 2026',
              },
              {
                labelAr: 'شروط أذون الخزانة (25,000 ج.م)',
                labelEn: 'T-Bills Minimum & Tax',
                topic: 'الحد الأدنى أذون الخزانة المصرية 25000 جنيه وضريبة 20% البنك المركزي',
              },
            ]}
            quickPrompts={[
              {
                ar: 'معايا 10,000 ج.م، ما الفرق بين وضعها في شهادة بنكية أو صندوق نقد أو ذهب؟',
                en: 'With 10,000 EGP, how do Bank CDs, Money Market Funds, and Gold compare?',
                verifyWithSearch: true,
              },
            ]}
          />
        </div>
      ) : simpleMode ? (
        <div className="space-y-6">
          {/* Plain-Language Current Project Recommendation */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-emerald-700">
                  {lang === 'ar' ? 'النتيجة السريعة لمشروعك الحالي' : 'Quick Summary for Your Project'}
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-[#0B192C]">
                  {activeFit.recommendedZone === 'sczone'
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
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {t(activeFit.executiveSummary, lang)}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <p className="text-[11px] text-slate-500">{lang === 'ar' ? 'مصر (SCZone)' : 'SCZone'}</p>
                  <p className="text-lg font-bold font-mono-num text-emerald-700">
                    {activeFit.sczoneTotalScore}/100
                  </p>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <p className="text-[11px] text-slate-500">{lang === 'ar' ? 'دبي (JAFZA)' : 'JAFZA'}</p>
                  <p className="text-lg font-bold font-mono-num text-amber-700">
                    {activeFit.jafzaTotalScore}/100
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                {lang === 'ar' ? 'النشاط:' : 'Business:'}{' '}
                <strong className="text-[#0B192C]">{t(activeActivity.label, lang)}</strong>
                {' · '}
                {lang === 'ar' ? 'الميزانية:' : 'Budget:'}{' '}
                <strong className="text-[#0B192C] font-mono-num">
                  {profile.capexUsd > 0
                    ? `$${profile.capexUsd.toLocaleString('en-US')}`
                    : lang === 'ar'
                      ? 'لم يُدخل رأس المال بعد'
                      : 'Not entered yet'}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => openAdvisorTab('analysis')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white font-semibold cursor-pointer"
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
                  className="bg-white border border-slate-200 hover:border-amber-300 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-amber-300 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#0B192C]">{t(card.title, lang)}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {t(card.desc, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={card.onClick}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-[#0B192C] cursor-pointer"
                  >
                    <span>{t(card.cta, lang)}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              {lang === 'ar'
                ? 'أنت الآن في الوضع السهل المصمم لتبسيط كل الأرقام. يمكنك فتح المؤشرات التفصيلية والرسوم البيانية الكاملة في أي وقت.'
                : 'You are viewing Simple Mode. Switch to Full Analytics anytime for detailed KPIs, charts, and sample models.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('glossary')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100/80 text-xs font-bold text-[#0B192C] whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-700" />
                <span>{lang === 'ar' ? 'دليل المبتدئ (شرح ROI وCAPEX)' : 'Beginner Terms Guide'}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleSimpleMode(false)}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-[#0B192C] whitespace-nowrap cursor-pointer"
              >
                {lang === 'ar' ? 'عرض التحليلات والرسوم المتقدمة' : 'Show Full Analytics & Charts'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">

      {/* Active Investor Profile & Live Priority Verdict Strip */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-[#0B192C] text-white rounded-2xl p-5 sm:p-6 border border-slate-800 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
                {lang === 'ar' ? 'اكتمال الملف' : 'Completeness'} {activeFit.dataCompletenessPct}%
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
                {profile.capexUsd > 0
                  ? `CAPEX $${profile.capexUsd.toLocaleString('en-US')} USD · ${profile.currency ?? 'USD'}`
                  : lang === 'ar'
                    ? `رأس المال: لم يُدخل بعد · ${profile.currency ?? 'USD'}`
                    : `CAPEX: Not entered yet · ${profile.currency ?? 'USD'}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {UI_TEXT.projectScales[profile.projectScale ?? 'large'][lang]}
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
              <span className="mx-2 text-slate-500">vs</span>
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
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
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
              className="bg-white border border-slate-200 hover:border-amber-300/90 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#0B192C] border border-amber-400/50 text-amber-300 flex items-center justify-center">
                  <Icon className="w-4 h-4" strokeWidth={1.85} />
                </div>
                <h3 className="text-sm font-bold text-[#0B192C]">{t(svc.title, lang)}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{t(svc.desc, lang)}</p>
              </div>
              <MotionButton
                type="button"
                onClick={svc.onClick}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-[#0B192C] cursor-pointer"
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
        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {lang === 'ar' ? 'محفظة حسابك الاستثمارية' : 'Your Portfolio Activity'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-slate-100 text-[#0B192C]">
              <Building2 className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">
            <AnimatedNumber value={projects.length + assessments.length} />
          </p>
          <p className="text-xs text-slate-600">
            {lang === 'ar'
              ? `${comparisons.length} مقارنات · ${simulations.length} محاكاة · ${reports.length} تقارير`
              : `${comparisons.length} comparisons · ${simulations.length} simulations · ${reports.length} reports`}
          </p>
          <MetricProgressTrack ratio={0.85} colorClass="bg-[#0B192C]" delay={0.08} />
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {lang === 'ar' ? 'عدد الحوافز المسجلة' : 'Documented Incentives'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700">
              <BadgePercent className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">
            <AnimatedNumber value={incentives.length} />
          </p>
          <p className="text-xs text-slate-600">
            {lang === 'ar'
              ? `عبر 5 تصنيفات · ${verifyCount} قيد المراجعة · ${historicalCount} تاريخي`
              : `Across 5 pillars · ${verifyCount} review · ${historicalCount} historical`}
          </p>
          <MetricProgressTrack ratio={0.78} colorClass="bg-emerald-600" delay={0.14} />
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {lang === 'ar' ? 'المؤشرات والمنطقتان' : 'Zones & Indicators'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700">
              <TrendingUp className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">
            <AnimatedNumber value={INDICATOR_OBSERVATIONS.length} />
          </p>
          <p className="text-xs text-slate-600">
            {lang === 'ar'
              ? `${Object.keys(zones).length} مناطق اقتصادية · ${regulations.length} تشريع مضاف`
              : `${Object.keys(zones).length} economic zones · ${regulations.length} custom bulletins`}
          </p>
          <MetricProgressTrack ratio={0.92} colorClass="bg-emerald-500" delay={0.2} />
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {lang === 'ar' ? 'آخر تحديث للبيانات' : 'Latest Data Update'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600">
              <CalendarClock className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">2026-09-02</p>
          <p className="text-xs text-slate-600">
            {lang === 'ar'
              ? 'أحدث بيان رسمي منشور وموثق'
              : 'Latest verified official disclosure'}
          </p>
          <MetricProgressTrack ratio={0.95} colorClass="bg-amber-500" delay={0.26} />
        </StaggerCard>
      </StaggerSection>

      {/* Main Content Split: Chart + Latest Comparisons */}
      <RevealBlock className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'المؤشرات المالية المعلنة في SCZone (مليار دولار)'
                  : 'SCZone Published Investment Figures (USD Billion)'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'ar'
                  ? 'تنبيه منهجي: الأرقام ذات تعريفات مختلفة (تقديرات، معتمد، عقود مؤكدة، مجتذبة) ولا تمثل سلسلة نمو موحدة.'
                  : 'Methodological note: Figures use distinct definitions (preliminary, approved, contracted, attracted) and are not a single growth series.'}
              </p>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('indicators')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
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

          <p className="text-xs text-slate-500">
            {lang === 'ar'
              ? 'ملاحظة: تُعرض مؤشرات جافزا الرسمية الإجمالية في صفحة المؤشرات؛ ولا تتوفر سلاسل سنوية مفصولة حاليًا.'
              : 'Note: JAFZA headline official metrics appear in the Indicators view; standalone annual series are not publicly disclosed.'}
          </p>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-[#0B192C]">
                  {lang === 'ar' ? 'أبرز محاور المقارنة الحالية' : 'Latest Zone Comparison Snapshot'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ar'
                    ? `${COMPARISON_ROWS.length} محاور مقارنة موثقة`
                    : `${COMPARISON_ROWS.length} documented comparison axes`}
                </p>
              </div>
              <MotionButton
                type="button"
                onClick={() => onNavigate('compare')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
              >
                <span>{lang === 'ar' ? 'فتح المقارنة' : 'Open'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </MotionButton>
            </div>

            <div className="divide-y divide-slate-100">
              {COMPARISON_ROWS.slice(0, 4).map((row) => (
                <div key={row.id} className="py-3 space-y-1">
                  <p className="text-xs font-semibold text-[#0B192C]">
                    {t(row.criterion, lang)}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t(row.analyticalNote, lang)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <MotionButton
            type="button"
            onClick={() => onNavigate('assistant')}
            className="w-full min-h-[42px] py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] transition-colors cursor-pointer"
          >
            {lang === 'ar'
              ? 'اسأل المساعد الذكي ZERRONM Invest AI عن الفروق'
              : 'Ask ZERRONM Invest AI about zone differences'}
          </MotionButton>
        </div>
      </RevealBlock>

      {/* Authenticated Investor Portfolio (when signed in) */}
      {user && (
        <section className="bg-white border border-emerald-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-emerald-700" />
                <h3 className="text-base font-bold text-[#0B192C]">
                  {lang === 'ar' ? 'محفظتك الاستثمارية المحفوظة' : 'Your Saved Investor Portfolio'}
                </h3>
                <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                  {assessments.length} {lang === 'ar' ? 'تقييمات' : 'assessments'} ·{' '}
                  {projects.length} {lang === 'ar' ? 'مشاريع' : 'projects'} · {comparisons.length}{' '}
                  {lang === 'ar' ? 'مقارنات' : 'comparisons'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'بياناتك الحقيقية المحفوظة في السحابة الخاصة بحسابك.'
                  : 'Your real cloud-persisted models and benchmark snapshots.'}
              </p>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('account')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
            >
              <span>{lang === 'ar' ? 'إدارة المحفظة' : 'Manage Portfolio'}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </MotionButton>
          </div>

          {projects.length === 0 ? (
            <p className="text-xs text-slate-600">
              {lang === 'ar'
                ? 'لا توجد مشاريع محفوظة في حسابك بعد. افتح الحاسبة المالية واحفظ أول دراسة جدوى.'
                : 'No saved projects yet. Open the Financial Calculator to save your first scenario.'}
            </p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {projects.slice(0, 3).map((proj) => (
                <div
                  key={proj.id}
                  className="border border-slate-200 rounded-xl p-4 space-y-2.5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold text-[#0B192C]">{proj.zoneId.toUpperCase()}</span>
                      <span className="font-mono-num">{proj.currency}</span>
                    </div>
                    <p className="text-sm font-bold text-[#0B192C] mt-1 truncate">{proj.name}</p>
                    <p className="text-xs text-emerald-700 font-mono-num mt-1">
                      NPV: {proj.currency} {proj.npv.toLocaleString('en-US', { maximumFractionDigits: 0 })} · ROI: {proj.roiPct.toFixed(1)}%
                    </p>
                  </div>
                  {onLoadProject && (
                    <MotionButton
                      type="button"
                      onClick={() => onLoadProject(proj)}
                      className="min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0B192C] cursor-pointer"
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
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
              {assessments.slice(0, 3).map((asmt) => (
                <MotionButton
                  key={asmt.id}
                  type="button"
                  onClick={() => onLoadAssessment(asmt)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50/70 border border-emerald-200 hover:bg-emerald-100 text-xs font-medium text-[#0B192C] cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{asmt.projectName}</span>
                  <span className="font-mono-num text-[11px] text-emerald-800">
                    ({asmt.recommendedZone.toUpperCase()})
                  </span>
                </MotionButton>
              ))}
            </div>
          )}

          {comparisons.length > 0 && onLoadComparison && (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
              {comparisons.slice(0, 3).map((cmp) => (
                <MotionButton
                  key={cmp.id}
                  type="button"
                  onClick={() => onLoadComparison(cmp)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-[#0B192C] cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{cmp.title}</span>
                </MotionButton>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Grounded AI Executive Analyst (Replaces Removed Static Sample Table) */}
      <SmartAICopilotCard
        lang={lang}
        moduleContext="dashboard_enterprise"
        titleAr="المحلل الذكي الموثق للمنصة — بدون أي أرقام محفوظة"
        titleEn="Source-Grounded Executive AI Copilot — Zero Static Defaults"
        subtitleAr="اسأل عن التشريعات الضريبية أو الجمركية أو تحقق مباشرة من المصادر الرسمية لمشروعك الفعلي."
        subtitleEn="Audit SCZone & JAFZA statutes or verify official zone benchmarks live for your real enterprise inputs."
        userInputsSummary={`Activity: ${profile.activityId}, Scale: ${profile.projectScale ?? 'large'}, CAPEX: ${profile.capexUsd > 0 ? `$${profile.capexUsd} USD` : 'Not entered yet'}, SCZone Score: ${activeFit.sczoneTotalScore}, JAFZA Score: ${activeFit.jafzaTotalScore}`}
        officialLookupTopics={[
          {
            labelAr: 'حافز قطاع أ (قانون 72/2017 - SCZone)',
            labelEn: 'Law 72/2017 Sector A Shield',
            topic: 'حافز الاستثمار قطاع أ 50% التكلفة الاستثمارية قانون 72 لسنة 2017 المنطقة الاقتصادية لقناة السويس',
          },
          {
            labelAr: 'ضريبة 0% QFZP في جافزا JAFZA',
            labelEn: 'JAFZA 0% QFZP Tax Rules',
            topic: 'UAE Federal Tax Authority Qualifying Free Zone Person QFZP 0% corporate tax JAFZA',
          },
        ]}
        quickPrompts={[
          {
            ar: 'ما هي المستندات والشروط الرسمية للاستفادة من حافز قطاع أ في قناة السويس؟',
            en: 'What are the official statutory requirements to claim Sector A CAPEX relief in SCZone?',
            verifyWithSearch: true,
          },
          {
            ar: 'ما شروط احتفاظ الشركة بضريبة 0% في جافزا JAFZA عند البيع داخل الإمارات؟',
            en: 'How does JAFZA 0% QFZP tax treat UAE mainland sales under Cabinet Decision rules?',
            verifyWithSearch: true,
          },
        ]}
      />
        </div>
      )}
    </div>
  );
};
