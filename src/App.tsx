/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import CoverPage from './pages/CoverPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { PageTransition } from './components/MotionPrimitives';
import { PageSkeleton } from './components/PageSkeleton';
import { isHeroSheetArmed } from './utils/heroEntrance';
import { AIChatProvider } from './context/AIChatContext';
import { AuthProvider } from './context/AuthContext';
import { ExplainProvider } from './context/ExplainContext';
import { CatalogProvider } from './context/CatalogContext';
import { InvestorProfileProvider } from './context/InvestorProfileContext';
import { ThemeProvider } from './context/ThemeContext';
import {
  type SavedAssessmentRecord,
  type SavedComparisonRecord,
  type SavedProjectRecord,
} from './firebase';










import { LandingPage } from './pages/LandingPage';



import { UI_TEXT } from './i18n/translations';
import { CalculatorSeedConfig, Language, PageId } from './types';

// Every route except the landing page is split out, so the first paint of the app
// never waits for a chart library it does not need yet.
const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const AdvisorPage = lazy(() => import('./pages/AdvisorPage').then((m) => ({ default: m.AdvisorPage })));
const AssistantPage = lazy(() => import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const BeginnerGuidePage = lazy(() => import('./pages/BeginnerGuidePage').then((m) => ({ default: m.BeginnerGuidePage })));
const CalculatorPage = lazy(() => import('./pages/CalculatorPage').then((m) => ({ default: m.CalculatorPage })));
const ComparePage = lazy(() => import('./pages/ComparePage').then((m) => ({ default: m.ComparePage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const IncentivesPage = lazy(() => import('./pages/IncentivesPage').then((m) => ({ default: m.IncentivesPage })));
const IndicatorsPage = lazy(() => import('./pages/IndicatorsPage').then((m) => ({ default: m.IndicatorsPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const ZonesPage = lazy(() => import('./pages/ZonesPage').then((m) => ({ default: m.ZonesPage })));

const VALID_PAGES = new Set<PageId>([
  'landing',
  'advisor',
  'dashboard',
  'zones',
  'incentives',
  'compare',
  'simulator',
  'reports',
  'indicators',
  'calculator',
  'assistant',
  'account',
  'glossary',
  'settings',
  'admin',
]);

function readPageFromHash(): PageId {
  if (typeof window === 'undefined') return 'landing';
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  // '#home' is his homepage. Every page id keeps working as before.
  if (raw === 'home' || raw === '') return 'landing';
  return VALID_PAGES.has(raw as PageId) ? (raw as PageId) : 'landing';
}

/**
 * The cover is its own route: the bare origin ('' or '#/') shows it, and every
 * other hash shows the app. It is never a page id, so no nav item can land on it
 * by accident, and the only way off it is the button, which goes to '#home'.
 */
function isCoverHash(): boolean {
  if (typeof window === 'undefined') return false;
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return raw === '';
}

function readInitialLang(): Language {
  if (typeof window === 'undefined') return 'ar';
  try {
    const saved =
      window.localStorage.getItem('zerronm_invest_lang') ??
      window.localStorage.getItem('investiq_lang');
    return saved === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

function AppShell() {
  const [lang, setLang] = useState<Language>(readInitialLang);
  const [activePage, setActivePage] = useState<PageId>(readPageFromHash);
  const [showCover, setShowCover] = useState<boolean>(isCoverHash);
  const [loadedProject, setLoadedProject] = useState<SavedProjectRecord | null>(null);
  const [loadedComparison, setLoadedComparison] = useState<SavedComparisonRecord | null>(null);
  const [loadedAssessment, setLoadedAssessment] = useState<SavedAssessmentRecord | null>(null);
  const [calculatorSeed, setCalculatorSeed] = useState<{
    config: CalculatorSeedConfig;
    seq: number;
  } | null>(null);
  const [assistantSeed, setAssistantSeed] = useState<{
    prompt: string;
    seq: number;
  } | null>(null);
  const [advisorViewSeed, setAdvisorViewSeed] = useState<{
    mode: 'analysis' | 'simulator' | 'report';
    seq: number;
  } | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('zerronm_invest_lang', lang);
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }, [lang]);

  useEffect(() => {
    const pageTitle = UI_TEXT.navFull[activePage]?.[lang] ?? UI_TEXT.brand.name;
    document.title = `${pageTitle} | ${UI_TEXT.brand.name}`;
  }, [activePage, lang]);

  useEffect(() => {
    const handleHashChange = () => {
      setShowCover(isCoverHash());
      const next = readPageFromHash();
      setActivePage(next);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleToggleLang = () => {
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  const handleNavigate = (page: PageId) => {
    if (page === 'advisor') {
      setAdvisorViewSeed(null);
    }
    setActivePage(page);
    if (typeof window !== 'undefined') {
      const targetHash = page === 'landing' ? '#home' : `#${page}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenProjectInCalculator = (proj: SavedProjectRecord) => {
    setLoadedProject(proj);
    handleNavigate('calculator');
  };

  const handleOpenSeedInCalculator = (config: CalculatorSeedConfig) => {
    setLoadedProject(null);
    setCalculatorSeed((prev) => ({ config, seq: (prev?.seq ?? 0) + 1 }));
    handleNavigate('calculator');
  };

  const handleOpenComparisonInCompare = (cmp: SavedComparisonRecord) => {
    setLoadedComparison(cmp);
    handleNavigate('compare');
  };

  const handleOpenAssessmentInAdvisor = (asmt: SavedAssessmentRecord) => {
    setLoadedAssessment(asmt);
    handleNavigate('advisor');
  };

  const handleOpenPromptInAssistant = (prompt: string) => {
    setAssistantSeed((prev) => ({ prompt, seq: (prev?.seq ?? 0) + 1 }));
    handleNavigate('assistant');
  };

  const handleOpenAdvisorMode = (mode: 'analysis' | 'simulator' | 'report') => {
    if (mode === 'simulator') {
      handleNavigate('simulator');
      return;
    }
    if (mode === 'report') {
      handleNavigate('reports');
      return;
    }
    setAdvisorViewSeed((prev) => ({ mode, seq: (prev?.seq ?? 0) + 1 }));
    setActivePage('advisor');
    if (typeof window !== 'undefined') {
      if (window.location.hash !== '#advisor') {
        window.location.hash = '#advisor';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case 'landing':
        return (
          <LandingPage
            lang={lang}
            onNavigate={handleNavigate}
            onOpenAdvisorMode={handleOpenAdvisorMode}
          />
        );
      case 'advisor':
        return (
          <AdvisorPage
            lang={lang}
            loadedAssessment={loadedAssessment}
            onAssessmentSaved={setLoadedAssessment}
            onNavigate={handleNavigate}
            onOpenInCalculator={handleOpenSeedInCalculator}
            onOpenInAssistant={handleOpenPromptInAssistant}
            initialViewMode={advisorViewSeed}
          />
        );
      case 'simulator':
        return (
          <AdvisorPage
            lang={lang}
            loadedAssessment={loadedAssessment}
            onAssessmentSaved={setLoadedAssessment}
            onNavigate={handleNavigate}
            onOpenInCalculator={handleOpenSeedInCalculator}
            onOpenInAssistant={handleOpenPromptInAssistant}
            initialViewMode={{ mode: 'simulator', seq: 99999 }}
          />
        );
      case 'reports':
        return (
          <ReportsPage
            lang={lang}
            onNavigate={handleNavigate}
            onOpenInCalculator={handleOpenSeedInCalculator}
          />
        );
      case 'dashboard':
        return (
          <DashboardPage
            lang={lang}
            onNavigate={handleNavigate}
            onOpenAdvisorMode={handleOpenAdvisorMode}
            onLoadProject={handleOpenProjectInCalculator}
            onLoadComparison={handleOpenComparisonInCompare}
            onLoadAssessment={handleOpenAssessmentInAdvisor}
            onOpenSeedInCalculator={handleOpenSeedInCalculator}
          />
        );
      case 'zones':
        return <ZonesPage lang={lang} onNavigate={handleNavigate} />;
      case 'incentives':
        return <IncentivesPage lang={lang} />;
      case 'compare':
        return (
          <ComparePage
            lang={lang}
            loadedComparison={loadedComparison}
            onComparisonSaved={setLoadedComparison}
            onNavigate={handleNavigate}
          />
        );
      case 'indicators':
        return <IndicatorsPage lang={lang} />;
      case 'calculator':
        return (
          <CalculatorPage
            lang={lang}
            loadedProject={loadedProject}
            onProjectSaved={setLoadedProject}
            seedConfig={calculatorSeed}
            onNavigate={handleNavigate}
          />
        );
      case 'glossary':
        return (
          <BeginnerGuidePage
            lang={lang}
            onNavigate={handleNavigate}
          />
        );
      case 'assistant':
        return (
          <AssistantPage
            lang={lang}
            initialPromptSeed={assistantSeed}
            onNavigate={handleNavigate}
          />
        );
      case 'account':
        return (
          <AccountPage
            lang={lang}
            onNavigate={handleNavigate}
            onLoadProject={handleOpenProjectInCalculator}
            onLoadComparison={handleOpenComparisonInCompare}
            onLoadAssessment={handleOpenAssessmentInAdvisor}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            lang={lang}
            onToggleLang={handleToggleLang}
            onNavigate={handleNavigate}
          />
        );
      case 'admin':
        return <AdminPage lang={lang} onNavigate={handleNavigate} />;
    }
  };

  if (showCover) {
    return (
      <CoverPage
        lang={lang}
        onEnter={() => {
          setShowCover(false);
          setActivePage('landing');
          if (typeof window !== 'undefined') {
            window.location.hash = '#home';
            window.scrollTo(0, 0);
          }
        }}
      />
    );
  }

  return (
    <AuthProvider lang={lang}>
      <ExplainProvider>
      <CatalogProvider>
        <InvestorProfileProvider>
          <AIChatProvider lang={lang} activePage={activePage}>
            <Layout
              lang={lang}
              onToggleLang={handleToggleLang}
              activePage={activePage}
              onNavigate={handleNavigate}
            >
              <Suspense fallback={isHeroSheetArmed() ? null : <PageSkeleton lang={lang} />}>
                <PageTransition pageKey={activePage}>{renderPage()}</PageTransition>
              </Suspense>
            </Layout>
          </AIChatProvider>
        </InvestorProfileProvider>
      </CatalogProvider>
      </ExplainProvider>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <AppShell />
        </MotionConfig>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
