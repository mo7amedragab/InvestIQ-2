import React, { useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  BrainCircuit,
  Calculator,
  CircleUserRound,
  Globe2,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Language, PageId } from '../types';
import { UI_TEXT, t } from '../i18n/translations';
import { InvestIQLogo } from '../components/Layout';
import { PWAInstallButton } from '../components/PWAInstallButton';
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

interface LandingPageProps {
  lang: Language;
  onNavigate: (page: PageId) => void;
}

const HERO_IMG = '/src/assets/images/hero_corridor_port_1796594368401.jpg';
const SCZONE_IMG = '/src/assets/images/sczone_hub_aerial_1796594369360.jpg';
const JAFZA_IMG = '/src/assets/images/jafza_hub_aerial_1796594369877.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({ lang, onNavigate }) => {
  const { user } = useAuth();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [sczImgFailed, setSczImgFailed] = useState(false);
  const [jafImgFailed, setJafImgFailed] = useState(false);

  return (
    <div className="bg-slate-50">
      {/* Global Executive Hero Section */}
      <section className="relative bg-[#0B192C] text-white border-b border-slate-800 overflow-hidden">
        <CorridorFlowBackdrop />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 py-10 sm:py-14 lg:py-16 grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left / Narrative & Action Anchor */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, ease: EASE_EXPO }}
            className="lg:col-span-6 flex flex-col justify-between space-y-7"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300 font-medium">
                <span>
                  {lang === 'ar'
                    ? 'ابدأ رحلتك الاستثمارية هنا'
                    : 'Start Your Investment Journey Here'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {lang === 'ar'
                    ? 'استثمار ذكي، قرارات أذكى'
                    : 'Smart Investment, Smarter Decisions'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {lang === 'ar'
                    ? 'قناة السويس (SCZone) × جبل علي (JAFZA)'
                    : 'SCZone Egypt × JAFZA UAE'}
                </span>
              </div>

              <h1
                className="font-bold leading-[1.2] tracking-tight text-white"
                style={{ fontSize: 'clamp(1.85rem, 3.6vw, 3.15rem)' }}
              >
                {lang === 'ar'
                  ? 'قرارات استثمارية أدق عبر الممرات الاقتصادية في الشرق الأوسط'
                  : 'Smarter Capital Allocation Across Premier Middle East Trade Corridors'}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                {lang === 'ar'
                  ? 'حلّل الحوافز الضريبية والجمركية والتشريعية، وقارن المؤشرات الاقتصادية بين المنطقة الاقتصادية لقناة السويس والمنطقة الحرة بجبل علي، واحسب العائد والجدوى المالية لمشروعك في منصة مؤسسية موحدة.'
                  : 'Evaluate tax, customs, and regulatory incentives, benchmark economic performance across SCZone and JAFZA, and model project ROI, NPV, and IRR inside one unified institutional terminal.'}
              </p>
            </div>

            <div className="space-y-4 pt-1">
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <MotionButton
                  type="button"
                  onClick={() => onNavigate('advisor')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-emerald-950/30"
                >
                  <span>
                    {lang === 'ar'
                      ? 'حلّل مشروعك واحصل على التوصية'
                      : 'Analyze Project & Get Recommendation'}
                  </span>
                  <ArrowIcon className="w-4 h-4" />
                </MotionButton>

                <MotionButton
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-100 border border-slate-700 font-medium text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Scale className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{t(UI_TEXT.common.compareZones, lang)}</span>
                </MotionButton>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
                <MotionButton
                  type="button"
                  enterDelay={0.18}
                  onClick={() => onNavigate('calculator')}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {lang === 'ar' ? 'الحاسبة المالية' : 'Feasibility Calculator'}
                  </span>
                </MotionButton>
                <span aria-hidden="true">·</span>
                <MotionButton
                  type="button"
                  enterDelay={0.22}
                  onClick={() => onNavigate('zones')}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t(UI_TEXT.common.exploreZones, lang)}</span>
                </MotionButton>
                <span aria-hidden="true">·</span>
                <MotionButton
                  type="button"
                  enterDelay={0.26}
                  onClick={() => onNavigate('account')}
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  <CircleUserRound className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {user
                      ? lang === 'ar'
                        ? 'محفظتي الاستثمارية'
                        : 'My Investor Portfolio'
                      : t(UI_TEXT.common.signIn, lang)}
                  </span>
                </MotionButton>
              </div>
            </div>
          </motion.div>

          {/* Right / Global Maritime Corridor Visual Card */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: EASE_EXPO }}
            className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-white/15 bg-[#11233D] aspect-16/10 lg:aspect-auto lg:min-h-[395px] shadow-[0_24px_60px_rgba(3,10,22,0.45)]"
          >
            {!heroImgFailed ? (
              <motion.img
                src={HERO_IMG}
                alt={
                  lang === 'ar'
                    ? 'ميناء بحري ومنطقة لوجستية عالمية'
                    : 'Global deep-water maritime port and logistics free zone'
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
                <Anchor className="w-16 h-16 text-emerald-400/40" />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/96 via-[#07111F]/45 to-transparent" />

            <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-emerald-300 font-medium">
                    {lang === 'ar'
                      ? 'محور التجارة البحرية والصناعية'
                      : 'Global Maritime & Industrial Axis'}
                  </p>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {lang === 'ar'
                      ? 'بوابة البحر الأحمر والخليج العربي'
                      : 'Red Sea & Arabian Gulf Trade Gateways'}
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

              {/* Dual-Corridor Quantitative Bar Overlay */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15 text-[11px]">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-200">
                    <span className="font-semibold">SCZone</span>
                    <span className="font-mono-num text-emerald-300">50% CAPEX Shield</span>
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
                    <span className="font-semibold">JAFZA</span>
                    <span className="font-mono-num text-amber-300">0% Qualifying Tax</span>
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

      {/* Full-Width Claim-to-Proof Benchmark Strip */}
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

      {/* Strategic Investment Corridors Showcase */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-14 space-y-7">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-700">
              {lang === 'ar' ? 'المناطق الاقتصادية المحورية' : 'Strategic Investment Hubs'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              {lang === 'ar'
                ? 'استكشف بيئة الأعمال في قناة السويس وجبل علي'
                : 'Explore SCZone Egypt & JAFZA Dubai'}
            </h2>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('compare')}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Scale className="w-4 h-4 text-emerald-400" />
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
                    <Globe2 className="w-12 h-12 text-emerald-400/50" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/90 via-[#07111F]/25 to-transparent" />
                <div className="absolute bottom-4 inset-x-5 text-white">
                  <p className="text-xs text-emerald-300 font-medium">
                    {lang === 'ar' ? 'جمهورية مصر العربية · تأسست 2015' : 'Egypt · Established 2015'}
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
                    <Globe2 className="w-12 h-12 text-emerald-400/50" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/90 via-[#07111F]/25 to-transparent" />
                <div className="absolute bottom-4 inset-x-5 text-white">
                  <p className="text-xs text-emerald-300 font-medium">
                    {lang === 'ar' ? 'الإمارات العربية المتحدة (دبي) · تأسست 1985' : 'UAE (Dubai) · Established 1985'}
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
      </section>

      {/* Investor Decision Workflow */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-14 space-y-8">
          <RevealBlock className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-emerald-700">
              {lang === 'ar' ? 'رحلة المستثمر الذكية' : 'Structured Decision Flow'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              {lang === 'ar'
                ? 'كيف تساعد المنصة المستثمر على اتخاذ القرار؟'
                : 'How InvestIQ Supports Your Investment Decision'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {lang === 'ar'
                ? 'من فهم المزايا الجغرافية والتشريعية إلى مقارنة الأرقام الاقتصادية واختبار الجدوى المالية لمشروعك في خطوات مترابطة.'
                : 'Move systematically from regional infrastructure and incentive rules to economic benchmarking and cash-flow valuation.'}
            </p>
          </RevealBlock>

          <div className="relative">
            {/* Animated Desktop Pipeline Track Connecting Stages 01 -> 04 */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-11 inset-x-10 h-0.5 bg-slate-200/90 rounded-full overflow-hidden pointer-events-none"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 1.05, delay: 0.15, ease: EASE_EXPO }}
                className="w-full h-full bg-gradient-to-r from-[#0B192C] via-emerald-600 to-emerald-400"
                style={{ transformOrigin: 'inline-start' }}
              />
            </div>

            <RevealSection className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 relative z-10">
              {[
                {
                  step: '01',
                  title: { ar: 'إدخال بيانات المشروع واحتياجاته', en: 'Enter Project Profile & Needs' },
                  desc: {
                    ar: 'حدّد النشاط، الأسواق المستهدفة، رأس المال، متطلبات الطاقة والربط الجمركي والجدول الزمني للإنتاج.',
                    en: 'Specify economic activity, target markets, CAPEX, customs needs, and startup timeline.',
                  },
                  action: () => onNavigate('advisor'),
                  cta: { ar: 'محلل ملاءمة المشروع', en: 'Project Fit Advisor' },
                },
                {
                  step: '02',
                  title: { ar: 'تطابق الحوافز والشروط والمصادر', en: 'Match Incentives & Eligibility' },
                  desc: {
                    ar: 'يقيّم النظام كل حافز ضريبي وجمركي ومالي ومدى انطباق شروطه على مشروعك مع التكاليف والأسواق.',
                    en: 'Evaluates every tax, customs, and financial incentive condition, costs, and market access for your project.',
                  },
                  action: () => onNavigate('incentives'),
                  cta: { ar: 'مستكشف الحوافز', en: 'Incentives Explorer' },
                },
                {
                  step: '03',
                  title: { ar: 'مقارنة المؤشرات والتكاليف والأسواق', en: 'Benchmark Costs & Indicators' },
                  desc: {
                    ar: 'مقارنة موثقة بين SCZone وJAFZA في البنية التحتية والخدمات اللوجستية والأرقام الرسمية المحدثة.',
                    en: 'Compare SCZone vs. JAFZA across infrastructure, logistics, costs, and verified official metrics.',
                  },
                  action: () => onNavigate('compare'),
                  cta: { ar: 'المقارنة التفاعلية', en: 'Interactive Compare' },
                },
                {
                  step: '04',
                  title: { ar: 'التوصية المسبّبة والجدوى المالية AI', en: 'Recommendation, ROI & AI Memo' },
                  desc: {
                    ar: 'احصل على توصية بالمنطقة الأنسب مع الأسباب والمصادر، وانقلها مباشرة إلى الحاسبة أو InvestIQ AI.',
                    en: 'Receive a source-cited zone recommendation and carry assumptions straight into NPV/IRR modeling or AI advisory.',
                  },
                  action: () => onNavigate('calculator'),
                  cta: { ar: 'الحاسبة الاستثمارية', en: 'Calculator' },
                },
              ].map((item) => (
                <StaggerCard
                  key={item.step}
                  className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0B192C] text-emerald-300 text-xs font-mono-num font-bold shadow-xs">
                      {item.step}
                    </span>
                    <h3 className="text-base font-bold text-[#0B192C] leading-snug">
                      {t(item.title, lang)}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {t(item.desc, lang)}
                    </p>
                  </div>
                  <MotionButton
                    type="button"
                    onClick={item.action}
                    className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192C] hover:text-emerald-700 transition-colors cursor-pointer"
                  >
                    <span>{t(item.cta, lang)}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </MotionButton>
                </StaggerCard>
              ))}
            </RevealSection>
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities Bento */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-14 space-y-8">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-700">
              {lang === 'ar' ? 'منظومة الأدوات التحليلية' : 'Analytical Suite'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              {lang === 'ar' ? 'كل ما تحتاجه لتقييم الفرص في مكان واحد' : 'Core Capabilities in InvestIQ'}
            </h2>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t(UI_TEXT.common.openDashboard, lang)}</span>
            <ArrowIcon className="w-4 h-4" />
          </MotionButton>
        </RevealBlock>

        <RevealSection className="grid md:grid-cols-3 gap-5">
          <StaggerCard className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-[#0B192C]">
                <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700">
                  <Scale className="w-4 h-4" />
                </AnimatedIconBadge>
                <h3 className="text-lg font-bold">
                  {lang === 'ar'
                    ? 'مقارنة تفاعلية ومستكشف حوافز خماسي التصنيف'
                    : 'Interactive Comparison & 5-Pillar Incentives Explorer'}
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                {lang === 'ar'
                  ? 'قارن بين SCZone وJAFZA عبر 10 محاور قابلة للتخصيص والأولويات، وتصفّح 12 حافزًا عبر 5 تصنيفات (الضريبية، الجمركية، المالية، التشريعية، والإدارية) مع السند القانوني وشروط الأهلية والقيود بكل وضوح.'
                  : 'Compare SCZone and JAFZA across 10 priority-weighted criteria and inspect 12 statutory incentives across 5 pillars (Tax, Customs, Financial, Legislative, and Administrative) with full legal basis and eligibility rules.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <MotionButton
                type="button"
                onClick={() => onNavigate('incentives')}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-[#0B192C] transition-colors cursor-pointer"
              >
                <BadgePercent className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t(UI_TEXT.navFull.incentives, lang)}</span>
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('compare')}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-[#0B192C] transition-colors cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5 text-[#0B192C]" />
                <span>{t(UI_TEXT.navFull.compare, lang)}</span>
              </MotionButton>
            </div>
          </StaggerCard>

          <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-[#0B192C]">
                <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700">
                  <ShieldCheck className="w-4 h-4" />
                </AnimatedIconBadge>
                <h3 className="text-lg font-bold">
                  {lang === 'ar' ? 'دقة المؤشرات الاقتصادية' : 'Verified Indicator Integrity'}
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'فصل محاسبي تام بين الاستثمارات المعلنة والتعاقدات المؤكدة وتدفقات الاستثمار الفعلي مع توضيح مصادر كل رقم ووحدته.'
                  : 'Strict separation between announced, contracted, and actual FDI figures with source attribution and clear metric units.'}
              </p>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('indicators')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192C] hover:text-emerald-700 cursor-pointer"
            >
              <TrendingUp className="w-4 h-4" />
              <span>{t(UI_TEXT.navFull.indicators, lang)}</span>
            </MotionButton>
          </StaggerCard>

          <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-[#0B192C]">
                <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700">
                  <Calculator className="w-4 h-4" />
                </AnimatedIconBadge>
                <h3 className="text-lg font-bold">
                  {lang === 'ar' ? 'حاسبة الجدوى المالية' : 'Financial Feasibility Engine'}
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'نمذجة فورية لمؤشرات ROI وNPV وIRR وفترة الاسترداد وجدول التدفقات السنوية بعملة موحدة وحفظها في حسابك.'
                  : 'Real-time computation of ROI, NPV, IRR, Payback Period, and multi-year cash flows saved directly to your portfolio.'}
              </p>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('calculator')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192C] hover:text-emerald-700 cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              <span>{t(UI_TEXT.navFull.calculator, lang)}</span>
            </MotionButton>
          </StaggerCard>

          <StaggerCard className="md:col-span-2 bg-[#0B192C] text-white rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <BrainCircuit className="w-4 h-4" />
                </AnimatedIconBadge>
                <h3 className="text-lg font-bold">
                  {lang === 'ar' ? 'المساعد الاستثماري الذكي InvestIQ AI' : 'InvestIQ AI Advisory Assistant'}
                </h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                {lang === 'ar'
                  ? 'اسأل فورًا عبر الذكاء الاصطناعي عن الفروق التشريعية والضريبية بين قناة السويس وجبل علي، شروط الحوافز، مؤشرات الأداء، وطرق احتساب الجدوى المالية بإجابات موثقة بالمصادر.'
                  : 'Get instant source-cited answers powered by Gemini AI on SCZone vs. JAFZA regulations, tax rules, customs privileges, economic indicators, and financial valuation formulas.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <MotionButton
                type="button"
                onClick={() => onNavigate('assistant')}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                {t(UI_TEXT.navFull.assistant, lang)}
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('account')}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
              >
                <CircleUserRound className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t(UI_TEXT.navFull.account, lang)}</span>
              </MotionButton>
            </div>
          </StaggerCard>
        </RevealSection>

        {/* Before vs. With InvestIQ Executive Value Comparison */}
        <RevealBlock className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-emerald-700">
                {lang === 'ar' ? 'القيمة المضافة لمنهجية InvestIQ' : 'Decision Quality Benchmark'}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'قبل InvestIQ مقابل مع InvestIQ'
                  : 'Before InvestIQ vs. With InvestIQ'}
              </h3>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('advisor')}
              className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'ar' ? 'جرّب مصفوفة القرار الآن' : 'Launch Decision Matrix'}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </MotionButton>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-3">
              <p className="text-sm font-bold text-slate-700">
                {lang === 'ar'
                  ? 'قبل InvestIQ (البحث اليدوي المتفرق)'
                  : 'Before InvestIQ (Fragmented Manual Research)'}
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'تنقل بطيء بين عشرات ملفات PDF والمواد القانونية المتفرقة دون توحيد للمفاهيم.'
                      : 'Time-consuming manual cross-checking across fragmented PDFs and unaligned statutory texts.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'خطر الاعتماد على حوافز تاريخية ملغاة (مثل 10% لعام 2002 أو الإعفاء الشامل 1985) أو خلط التعاقدات بالتدفقات النقدية.'
                      : 'High risk of relying on superseded rules (2002 10% flat tax or 1985 blanket holiday) or conflating contracts with cash FDI.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'غياب الأوزان المرجحة لأولويات المشروع وصعوبة اختبار حساسية القرار عند تغير الافتراضات.'
                      : 'Static un-weighted comparisons with no structured What-If sensitivity across assumptions.'}
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl bg-emerald-50/55 border border-emerald-200 p-5 space-y-3">
              <p className="text-sm font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'مع InvestIQ (ذكاء استثماري مرجّح وشفاف)'
                  : 'With InvestIQ (Weighted & Source-Verified Intelligence)'}
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'تقييم مرجّح عبر 9 أبعاد أولوية ومحاكاة فورية (What-If) تكشف أثر كل تغيير على المنطقة الأنسب.'
                      : '9-priority weighted decision scoring paired with live What-If sensitivity showing exact driver deltas.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'مستكشف ذكي يضم 12 حافزًا عبر 5 تصنيفات (ضريبية، جمركية، مالية، تشريعية، إدارية) مع فحص الأهلية الآلي وتقرير تنفيذي من 8 أقسام.'
                      : 'Smart 5-pillar explorer across 12 verified incentives with automated profile matching and an 8-section executive report.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'إفصاح صريح عن نقص البيانات وعدم توافر السلاسل غير المنشورة دون أي تقدير غير موثق.'
                      : 'Explicit transparency disclosures whenever official tariffs or disaggregated historical series are unpublished.'}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </RevealBlock>

        <div className="no-print">
          <PWAInstallButton lang={lang} variant="card" />
        </div>
      </section>

      {/* Quiet Institutional Footer */}
      <footer className="bg-white border-t border-slate-200 px-4 sm:px-8 py-8">
        <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-slate-500">
          <div className="space-y-1.5">
            <InvestIQLogo />
            <p className="pt-1 max-w-xl">
              {t(UI_TEXT.common.platformDisclaimer, lang)}
            </p>
            <p className="text-[11px] text-slate-400 max-w-xl">
              {lang === 'ar'
                ? 'منهجية تطبيقية تجمع بين التمويل والاستثمار ونظم معلومات الأعمال؛ نطاق البيانات التشريعية والاقتصادية 2014–2026 لـ SCZone وJAFZA ضمن بنية قابلة للتوسع لمناطق إضافية.'
                : 'Applied Banking & Investment × Business Information Systems methodology scoped to 2014–2026 SCZone & JAFZA disclosures with an extensible multi-zone architecture.'}
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-4 text-slate-600 font-medium">
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer"
            >
              {t(UI_TEXT.nav.advisor, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hover:text-[#0B192C] cursor-pointer"
            >
              {t(UI_TEXT.nav.dashboard, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('zones')}
              className="hover:text-[#0B192C] cursor-pointer"
            >
              {t(UI_TEXT.nav.zones, lang)}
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
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>{t(UI_TEXT.nav.assistant, lang)}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
