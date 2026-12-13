import React, { createContext, useCallback, useContext, useState } from 'react';
import { ELIGIBLE_ACTIVITIES_DATA } from '../data/researchData';
import { DEFAULT_PRIORITIES } from '../engine/decisionEngine';
import { UI_TEXT } from '../i18n/translations';
import { FactSplitPayload, InvestorPriorityKey, Language, PageId, WebSourceLink } from '../types';
import { useAuth } from './AuthContext';
import { useInvestorProfile } from './InvestorProfileContext';
import { aiFetch } from '../lib/aiFetch';

export type FocusModeId =
  | 'general'
  | 'tax_customs'
  | 'feasibility'
  | 'markets_sectors'
  | 'indicators';

export interface RecommendedAction {
  pageId: PageId;
  label: string;
}

export type ReplyStyle = 'conversational' | 'focused' | 'comprehensive';

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  replyStyle?: ReplyStyle;
  headline?: string;
  summary?: string;
  text: string;
  investorGuidance?: string;
  dataGapDisclosure?: string;
  recommendedAction?: RecommendedAction;
  keyHighlights?: string[];
  followUps?: string[];
  sources?: string[];
  webSources?: WebSourceLink[];
  factSplit?: FactSplitPayload;
  isError?: boolean;
}

export const AI_FOCUS_MODES: {
  id: FocusModeId;
  label: { ar: string; en: string };
  lensInstruction: string;
}[] = [
  {
    id: 'general',
    label: { ar: 'استشارة شاملة', en: 'Full Advisory' },
    lensInstruction:
      'Comprehensive comparative executive guidance covering strategy, legality, costs, and official regulated instruments for the active investor track',
  },
  {
    id: 'tax_customs',
    label: { ar: 'الضرائب والجمارك', en: 'Tax & Customs' },
    lensInstruction:
      'Detailed active vs historical tax, VAT, T-Bill withholding tax, customs exemptions, domestic component duties, and Qualifying Free Zone Person rules',
  },
  {
    id: 'feasibility',
    label: { ar: 'الجدوى والعوائد', en: 'Feasibility & Yields' },
    lensInstruction:
      'Practical financial modeling guidance (regulated yields, inflation impact, NPV, IRR, ROI, Payback, CAPEX/OpEx, land usufruct vs lease)',
  },
  {
    id: 'markets_sectors',
    label: { ar: 'الأسواق والأدوات', en: 'Markets & Channels' },
    lensInstruction:
      'Official investment channels for small investors (CBE banks, FRA funds, MSMEDA) plus industrial localization across SCZone and JAFZA',
  },
  {
    id: 'indicators',
    label: { ar: 'المؤشرات والمصادر', en: 'Verified Indicators' },
    lensInstruction:
      'Verified economic indicators, live official search citations, strict metric separation, and transparent disclosure of unavailable data',
  },
];

interface AIChatContextValue {
  messages: AIChatMessage[];
  focusMode: FocusModeId;
  input: string;
  isLoading: boolean;
  lastFailedQuery: string | null;
  drawerOpen: boolean;
  setDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleDrawer: () => void;
  setFocusMode: React.Dispatch<React.SetStateAction<FocusModeId>>;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  submitQuery: (queryText: string) => Promise<void>;
  resetChat: () => void;
  loadSavedThread: (
    savedMessages: { role: 'user' | 'assistant'; text: string; timestamp?: number }[],
    mode?: FocusModeId
  ) => void;
  openDrawerWithPrompt: (prompt: string) => void;
  seedInputText: (prompt: string) => void;
}

const AIChatContext = createContext<AIChatContextValue | undefined>(undefined);

export const AIChatProvider: React.FC<{
  lang: Language;
  activePage: PageId;
  children: React.ReactNode;
}> = ({ lang, activePage, children }) => {
  const { user } = useAuth();
  const { investorTier, profile, microProfile } = useInvestorProfile();
  const [focusMode, setFocusMode] = useState<FocusModeId>('general');
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastFailedQuery, setLastFailedQuery] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  const resetChat = useCallback(() => {
    if (isLoading) return;
    setMessages([]);
    setLastFailedQuery(null);
    setInput('');
  }, [isLoading]);

  const seedInputText = useCallback((prompt: string) => {
    setInput(prompt);
  }, []);

  const openDrawerWithPrompt = useCallback((prompt: string) => {
    setInput(prompt);
    setDrawerOpen(true);
  }, []);

  const loadSavedThread = useCallback(
    (
      savedMessages: { role: 'user' | 'assistant'; text: string; timestamp?: number }[],
      mode?: FocusModeId
    ) => {
      if (isLoading) return;
      if (mode) setFocusMode(mode);
      setMessages(
        savedMessages.map((m, idx) => ({
          id: `loaded-${idx}-${m.timestamp ?? Date.now()}`,
          role: m.role,
          replyStyle: m.role === 'assistant' ? 'focused' : undefined,
          text: m.text,
        }))
      );
      setLastFailedQuery(null);
    },
    [isLoading]
  );

  const submitQuery = useCallback(
    async (queryText: string) => {
      const trimmed = queryText.trim();
      if (!trimmed || isLoading) return;

      setLastFailedQuery(null);
      const userMsg: AIChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };

      const historySnapshot = messages
        .filter((m) => !m.isError && m.id !== 'welcome')
        .slice(-8)
        .map((m) => ({
          role: m.role,
          text: [m.summary, m.text].filter(Boolean).join('\n'),
        }));

      const selectedFocus = AI_FOCUS_MODES.find((f) => f.id === focusMode);

      let investorProfileSummary = '';
      if (investorTier === 'micro_retail') {
        investorProfileSummary = [
          `Track=Small/Beginner`,
          microProfile.investorName.trim() ? `Name="${microProfile.investorName.trim()}"` : '',
          microProfile.budgetAmount > 0
            ? `Budget=${microProfile.budgetAmount.toLocaleString('en-US')} ${microProfile.currency}`
            : 'Budget=Not entered yet',
          `Goal=${microProfile.goal}`,
          `Liquidity=${microProfile.liquidityNeed}`,
          `Risk=${microProfile.riskTolerance}`,
          `ShariaOnly=${microProfile.wantsIslamicSharia}`,
          microProfile.businessIdea.trim()
            ? `Idea="${microProfile.businessIdea.trim().slice(0, 120)}"`
            : '',
        ]
          .filter(Boolean)
          .join('; ')
          .slice(0, 600);
      } else {
        const activityObj = ELIGIBLE_ACTIVITIES_DATA.find((a) => a.id === profile.activityId);
        const priorityWeights = { ...DEFAULT_PRIORITIES, ...(profile.priorities ?? {}) };
        const topPriorities = (Object.keys(priorityWeights) as InvestorPriorityKey[])
          .filter((k) => priorityWeights[k] >= 4)
          .map((k) => `${UI_TEXT.priorities[k]?.en ?? k} (${priorityWeights[k]}/5)`)
          .join(', ');
        investorProfileSummary = [
          profile.projectName.trim() ? `Project="${profile.projectName.trim()}"` : '',
          `Activity="${activityObj?.label.en ?? profile.activityId}"`,
          profile.capexUsd > 0
            ? `CAPEX=$${profile.capexUsd.toLocaleString('en-US')} (${profile.currency ?? 'USD'})`
            : 'CAPEX=Not entered yet',
          `Scale=${profile.projectScale ?? 'large'}`,
          `Jobs=${profile.expectedJobs}`,
          `Markets=[${profile.targetMarkets.join(', ')}]`,
          profile.productsServices?.trim()
            ? `Products="${profile.productsServices.trim().slice(0, 90)}"`
            : '',
          topPriorities ? `TopPriorities=[${topPriorities}]` : '',
        ]
          .filter(Boolean)
          .join('; ')
          .slice(0, 600);
      }

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsLoading(true);

      // The signed-in Google account is the only source of the investor's name.
      // There is no settings field for it, so recognition works from the first
      // message after sign-in.
      const signedInName =
        user?.displayName || user?.email?.split('@')[0] || '';
      const userName = signedInName.trim().split(' ')[0] || '';

      try {
        const response = await aiFetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: trimmed,
            lang,
            currentPage: activePage,
            investorTier,
            focusArea: selectedFocus?.lensInstruction || '',
            investorProfileSummary,
            userName,
            history: historySnapshot,
          }),
        });

        const data = (await response.json()) as {
          replyStyle?: ReplyStyle;
          headline?: string;
          summary?: string;
          answer?: string;
          investorGuidance?: string;
          dataGapDisclosure?: string;
          recommendedAction?: RecommendedAction;
          keyHighlights?: string[];
          followUps?: string[];
          sources?: string[];
          webSources?: WebSourceLink[];
          factSplit?: FactSplitPayload;
          message?: string;
        };

        if (!response.ok) {
          const errText =
            data.message ||
            (lang === 'ar'
              ? 'تعذر الاتصال بخدمة الذكاء الاصطناعي حاليًا.'
              : 'Unable to reach Gemini AI service right now.');
          setLastFailedQuery(trimmed);
          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              role: 'assistant',
              text: errText,
              isError: true,
            },
          ]);
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            replyStyle: data.replyStyle,
            headline: data.headline,
            summary: data.summary,
            text: data.answer || '',
            investorGuidance: data.investorGuidance,
            dataGapDisclosure:
              typeof data.dataGapDisclosure === 'string' ? data.dataGapDisclosure.trim() : '',
            recommendedAction: data.recommendedAction,
            keyHighlights: Array.isArray(data.keyHighlights) ? data.keyHighlights : [],
            followUps: Array.isArray(data.followUps) ? data.followUps : [],
            sources: Array.isArray(data.sources) ? data.sources : [],
            webSources: Array.isArray(data.webSources) ? data.webSources : [],
            factSplit: data.factSplit,
          },
        ]);
      } catch (error) {
        const msg =
          error instanceof Error
            ? error.message
            : lang === 'ar'
              ? 'حدث خطأ في الشبكة أثناء الاتصال بالخادم.'
              : 'Network error while contacting server.';
        setLastFailedQuery(trimmed);
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: msg,
            isError: true,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [activePage, focusMode, investorTier, isLoading, lang, messages, microProfile, profile, user]
  );

  return (
    <AIChatContext.Provider
      value={{
        messages,
        focusMode,
        input,
        isLoading,
        lastFailedQuery,
        drawerOpen,
        setDrawerOpen,
        toggleDrawer,
        setFocusMode,
        setInput,
        submitQuery,
        resetChat,
        loadSavedThread,
        openDrawerWithPrompt,
        seedInputText,
      }}
    >
      {children}
    </AIChatContext.Provider>
  );
};

export function useAIChat() {
  const ctx = useContext(AIChatContext);
  if (!ctx) {
    throw new Error('useAIChat must be used within AIChatProvider');
  }
  return ctx;
}
