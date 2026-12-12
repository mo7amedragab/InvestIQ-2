import { formatMoney } from '../utils/money';
import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { ELIGIBLE_ACTIVITIES_DATA } from '../data/researchData';
import { DEFAULT_PRIORITIES } from '../engine/decisionEngine';
import { UI_TEXT } from '../i18n/translations';
import { answerFromKnowledgeBase, navLabelFor } from '../engine/knowledgeAssistant';
import { FactSplitPayload, InvestorPriorityKey, Language, PageId, WebSourceLink } from '../types';
import { useInvestorProfile } from './InvestorProfileContext';
import { useAuth } from './AuthContext';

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
  /** External links returned by live web search; never mixed with the grounded sources. */
  webSources?: WebSourceLink[];
  factSplit?: FactSplitPayload;
  isError?: boolean;
  /** 'local' means the answer came from the in-app verified knowledge base, not the hosted model. */
  answerMode?: 'gemini' | 'local';
  /** Short, visible reason the local engine answered instead of the hosted model. */
  fallbackNote?: string;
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
      'Comprehensive comparative executive guidance covering strategy, legality, costs, markets, and operations across SCZone and JAFZA',
  },
  {
    id: 'tax_customs',
    label: { ar: 'الضرائب والجمارك', en: 'Tax & Customs' },
    lensInstruction:
      'Detailed active vs historical tax, VAT, customs exemptions, domestic component duties, and Qualifying Free Zone Person rules',
  },
  {
    id: 'feasibility',
    label: { ar: 'الجدوى والتكاليف', en: 'Feasibility & Costs' },
    lensInstruction:
      'Practical financial modeling guidance (NPV, IRR, ROI, Payback, CAPEX/OpEx, land usufruct vs lease, Cabinet energy/utility relief)',
  },
  {
    id: 'markets_sectors',
    label: { ar: 'الأسواق والتوطين', en: 'Markets & Sectors' },
    lensInstruction:
      'Sector localization across the 8 activity profiles, 4 SCZone industrial sub-zones, JAFZA Sea-Air Corridor, and FTA market reach',
  },
  {
    id: 'indicators',
    label: { ar: 'المؤشرات والأرقام', en: 'Economic Data' },
    lensInstruction:
      'Verified economic indicators, strict metric definition separation, cumulative sub-zone figures, and transparent disclosure of unavailable data',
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
  const { profile } = useInvestorProfile();
  const { user } = useAuth();
  const [focusMode, setFocusMode] = useState<FocusModeId>('general');
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastFailedQuery, setLastFailedQuery] = useState<string | null>(null);

  // 'local' means no hosted model is configured, so questions are answered from
  // the verified in-app knowledge base without a failing network call.
  const [engineMode, setEngineMode] = useState<'unknown' | 'gemini' | 'local'>('unknown');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/ai/status');
        if (!res.ok) throw new Error('status unavailable');
        const data = (await res.json()) as { geminiConfigured?: boolean };
        if (!cancelled) setEngineMode(data.geminiConfigured ? 'gemini' : 'local');
      } catch {
        if (!cancelled) setEngineMode('local');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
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
      const activityObj = ELIGIBLE_ACTIVITIES_DATA.find((a) => a.id === profile.activityId);
      const priorityWeights = { ...DEFAULT_PRIORITIES, ...(profile.priorities ?? {}) };
      const topPriorities = (Object.keys(priorityWeights) as InvestorPriorityKey[])
        .filter((k) => priorityWeights[k] >= 4)
        .map((k) => `${UI_TEXT.priorities[k]?.en ?? k} (${priorityWeights[k]}/5)`)
        .join(', ');
      const signedInName =
        user?.displayName ||
        user?.email?.split('@')[0] ||
        (profile as { displayName?: string } | null)?.displayName ||
        '';
      const userName = signedInName.trim().split(' ')[0] || '';
      const investorProfileSummary = [
        profile.projectName.trim() ? `Project="${profile.projectName.trim()}"` : '',
        `Activity="${activityObj?.label.en ?? profile.activityId}"`,
        `CAPEX=${formatMoney(profile.capexUsd, profile.currency, 'en')}`,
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

      setMessages((prev) => [...prev, userMsg]);
      setInput('');

      if (engineMode === 'local') {
        const local = answerFromKnowledgeBase(trimmed, lang);
        setMessages((prev) => [
          ...prev,
          {
            id: `kb-${Date.now()}`,
            role: 'assistant',
            headline: local.headline,
            summary: local.summary,
            text: local.text,
            dataGapDisclosure: local.dataGapDisclosure,
            recommendedAction: local.recommendedPage
              ? { pageId: local.recommendedPage, label: navLabelFor(local.recommendedPage, lang) }
              : undefined,
            keyHighlights: local.keyHighlights,
            followUps: local.followUps,
            sources: local.sources,
            answerMode: 'local',
            fallbackNote:
              lang === 'ar'
                ? 'الإجابة من قاعدة المعرفة داخل التطبيق (مفيش مفتاح موديل مفعّل).'
                : 'Answered from the in-app knowledge base (no model key configured).',
            replyStyle: local.replyStyle,
          },
        ]);
        setLastFailedQuery(null);
        return;
      }

      setIsLoading(true);

      try {
        // Never leave the investor watching a spinner: if the hosted model has not
        // answered in 15s, abandon it and answer from the verified knowledge base.
        const controller = new AbortController();
        const clientTimer = setTimeout(() => controller.abort(), 28000);
        const response = await fetch('/api/ai/chat', {
          signal: controller.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: trimmed,
            lang,
            currentPage: activePage,
            focusArea: selectedFocus?.lensInstruction || '',
            investorProfileSummary,
            userName,
            history: historySnapshot,
          }),
        });

        clearTimeout(clientTimer);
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
          // Hosted model unavailable: log exactly why, then answer locally.
          console.warn(
            '[assistant] hosted model failed',
            response.status,
            data.message || '(no message)',
            (data as { diagnostics?: unknown }).diagnostics
          );
          const reason = `${response.status}${data.message ? ` · ${data.message}` : ''}`;
          const local = answerFromKnowledgeBase(trimmed, lang);
          setLastFailedQuery(null);
          setMessages((prev) => [
            ...prev,
            {
              id: `kb-${Date.now()}`,
              role: 'assistant',
              headline: local.headline,
              summary: local.summary,
              text: local.text,
              dataGapDisclosure: local.dataGapDisclosure,
              recommendedAction: local.recommendedPage
                ? { pageId: local.recommendedPage, label: navLabelFor(local.recommendedPage, lang) }
                : undefined,
              keyHighlights: local.keyHighlights,
              followUps: local.followUps,
              sources: local.sources,
              answerMode: 'local',
              fallbackNote:
                lang === 'ar'
                  ? `الإجابة من قاعدة المعرفة — الموديل مردّش (${reason}).`
                  : `Answered from the knowledge base; the model did not answer (${reason}).`,
              replyStyle: local.replyStyle,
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
            webSources: Array.isArray(data.webSources)
              ? data.webSources.filter((item) => item && typeof item.uri === 'string' && item.uri.trim())
              : [],
            factSplit: data.factSplit,
          },
        ]);
      } catch (error) {
        const aborted = error instanceof Error && error.name === 'AbortError';
        console.warn('[assistant] hosted call failed', aborted ? 'aborted after 28s' : String(error));
        const local = answerFromKnowledgeBase(trimmed, lang);
        setLastFailedQuery(null);
        setMessages((prev) => [
          ...prev,
          {
            id: `kb-${Date.now()}`,
            role: 'assistant',
            headline: local.headline,
            summary: local.summary,
            text: local.text,
            dataGapDisclosure: local.dataGapDisclosure,
            recommendedAction: local.recommendedPage
              ? { pageId: local.recommendedPage, label: navLabelFor(local.recommendedPage, lang) }
              : undefined,
            keyHighlights: local.keyHighlights,
            followUps: local.followUps,
            sources: local.sources,
            answerMode: 'local',
            fallbackNote:
              lang === 'ar'
                ? aborted
                  ? 'الإجابة من قاعدة المعرفة — الموديل اتأخر أكتر من ٢٨ ثانية.'
                  : 'الإجابة من قاعدة المعرفة — تعذر الوصول للموديل.'
                : aborted
                  ? 'Answered from the knowledge base; the model took longer than 28s.'
                  : 'Answered from the knowledge base; the model was unreachable.',
            replyStyle: local.replyStyle,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [activePage, engineMode, focusMode, isLoading, lang, messages, profile]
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
