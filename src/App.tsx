/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { PageTransition } from './components/MotionPrimitives';
import { AIChatProvider } from './context/AIChatContext';
import { AuthProvider } from './context/AuthContext';
import { InvestorProfileProvider } from './context/InvestorProfileContext';
import {
  type SavedAssessmentRecord,
  type SavedComparisonRecord,
  type SavedProjectRecord,
} from './firebase';
import { AccountPage } from './pages/AccountPage';
import { AdvisorPage } from './pages/AdvisorPage';
import { AssistantPage } from './pages/AssistantPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { ComparePage } from './pages/ComparePage';
import { DashboardPage } from './pages/DashboardPage';
import { IncentivesPage } from './pages/IncentivesPage';
import { IndicatorsPage } from './pages/IndicatorsPage';
import { LandingPage } from './pages/LandingPage';
import { ZonesPage } from './pages/ZonesPage';
import { UI_TEXT } from './i18n/translations';
import { CalculatorSeedConfig, Language, PageId } from './types';

const VALID_PAGES = new Set<PageId>([
  'landing',
  'advisor',
  'dashboard',
  'zones',
  'incentives',
  'compare',
  'indicators',
  'calculator',
  'assistant',
  'account',
]);

function readPageFromHash(): PageId {
  if (typeof window === 'undefined') return 'landing';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as PageId;
  return VALID_PAGES.has(raw) ? raw : 'landing';
}

function readInitialLang(): Language {
  if (typeof window === 'undefined') return 'ar';
  try {
    const saved = window.localStorage.getItem('investiq_lang');
    return saved === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

function AppShell() {
  const [lang, setLang] = useState<Language>(readInitialLang);
  const [activePage, setActivePage] = useState<PageId>(readPageFromHash);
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

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('investiq_lang', lang);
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
    setActivePage(page);
    if (typeof window !== 'undefined') {
      const targetHash = `#${page}`;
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

  const renderPage = () => {
    switch (activePage) {
      case 'landing':
        return <LandingPage lang={lang} onNavigate={handleNavigate} />;
      case 'advisor':
        return (
          <AdvisorPage
            lang={lang}
            loadedAssessment={loadedAssessment}
            onAssessmentSaved={setLoadedAssessment}
            onNavigate={handleNavigate}
            onOpenInCalculator={handleOpenSeedInCalculator}
            onOpenInAssistant={handleOpenPromptInAssistant}
          />
        );
      case 'dashboard':
        return (
          <DashboardPage
            lang={lang}
            onNavigate={handleNavigate}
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
    }
  };

  return (
    <AuthProvider lang={lang}>
      <InvestorProfileProvider>
        <AIChatProvider lang={lang} activePage={activePage}>
          <Layout
            lang={lang}
            onToggleLang={handleToggleLang}
            activePage={activePage}
            onNavigate={handleNavigate}
          >
            <PageTransition pageKey={activePage}>{renderPage()}</PageTransition>
          </Layout>
        </AIChatProvider>
      </InvestorProfileProvider>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppShell />
      </MotionConfig>
    </ErrorBoundary>
  );
}
