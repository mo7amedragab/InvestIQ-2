import React, { useEffect, useState } from 'react';
import {
  HERO_ENTRANCE_KEY,
  HERO_SHEET_ARMED_ATTR,
  armHeroSheet,
  disarmHeroSheet,
  releaseHeroSheet,
} from '../utils/heroEntrance';
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  BarChart3,
  BotMessageSquare,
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
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Language, PageId } from '../types';
import { UI_TEXT, t } from '../i18n/translations';
import { ZERRONMInvestLogo } from '../components/Layout';
import { PWAInstallButton } from '../components/PWAInstallButton';
import {
  AnimatedIconBadge,
  AnimatedNumber,
  CorridorFlowBackdrop,
  EASE_EXPO,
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

const HERO_COPY = {
  headline: {
    ar: 'استثمر بذكاء، واصنع المستقبل.',
    en: 'Invest smarter. Build the future.',
  },
  subhead: {
    ar: 'رؤية أذكى. قرارات استثمارية أفضل. فرص بلا حدود.',
    en: 'Smarter vision. Better investment decisions. Limitless opportunity.',
  },
  cta: { ar: 'ابدأ المقارنة', en: 'Start comparing' },
};

/**
 * Hero -> app hand-over, the sheet rise.
 *
 * The hero is cloned into a fixed backdrop at the moment of the tap and pushed
 * back a little. The app shell, meanwhile, is positioned off the bottom edge
 * before it paints and then rises over the hero as a rounded sheet with a
 * shadow. Its header, cards and list stagger in as the sheet settles. No frame
 * shows a skeleton or a white surface: the shell is off-screen until it moves,
 * and its own surface is what the sheet is made of.
 *
 * Rules it keeps: the route change fires on the tap and never waits on the
 * animation, it plays once per session, prefers-reduced-motion cuts straight to
 * the app, and everything animates transform and opacity only.
 */
const HERO_EASE_OUT = 'cubic-bezier(0.22, 0.68, 0.32, 1)';
const SHEET_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

/** Header, then the page's own blocks, 40ms apart, as the sheet settles. */
const staggerSheetContent = (sheet: HTMLElement) => {
  const page = sheet.querySelector('main > div > div');
  if (!(page instanceof HTMLElement)) return;
  const visible = (el: Element): el is HTMLElement =>
    el instanceof HTMLElement && el.getBoundingClientRect().height > 4;
  const kids = Array.from(page.children).filter(visible);
  const groups =
    kids.length === 2 && kids[1].children.length >= 2
      ? [kids[0], ...Array.from(kids[1].children).filter(visible)]
      : kids;
  groups.slice(0, 4).forEach((el, index) => {
    el.animate(
      [
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 140, delay: index * 25, easing: HERO_EASE_OUT, fill: 'backwards' }
    );
  });
};

const runHeroEntrance = (navigate: () => void, cta?: HTMLElement | null) => {
  let reduce = false;
  try {
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    reduce = false;
  }
  let alreadyPlayed = false;
  try {
    alreadyPlayed = window.sessionStorage.getItem(HERO_ENTRANCE_KEY) === '1';
  } catch {
    alreadyPlayed = false;
  }
  if (reduce || alreadyPlayed || typeof document === 'undefined') {
    navigate();
    return;
  }
  try {
    window.sessionStorage.setItem(HERO_ENTRANCE_KEY, '1');
  } catch {
    /* private mode: the transition still runs, it just may repeat */
  }

  // 1. The CTA takes the tap.
  if (cta) {
    try {
      cta.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(0.96)' }],
        { duration: 90, easing: 'cubic-bezier(0.33, 1, 0.68, 1)', fill: 'forwards' }
      );
    } catch {
      /* older engines: the rest of the hand-over still runs */
    }
  }

  // 2. The hero becomes the backdrop, not the star. It is cloned above the real
  //    one so it survives the route change, and it stays hidden until its image
  //    is decoded: a clone that paints before its image does shows one dark
  //    frame, which is the flash this hand-over exists to avoid.
  const stage = document.querySelector('.zr-hero-stage');
  let overlay: HTMLElement | null = null;
  let pushStarted = false;
  const startPush = () => {
    if (pushStarted || !overlay) return;
    pushStarted = true;
    overlay.style.visibility = '';
    overlay.animate(
      [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(1.1)', opacity: 0.7 },
      ],
      { duration: 520, easing: HERO_EASE_OUT, fill: 'forwards' }
    );
  };
  if (stage instanceof HTMLElement) {
    const rect = stage.getBoundingClientRect();
    const clone = stage.cloneNode(true) as HTMLElement;
    clone.setAttribute('data-zr-hero-overlay', '');
    clone.style.position = 'fixed';
    clone.style.top = `${rect.top}px`;
    clone.style.left = `${rect.left}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.margin = '0';
    clone.style.zIndex = '60';
    clone.style.pointerEvents = 'none';
    clone.style.transformOrigin = 'center center';
    clone.style.visibility = 'hidden';
    clone.style.willChange = 'transform, opacity';
    document.body.appendChild(clone);
    overlay = clone;
  }

  // 3. Hand over: reveal the clone in the same task as the navigation, so the
  //    real hero never leaves a frame of empty page behind it.
  const begin = () => {
    startPush();
    armHeroSheet();
    navigate();
  };
  const cloneImg = overlay?.querySelector('img') ?? null;
  let began = false;
  const beginOnce = () => {
    if (began) return;
    began = true;
    begin();
  };
  if (cloneImg && typeof cloneImg.decode === 'function') {
    cloneImg.decode().then(beginOnce, beginOnce);
    window.setTimeout(beginOnce, 120);
  } else {
    beginOnce();
  }

  const startedAt = performance.now();
  const clearOverlay = () => {
    const el = overlay;
    overlay = null;
    if (!el || !el.isConnected) return;
    el.removeAttribute('data-zr-hero-overlay');
    el.style.position = '';
    el.style.top = '';
    el.style.left = '';
    el.style.width = '';
    el.style.height = '';
    el.style.margin = '';
    el.style.zIndex = '';
    el.style.pointerEvents = '';
    el.style.transformOrigin = '';
    el.style.willChange = '';
  };

  const riseSheet = (sheet: HTMLElement) => {
    let settled = false;
    const anim = sheet.animate(
      [
        { transform: 'translate3d(0, 100%, 0)' },
        { transform: 'translate3d(0, -1.5%, 0)', offset: 0.85 },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      { duration: 240, easing: SHEET_EASE, fill: 'forwards' }
    );
    const finish = () => {
      if (settled) return;
      settled = true;
      anim.cancel();
      releaseHeroSheet(sheet);
      clearOverlay();
    };
    anim.onfinish = finish;
    window.setTimeout(finish, 400);
    staggerSheetContent(sheet);
  };

  // The sheet only moves once the route has real content to show. Rising over an
  // empty shell would put a blank surface on screen, which is the flash this is
  // here to prevent. The hero keeps drifting while it waits, so the pause reads
  // as part of the move.
  const waitForContent = () => {
    const sheet = document.querySelector(`[${HERO_SHEET_ARMED_ATTR}]`);
    const main = sheet instanceof HTMLElement ? sheet.querySelector('main') : null;
    const ready =
      main instanceof HTMLElement &&
      main.children.length > 0 &&
      !main.querySelector('[role="status"]');
    if (ready) {
      const sheet = document.querySelector(`[${HERO_SHEET_ARMED_ATTR}]`);
      if (sheet instanceof HTMLElement) {
        riseSheet(sheet);
        return;
      }
    }
    if (performance.now() - startedAt > 900) {
      const sheet = document.querySelector(`[${HERO_SHEET_ARMED_ATTR}]`);
      if (sheet instanceof HTMLElement) {
        riseSheet(sheet);
        return;
      }
      disarmHeroSheet();
      clearOverlay();
      return;
    }
    window.requestAnimationFrame(waitForContent);
  };
  window.requestAnimationFrame(waitForContent);

};

const HERO_IMG = heroCorridorImg;
const SCZONE_IMG = sczoneAerialImg;
const JAFZA_IMG = jafzaAerialImg;

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  onNavigate,
  onOpenAdvisorMode,
}) => {
  const { user } = useAuth();

  // Warm the advisor route while the visitor reads the hero. The chunk is split
  // out of the landing bundle, so without this the first tap pays for parsing
  // the chart library on the main thread. Runs at idle, never blocks paint.
  useEffect(() => {
    const warm = () => {
      void import('./AdvisorPage');
    };
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
      .requestIdleCallback;
    if (typeof idle === 'function') {
      const id = idle(warm, { timeout: 2500 });
      return () => {
        const cancel = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
        if (typeof cancel === 'function') cancel(id);
      };
    }
    const timer = window.setTimeout(warm, 1200);
    return () => window.clearTimeout(timer);
  }, []);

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
    <div className="bg-surface-2">
      {/* Cinematic full-bleed hero. Copy lives in HERO_COPY above so a line change is one edit. */}
      <section className="zr-hero-stage zr-hero-fullheight relative isolate w-full overflow-hidden bg-brand text-white -mt-[52px] sm:-mt-16 pt-[52px] sm:pt-16">
        <picture>
          <source media="(max-width: 767px)" srcSet="/hero/hero4-mobile-900x1200.avif" type="image/avif" />
          <source media="(max-width: 767px)" srcSet="/hero/hero4-mobile-900x1200.webp" type="image/webp" />
          <source media="(max-width: 767px)" srcSet="/hero/hero4-mobile-900x1200.jpg" type="image/jpeg" />
          <source srcSet="/hero/hero4-desktop-1920.avif" type="image/avif" />
          <source srcSet="/hero/hero4-desktop-1920.webp" type="image/webp" />
          <img
            src="/hero/hero4-desktop-1920.jpg"
            width={1920}
            height={1080}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
        </picture>

        <div className="relative mx-auto flex h-full min-h-[420px] w-full max-w-[1600px] items-start justify-center">
                    {/* Edge-free scrim: a bottom-anchored vertical gradient plus a soft radial centred on the
              text column. No card, no radius, no visible rectangle anywhere in either theme. */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-[linear-gradient(to_top,rgba(2,6,14,0.6)_0%,rgba(2,6,14,0.32)_55%,rgba(2,6,14,0)_100%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(64%_50%_at_50%_64%,rgba(2,6,14,0.88)_0%,rgba(2,6,14,0.62)_55%,rgba(2,6,14,0)_100%)] md:bg-[radial-gradient(48%_44%_at_50%_67%,rgba(2,6,14,0.88)_0%,rgba(2,6,14,0.6)_55%,rgba(2,6,14,0)_100%)]"
            aria-hidden="true"
          />
          <div className="relative top-[49%] w-[54%] md:top-[51.5%] md:w-[41%]">
            <div className="zr-hero-copy relative flex flex-col items-center gap-1.5 text-center sm:gap-3">
              <h1 className="text-balance font-bold leading-[1.25] text-white [font-size:clamp(1.35rem,5.2vw,3rem)] md:[font-size:clamp(2rem,3.2vw,3rem)] [text-shadow:0_1px_18px_rgba(0,0,0,0.55)]">
                {t(HERO_COPY.headline, lang)}
              </h1>
              <p className="max-w-[34ch] text-pretty text-[11px] font-medium leading-snug text-slate-100 sm:text-sm sm:leading-relaxed md:text-base [text-shadow:0_1px_12px_rgba(0,0,0,0.6)]">
                {t(HERO_COPY.subhead, lang)}
              </p>
              <MotionButton
                type="button"
                onClick={(event) => runHeroEntrance(() => openAdvisorTab('analysis'), event.currentTarget)}
                className="mt-1 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-[#0B192C] shadow-lg shadow-black/30 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 cursor-pointer sm:text-base"
              >
                <span>{t(HERO_COPY.cta, lang)}</span>
                <ArrowIcon className="h-4 w-4" aria-hidden="true" />
              </MotionButton>
            </div>
          </div>
        </div>
      </section>

      {/* Beginner-Friendly 3-Step Guide */}
      <section className="bg-warn-soft/70 border-b border-warn-line/80">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-warn-ink">
                {lang === 'ar' ? 'للمستثمرين الجدد وأصحاب المشاريع الصغيرة' : 'New to Investing? Start in 3 Easy Steps'}
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-ink">
                {lang === 'ar'
                  ? 'إزاي المنصة هتساعدك تختار في أقل من دقيقتين؟'
                  : 'How ZERRONM Invest Helps You Choose in 2 Minutes'}
              </h2>
            </div>
            <MotionButton
              type="button"
              onClick={() => openAdvisorTab('analysis')}
              className="self-start sm:self-auto min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-3 text-amber-300 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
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
                className="bg-surface border border-warn-line/80 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-brand text-amber-300 text-xs font-mono-num font-bold">
                    {step.num}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-ink">
                    {t(step.title, lang)}
                  </h3>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    {t(step.desc, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={step.onClick}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-success hover:text-ink cursor-pointer"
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
      <section className="bg-surface border-b border-line">
        <StaggerSection className="max-w-[1360px] mx-auto px-4 sm:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <StaggerCard className="space-y-1.5 p-2 rounded-xl">
            <p className="text-xs text-ink-subtle pt-1">
              {lang === 'ar' ? 'المساحة المنشورة للمنطقة (SCZone)' : 'SCZone Published Area'}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-ink font-mono-num">
              <AnimatedNumber value={455} format={(v) => Math.round(v).toString()} />{' '}
              {lang === 'ar' ? 'كم²' : 'km²'}
            </p>
            <p className="text-xs text-ink-muted">
              {lang === 'ar'
                ? '4 مناطق صناعية · 6 موانئ · معهد التخطيط القومي، فبراير 2026'
                : '4 industrial zones · 6 seaports · National Institute of Planning, Feb 2026'}
            </p>
          </StaggerCard>
          <StaggerCard className="space-y-1.5 p-2 rounded-xl">
            <p className="text-xs text-ink-subtle pt-1">
              {lang === 'ar'
                ? 'التعاقدات الفعلية المتراكمة (SCZone)'
                : 'SCZone Cumulative Actual Contracts'}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-ink font-mono-num">
              $<AnimatedNumber value={12.96} format={(v) => v.toFixed(2)} />B
            </p>
            <p className="text-xs text-ink-muted">
              {lang === 'ar'
                ? 'من 2022/2023 إلى 14 ديسمبر 2025 · تشمل الموانئ · بيان مجلس الوزراء'
                : 'FY22/23 to 14 Dec 2025 · includes seaports · Cabinet statement'}
            </p>
          </StaggerCard>
          <StaggerCard className="space-y-1.5 p-2 rounded-xl">
            <p className="text-xs text-ink-subtle pt-1">
              {lang === 'ar' ? 'الشركات العاملة في جبل علي' : 'JAFZA Active Companies'}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-success font-mono-num">
              <AnimatedNumber
                value={11000}
                format={(v) => `${Math.round(v).toLocaleString('en-US')}+`}
              />
            </p>
            <p className="text-xs text-ink-muted">
              {lang === 'ar'
                ? 'من 157 دولة · نحو 160 ألف وظيفة (سبتمبر 2025)'
                : 'From 157 countries · nearly 160k jobs (Sept 2025)'}
            </p>
          </StaggerCard>
          <StaggerCard className="space-y-1.5 p-2 rounded-xl">
            <p className="text-xs text-ink-subtle pt-1">
              {lang === 'ar' ? 'المشروعات المتعاقد عليها (SCZone)' : 'SCZone Contracted Projects'}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-ink font-mono-num">
              ~<AnimatedNumber value={380} format={(v) => Math.round(v).toString()} />
            </p>
            <p className="text-xs text-ink-muted">
              {lang === 'ar'
                ? 'نحو 121,500 وظيفة · بيان مجلس الوزراء، 14 ديسمبر 2025'
                : '~121,500 jobs · Cabinet statement, 14 Dec 2025'}
            </p>
          </StaggerCard>
        </StaggerSection>
      </section>

      {/* Dual Investment Corridors Showcase */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-14 space-y-7">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-success">
              {lang === 'ar' ? 'المنطقتان محل الدراسة والمقارنة' : 'Primary Zones Under Study'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink">
              {lang === 'ar'
                ? 'المنطقة الاقتصادية لقناة السويس وجبل علي'
                : 'SCZone Egypt & JAFZA UAE'}
            </h2>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('compare')}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-3 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Scale className="w-4 h-4 text-amber-300" />
            <span>{t(UI_TEXT.common.compareZones, lang)}</span>
          </MotionButton>
        </RevealBlock>

        <RevealSection className="grid lg:grid-cols-2 gap-6">
          {/* SCZone Card */}
          <StaggerCard className="group bg-surface border border-line rounded-2xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="relative aspect-4/3 sm:aspect-16/10 bg-brand overflow-hidden">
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
                <p className="text-sm text-ink-muted leading-relaxed">
                  {lang === 'ar'
                    ? 'مركز صناعي ولوجستي بمساحة منشورة 455 كم² (معهد التخطيط القومي، فبراير 2026) بمحاذاة قناة السويس، يضم 6 موانئ و4 مناطق صناعية مع نفاذ تفضيلي لأسواق تفوق ملياري مستهلك وخصم ضريبي يصل إلى 50% من التكلفة الاستثمارية.'
                    : 'An industrial and logistics hub on a current published area of 455 sq km (National Institute of Planning, Feb 2026) along the Suez Canal, with 6 seaports and 4 industrial zones, preferential access to 2B+ consumers and up to 50% capex tax deductions.'}
                </p>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-line-soft text-xs">
                  <div>
                    <p className="text-ink-subtle">{lang === 'ar' ? 'الشركات' : 'Firms'}</p>
                    <p className="font-bold text-ink font-mono-num mt-0.5">457</p>
                  </div>
                  <div>
                    <p className="text-ink-subtle">{lang === 'ar' ? 'الجمارك' : 'Customs'}</p>
                    <p className="font-bold text-success font-mono-num mt-0.5">0%</p>
                  </div>
                  <div>
                    <p className="text-ink-subtle">{lang === 'ar' ? 'القطاعات' : 'Sectors'}</p>
                    <p className="font-bold text-ink font-mono-num mt-0.5">21</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-5 sm:pb-6 flex items-center justify-between border-t border-line-soft pt-4">
              <MotionButton
                type="button"
                onClick={() => onNavigate('zones')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-ink hover:text-success cursor-pointer"
              >
                <span>{lang === 'ar' ? 'ملف المنطقة الكامل' : 'Full Zone Profile'}</span>
                <ArrowIcon className="w-4 h-4" />
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('incentives')}
                className="text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                {lang === 'ar' ? 'حوافز SCZone' : 'SCZone Incentives'}
              </MotionButton>
            </div>
          </StaggerCard>

          {/* JAFZA Card */}
          <StaggerCard className="group bg-surface border border-line rounded-2xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="relative aspect-4/3 sm:aspect-16/10 bg-brand overflow-hidden">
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
                <p className="text-sm text-ink-muted leading-relaxed">
                  {lang === 'ar'
                    ? 'أكبر منطقة جمركية مغلقة في الشرق الأوسط ضمن منظومة موانئ دبي العالمية (DP World)، تضم أكثر من 11,000 شركة من 157 دولة (سبتمبر 2025)، مع ملكية أجنبية 100% وضريبة شركات 0% على الدخل المؤهل.'
                    : 'The largest closed customs zone in the Middle East under DP World, hosting 11,000+ companies from 157 countries (Sept 2025) with 100% foreign ownership, Onsite Customs, and 0% tax on Qualifying Income.'}
                </p>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-line-soft text-xs">
                  <div>
                    <p className="text-ink-subtle">{lang === 'ar' ? 'الشركات' : 'Firms'}</p>
                    <p className="font-bold text-ink font-mono-num mt-0.5">11,000+</p>
                  </div>
                  <div>
                    <p className="text-ink-subtle">{lang === 'ar' ? 'ضريبة مؤهلة' : 'Qualifying Tax'}</p>
                    <p className="font-bold text-success font-mono-num mt-0.5">0%</p>
                  </div>
                  <div>
                    <p className="text-ink-subtle">{lang === 'ar' ? 'ملكية أجنبية' : 'Ownership'}</p>
                    <p className="font-bold text-ink font-mono-num mt-0.5">100%</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-5 sm:pb-6 flex items-center justify-between border-t border-line-soft pt-4">
              <MotionButton
                type="button"
                onClick={() => onNavigate('zones')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-ink hover:text-success cursor-pointer"
              >
                <span>{lang === 'ar' ? 'ملف المنطقة الكامل' : 'Full Zone Profile'}</span>
                <ArrowIcon className="w-4 h-4" />
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('incentives')}
                className="text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                {lang === 'ar' ? 'حوافز JAFZA' : 'JAFZA Incentives'}
              </MotionButton>
            </div>
          </StaggerCard>
        </RevealSection>

        {/* Interactive Global Maritime & Investment Corridor Map */}
        <RevealBlock className="bg-brand text-white rounded-2xl p-6 sm:p-8 border border-slate-800 space-y-6">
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
                      ? 'bg-warn-soft0 text-ink'
                      : 'bg-brand-2 text-slate-200 border border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {t(hub.label, lang)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 bg-brand border border-slate-800 rounded-xl p-4" dir="ltr">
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

            <div className="lg:col-span-5 bg-brand-2 border border-slate-700/80 rounded-xl p-5 space-y-4">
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
                  <p className="text-[11px] text-slate-400">
                    {lang === 'ar'
                      ? 'المساحة: معهد التخطيط القومي، فبراير 2026، ص 3 · الهيئة العامة للمنطقة، صفحة عن المنطقة'
                      : 'Area: National Institute of Planning, Feb 2026, p. 3 · SCZone About page'}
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
                  <p className="text-[11px] text-slate-400">
                    {lang === 'ar'
                      ? 'أرقام الشركات والدول والوظائف: مجلس الأعمال الأمريكي الإماراتي، سبتمبر 2025، ص 2 · بوابة جافزا'
                      : 'Firms, countries and jobs: US-UAE Business Council, Sept 2025, p. 2 · JAFZA portal'}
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
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-success-soft0 text-white text-xs font-semibold cursor-pointer"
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
      <section className="bg-surface border-y border-line">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-14 space-y-7">
          <RevealBlock className="max-w-3xl space-y-2">
            <p className="text-xs font-semibold text-success">
              {lang === 'ar' ? 'جوهر المشروع والمشكلة البحثية' : 'The Core Problem We Solve'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink">
              {lang === 'ar'
                ? 'كيف يختار المستثمر المنطقة الأنسب لاحتياجاته الفعلية؟'
                : '8 Challenges Investors Face Before Choosing an Investment Zone'}
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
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
                className="bg-surface-2 border border-line rounded-2xl p-4 sm:p-5 space-y-2"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand text-amber-300 text-xs font-mono-num font-bold">
                  {prob.num}
                </span>
                <p className="text-xs sm:text-sm font-semibold text-ink leading-relaxed">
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
            <p className="text-xs font-semibold text-success">
              {lang === 'ar' ? 'ما تقدمه المنصة للمستثمر' : '6 Integrated Core Modules'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink">
              {lang === 'ar'
                ? 'الوظائف الست الرئيسية في منصة ZERRONM Invest'
                : 'Core Modules Inside ZERRONM Invest'}
            </h2>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-3 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                className="bg-surface border border-line hover:border-warn-line/90 rounded-2xl p-6 flex flex-col justify-between space-y-5 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-xl bg-brand border border-amber-400/50 text-amber-300 flex items-center justify-center">
                      <Icon className="w-5 h-5" strokeWidth={1.8} />
                    </div>
                    <span className="text-xs font-mono-num font-bold text-ink-subtle">
                      {mod.num}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-ink">
                    {t(mod.title, lang)}
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                    {t(mod.desc, lang)}
                  </p>
                </div>
                <MotionButton
                  type="button"
                  onClick={mod.onClick}
                  className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold text-success hover:text-ink cursor-pointer"
                >
                  <span>{t(mod.cta, lang)}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </MotionButton>
              </StaggerCard>
            );
          })}
        </RevealSection>

        {/* Expandable Deep Methodology, Innovation & Research Details */}
        <div className="bg-surface border border-line rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-bold text-ink">
              {lang === 'ar'
                ? 'هل تريد معرفة المنهجية العلمية ونقاط الابتكار والأسئلة الشائعة؟'
                : 'Want to inspect our methodology, innovation pillars & FAQ?'}
            </p>
            <p className="text-xs text-ink-subtle">
              {lang === 'ar'
                ? 'أخفينا التفاصيل الأكاديمية والبحثية لتبسيط الصفحة، ويمكنك فتحها في أي وقت بنقرة واحدة.'
                : 'Academic background and methodological comparisons are tucked away to keep this page simple—expand anytime.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDetailedMethodology((prev) => !prev)}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-surface-2 hover:bg-surface-3 text-xs font-bold text-ink whitespace-nowrap shrink-0 cursor-pointer"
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
        <RevealBlock className="bg-brand text-white rounded-2xl p-6 sm:p-8 border border-slate-800 space-y-6">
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
                className="bg-brand-2 border border-slate-700/80 rounded-xl p-4 space-y-2"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-ink text-xs font-mono-num font-bold">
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
        <RevealBlock className="bg-surface border border-line rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-line-soft pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-success">
                {lang === 'ar' ? 'الفائدة التي تعود على المستثمر' : 'Investor Value Benchmark'}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-ink">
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
            <div className="rounded-xl bg-surface-2 border border-line p-5 space-y-3">
              <p className="text-sm font-bold text-ink-muted">
                {lang === 'ar'
                  ? 'قبل استخدام التطبيق'
                  : 'Before Using ZERRONM Invest'}
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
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

            <div className="rounded-xl bg-success-soft/55 border border-success-line p-5 space-y-3">
              <p className="text-sm font-bold text-ink">
                {lang === 'ar'
                  ? 'بعد استخدام ZERRONM Invest'
                  : 'After Using ZERRONM Invest'}
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
                {[
                  { ar: 'الوصول للمعلومات من منصة واحدة', en: 'Unified access to verified intelligence in one platform' },
                  { ar: 'مقارنة مخصصة للمشروع', en: 'Project-tailored comparison weighted by investor priorities' },
                  { ar: 'توضيح شروط الاستفادة', en: 'Clear eligibility conditions, exclusions & legal basis' },
                  { ar: 'محاكاة سيناريوهات مختلفة', en: 'Interactive What-If scenario testing prior to commitment' },
                  { ar: 'مصادر وتواريخ مراجعة', en: 'Official source citations, review dates & gap transparency' },
                  { ar: 'تقرير يساعد في دعم القرار', en: 'Structured 8-section report supporting your decision' },
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                    <span>{item[lang]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-xs text-ink-muted pt-2 border-t border-line-soft leading-relaxed font-medium">
            {t(UI_TEXT.common.platformDisclaimer, lang)}
          </p>
        </RevealBlock>

        {/* Sections 4, 10, 13: Thesis Connection, Interdisciplinary Integration & Expected Q&A (PDF Pages 4, 14, 16-17) */}
        <RevealSection className="grid lg:grid-cols-12 gap-6">
          <StaggerCard className="lg:col-span-5 bg-surface border border-line rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-line-soft pb-3">
              <div className="w-9 h-9 rounded-xl bg-brand text-amber-300 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-success">
                  {lang === 'ar' ? 'مشروع تخرج مشترك وتكامل تخصصي' : 'Applied Research & Dept Integration'}
                </p>
                <h3 className="text-base font-bold text-ink">
                  {lang === 'ar' ? 'علوم مصرفية واستثمار × نظم المعلومات' : 'Banking & Investment × Information Systems'}
                </h3>
              </div>
            </div>

            <div className="bg-surface-2 border border-line rounded-xl p-3.5 text-xs text-ink-muted leading-relaxed space-y-1">
              <p className="font-bold text-ink">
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
                <p className="font-bold text-ink flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                  <span>{lang === 'ar' ? 'قسم علوم مصرفية واستثمار:' : 'Banking & Investment Dept:'}</span>
                </p>
                <p className="text-ink-muted leading-relaxed">
                  {lang === 'ar'
                    ? 'تحديد المعايير الاقتصادية، دراسة الحوافز والتشريعات، جمع البيانات الرسمية، وتحديد معايير تقييم المناطق والتحقق من دقتها.'
                    : 'Economic & investment criteria, incentives & laws analysis, official data auditing, and investor evaluation metrics.'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-ink flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-amber-600" />
                  <span>{lang === 'ar' ? 'قسم نظم المعلومات:' : 'Information Systems Dept:'}</span>
                </p>
                <p className="text-ink-muted leading-relaxed">
                  {lang === 'ar'
                    ? 'تصميم وبرمجة المنصة، بناء قاعدة البيانات، تطوير محرك المقارنة ومحاكي القرار والمساعد الذكي، وتأمين البيانات وإصدار التقارير التفاعلية.'
                    : 'Platform architecture, database modeling, weighted comparison engine, What-If simulator, source-grounded AI, security & custom reporting.'}
                </p>
              </div>
            </div>
          </StaggerCard>

          <StaggerCard className="lg:col-span-7 bg-surface border border-line rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-line-soft pb-3">
              <div className="w-9 h-9 rounded-xl bg-success-soft text-success flex items-center justify-center shrink-0">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-success">
                  {lang === 'ar' ? 'منهجية المنصة وضوابطها' : 'Governance & Methodology FAQ'}
                </p>
                <h3 className="text-base font-bold text-ink">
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
                  className="bg-surface-2 border border-line rounded-xl p-3.5 space-y-1.5"
                >
                  <p className="font-bold text-ink">{t(faq.q, lang)}</p>
                  <p className="text-ink-muted leading-relaxed">{t(faq.a, lang)}</p>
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
      <footer className="bg-surface border-t border-line px-4 sm:px-8 py-8">
        <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-ink-subtle">
          <div className="space-y-1.5">
            <ZERRONMInvestLogo />
            <p className="pt-1 max-w-xl">
              {t(UI_TEXT.common.platformDisclaimer, lang)}
            </p>
            <p className="text-[11px] text-ink-subtle max-w-xl">
              {lang === 'ar'
                ? 'منصة ذكية لدعم القرار الاستثماري — مشروع مشترك بين قسم علوم مصرفية واستثمار وقسم نظم المعلومات (SCZone · JAFZA).'
                : 'ZERRONM Invest — Smart Investment Decision Support Platform (Banking & Investment × Information Systems · SCZone · JAFZA).'}
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-4 text-ink-muted font-medium">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="text-ink hover:text-success font-semibold cursor-pointer"
            >
              {t(UI_TEXT.nav.dashboard, lang)}
            </button>
            <button
              type="button"
              onClick={() => openAdvisorTab('analysis')}
              className="text-success hover:text-success-ink font-semibold cursor-pointer"
            >
              {t(UI_TEXT.nav.advisor, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="hover:text-ink cursor-pointer"
            >
              {t(UI_TEXT.nav.compare, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('incentives')}
              className="hover:text-ink cursor-pointer"
            >
              {t(UI_TEXT.nav.incentives, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="hover:text-ink cursor-pointer"
            >
              {t(UI_TEXT.nav.calculator, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="hover:text-ink cursor-pointer"
            >
              {t(UI_TEXT.nav.account, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-1 text-success hover:text-success-ink font-semibold cursor-pointer"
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
