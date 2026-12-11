import React, { createContext, useCallback, useContext, useState } from 'react';
import { ELIGIBLE_ACTIVITIES_DATA } from '../data/researchData';
import { DEFAULT_PRIORITIES } from '../engine/decisionEngine';
import { UI_TEXT } from '../i18n/translations';
import { FactSplitPayload, InvestorPriorityKey, Language, PageId } from '../types';
import { useInvestorProfile } from './InvestorProfileContext';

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
      'Natural general-purpose chat. Answer only the exact question asked; do not assume a comparison, project analysis, customs/tax transaction, or incentive request. Ask one short clarifying question when the request is vague.',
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
        .slice(-6)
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
      const investorProfileSummary = [
        profile.projectName.trim() ? `Project="${profile.projectName.trim()}"` : '',
        `Activity="${activityObj?.label.en ?? profile.activityId}"`,
        `CAPEX=$${profile.capexUsd.toLocaleString('en-US')} (${profile.currency ?? 'USD'})`,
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
      setIsLoading(true);

      try {
        const response = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: trimmed,
            lang,
            currentPage: activePage,
            focusArea: selectedFocus?.lensInstruction || '',
            investorProfileSummary,
            history: historySnapshot,
          }),
        });

        if (!response.ok) {
          const errorData = (await response.json().catch(() => ({}))) as { message?: string };
          const errText =
            errorData.message ||
            (lang === 'ar'
              ? 'تعذر الاتصال بخدمة الذكاء الاصطناعي حاليًا.'
              : 'Unable to reach Gemini AI service right now.');
          setLastFailedQuery(trimmed);
          setMessages((prev) => [
            ...prev,
            { id: `err-${Date.now()}`, role: 'assistant', text: errText, isError: true },
          ]);
          return;
        }

        if (!response.body) {
          throw new Error(lang === 'ar' ? 'المتصفح لم يتمكن من قراءة الرد المتدفق.' : 'Streaming response is unavailable.');
        }

        const assistantId = `a-${Date.now()}`;
        setMessages((prev) => [...prev, { id: assistantId, role: 'assistant', text: '' }]);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let completed = false;

        const applyFinalData = (data: {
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
          factSplit?: FactSplitPayload;
        }) => {
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantId
                ? {
                    ...message,
                    replyStyle: data.replyStyle,
                    headline: data.headline,
                    summary: data.summary,
                    text: data.answer || message.text,
                    investorGuidance: data.investorGuidance,
                    dataGapDisclosure:
                      typeof data.dataGapDisclosure === 'string' ? data.dataGapDisclosure.trim() : '',
                    recommendedAction: data.recommendedAction,
                    keyHighlights: Array.isArray(data.keyHighlights) ? data.keyHighlights : [],
                    followUps: Array.isArray(data.followUps) ? data.followUps : [],
                    sources: Array.isArray(data.sources) ? data.sources : [],
                    factSplit: data.factSplit,
                  }
                : message
            )
          );
        };

        const processStreamLine = (line: string) => {
          if (!line.trim()) return;
          const event = JSON.parse(line) as
            | { type: 'delta'; text: string }
            | { type: 'done'; data: Parameters<typeof applyFinalData>[0] }
            | { type: 'error'; message: string };

          if (event.type === 'delta') {
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId ? { ...message, text: message.text + event.text } : message
              )
            );
          } else if (event.type === 'done') {
            applyFinalData(event.data);
            completed = true;
          } else if (event.type === 'error') {
            throw new Error(event.message);
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) processStreamLine(line);
        }
        buffer += decoder.decode();
        if (buffer.trim()) processStreamLine(buffer);

        if (!completed) {
          throw new Error(lang === 'ar' ? 'انقطع الاتصال قبل اكتمال رد المساعد.' : 'The assistant stream ended before completion.');
        }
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
    [activePage, focusMode, isLoading, lang, messages, profile]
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
