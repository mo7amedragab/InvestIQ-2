import React, { useMemo, useState } from 'react';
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
  FolderKanban,
  LogIn,
  Scale,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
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
import { useInvestorProfile } from '../context/InvestorProfileContext';
import {
  COMPARISON_ROWS,
  DEMO_USER_PROJECTS,
  ELIGIBLE_ACTIVITIES_DATA,
  INCENTIVES_DATA,
  INDICATOR_OBSERVATIONS,
  ZONES_DATA,
} from '../data/researchData';
import { analyzeProjectFit, DEFAULT_PRIORITIES } from '../engine/decisionEngine';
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
  onLoadProject?: (proj: SavedProjectRecord) => void;
  onLoadComparison?: (cmp: SavedComparisonRecord) => void;
  onLoadAssessment?: (asmt: SavedAssessmentRecord) => void;
  onOpenSeedInCalculator?: (seed: CalculatorSeedConfig) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  lang,
  onNavigate,
  onLoadProject,
  onLoadComparison,
  onLoadAssessment,
  onOpenSeedInCalculator,
}) => {
  const { user, projects, comparisons, assessments } = useAuth();
  const { profile } = useInvestorProfile();
  const [demoProjects, setDemoProjects] = useState<DemoProjectSummary[]>(DEMO_USER_PROJECTS);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const activeFit = useMemo(() => analyzeProjectFit(profile), [profile]);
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

  const historicalCount = INCENTIVES_DATA.filter((i) => i.status === 'historical').length;
  const verifyCount = INCENTIVES_DATA.filter((i) => i.status === 'needs_verification').length;

  return (
    <div className="space-y-6">
      {/* Top Analytical Context Notice */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#0B192C]">
            {lang === 'ar'
              ? 'ملخص لوحة الذكاء الاستثماري'
              : 'Investment Intelligence Overview'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            {t(UI_TEXT.common.partial2026Note, lang)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!user && (
            <MotionButton
              type="button"
              onClick={() => onNavigate('account')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-700" />
              <span>{t(UI_TEXT.common.signIn, lang)}</span>
            </MotionButton>
          )}
          <MotionButton
            type="button"
            onClick={() => onNavigate('advisor')}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>{t(UI_TEXT.nav.advisor, lang)}</span>
          </MotionButton>
          <MotionButton
            type="button"
            onClick={() => onNavigate('compare')}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Scale className="w-4 h-4 text-emerald-400" />
            <span>{t(UI_TEXT.common.compareZones, lang)}</span>
          </MotionButton>
        </div>
      </motion.div>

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
                CAPEX ${profile.capexUsd.toLocaleString('en-US')} ({profile.currency ?? 'USD'})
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

      {/* 4 Required KPI Cards */}
      <StaggerSection className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {lang === 'ar' ? 'إجمالي المناطق المسجلة' : 'Registered Zones'}
            </span>
            <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-slate-100 text-[#0B192C]">
              <Building2 className="w-4 h-4" />
            </AnimatedIconBadge>
          </div>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">
            <AnimatedNumber value={Object.keys(ZONES_DATA).length} />
          </p>
          <p className="text-xs text-slate-600">
            {lang === 'ar' ? 'SCZone (مصر) · JAFZA (الإمارات)' : 'SCZone (Egypt) · JAFZA (UAE)'}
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
            <AnimatedNumber value={INCENTIVES_DATA.length} />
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
              {lang === 'ar' ? 'المؤشرات الاقتصادية المتاحة' : 'Available Indicators'}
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
              ? 'ملاحظات موثقة بتعريفاتها (2014–2026)'
              : 'Source-tagged observations (2014–2026)'}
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
              ? 'اسأل المساعد الذكي InvestIQ AI عن الفروق'
              : 'Ask InvestIQ AI about zone differences'}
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

      {/* Investor Virtual Sample Models */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <FolderKanban className="w-4 h-4 text-[#0B192C]" />
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'نماذج استرشادية لهيكلة المشاريع'
                  : 'Illustrative Project Sample Models'}
              </h3>
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                {t(UI_TEXT.common.demoBadge, lang)}
              </span>
            </div>
            <p className="text-xs text-slate-500">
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
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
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
            <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-sm text-slate-600">
              {lang === 'ar'
                ? 'تم مسح النماذج الاسترشادية. ابدأ بنمذجة مشروعك مباشرة عبر الحاسبة الاستثمارية.'
                : 'Sample models cleared. Launch the Investment Calculator to model a new project.'}
            </p>
            <MotionButton
              type="button"
              onClick={() => setDemoProjects(DEMO_USER_PROJECTS)}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B192C] hover:bg-slate-50 cursor-pointer"
            >
              {lang === 'ar' ? 'استعادة النماذج الاسترشادية' : 'Restore Sample Models'}
            </MotionButton>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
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
              <tbody className="divide-y divide-slate-100">
                {demoProjects.map((proj) => {
                  const estRev = Math.round(
                    proj.capitalUSD * (proj.zoneId === 'jafza' ? 0.85 : 0.6)
                  );
                  const estOpex = Math.round(estRev * (proj.zoneId === 'jafza' ? 0.65 : 0.54));
                  return (
                    <tr key={proj.id} className="hover:bg-slate-50/70">
                      <td className="py-3 font-medium text-[#0B192C]">
                        {t(proj.name, lang)}
                      </td>
                      <td className="py-3 text-slate-700">
                        {proj.zoneId === 'sczone'
                          ? t(UI_TEXT.common.sczoneShort, lang)
                          : t(UI_TEXT.common.jafzaShort, lang)}
                      </td>
                      <td className="py-3 text-slate-600">{t(proj.sector, lang)}</td>
                      <td className="py-3 text-end font-mono-num text-[#0B192C]">
                        ${proj.capitalUSD.toLocaleString('en-US')}
                      </td>
                      <td className="py-3 text-end font-mono-num text-slate-600">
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
                              suggestedAnnualRevenue: estRev,
                              suggestedAnnualOpex: estOpex,
                              suggestedDurationYears: proj.durationYears,
                              useSectorAShield: proj.zoneId === 'sczone',
                            })
                          }
                          className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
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
  );
};
