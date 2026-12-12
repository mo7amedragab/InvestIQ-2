import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Award,
  BarChart3,
  BookOpen,
  BotMessageSquare,
  Building2,
  Calculator,
  Coins,
  Compass,
  FileText,
  FlaskConical,
  Grid2x2,
  Languages,
  LogIn,
  MapPinned,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { useTheme } from '../context/ThemeContext';
import { UI_TEXT, t } from '../i18n/translations';
import { Language, PageId } from '../types';
import { CommandPalette } from './CommandPalette';
import { FloatingAIAssistant } from './FloatingAIAssistant';
import {
  EASE_EXPO,
  MotionButton,
  SPRING_MAGNETIC,
  SPRING_SILK,
} from './MotionPrimitives';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { ExplainButton } from './ExplainButton';

interface LayoutProps {
  lang: Language;
  onToggleLang: () => void;
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}

const ESSENTIAL_NAV_ITEMS: {
  id: PageId;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'landing', icon: Compass },
  { id: 'dashboard', icon: BarChart3 },
  { id: 'advisor', icon: SlidersHorizontal },
  { id: 'reports', icon: FileText },
  { id: 'simulator', icon: FlaskConical },
  { id: 'compare', icon: ArrowLeftRight },
  { id: 'calculator', icon: Calculator },
  { id: 'assistant', icon: BotMessageSquare },
  { id: 'glossary', icon: BookOpen },
];

const EXTRA_NAV_ITEMS: {
  id: PageId;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  adminOnly?: boolean;
}[] = [
  { id: 'incentives', icon: Award },
  { id: 'zones', icon: MapPinned },
  { id: 'indicators', icon: Activity },
  { id: 'account', icon: UserCheck },
  { id: 'settings', icon: Settings },
  { id: 'admin', icon: ShieldCheck, adminOnly: true },
];

const NAV_ITEMS: {
  id: PageId;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  adminOnly?: boolean;
}[] = [...ESSENTIAL_NAV_ITEMS, ...EXTRA_NAV_ITEMS];

const MOBILE_PRIMARY_TABS: {
  id: PageId;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'landing', icon: Compass },
  { id: 'advisor', icon: SlidersHorizontal },
  { id: 'compare', icon: ArrowLeftRight },
  { id: 'calculator', icon: Calculator },
];

const MORE_SHEET_PAGES = new Set<PageId>([
  'dashboard',
  'simulator',
  'reports',
  'zones',
  'incentives',
  'indicators',
  'assistant',
  'glossary',
  'account',
  'settings',
  'admin',
]);

export const ZERRONMInvestLogo: React.FC<{ light?: boolean }> = ({ light = false }) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
    <motion.svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={SPRING_MAGNETIC}
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        fill={light ? '#11233D' : '#0B192C'}
        stroke="#D4AF37"
        strokeWidth="1.4"
      />
      <rect x="7.5" y="17" width="3.5" height="6.5" rx="1" fill="#FFFFFF" opacity="0.92" />
      <rect x="13" y="13.5" width="3.5" height="10" rx="1" fill="#FFFFFF" opacity="0.96" />
      <rect x="18.5" y="10.5" width="3.5" height="13" rx="1" fill="#D4AF37" />
      <path
        d="M6.5 16.5C12 15.5 17 12.5 24 7.5"
        stroke="#FBBF24"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M21 7.2H24.6V10.8"
        stroke="#FBBF24"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </motion.svg>
    <span
      className={`text-sm sm:text-base font-bold tracking-tight ${
        light ? 'text-white' : 'text-[#0B192C]'
      }`}
    >
      ZERRONM <span className={light ? 'text-amber-300' : 'text-amber-600'}>Invest</span>
    </span>
  </span>
);

export const Layout: React.FC<LayoutProps> = ({
  lang,
  onToggleLang,
  activePage,
  onNavigate,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const { user, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { investorTier, setInvestorTier } = useInvestorProfile();
  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const visibleExtraItems = EXTRA_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const isExtraActive = visibleExtraItems.some((item) => item.id === activePage);
  const [extraToolsExpanded, setExtraToolsExpanded] = useState<boolean>(isExtraActive);

  useEffect(() => {
    if (isExtraActive) setExtraToolsExpanded(true);
  }, [isExtraActive]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNav = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    setMoreSheetOpen(false);
  };

  const renderAccountBadge = (compact = false) => {
    if (user) {
      return (
        <MotionButton
          type="button"
          onClick={() => handleNav('account')}
          className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#0B192C] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#0B192C] text-white text-[10px] font-bold">
            {(user.displayName || user.email || 'U')[0].toUpperCase()}
          </span>
          <span className={compact ? 'hidden sm:inline max-w-[90px] truncate' : 'max-w-[110px] truncate'}>
            {user.displayName?.split(' ')[0] || t(UI_TEXT.nav.account, lang)}
          </span>
        </MotionButton>
      );
    }

    return (
      <MotionButton
        type="button"
        onClick={() => handleNav('account')}
        className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-slate-100 border border-slate-200 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <LogIn className="w-3.5 h-3.5 text-emerald-700" />
        <span className="hidden sm:inline">{t(UI_TEXT.common.signIn, lang)}</span>
      </MotionButton>
    );
  };

  const renderMobileAppBar = () => {
    const isMoreActive = MORE_SHEET_PAGES.has(activePage) || moreSheetOpen;
    return (
      <>
        <nav
          aria-label={lang === 'ar' ? 'شريط التنقل السفلي' : 'Android Bottom Navigation'}
          className="no-print lg:hidden fixed bottom-4 inset-x-4 mx-auto max-w-[440px] z-40 rounded-full bg-[#0B192C]/35 backdrop-blur-md backdrop-saturate-150 border border-white/40 ring-1 ring-slate-900/10 shadow-[0_12px_36px_rgba(7,17,31,0.24)] mb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 items-center h-[62px] px-2">
            {MOBILE_PRIMARY_TABS.map(({ id, icon: Icon }) => {
              const isActive = activePage === id && !moreSheetOpen;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-full transition-colors cursor-pointer"
                >
                  <span
                    className={`w-10 h-7 rounded-full inline-flex items-center justify-center transition-all ${
                      isActive
                        ? 'bg-emerald-500 text-[#0B192C] shadow-sm'
                        : 'text-white hover:bg-white/15 [filter:drop-shadow(0_1px_2px_rgba(7,17,31,0.55))]'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.25 : 1.95} />
                  </span>
                  <span
                    className={`text-[10px] leading-none whitespace-nowrap [text-shadow:0_1px_2px_rgba(7,17,31,0.65)] ${
                      isActive ? 'font-bold text-emerald-200' : 'font-semibold text-white'
                    }`}
                  >
                    {t(UI_TEXT.nav[id], lang)}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setMoreSheetOpen((prev) => !prev)}
              className="min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-full transition-colors cursor-pointer"
            >
              <span
                className={`w-10 h-7 rounded-full inline-flex items-center justify-center transition-all ${
                  isMoreActive
                    ? 'bg-emerald-500 text-[#0B192C] shadow-sm'
                    : 'text-white hover:bg-white/15 [filter:drop-shadow(0_1px_2px_rgba(7,17,31,0.55))]'
                }`}
              >
                <Grid2x2 className="w-[18px] h-[18px]" strokeWidth={isMoreActive ? 2.25 : 1.95} />
              </span>
              <span
                className={`text-[10px] leading-none whitespace-nowrap [text-shadow:0_1px_2px_rgba(7,17,31,0.65)] ${
                  isMoreActive ? 'font-bold text-emerald-200' : 'font-semibold text-white'
                }`}
              >
                {t(UI_TEXT.common.moreTools, lang)}
              </span>
            </button>
          </div>
        </nav>

        {/* Native Android-Style Bottom Sheet for All Modules & App Install */}
        <AnimatePresence>
          {moreSheetOpen && (
            <div className="no-print fixed inset-0 z-50 lg:hidden flex items-end">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMoreSheetOpen(false)}
                className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
              />
              <motion.section
                role="dialog"
                aria-modal="true"
                aria-label={t(UI_TEXT.common.allToolsTitle, lang)}
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.24, ease: EASE_EXPO }}
                className="relative z-10 w-full max-h-[82vh] bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl flex flex-col overflow-hidden pb-safe"
              >
                <div className="pt-3 pb-2 px-5 flex flex-col items-center border-b border-slate-100">
                  <div className="w-10 h-1.5 bg-slate-300 rounded-full mb-3" />
                  <div className="w-full flex items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-[#0B192C]">
                      {t(UI_TEXT.common.allToolsTitle, lang)}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setMoreSheetOpen(false)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
                      aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    {visibleNavItems.map(({ id, icon: Icon }) => {
                      const isActive = activePage === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleNav(id)}
                          className={`min-h-[54px] flex items-center gap-2.5 p-3 rounded-2xl border text-start transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#0B192C] text-white border-[#0B192C]'
                              : 'bg-slate-50 text-[#0B192C] border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 ${
                              isActive
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white border border-slate-200 text-[#0B192C]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="text-xs font-semibold leading-snug line-clamp-2">
                            {t(UI_TEXT.nav[id], lang)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setInvestorTier('micro_retail')}
                        className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          investorTier === 'micro_retail'
                            ? 'bg-amber-500 text-[#0B192C] border-amber-500'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'ar' ? 'مستثمر صغير 10K+' : 'Small 10K+'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvestorTier('enterprise_zone')}
                        className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          investorTier === 'enterprise_zone'
                            ? 'bg-[#0B192C] text-amber-300 border-[#0B192C]'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'ar' ? 'شركات ومصانع' : 'Enterprise'}</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <PWAInstallButton lang={lang} variant="compact" />
                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B192C] cursor-pointer"
                        aria-label={
                          theme === 'dark'
                            ? lang === 'ar'
                              ? 'التبديل إلى الوضع النهاري'
                              : 'Switch to Light Mode'
                            : lang === 'ar'
                              ? 'التبديل إلى الوضع الليلي'
                              : 'Switch to Dark Mode'
                        }
                      >
                        {theme === 'dark' ? (
                          <Sun className="w-4 h-4 text-amber-500" />
                        ) : (
                          <Moon className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onToggleLang();
                          setMoreSheetOpen(false);
                        }}
                        className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0B192C] cursor-pointer"
                      >
                        <Languages className="w-4 h-4" />
                        <span>{t(UI_TEXT.common.switchLang, lang)}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </motion.section>
            </div>
          )}
        </AnimatePresence>
      </>
    );
  };

  const renderGlobalOverlays = () => (
    <>
      <OfflineIndicator lang={lang} />
      <CommandPalette
        lang={lang}
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigate={handleNav}
        onToggleLang={onToggleLang}
      />
      {renderMobileAppBar()}
      <FloatingAIAssistant lang={lang} activePage={activePage} onNavigate={onNavigate} />
    </>
  );

  if (activePage === 'landing') {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {/* Clean 3-Zone Top Bar Contract */}
        <header className="no-print sticky top-0 z-30 bg-white/40 backdrop-blur-md backdrop-saturate-150 border-b border-white/50 shadow-[0_4px_20px_rgba(11,25,44,0.05)]">
          <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8 h-13 sm:h-16 flex items-center justify-between gap-2 sm:gap-5">
            <motion.button
              type="button"
              onClick={() => handleNav('landing')}
              whileTap={{ scale: 0.97 }}
              className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] rounded-md cursor-pointer"
            >
              <ZERRONMInvestLogo />
            </motion.button>

            <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-slate-700">
              {(['advisor', 'zones', 'incentives', 'compare', 'calculator'] as PageId[]).map(
                (navId) => (
                  <button
                    key={navId}
                    type="button"
                    onClick={() => handleNav(navId)}
                    className="hover:text-[#0B192C] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
                  >
                    {t(UI_TEXT.nav[navId], lang)}
                  </button>
                )
              )}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <div className="hidden sm:inline-flex">
                <PWAInstallButton lang={lang} variant="compact" />
              </div>
              <ExplainButton lang={lang} page={activePage} userName={user?.displayName ?? undefined} />

              {renderAccountBadge(true)}

              <MotionButton
                type="button"
                onClick={toggleTheme}
                title={
                  theme === 'dark'
                    ? lang === 'ar'
                      ? 'الوضع الفاتح'
                      : 'Light Mode'
                    : lang === 'ar'
                      ? 'الوضع الداكن'
                      : 'Dark Mode'
                }
                aria-label={
                  theme === 'dark'
                    ? lang === 'ar'
                      ? 'التبديل إلى الوضع الفاتح'
                      : 'Switch to Light Mode'
                    : lang === 'ar'
                      ? 'التبديل إلى الوضع الداكن'
                      : 'Switch to Dark Mode'
                }
                className="min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] inline-flex items-center justify-center text-slate-700 hover:text-[#0B192C] border border-slate-200 rounded-full transition-colors shrink-0 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </MotionButton>

              <MotionButton
                type="button"
                onClick={onToggleLang}
                className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-[#0B192C] border border-slate-200 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t(UI_TEXT.common.switchLang, lang)}</span>
                <span className="sm:hidden">{lang === 'ar' ? 'EN' : 'AR'}</span>
              </MotionButton>

              <MotionButton
                type="button"
                onClick={() => handleNav('advisor')}
                className="min-h-[36px] sm:min-h-[38px] px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold text-white bg-[#0B192C] hover:bg-[#13294B] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t(UI_TEXT.common.startAnalysis, lang)}
              </MotionButton>
            </div>
          </div>
        </header>

        <main className="flex-1 pb-24 lg:pb-0">{children}</main>

        {renderGlobalOverlays()}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Workstation Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-56 xl:w-64 shrink-0 bg-[#0B192C] text-slate-100 border-e border-slate-800 sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="focus-visible:outline-2 focus-visible:outline-white rounded-md cursor-pointer"
          >
            <ZERRONMInvestLogo light />
          </button>
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            title={lang === 'ar' ? 'بحث سريع (Ctrl+K)' : 'Quick Jump (Ctrl+K)'}
            className="min-h-[32px] px-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700 inline-flex items-center gap-1 text-[11px] font-mono-num cursor-pointer"
          >
            <Search className="w-3 h-3" />
            <span>⌘K</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          <div className="px-1">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setInvestorTier('micro_retail')}
                className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer ${
                  investorTier === 'micro_retail'
                    ? 'bg-amber-400 text-[#0B192C]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'مبتدئ 10K+' : 'Small 10K+'}
              </button>
              <button
                type="button"
                onClick={() => setInvestorTier('enterprise_zone')}
                className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer ${
                  investorTier === 'enterprise_zone'
                    ? 'bg-emerald-400 text-[#0B192C]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {lang === 'ar' ? 'شركات كبرى' : 'Enterprise'}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold text-amber-300/90">
              {lang === 'ar' ? 'ابدأ من هنا (الأساسيات)' : 'Start Here (Core Steps)'}
            </p>
            {ESSENTIAL_NAV_ITEMS.map(({ id, icon: Icon }) => {
              const isActive = activePage === id;
              return (
                <motion.button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  whileTap={{ scale: 0.985 }}
                  className={`relative w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'text-emerald-300'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebarActiveRail"
                      transition={SPRING_MAGNETIC}
                      className="absolute inset-0 rounded-xl bg-emerald-600/20 border border-emerald-500/35 pointer-events-none"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                    <span className="truncate">{t(UI_TEXT.nav[id], lang)}</span>
                  </span>
                </motion.button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-800/80 space-y-1">
            <button
              type="button"
              onClick={() => setExtraToolsExpanded((prev) => !prev)}
              className="w-full flex items-center justify-between px-3.5 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <span>
                {lang === 'ar' ? 'صفحات وبيانات إضافية' : 'More pages & data'}
              </span>
              <span>{extraToolsExpanded ? '−' : '+'}</span>
            </button>
            {extraToolsExpanded &&
              visibleExtraItems.map(({ id, icon: Icon }) => {
                const isActive = activePage === id;
                const isAccount = id === 'account';
                return (
                  <motion.button
                    key={id}
                    type="button"
                    onClick={() => handleNav(id)}
                    whileTap={{ scale: 0.985 }}
                    className={`relative w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'text-emerald-300'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sidebarActiveRail"
                        transition={SPRING_MAGNETIC}
                        className="absolute inset-0 rounded-xl bg-emerald-600/20 border border-emerald-500/35 pointer-events-none"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                      <span className="truncate">{t(UI_TEXT.nav[id], lang)}</span>
                    </span>
                    {isAccount && user && (
                      <span className="relative z-10 text-[10px] font-semibold text-emerald-300 shrink-0">
                        {lang === 'ar' ? 'متصل' : 'On'}
                      </span>
                    )}
                  </motion.button>
                );
              })}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-2.5">
          <PWAInstallButton lang={lang} variant="sidebar" />
          <MotionButton
            type="button"
            onClick={onToggleLang}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{t(UI_TEXT.common.switchLang, lang)}</span>
          </MotionButton>
          <p className="text-[11px] leading-relaxed text-slate-400">
            {t(UI_TEXT.common.platformDisclaimer, lang)}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: lang === 'ar' ? 300 : -300 }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? 300 : -300 }}
              transition={SPRING_SILK}
              className="relative w-72 max-w-[84vw] bg-[#0B192C] text-slate-100 h-full flex flex-col z-10 shadow-2xl"
            >
              <div className="h-14 px-5 flex items-center justify-between border-b border-slate-800">
                <ZERRONMInvestLogo light />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-300 hover:text-white rounded-lg cursor-pointer"
                  aria-label="Close navigation"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {visibleNavItems.map(({ id, icon: Icon }) => {
                  const isActive = activePage === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNav(id)}
                      className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/35'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-emerald-500/25 text-emerald-300' : 'bg-white/8 text-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.85} />
                      </span>
                      <span className="truncate">{t(UI_TEXT.navFull[id], lang)}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-800 space-y-2.5 pb-safe">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setInvestorTier('micro_retail')}
                    className={`py-1.5 px-2 rounded-lg cursor-pointer ${
                      investorTier === 'micro_retail'
                        ? 'bg-amber-400 text-[#0B192C]'
                        : 'text-slate-300'
                    }`}
                  >
                    {lang === 'ar' ? 'مبتدئ 10K+' : 'Small 10K+'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvestorTier('enterprise_zone')}
                    className={`py-1.5 px-2 rounded-lg cursor-pointer ${
                      investorTier === 'enterprise_zone'
                        ? 'bg-emerald-400 text-[#0B192C]'
                        : 'text-slate-300'
                    }`}
                  >
                    {lang === 'ar' ? 'شركات كبرى' : 'Enterprise'}
                  </button>
                </div>
                <PWAInstallButton lang={lang} variant="sidebar" />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-200 border border-slate-700 cursor-pointer"
                    aria-label={
                      theme === 'dark'
                        ? lang === 'ar'
                          ? 'الوضع الفاتح'
                          : 'Light Mode'
                        : lang === 'ar'
                          ? 'الوضع الداكن'
                          : 'Dark Mode'
                    }
                  >
                    {theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleLang}
                    className="flex-1 min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 cursor-pointer"
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>{t(UI_TEXT.common.switchLang, lang)}</span>
                  </button>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Workspace Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-13 sm:h-16 bg-white/40 backdrop-blur-md backdrop-saturate-150 border-b border-white/50 shadow-[0_4px_20px_rgba(11,25,44,0.05)] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center -ms-1 text-slate-700 hover:bg-slate-100 rounded-full cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden xl:inline whitespace-nowrap">
                {t(UI_TEXT.brand.subtitle, lang)}
              </span>
              <span className="text-slate-300 hidden xl:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-[#0B192C] truncate text-xs sm:text-sm lg:text-base">
                {t(UI_TEXT.navFull[activePage], lang)}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ExplainButton lang={lang} page={activePage} userName={user?.displayName ?? undefined} />
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden md:inline-flex min-h-[38px] items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0B192C] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'انتقال سريع' : 'Quick Jump'}</span>
              <span className="font-mono-num text-[10px] text-slate-400">Ctrl+K</span>
            </button>

            <PWAInstallButton lang={lang} variant="compact" />

            {renderAccountBadge(true)}

            <MotionButton
              type="button"
              onClick={toggleTheme}
              title={
                theme === 'dark'
                  ? lang === 'ar'
                    ? 'الوضع الفاتح'
                    : 'Light Mode'
                  : lang === 'ar'
                    ? 'الوضع الداكن'
                    : 'Dark Mode'
              }
              aria-label={
                theme === 'dark'
                  ? lang === 'ar'
                    ? 'التبديل إلى الوضع الفاتح'
                    : 'Switch to Light Mode'
                  : lang === 'ar'
                    ? 'التبديل إلى الوضع الداكن'
                    : 'Switch to Dark Mode'
              }
              className="min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] inline-flex items-center justify-center text-slate-700 hover:text-[#0B192C] border border-slate-200 rounded-full transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </MotionButton>

            <MotionButton
              type="button"
              onClick={onToggleLang}
              className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-[#0B192C] border border-slate-200 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t(UI_TEXT.common.switchLang, lang)}</span>
              <span className="sm:hidden">{lang === 'ar' ? 'EN' : 'AR'}</span>
            </MotionButton>
          </div>
        </header>

        <main className="flex-1 px-3 sm:px-6 lg:px-7 xl:px-8 py-4 sm:py-6 max-w-[1400px] w-full mx-auto min-w-0">
          {children}
        </main>

        <footer className="no-print border-t border-slate-200 bg-white px-4 sm:px-8 pt-4 pb-28 lg:pb-6">
          <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{t(UI_TEXT.common.platformDisclaimer, lang)}</span>
            </div>
            <span className="whitespace-nowrap font-mono-num">
              SCZone · JAFZA
            </span>
          </div>
        </footer>
      </div>

      {renderGlobalOverlays()}
    </div>
  );
};
