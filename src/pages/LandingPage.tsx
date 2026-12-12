import React, { useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  BarChart3,
  BotMessageSquare,
  Building2,
  Calculator,
  CheckCircle2,
  CircleUserRound,
  Compass,
  FileText,
  FlaskConical,
  Globe2,
  GraduationCap,
  HelpCircle,
  Layers,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { Language, PageId } from '../types';
import { UI_TEXT, t } from '../i18n/translations';
import { ZERRONMInvestLogo } from '../components/Layout';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { SmartAICopilotCard } from '../components/SmartAICopilotCard';
import {
  AnimatedIconBadge,
  AnimatedNumber,
  CorridorFlowBackdrop,
  EASE_EXPO,
  MetricProgressTrack,
  MotionButton,
  RevealBlock,
  RevealSection,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';

import heroCorridorImg from '../assets/images/hero_corridor_port_1796594368401.jpg';
import sczoneAerialImg from '../assets/images/sczone_hub_aerial_1796594369360.jpg';
import jafzaAerialImg from '../assets/images/jafza_hub_aerial_1796594369877.jpg';

interface LandingPageProps {
  lang: Language;
  onNavigate: (page: PageId) => void;
  onOpenAdvisorMode?: (mode: 'analysis' | 'simulator' | 'report') => void;
}

const HERO_IMG = heroCorridorImg;
const SCZONE_IMG = sczoneAerialImg;
const JAFZA_IMG = jafzaAerialImg;

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  onNavigate,
  onOpenAdvisorMode,
}) => {
  const { user } = useAuth();
  const { investorTier, setInvestorTier } = useInvestorProfile();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [sczImgFailed, setSczImgFailed] = useState(false);
  const [jafImgFailed, setJafImgFailed] = useState(false);
  const [selectedMapNode, setSelectedMapNode] = useState<
    'sczone' | 'jafza' | 'eu_africa' | 'gcc_asia'
  >('sczone');
  const [showDetailedMethodology, setShowDetailedMethodology] = useState(false);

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
    <div className="bg-slate-50">
      {/* Executive Maritime Hero Section (PDF Pages 1, 4, 12, 13) */}
      <section className="relative bg-[#0B192C] text-white border-b border-slate-800 overflow-hidden">
        <CorridorFlowBackdrop />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 py-10 sm:py-14 lg:py-16 grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left / Narrative & Action Anchor */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, ease: EASE_EXPO }}
            className="lg:col-span-6 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="text-amber-300">ZERRONM Invest</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-emerald-300">
                  {lang === 'ar'
                    ? 'منصة ذكية لدعم القرار الاستثماري'
                    : 'Smart Investment Decision Support Platform'}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-slate-300">
                  {lang === 'ar'
                    ? 'استثمار ذكي. قرارات أذكى.'
                    : 'Smart Investment. Smarter Decisions.'}
                </span>
              </div>

              <h1
                className="font-bold leading-[1.2] tracking-tight text-white"
                style={{ fontSize: 'clamp(1.85rem, 3.5vw, 3.1rem)' }}
              >
                {lang === 'ar'
                  ? 'شريكك الاستثماري العالمي'
                  : 'Your Global Investment Partner'}
              </h1>

              <p className="text-xs sm:text-sm font-semibold text-amber-300 tracking-wide">
                {lang === 'ar'
                  ? 'استثمار ذكي. قرارات أذكى. — قناة السويس (SCZone) مقابل جبل علي (JAFZA)'
                  : 'Smart Investment. Smarter Decisions. — SCZone Egypt vs. JAFZA UAE'}
              </p>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                {lang === 'ar'
                  ? 'لو بتبدأ مشروع جديد أو محتار بين مصر (قناة السويس) ودبي (جبل علي)، المنصة بتساعدك خطوة بخطوة تفهم التكاليف والمزايا وتختار المكان الأنسب لميزانيتك بلغة بسيطة.'
                  : 'Compare investment zones, discover incentives, simulate investment decisions, and identify the best location for your business—explained simply step by step.'}
              </p>
            </div>

            <div className="space-y-4 pt-1">
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <MotionButton
                  type="button"
                  onClick={() => openAdvisorTab('analysis')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-amber-950/25"
                >
                  <span>{t(UI_TEXT.common.startAnalysis, lang)}</span>
                  <ArrowIcon className="w-4 h-4" />
                </MotionButton>

                {!user ? (
                  <>
                    <MotionButton
                      type="button"
                      onClick={() => onNavigate('account')}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CircleUserRound className="w-4 h-4 shrink-0" />
                      <span>{t(UI_TEXT.common.signIn, lang)}</span>
                    </MotionButton>
                    <MotionButton
                      type="button"
                      onClick={() => onNavigate('account')}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-amber-300 border border-amber-400/35 font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>{t(UI_TEXT.common.createAccount, lang)}</span>
                    </MotionButton>
                  </>
                ) : (
                  <MotionButton
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>{t(UI_TEXT.common.openDashboard, lang)}</span>
                  </MotionButton>
                )}

                <MotionButton
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-100 border border-slate-700 font-medium text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Scale className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>{t(UI_TEXT.common.compareZones, lang)}</span>
                </MotionButton>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
                <MotionButton
                  type="button"
                  enterDelay={0.16}
                  onClick={() => onNavigate('incentives')}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <BadgePercent className="w-3.5 h-3.5 text-amber-300" />
                  <span>{lang === 'ar' ? 'دليل الحوافز الذكي' : 'Smart Incentive Finder'}</span>
                </MotionButton>
                <span aria-hidden="true">·</span>
                <MotionButton
                  type="button"
                  enterDelay={0.2}
                  onClick={() => onNavigate('simulator')}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{lang === 'ar' ? 'محاكي القرار «ماذا لو؟»' : 'Decision Simulator'}</span>
                </MotionButton>
                <span aria-hidden="true">·</span>
                <MotionButton
                  type="button"
                  enterDelay={0.24}
                  onClick={() => onNavigate('calculator')}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{lang === 'ar' ? 'الحاسبة المالية' : 'Feasibility Calculator'}</span>
                </MotionButton>
                <span aria-hidden="true">·</span>
                <MotionButton
                  type="button"
                  enterDelay={0.28}
                  onClick={() => onNavigate('reports')}
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t(UI_TEXT.nav.reports, lang)}</span>
                </MotionButton>
              </div>
            </div>
          </motion.div>

          {/* Right / Global Maritime Corridor Visual Card */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: EASE_EXPO }}
            className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-amber-400/25 bg-[#11233D] aspect-16/10 lg:aspect-auto lg:min-h-[395px] shadow-[0_24px_60px_rgba(3,10,22,0.45)]"
          >
            {!heroImgFailed ? (
              <motion.img
                src={HERO_IMG}
                alt={
                  lang === 'ar'
                    ? 'السفن التجارية والموانئ وتدفقات التجارة والاستثمار الدولي'
                    : 'Maritime trade corridor, container ships, and international investment flows'
                }
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                initial={{ scale: 1.08, opacity: 0.85 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 1.25, ease: EASE_EXPO }}
                className="w-full h-full object-cover will-change-transform"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#13294B] via-[#0B192C] to-emerald-950 flex items-center justify-center">
                <Anchor className="w-16 h-16 text-amber-300/40" />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/96 via-[#07111F]/45 to-transparent" />

            <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-amber-300 font-medium">
                    {lang === 'ar'
                      ? 'نطاق الإصدار الأول (قابل للتوسع لمناطق أخرى مستقبلاً)'
                      : 'v1.0 Comparative Scope (Extensible Multi-Zone Architecture)'}
                  </p>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {lang === 'ar'
                      ? 'المنطقة الاقتصادية لقناة السويس × المنطقة الحرة بجبل علي'
                      : 'Suez Canal Economic Zone (SCZone) × Jebel Ali Free Zone (JAFZA)'}
                  </p>
                </div>
                <MotionButton
                  type="button"
                  onClick={() => onNavigate('indicators')}
                  className="self-start sm:self-auto px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  {lang === 'ar' ? 'استعراض المؤشرات' : 'View Indicators'}
                </MotionButton>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15 text-[11px]">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-200">
                    <span className="font-semibold">SCZone · {lang === 'ar' ? 'مصر' : 'Egypt'}</span>
                    <span className="font-mono-num text-emerald-300">
                      {lang === 'ar' ? 'خصم حتى 50%' : 'Up to 50% Tax Shield'}
                    </span>
                  </div>
                  <MetricProgressTrack
                    ratio={0.78}
                    colorClass="bg-emerald-400"
                    trackClass="bg-white/15"
                    heightClass="h-1.5"
                    delay={0.25}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-200">
                    <span className="font-semibold">JAFZA · {lang === 'ar' ? 'دبي' : 'Dubai'}</span>
                    <span className="font-mono-num text-amber-300">
                      {lang === 'ar' ? '0% ضريبة مؤهلة' : '0% Qualifying Tax'}
                    </span>
                  </div>
                  <MetricProgressTrack
                    ratio={0.92}
                    colorClass="bg-amber-400"
                    trackClass="bg-white/15"
                    heightClass="h-1.5"
                    delay={0.35}
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Dual-Track Investor Selector + Live Official AI Verification */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-emerald-700">
                {lang === 'ar'
                  ? 'مساران متكاملان — بدون أرقام محفوظة أو افتراضات وهمية'
                  : 'Two Dedicated Tracks — Zero Saved Assumptions'}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'اختر المسار المناسب لحجم استثمارك الآن'
                  : 'Choose the Track That Matches Your Capital Size'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 max-w-md">
              {lang === 'ar'
                ? 'سواء بدأت بمبلغ 10,000 جنيه مصري أو تخطط لإنشاء مصنع أو شركة بالملايين، تحصل على تحليل محسوب بدقة ومصادر رسمية حية.'
                : 'Whether starting with 10,000 EGP or structuring a multi-million-dollar factory, calculations rely strictly on official rules and your exact inputs.'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div
              className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between space-y-4 transition-colors ${
                investorTier === 'micro_retail'
                  ? 'bg-emerald-50/55 border-emerald-300'
                  : 'bg-slate-50/70 border-slate-200 hover:border-emerald-300'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-amber-300 flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                    {lang === 'ar' ? 'يبدأ من 10,000 ج.م+' : 'From 10,000 EGP+'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0B192C]">
                  {lang === 'ar'
                    ? 'مسار المستثمر المبتدئ ورأس المال الصغير'
                    : 'Beginner & Small-Capital Track'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {lang === 'ar'
                    ? 'لديك 10,000 ج.م أو أكثر وتتساءل أين تستثمر؟ قارن بين شهادات البنك المركزي، صناديق الاستثمار، الذهب، وتمويل جهاز تنمية المشروعات، مع تنبيه فوري بحدود أذون الخزانة (25,000 ج.م) والضرائب القانونية.'
                    : 'Have 10,000 EGP or more? Match your budget against official thresholds across CBE CDs, FRA funds, bullion/gold funds, MSMEDA Law 152/2020, and UAE retail bonds—with live tax & inflation impact.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <MotionButton
                  type="button"
                  onClick={() => {
                    setInvestorTier('micro_retail');
                    openAdvisorTab('analysis');
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'ابدأ مسار المبتدئين (10,000 ج.م+)' : 'Start Beginner Track'}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => {
                    setInvestorTier('micro_retail');
                    onNavigate('calculator');
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B192C] text-xs font-semibold cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{lang === 'ar' ? 'حاسبة العائد والتضخم' : 'Yield & Inflation Calc'}</span>
                </MotionButton>
              </div>
            </div>

            <div
              className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between space-y-4 transition-colors ${
                investorTier === 'enterprise_zone'
                  ? 'bg-amber-50/55 border-amber-300'
                  : 'bg-slate-50/70 border-slate-200 hover:border-amber-300'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-amber-300 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold text-[#0B192C] bg-amber-100 px-2.5 py-1 rounded-lg">
                    {lang === 'ar' ? 'شركات ومصانع بالملايين' : 'Enterprise & Industrial'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0B192C]">
                  {lang === 'ar'
                    ? 'مسار الشركات والمصانع (SCZone مقابل JAFZA)'
                    : 'Corporate & Industrial Zone Track'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {lang === 'ar'
                    ? 'تخطط لتأسيس مصنع أو مركز لوجستي أو شركة تجارية كبرى؟ قيّم ملاءمة قناة السويس وجبل علي بناءً على نصوص قانون 72/2017 وضريبة 0% QFZP مع حاسبة NPV/IRR من أرقامك الفعلية وتقرير قرار مكون من 11 قسمًا.'
                    : 'Planning a factory, warehouse, or regional hub? Evaluate SCZone vs JAFZA using Egypt Law 72/2017 and UAE 0% QFZP tax rules, build NPV/IRR models from your own figures, and export an 11-section decision report.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <MotionButton
                  type="button"
                  onClick={() => {
                    setInvestorTier('enterprise_zone');
                    openAdvisorTab('analysis');
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-amber-300 text-xs font-bold cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'ابدأ تحليل الشركات والمصانع' : 'Start Enterprise Analysis'}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => {
                    setInvestorTier('enterprise_zone');
                    onNavigate('compare');
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B192C] text-xs font-semibold cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5 text-amber-600" />
                  <span>{lang === 'ar' ? 'قارن SCZone وJAFZA' : 'Compare SCZone & JAFZA'}</span>
                </MotionButton>
              </div>
            </div>
          </div>

          <SmartAICopilotCard
            lang={lang}
            compact
            moduleContext="landing_overview"
            titleAr="تحقق حي بالذكاء الاصطناعي من أحدث القواعد والعوائد الرسمية"
            titleEn="Live AI Verification Against Official Sources"
            subtitleAr="استعلم مباشرة عن أحدث شهادات الادخار أو ضرائب المناطق الاقتصادية بدون أي أرقام افتراضية."
            subtitleEn="Query latest official bank yields, T-bill minimums, or free-zone tax statutes with zero fabricated numbers."
            userInputsSummary={
              lang === 'ar'
                ? `المستخدم يتصفح الصفحة الرئيسية — المسار المختار حاليًا: ${investorTier === 'micro_retail' ? 'مستثمر مبتدئ/صغير' : 'شركات ومصانع بالملايين'}.`
                : `User on Landing Page — currently selected track: ${investorTier}.`
            }
            officialLookupTopics={[
              {
                labelAr: 'أحدث شهادات البنك المركزي والبنوك الحكومية',
                labelEn: 'Latest CBE / Egyptian Bank CD Rates',
                topic: 'أحدث أسعار فائدة شهادات الادخار في البنوك المصرية البنك الأهلي ومصر والبنك المركزي المصري 2025 2026',
              },
              {
                labelAr: 'أذون الخزانة (الحد الأدنى 25 ألف وضريبة 20%)',
                labelEn: 'Egypt T-Bills Min & 20% Tax',
                topic: 'الحد الأدنى لشراء أذون الخزانة المصرية 25 ألف جنيه وضريبة الأرباح 20% البنك المركزي المصري',
              },
              {
                labelAr: 'حافز قانون الاستثمار 72/2017 في SCZone',
                labelEn: 'SCZone Law 72/2017 Sector A Incentive',
                topic: 'حافز الاستثمار قطاع أ 50% قانون الاستثمار رقم 72 لسنة 2017 المنطقة الاقتصادية لقناة السويس SCZone',
              },
              {
                labelAr: 'ضريبة 0% للشركات المؤهلة في جافزا JAFZA',
                labelEn: 'JAFZA 0% Qualifying Tax Rules',
                topic: 'UAE Corporate Tax 0% Qualifying Free Zone Person QFZP JAFZA Federal Tax Authority',
              },
            ]}
            quickPrompts={[
              {
                ar: 'معايا 10,000 جنيه مصري، إيه القنوات الرسمية المتاحة ليا دلوقتي؟',
                en: 'I have 10,000 EGP — which regulated channels accept my budget right now?',
                verifyWithSearch: true,
              },
              {
                ar: 'عايز أفتح مصنع تصدير بملايين الدولارات، أبدأ مقارنة SCZone وجافزا إزاي؟',
                en: 'I want to open a multi-million-dollar export factory — how do I compare SCZone vs JAFZA?',
                verifyWithSearch: false,
              },
            ]}
          />
        </div>
      </section>

      {/* Beginner-Friendly 3-Step Guide */}
      <section className="bg-amber-50/70 border-b border-amber-200/80">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-amber-800">
                {lang === 'ar' ? 'للمستثمرين الجدد وأصحاب المشاريع الصغيرة' : 'New to Investing? Start in 3 Easy Steps'}
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'إزاي المنصة هتساعدك تختار في أقل من دقيقتين؟'
                  : 'How ZERRONM Invest Helps You Choose in 2 Minutes'}
              </h2>
            </div>
            <MotionButton
              type="button"
              onClick={() => openAdvisorTab('analysis')}
              className="self-start sm:self-auto min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-amber-300 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'ar' ? 'ابدأ دليل المبتدئين الآن' : 'Start Guided Wizard'}</span>
              <ArrowIcon className="w-4 h-4" />
            </MotionButton>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              {
                num: '1',
                title: { ar: 'احكِ لنا عن مشروعك ببساطة', en: '1. Tell Us About Your Project' },
                desc: {
                  ar: 'اختر نوع المشروع (مصنع، تجارة، مخزن، خدمات) وميزانيتك التقريبية بدون أي مصطلحات معقدة.',
                  en: 'Pick your business type, rough budget, and target customers—no financial jargon needed.',
                },
                action: { ar: 'افتح الدليل السهل', en: 'Open Guide' },
                onClick: () => openAdvisorTab('analysis'),
              },
              {
                num: '2',
                title: { ar: 'شوف أيهما أنسب: مصر أم دبي؟', en: '2. See Which Zone Fits Best' },
                desc: {
                  ar: 'نعرض لك مقارنة واضحة في الضرائب والتكاليف وسرعة الشحن، مع سبب اختيارنا بلغة مفهومة.',
                  en: 'Get a plain-language comparison of taxes, costs, and shipping with clear reasons why.',
                },
                action: { ar: 'قارن المنطقتين', en: 'Compare Zones' },
                onClick: () => onNavigate('compare'),
              },
              {
                num: '3',
                title: { ar: 'احسب أرباحك أو اسأل المساعد', en: '3. Estimate Profit or Ask AI' },
                desc: {
                  ar: 'احسب هترجع رأس مالك بعد كام سنة، أو دردش مع المساعد الذكي لو في أي مصطلح مش فاهمه.',
                  en: 'Check how quickly you recover your budget, or chat with our AI assistant about any question.',
                },
                action: { ar: 'اسأل المساعد الذكي', en: 'Ask AI Assistant' },
                onClick: () => onNavigate('assistant'),
              },
            ].map((step) => (
              <div
                key={step.num}
                className="bg-white border border-amber-200/80 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0B192C] text-amber-300 text-xs font-mono-num font-bold">
                    {step.num}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-[#0B192C]">
                    {t(step.title, lang)}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t(step.desc, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={step.onClick}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-[#0B192C] cursor-pointer"
                >
                  <span>{t(step.action, lang)}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Full-Width Verified Benchmark Strip */}
      <section className="bg-white border-b border-slate-200">
        <StaggerSection className="max-w-[1360px] mx-auto px-4 sm:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <StaggerCard className="space-y-1.5 p-2 rounded-xl">
            <MetricProgressTrack ratio={0.85} colorClass="bg-[#0B192C]" delay={0.1} />
            <p className="text-xs text-slate-500 pt-1">
              {lang === 'ar' ? 'نطاق قناة السويس (SCZone)' : 'SCZone Geographic Scale'}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-[#0B192C] font-mono-num">
              <AnimatedNumber value={455} format={(v) => Math.round(v).toString()} />{' '}
              {lang === 'ar' ? 'كم²' : 'km²'}
            </p>
            <p className="text-xs text-slate-600">
              {lang === 'ar' ? '4 مناطق صناعية · 6 موانئ بحرية' : '4 industrial zones · 6 seaports'}
            </p>
          </StaggerCard>
          <StaggerCard className="space-y-1.5 p-2 rounded-xl">
            <MetricProgressTrack ratio={0.76} colorClass="bg-emerald-600" delay={0.18} />
            <p className="text-xs text-slate-500 pt-1">
              {lang === 'ar' ? 'عقود SCZone المؤكدة' : 'SCZone Confirmed Contracts'}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-[#0B192C] font-mono-num">
              $<AnimatedNumber value={12.96} format={(v) => v.toFixed(2)} />B
            </p>
            <p className="text-xs text-slate-600">
              {lang === 'ar' ? 'منذ 2022/2023 حتى ديسمبر 2025' : 'FY22/23 through Dec 2025'}
            </p>
          </StaggerCard>
          <StaggerCard className="space-y-1.5 p-2 rounded-xl">
            <MetricProgressTrack ratio={0.94} colorClass="bg-emerald-600" delay={0.26} />
            <p className="text-xs text-slate-500 pt-1">
              {lang === 'ar' ? 'الشركات العاملة في جبل علي' : 'JAFZA Active Companies'}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-emerald-700 font-mono-num">
              <AnimatedNumber
                value={11000}
                format={(v) => `${Math.round(v).toLocaleString('en-US')}+`}
              />
            </p>
            <p className="text-xs text-slate-600">
              {lang === 'ar' ? 'من 150+ دولة · 130+ ألف وظيفة' : 'From 150+ countries · 130k+ jobs'}
            </p>
          </StaggerCard>
          <StaggerCard className="space-y-1.5 p-2 rounded-xl">
            <MetricProgressTrack ratio={0.68} colorClass="bg-amber-500" delay={0.34} />
            <p className="text-xs text-slate-500 pt-1">
              {lang === 'ar' ? 'حصة جافزا من FDI دبي' : 'JAFZA Share of Dubai FDI'}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-[#0B192C] font-mono-num">
              <AnimatedNumber value={23.9} format={(v) => `${v.toFixed(1)}%`} />
            </p>
            <p className="text-xs text-slate-600">
              {lang === 'ar' ? 'أكبر منطقة جمركية مغلقة بالمنطقة' : 'MENA largest closed customs zone'}
            </p>
          </StaggerCard>
        </StaggerSection>
      </section>

      {/* Dual Investment Corridors Showcase */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-14 space-y-7">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-700">
              {lang === 'ar' ? 'المنطقتان محل الدراسة والمقارنة' : 'Primary Zones Under Study'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              {lang === 'ar'
                ? 'المنطقة الاقتصادية لقناة السويس وجبل علي'
                : 'SCZone Egypt & JAFZA UAE'}
            </h2>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('compare')}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Scale className="w-4 h-4 text-amber-300" />
            <span>{t(UI_TEXT.common.compareZones, lang)}</span>
          </MotionButton>
        </RevealBlock>

        <RevealSection className="grid lg:grid-cols-2 gap-6">
          {/* SCZone Card */}
          <StaggerCard className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="relative aspect-4/3 sm:aspect-16/10 bg-[#0B192C] overflow-hidden">
                {!sczImgFailed ? (
                  <img
                    src={SCZONE_IMG}
                    alt={lang === 'ar' ? 'المنطقة الاقتصادية لقناة السويس' : 'Suez Canal Economic Zone'}
                    referrerPolicy="no-referrer"
                    onError={() => setSczImgFailed(true)}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0B192C] to-slate-800 flex items-center justify-center">
                    <Globe2 className="w-12 h-12 text-amber-300/50" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/90 via-[#07111F]/25 to-transparent" />
                <div className="absolute bottom-4 inset-x-5 text-white">
                  <p className="text-xs text-amber-300 font-medium">
                    {lang === 'ar' ? 'جمهورية مصر العربية · تأسست 2015' : 'Arab Republic of Egypt · Est. 2015'}
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold mt-0.5">
                    {lang === 'ar'
                      ? 'المنطقة الاقتصادية لقناة السويس (SCZone)'
                      : 'Suez Canal Economic Zone (SCZone)'}
                  </h3>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'ar'
                    ? 'مركز صناعي ولوجستي يمتد على 455 كم² بمحاذاة قناة السويس، يضم 6 موانئ و4 مناطق صناعية مع نفاذ تفضيلي لأسواق تفوق ملياري مستهلك وخصم ضريبي يصل إلى 50% من التكلفة الاستثمارية.'
                    : 'A 455 sq km industrial and logistics powerhouse spanning 6 seaports and 4 industrial zones along the Suez Canal, offering FTA market access to 2B+ consumers and up to 50% capex tax deductions.'}
                </p>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500">{lang === 'ar' ? 'الشركات' : 'Firms'}</p>
                    <p className="font-bold text-[#0B192C] font-mono-num mt-0.5">457</p>
                  </div>
                  <div>
                    <p className="text-slate-500">{lang === 'ar' ? 'الجمارك' : 'Customs'}</p>
                    <p className="font-bold text-emerald-700 font-mono-num mt-0.5">0%</p>
                  </div>
                  <div>
                    <p className="text-slate-500">{lang === 'ar' ? 'القطاعات' : 'Sectors'}</p>
                    <p className="font-bold text-[#0B192C] font-mono-num mt-0.5">21</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-5 sm:pb-6 flex items-center justify-between border-t border-slate-100 pt-4">
              <MotionButton
                type="button"
                onClick={() => onNavigate('zones')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B192C] hover:text-emerald-700 cursor-pointer"
              >
                <span>{lang === 'ar' ? 'ملف المنطقة الكامل' : 'Full Zone Profile'}</span>
                <ArrowIcon className="w-4 h-4" />
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('incentives')}
                className="text-xs font-medium text-slate-600 hover:text-[#0B192C] cursor-pointer"
              >
                {lang === 'ar' ? 'حوافز SCZone' : 'SCZone Incentives'}
              </MotionButton>
            </div>
          </StaggerCard>

          {/* JAFZA Card */}
          <StaggerCard className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="relative aspect-4/3 sm:aspect-16/10 bg-[#0B192C] overflow-hidden">
                {!jafImgFailed ? (
                  <img
                    src={JAFZA_IMG}
                    alt={lang === 'ar' ? 'المنطقة الحرة بجبل علي' : 'Jebel Ali Free Zone Dubai'}
                    referrerPolicy="no-referrer"
                    onError={() => setJafImgFailed(true)}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0B192C] to-slate-800 flex items-center justify-center">
                    <Globe2 className="w-12 h-12 text-amber-300/50" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/90 via-[#07111F]/25 to-transparent" />
                <div className="absolute bottom-4 inset-x-5 text-white">
                  <p className="text-xs text-amber-300 font-medium">
                    {lang === 'ar' ? 'الإمارات العربية المتحدة (دبي) · تأسست 1985' : 'UAE (Dubai) · Est. 1985'}
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold mt-0.5">
                    {lang === 'ar'
                      ? 'المنطقة الحرة بجبل علي (JAFZA)'
                      : 'Jebel Ali Free Zone (JAFZA)'}
                  </h3>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'ar'
                    ? 'أكبر منطقة جمركية مغلقة في الشرق الأوسط ضمن منظومة موانئ دبي العالمية (DP World)، تضم أكثر من 11,000 شركة من 150+ دولة، مع ملكية أجنبية 100% وضريبة شركات 0% على الدخل المؤهل.'
                    : 'The largest closed customs zone in the Middle East under DP World, hosting 11,000+ companies from 150+ countries with 100% foreign ownership, Onsite Customs, and 0% tax on Qualifying Income.'}
                </p>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500">{lang === 'ar' ? 'الشركات' : 'Firms'}</p>
                    <p className="font-bold text-[#0B192C] font-mono-num mt-0.5">11,000+</p>
                  </div>
                  <div>
                    <p className="text-slate-500">{lang === 'ar' ? 'ضريبة مؤهلة' : 'Qualifying Tax'}</p>
                    <p className="font-bold text-emerald-700 font-mono-num mt-0.5">0%</p>
                  </div>
                  <div>
                    <p className="text-slate-500">{lang === 'ar' ? 'ملكية أجنبية' : 'Ownership'}</p>
                    <p className="font-bold text-[#0B192C] font-mono-num mt-0.5">100%</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-5 sm:pb-6 flex items-center justify-between border-t border-slate-100 pt-4">
              <MotionButton
                type="button"
                onClick={() => onNavigate('zones')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B192C] hover:text-emerald-700 cursor-pointer"
              >
                <span>{lang === 'ar' ? 'ملف المنطقة الكامل' : 'Full Zone Profile'}</span>
                <ArrowIcon className="w-4 h-4" />
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('incentives')}
                className="text-xs font-medium text-slate-600 hover:text-[#0B192C] cursor-pointer"
              >
                {lang === 'ar' ? 'حوافز JAFZA' : 'JAFZA Incentives'}
              </MotionButton>
            </div>
          </StaggerCard>
        </RevealSection>

        {/* Interactive Global Maritime & Investment Corridor Map */}
        <RevealBlock className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-8 border border-slate-800 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-300">
                {lang === 'ar' ? 'الخريطة التفاعلية لممرات التجارة والاستثمار العالمية' : 'Interactive Global Trade & Investment Corridor Map'}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-white">
                {lang === 'ar'
                  ? 'استكشف الترابط الملاحي بين SCZone وجافزا والأسواق العالمية'
                  : 'Explore Maritime Connectivity Between SCZone, JAFZA & Global Markets'}
              </h3>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {(
                [
                  { id: 'sczone' as const, label: { ar: 'قناة السويس (SCZone)', en: 'SCZone Hub' } },
                  { id: 'jafza' as const, label: { ar: 'جبل علي (JAFZA)', en: 'JAFZA Hub' } },
                  { id: 'eu_africa' as const, label: { ar: 'أوروبا وأفريقيا', en: 'EU & Africa FTAs' } },
                  { id: 'gcc_asia' as const, label: { ar: 'الخليج وآسيا', en: 'GCC & East Asia' } },
                ]
              ).map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setSelectedMapNode(hub.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                    selectedMapNode === hub.id
                      ? 'bg-amber-500 text-[#0B192C]'
                      : 'bg-[#11233D] text-slate-200 border border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {t(hub.label, lang)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 bg-[#07111F] border border-slate-800 rounded-xl p-4" dir="ltr">
              <svg viewBox="0 0 680 310" className="w-full h-auto" role="img" aria-label="Global Investment Corridor Map">
                <defs>
                  <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="50%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
                {/* Grid lines */}
                {[60, 120, 180, 240].map((y) => (
                  <line key={y} x1="20" y1={y} x2="660" y2={y} stroke="#1E293B" strokeDasharray="4 4" strokeWidth="1" />
                ))}
                {[120, 240, 360, 480, 600].map((x) => (
                  <line key={x} x1={x} y1="20" x2={x} y2="290" stroke="#1E293B" strokeDasharray="4 4" strokeWidth="1" />
                ))}

                {/* Stylized Continental Silhouettes */}
                <path d="M90,45 L210,40 L250,85 L195,112 L105,102 Z" fill="#13294B" stroke="#334155" strokeWidth="1.2" />
                <text x="155" y="75" fill="#94A3B8" fontSize="11" fontWeight="600" textAnchor="middle">EUROPE &amp; MED</text>

                <path d="M135,130 L265,125 L290,205 L230,275 L155,250 L125,180 Z" fill="#13294B" stroke="#334155" strokeWidth="1.2" />
                <text x="205" y="205" fill="#94A3B8" fontSize="11" fontWeight="600" textAnchor="middle">AFRICA (COMESA / AfCFTA)</text>

                <path d="M310,115 L445,105 L465,185 L370,198 L315,165 Z" fill="#17325B" stroke="#334155" strokeWidth="1.2" />
                <text x="390" y="152" fill="#94A3B8" fontSize="10.5" fontWeight="600" textAnchor="middle">MENA &amp; GCC</text>

                <path d="M485,55 L635,62 L645,175 L540,210 L480,150 Z" fill="#13294B" stroke="#334155" strokeWidth="1.2" />
                <text x="565" y="130" fill="#94A3B8" fontSize="11" fontWeight="600" textAnchor="middle">ASIA-PACIFIC</text>

                {/* Maritime Trade Corridors */}
                <path d="M180,88 Q245,98 282,126" fill="none" stroke="url(#routeGrad)" strokeWidth="2.4" strokeDasharray="5 3" />
                <path d="M282,126 Q350,155 426,158" fill="none" stroke="#FBBF24" strokeWidth="2.8" />
                <path d="M426,158 Q505,152 560,132" fill="none" stroke="url(#routeGrad)" strokeWidth="2.4" strokeDasharray="5 3" />
                <path d="M282,126 Q260,175 230,218" fill="none" stroke="#10B981" strokeWidth="2" strokeDasharray="4 4" />

                {/* Interactive Clickable Nodes */}
                <g onClick={() => setSelectedMapNode('eu_africa')} className="cursor-pointer">
                  <circle cx="180" cy="88" r={selectedMapNode === 'eu_africa' ? 11 : 7} fill="#38BDF8" opacity="0.28" />
                  <circle cx="180" cy="88" r="5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />
                </g>

                <g onClick={() => setSelectedMapNode('sczone')} className="cursor-pointer">
                  <circle cx="282" cy="126" r={selectedMapNode === 'sczone' ? 16 : 11} fill="#10B981" opacity="0.32" />
                  <circle cx="282" cy="126" r="7" fill="#10B981" stroke="#FBBF24" strokeWidth="2" />
                  <text x="282" y="108" fill="#FFFFFF" fontSize="11" fontWeight="700" textAnchor="middle">SCZone · Egypt</text>
                </g>

                <g onClick={() => setSelectedMapNode('jafza')} className="cursor-pointer">
                  <circle cx="426" cy="158" r={selectedMapNode === 'jafza' ? 16 : 11} fill="#FBBF24" opacity="0.32" />
                  <circle cx="426" cy="158" r="7" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="2" />
                  <text x="426" y="182" fill="#FDE68A" fontSize="11" fontWeight="700" textAnchor="middle">JAFZA · Dubai</text>
                </g>

                <g onClick={() => setSelectedMapNode('gcc_asia')} className="cursor-pointer">
                  <circle cx="560" cy="132" r={selectedMapNode === 'gcc_asia' ? 11 : 7} fill="#34D399" opacity="0.28" />
                  <circle cx="560" cy="132" r="5" fill="#34D399" stroke="#FFFFFF" strokeWidth="1.5" />
                </g>
              </svg>
            </div>

            <div className="lg:col-span-5 bg-[#11233D] border border-slate-700/80 rounded-xl p-5 space-y-4">
              {selectedMapNode === 'sczone' && (
                <>
                  <p className="text-xs font-bold text-emerald-300">SCZone · {lang === 'ar' ? 'بوابة قناة السويس' : 'Suez Canal Gateway'}</p>
                  <h4 className="text-lg font-bold text-white">
                    {lang === 'ar' ? '455 كم² · 6 موانئ بحرية · 4 مناطق صناعية' : '455 sq km · 6 Seaports · 4 Industrial Zones'}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {lang === 'ar'
                      ? 'تربط البحر الأحمر بالمتوسط على الممر الملاحي العالمي (نحو 12% من التجارة العالمية)، وتمنح نفاذًا تفضيليًا لاتفاقيات أوروبا (EU) والكوميسا وأفريقيا والوطن العربي مع خصم رأسمالي يصل إلى 50%.'
                      : 'Bridges the Red Sea and Mediterranean along the global Suez shipping lane (~12% of world trade), unlocking EU, COMESA, AfCFTA, and GAFTA duty-free access with up to 50% CAPEX tax deductions.'}
                  </p>
                </>
              )}
              {selectedMapNode === 'jafza' && (
                <>
                  <p className="text-xs font-bold text-amber-300">JAFZA · {lang === 'ar' ? 'محور دبي العالمي' : 'Dubai Global Trade Hub'}</p>
                  <h4 className="text-lg font-bold text-white">
                    {lang === 'ar' ? '11,000+ شركة · جمارك ميدانية · 0% ضريبة مؤهلة' : '11,000+ Firms · Onsite Customs · 0% Qualifying Tax'}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {lang === 'ar'
                      ? 'أكبر منطقة جمركية مغلقة في الشرق الأوسط بتكامل فوري بين ميناء جبل علي (200+ مرسى ملاحي) ومطار آل مكتوم الدولي (Sea-Air Corridor) وملكية أجنبية 100%.'
                      : 'MENA’s largest closed customs zone linking Jebel Ali Port (200+ sea lines) directly to Al Maktoum Cargo Airport via an integrated Sea-Air Multimodal Corridor with 100% foreign ownership.'}
                  </p>
                </>
              )}
              {selectedMapNode === 'eu_africa' && (
                <>
                  <p className="text-xs font-bold text-sky-300">{lang === 'ar' ? 'ممر أوروبا والبحر المتوسط وأفريقيا' : 'Europe, Mediterranean & Africa Corridor'}</p>
                  <h4 className="text-lg font-bold text-white">
                    {lang === 'ar' ? 'أفضلية النفاذ الصناعي عبر SCZone' : 'Industrial Export Advantage via SCZone'}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {lang === 'ar'
                      ? 'تستفيد المصانع القائمة في SCZone من اتفاقية الشراكة المصرية الأوروبية والكوميسا وأغادير والاتفاقيات العربية لتصدير المنتجات المصنّعة بأقل رسوم جمركية.'
                      : 'Manufacturers established in SCZone leverage Egypt–EU Association, COMESA, AfCFTA, and Agadir agreements for preferential industrial exports into Europe and Africa.'}
                  </p>
                </>
              )}
              {selectedMapNode === 'gcc_asia' && (
                <>
                  <p className="text-xs font-bold text-emerald-300">{lang === 'ar' ? 'ممر الخليج وآسيا والمحيط الهندي' : 'GCC, South Asia & Asia-Pacific Corridor'}</p>
                  <h4 className="text-lg font-bold text-white">
                    {lang === 'ar' ? 'سرعة إعادة التصدير واللوجستيات عبر JAFZA' : 'Re-Export & Logistics Velocity via JAFZA'}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {lang === 'ar'
                      ? 'تُعد جافزا بوابة رئيسية للتوزيع وإعادة التصدير نحو دول مجلس التعاون الخليجي وشبه القارة الهندية وآسيا عبر شبكة خطوط ملاحية وجوية فائقة السرعة.'
                      : 'JAFZA serves as a premier logistics and re-export hub into the GCC, Indian Subcontinent, and Asia-Pacific with rapid multimodal turnaround.'}
                  </p>
                </>
              )}

              <div className="pt-2 flex flex-wrap gap-2">
                <MotionButton
                  type="button"
                  onClick={() => onNavigate('zones')}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  {t(UI_TEXT.common.exploreZones, lang)}
                </MotionButton>
                <MotionButton
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                >
                  {t(UI_TEXT.common.compareZones, lang)}
                </MotionButton>
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* Section 5: The 8 Problems Solved by ZERRONM Invest (PDF Page 5) */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-14 space-y-7">
          <RevealBlock className="max-w-3xl space-y-2">
            <p className="text-xs font-semibold text-emerald-700">
              {lang === 'ar' ? 'جوهر المشروع والمشكلة البحثية' : 'The Core Problem We Solve'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              {lang === 'ar'
                ? 'كيف يختار المستثمر المنطقة الأنسب لاحتياجاته الفعلية؟'
                : '8 Challenges Investors Face Before Choosing an Investment Zone'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'ar'
                ? 'تجمع منصة ZERRONM Invest المعلومات الموثقة وتنظمها وتحللها وتقدمها في صورة مفهومة مخصصة لكل مستثمر لمعالجة المشكلات الثماني التالية:'
                : 'ZERRONM Invest collects, verifies, organizes, and tailors investment intelligence to overcome these 8 real investor challenges:'}
            </p>
          </RevealBlock>

          <RevealSection className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: '01',
                ar: 'صعوبة الوصول إلى معلومات استثمارية موثوقة ومحدثة.',
                en: 'Difficulty accessing reliable and up-to-date investment intelligence.',
              },
              {
                num: '02',
                ar: 'وجود معلومات موزعة بين جهات ومواقع متعددة.',
                en: 'Fragmented information scattered across disconnected authorities.',
              },
              {
                num: '03',
                ar: 'اختلاف الحوافز الضريبية والجمركية والمالية بين المناطق.',
                en: 'Varying tax, customs, and financial incentive structures across zones.',
              },
              {
                num: '04',
                ar: 'عدم وضوح شروط الاستفادة من الحوافز لكل نشاط استثماري.',
                en: 'Unclear eligibility conditions for incentives per economic activity.',
              },
              {
                num: '05',
                ar: 'صعوبة تحديد مدى ملاءمة المنطقة لطبيعة المشروع.',
                en: 'Hard to evaluate how well a zone matches specific project needs.',
              },
              {
                num: '06',
                ar: 'صعوبة المقارنة بين التكاليف والمزايا القانونية واللوجستية.',
                en: 'Difficulties benchmarking documented costs, statutes, and logistics.',
              },
              {
                num: '07',
                ar: 'احتمالية الاعتماد على معلومات قديمة أو غير دقيقة.',
                en: 'Risk of relying on superseded rules or unverified statements.',
              },
              {
                num: '08',
                ar: 'صعوبة تقييم أكثر من سيناريو استثماري قبل اتخاذ القرار.',
                en: 'Inability to test multiple investment scenarios prior to deciding.',
              },
            ].map((prob) => (
              <StaggerCard
                key={prob.num}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0B192C] text-amber-300 text-xs font-mono-num font-bold">
                  {prob.num}
                </span>
                <p className="text-xs sm:text-sm font-semibold text-[#0B192C] leading-relaxed">
                  {prob[lang]}
                </p>
              </StaggerCard>
            ))}
          </RevealSection>
        </div>
      </section>

      {/* Section 6: The 6 Core Platform Modules with Gold Geometric Line Icons (PDF Pages 6–10, 12–13) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-14 space-y-8">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-700">
              {lang === 'ar' ? 'ما تقدمه المنصة للمستثمر' : '6 Integrated Core Modules'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              {lang === 'ar'
                ? 'الوظائف الست الرئيسية في منصة ZERRONM Invest'
                : 'Core Modules Inside ZERRONM Invest'}
            </h2>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t(UI_TEXT.common.openDashboard, lang)}</span>
            <ArrowIcon className="w-4 h-4 text-amber-300" />
          </MotionButton>
        </RevealBlock>

        <RevealSection className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              num: '01',
              icon: UserCheck,
              title: { ar: 'ملف مشروعك (خطوة بخطوة)', en: 'Investor Profile' },
              desc: {
                ar: 'اكتب فكرة مشروعك وميزانيتك والعمالة والأسواق ببساطة—وحدّد أهم أولوياتك لنرشح لك المكان الأنسب فورًا.',
                en: 'Describe your business type, budget, team size, and target customers in plain steps to get a tailored match.',
              },
              cta: { ar: 'ابدأ ملف مشروعك', en: 'Open Investor Profile' },
              onClick: () => openAdvisorTab('analysis'),
            },
            {
              num: '02',
              icon: Scale,
              title: { ar: 'مقارنة ذكية: مصر أم دبي؟', en: 'Smart Investment Comparison' },
              desc: {
                ar: 'مقارنة واضحة بين قناة السويس (مصر) وجبل علي (دبي) في الضرائب والتكاليف والشحن، تتحدث تلقائيًا حسب مشروعك.',
                en: 'Clear side-by-side comparison of SCZone Egypt vs. JAFZA UAE across taxes, costs, and shipping tailored to your project.',
              },
              cta: { ar: 'افتح المقارنة', en: 'Open Smart Comparison' },
              onClick: () => onNavigate('compare'),
            },
            {
              num: '03',
              icon: FlaskConical,
              title: { ar: 'محاكي القرار «ماذا لو؟»', en: 'Investment Decision Simulator' },
              desc: {
                ar: 'جرّب تغيير الميزانية أو نوع النشاط أو السوق وشوف فورًا: هل يتغير ترشيح المنطقة الأفضل لك؟',
                en: 'Test What-If changes—different budget, business type, or target market—and instantly see if the best zone shifts.',
              },
              cta: { ar: 'جرّب المحاكي', en: 'Launch Simulator' },
              onClick: () => onNavigate('simulator'),
            },
            {
              num: '04',
              icon: BadgePercent,
              title: { ar: 'مكتشف المزايا والإعفاءات', en: 'Smart Incentive Finder' },
              desc: {
                ar: 'اعرف الإعفاءات الضريبية والجمركية والدعم الحكومي اللي مشروعك مؤهل ليها، وشروط كل ميزة بدون تعقيد.',
                en: 'Discover tax breaks, customs exemptions, and grants your project qualifies for—with clear rules in plain language.',
              },
              cta: { ar: 'استكشف الحوافز', en: 'Open Incentive Finder' },
              onClick: () => onNavigate('incentives'),
            },
            {
              num: '05',
              icon: BotMessageSquare,
              title: { ar: 'المساعد الاستثماري الذكي', en: 'AI Investment Assistant' },
              desc: {
                ar: 'اسأل أي سؤال باللغة العامية أو الفصحى عن التأسيس والتكاليف والفرق بين المنطقتين وسيجيبك بمصادر موثقة.',
                en: 'Ask any question in plain language about setup, costs, or zone differences and get clear, source-backed answers.',
              },
              cta: { ar: 'اسأل المساعد الآن', en: 'Open AI Assistant' },
              onClick: () => onNavigate('assistant'),
            },
            {
              num: '06',
              icon: FileText,
              title: { ar: 'تقرير القرار الاستثماري', en: 'Investment Decision Reports' },
              desc: {
                ar: 'احصل على ملخص شامل ومنظم لمشروعك يوضح المميزات والعيوب والتوصية النهائية، جاهز للحفظ أو الطباعة PDF.',
                en: 'Generate a clean, printable & cloud-saved 11-section decision brief summarizing pros, cons, incentives, and verdict.',
              },
              cta: { ar: 'اطلع على التقارير', en: 'Open Decision Reports' },
              onClick: () => onNavigate('reports'),
            },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <StaggerCard
                key={mod.num}
                className="bg-white border border-slate-200 hover:border-amber-300/90 rounded-2xl p-6 flex flex-col justify-between space-y-5 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-xl bg-[#0B192C] border border-amber-400/50 text-amber-300 flex items-center justify-center">
                      <Icon className="w-5 h-5" strokeWidth={1.8} />
                    </div>
                    <span className="text-xs font-mono-num font-bold text-slate-400">
                      {mod.num}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0B192C]">
                    {t(mod.title, lang)}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {t(mod.desc, lang)}
                  </p>
                </div>
                <MotionButton
                  type="button"
                  onClick={mod.onClick}
                  className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-[#0B192C] cursor-pointer"
                >
                  <span>{t(mod.cta, lang)}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </MotionButton>
              </StaggerCard>
            );
          })}
        </RevealSection>

        {/* Expandable Deep Methodology, Innovation & Research Details */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#0B192C]">
              {lang === 'ar'
                ? 'هل تريد معرفة المنهجية العلمية ونقاط الابتكار والأسئلة الشائعة؟'
                : 'Want to inspect our methodology, innovation pillars & FAQ?'}
            </p>
            <p className="text-xs text-slate-500">
              {lang === 'ar'
                ? 'أخفينا التفاصيل الأكاديمية والبحثية لتبسيط الصفحة، ويمكنك فتحها في أي وقت بنقرة واحدة.'
                : 'Academic background and methodological comparisons are tucked away to keep this page simple—expand anytime.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDetailedMethodology((prev) => !prev)}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0B192C] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showDetailedMethodology
              ? lang === 'ar'
                ? 'إخفاء التفاصيل الإضافية'
                : 'Hide Extra Details'
              : lang === 'ar'
                ? 'عرض المنهجية والأسئلة الشائعة'
                : 'Show Methodology & FAQ'}
          </button>
        </div>

        {showDetailedMethodology && (
          <div className="space-y-8">

        {/* Section 7: 5 Innovation Pillars (PDF Pages 10-11) */}
        <RevealBlock className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-8 border border-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-300">
                {lang === 'ar' ? 'ما الجديد في ZERRONM Invest وما يميزها' : 'Innovation Pillars'}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-white">
                {lang === 'ar'
                  ? 'نقاط الابتكار والقيمة المضافة للتجربة المتكاملة'
                  : '5 Core Differentiators of ZERRONM Invest'}
              </h3>
            </div>
            <p className="text-xs text-emerald-300 font-medium max-w-md">
              {lang === 'ar'
                ? 'المنصة لا تكتفي بإخبار المستثمر بما تقدمه المنطقة، بل تساعده على فهم مدى ملاءمة ما تقدمه لاحتياجات مشروعه.'
                : 'ZERRONM Invest goes beyond listing zone features—it explains how well each feature aligns with your project needs.'}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                num: '1',
                arTitle: 'المقارنة حسب احتياجات المستثمر',
                enTitle: 'Priority-Driven Comparison',
                arDesc: 'تخصيص المقارنة وفق طبيعة كل مشروع وأولوياته بدل القوائم الثابتة.',
                enDesc: 'Tailors evaluation dynamically to each project’s real priority weights.',
              },
              {
                num: '2',
                arTitle: 'محاكاة القرار قبل الالتزام',
                enTitle: 'What-If Decision Simulation',
                arDesc: 'تغيير الافتراضات وملاحظة أثرها المباشر على التوصية والدرجات.',
                enDesc: 'Mutate assumptions and inspect causal impacts before committing capital.',
              },
              {
                num: '3',
                arTitle: 'الحوافز المرتبطة بشروطها',
                enTitle: 'Condition-Linked Incentives',
                arDesc: 'بيان من يستفيد من الحافز وتحت أي شروط واستثناءات قانونية.',
                enDesc: 'Maps exactly who qualifies under which statutory rules and exclusions.',
              },
              {
                num: '4',
                arTitle: 'توثيق المعلومات والمراجعة',
                enTitle: 'Audited Source Lineage',
                arDesc: 'ربط كل رقم وميزة بالمصدر الرسمي وتاريخ آخر مراجعة وحالته القانونية.',
                enDesc: 'Every claim carries its official source, review date, and legal status.',
              },
              {
                num: '5',
                arTitle: 'التوصية المفسّرة والشفافة',
                enTitle: 'Explainable Verdict & Gaps',
                arDesc: 'تفسير أسباب الترجيح وإظهار نقص البيانات بدل إعطاء نتيجة مضللة.',
                enDesc: 'Explains why a zone leads and flags missing official data transparently.',
              },
            ].map((inn) => (
              <div
                key={inn.num}
                className="bg-[#11233D] border border-slate-700/80 rounded-xl p-4 space-y-2"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-[#0B192C] text-xs font-mono-num font-bold">
                  {inn.num}
                </span>
                <h4 className="text-sm font-bold text-white leading-snug">
                  {lang === 'ar' ? inn.arTitle : inn.enTitle}
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {lang === 'ar' ? inn.arDesc : inn.enDesc}
                </p>
              </div>
            ))}
          </div>
        </RevealBlock>

        {/* Section 8: Before vs. With ZERRONM Invest (PDF Page 11) */}
        <RevealBlock className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-emerald-700">
                {lang === 'ar' ? 'الفائدة التي تعود على المستثمر' : 'Investor Value Benchmark'}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'قبل استخدام التطبيق مقابل بعد استخدام ZERRONM Invest'
                  : 'Before vs. With ZERRONM Invest'}
              </h3>
            </div>
            <MotionButton
              type="button"
              onClick={() => openAdvisorTab('analysis')}
              className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'ar' ? 'جرّب المنصة الآن' : 'Try ZERRONM Invest Now'}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </MotionButton>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-3">
              <p className="text-sm font-bold text-slate-700">
                {lang === 'ar'
                  ? 'قبل استخدام التطبيق'
                  : 'Before Using ZERRONM Invest'}
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {[
                  { ar: 'البحث في مواقع متعددة', en: 'Researching across multiple disconnected websites' },
                  { ar: 'مقارنة عامة بين المناطق', en: 'Generic static comparisons across zones' },
                  { ar: 'صعوبة معرفة شروط الحوافز', en: 'Difficulty identifying incentive eligibility rules' },
                  { ar: 'صعوبة تقييم البدائل', en: 'Hard to evaluate alternative scenarios before deciding' },
                  { ar: 'معلومات قديمة أو غير موثقة', en: 'Risk of outdated or unverified figures' },
                  { ar: 'قرار مبني على معلومات متفرقة', en: 'Decisions based on scattered fragments' },
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                    <span>{item[lang]}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-emerald-50/55 border border-emerald-200 p-5 space-y-3">
              <p className="text-sm font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'بعد استخدام ZERRONM Invest'
                  : 'After Using ZERRONM Invest'}
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {[
                  { ar: 'الوصول للمعلومات من منصة واحدة', en: 'Unified access to verified intelligence in one platform' },
                  { ar: 'مقارنة مخصصة للمشروع', en: 'Project-tailored comparison weighted by investor priorities' },
                  { ar: 'توضيح شروط الاستفادة', en: 'Clear eligibility conditions, exclusions & legal basis' },
                  { ar: 'محاكاة سيناريوهات مختلفة', en: 'Interactive What-If scenario testing prior to commitment' },
                  { ar: 'مصادر وتواريخ مراجعة', en: 'Official source citations, review dates & gap transparency' },
                  { ar: 'تقرير يساعد في دعم القرار', en: 'Structured 11-section report supporting your decision' },
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                    <span>{item[lang]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-xs text-slate-600 pt-2 border-t border-slate-100 leading-relaxed font-medium">
            {t(UI_TEXT.common.platformDisclaimer, lang)}
          </p>
        </RevealBlock>

        {/* Sections 4, 10, 13: Thesis Connection, Interdisciplinary Integration & Expected Q&A (PDF Pages 4, 14, 16-17) */}
        <RevealSection className="grid lg:grid-cols-12 gap-6">
          <StaggerCard className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="w-9 h-9 rounded-xl bg-[#0B192C] text-amber-300 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-emerald-700">
                  {lang === 'ar' ? 'مشروع تخرج مشترك وتكامل تخصصي' : 'Applied Research & Dept Integration'}
                </p>
                <h3 className="text-base font-bold text-[#0B192C]">
                  {lang === 'ar' ? 'علوم مصرفية واستثمار × نظم المعلومات' : 'Banking & Investment × Information Systems'}
                </h3>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 leading-relaxed space-y-1">
              <p className="font-bold text-[#0B192C]">
                {lang === 'ar' ? 'موضوع البحث العلمي المرتبط بالإصدار الأول:' : 'Linked Research Scope (v1.0):'}
              </p>
              <p>
                {lang === 'ar'
                  ? '«دور حوافز الاستثمار في تعزيز الاستثمار الأجنبي المباشر: دراسة مقارنة بين المنطقة الاقتصادية لقناة السويس في مصر والمنطقة الحرة بجبل علي في دولة الإمارات العربية المتحدة (2014–2026)»'
                  : '"The Role of Investment Incentives in Promoting FDI: A Comparative Study between SCZone (Egypt) and JAFZA (UAE) (2014–2026)"'}
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <p className="font-bold text-[#0B192C] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{lang === 'ar' ? 'قسم علوم مصرفية واستثمار:' : 'Banking & Investment Dept:'}</span>
                </p>
                <p className="text-slate-600 leading-relaxed">
                  {lang === 'ar'
                    ? 'تحديد المعايير الاقتصادية، دراسة الحوافز والتشريعات، جمع البيانات الرسمية، وتحديد معايير تقييم المناطق والتحقق من دقتها.'
                    : 'Economic & investment criteria, incentives & laws analysis, official data auditing, and investor evaluation metrics.'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-[#0B192C] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-amber-600" />
                  <span>{lang === 'ar' ? 'قسم نظم المعلومات:' : 'Information Systems Dept:'}</span>
                </p>
                <p className="text-slate-600 leading-relaxed">
                  {lang === 'ar'
                    ? 'تصميم وبرمجة المنصة، بناء قاعدة البيانات، تطوير محرك المقارنة ومحاكي القرار والمساعد الذكي، وتأمين البيانات وإصدار التقارير التفاعلية.'
                    : 'Platform architecture, database modeling, weighted comparison engine, What-If simulator, source-grounded AI, security & custom reporting.'}
                </p>
              </div>
            </div>
          </StaggerCard>

          <StaggerCard className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-emerald-700">
                  {lang === 'ar' ? 'منهجية المنصة وضوابطها' : 'Governance & Methodology FAQ'}
                </p>
                <h3 className="text-base font-bold text-[#0B192C]">
                  {lang === 'ar' ? 'إجابات سريعة حول آلية عمل ZERRONM Invest' : 'How ZERRONM Invest Evaluates Decisions'}
                </h3>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {[
                {
                  q: { ar: 'ما الفرق بينها وبين المواقع الرسمية للمناطق؟', en: 'How is it different from official zone websites?' },
                  a: {
                    ar: 'المواقع الرسمية تعرض معلومات كل منطقة منفردة، أما ZERRONM Invest فتجمع المعلومات الموثقة وتحوّلها لمقارنة مخصصة وتحليل وتوصية مفسّرة.',
                    en: 'Official portals present single-zone info; ZERRONM Invest unifies verified facts into personalized weighted comparison & scenario analysis.',
                  },
                },
                {
                  q: { ar: 'هل تختار المنصة مصر أم الإمارات بشكل مطلق؟', en: 'Does the platform pick Egypt or UAE unconditionally?' },
                  a: {
                    ar: 'لا؛ التوصية ترتبط بطبيعة المشروع وأولويات المستثمر وتختلف من مشروع لآخر، وقد تظهر كنتيجة غير حاسمة عند تقارب الدرجات أو نقص البيانات.',
                    en: 'No—recommendations depend on project profile & priorities and flag inconclusive trade-offs when data is incomplete or scores are close.',
                  },
                },
                {
                  q: { ar: 'هل الذكاء الاصطناعي هو الذي يتخذ القرار؟', en: 'Does AI make the investment decision?' },
                  a: {
                    ar: 'الذكاء الاصطناعي يفسر الأسئلة والبيانات من القاعدة الموثقة، بينما تعتمد التوصية على معايير مقارنة واضحة ومصادر موثقة لا على إجابات غير موثقة.',
                    en: 'AI interprets investor queries against the verified database, while scoring relies on transparent rules and official citations.',
                  },
                },
                {
                  q: { ar: 'هل المنصة قابلة للتوسع لمناطق أخرى مستقبلاً؟', en: 'Can more investment zones be added later?' },
                  a: {
                    ar: 'نعم، الإصدار الأول يركز على SCZone وJAFZA ارتباطًا بموضوع البحث، وبنية البيانات مصممة لإضافة مناطق أخرى بعد توثيق بياناتها.',
                    en: 'Yes—v1.0 focuses on SCZone & JAFZA with an extensible schema ready for additional free and economic zones once verified data is supplied.',
                  },
                },
              ].map((faq, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5"
                >
                  <p className="font-bold text-[#0B192C]">{t(faq.q, lang)}</p>
                  <p className="text-slate-600 leading-relaxed">{t(faq.a, lang)}</p>
                </div>
              ))}
            </div>
          </StaggerCard>
        </RevealSection>
          </div>
        )}

        <div className="no-print">
          <PWAInstallButton lang={lang} variant="card" />
        </div>
      </section>

      {/* Quiet Institutional Footer */}
      <footer className="bg-white border-t border-slate-200 px-4 sm:px-8 py-8">
        <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-slate-500">
          <div className="space-y-1.5">
            <ZERRONMInvestLogo />
            <p className="pt-1 max-w-xl">
              {t(UI_TEXT.common.platformDisclaimer, lang)}
            </p>
            <p className="text-[11px] text-slate-400 max-w-xl">
              {lang === 'ar'
                ? 'منصة ذكية لدعم القرار الاستثماري — مشروع مشترك بين قسم علوم مصرفية واستثمار وقسم نظم المعلومات (SCZone · JAFZA).'
                : 'ZERRONM Invest — Smart Investment Decision Support Platform (Banking & Investment × Information Systems · SCZone · JAFZA).'}
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-4 text-slate-600 font-medium">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="text-[#0B192C] hover:text-emerald-700 font-semibold cursor-pointer"
            >
              {t(UI_TEXT.nav.dashboard, lang)}
            </button>
            <button
              type="button"
              onClick={() => openAdvisorTab('analysis')}
              className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer"
            >
              {t(UI_TEXT.nav.advisor, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="hover:text-[#0B192C] cursor-pointer"
            >
              {t(UI_TEXT.nav.compare, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('incentives')}
              className="hover:text-[#0B192C] cursor-pointer"
            >
              {t(UI_TEXT.nav.incentives, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="hover:text-[#0B192C] cursor-pointer"
            >
              {t(UI_TEXT.nav.calculator, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="hover:text-[#0B192C] cursor-pointer"
            >
              {t(UI_TEXT.nav.account, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t(UI_TEXT.nav.assistant, lang)}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
