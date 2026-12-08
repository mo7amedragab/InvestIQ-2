import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ELIGIBLE_ACTIVITIES_DATA } from '../data/researchData';
import { DEFAULT_PRIORITIES } from '../engine/decisionEngine';
import { UI_TEXT } from '../i18n/translations';
import { InvestorPriorityKey, Language, PageId } from '../types';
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

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  headline?: string;
  summary?: string;
  text: string;
  investorGuidance?: string;
  dataGapDisclosure?: string;
  recommendedAction?: RecommendedAction;
  keyHighlights?: string[];
  followUps?: string[];
  sources?: string[];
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
      'Verified 2014–2026 indicators, strict metric definition separation, cumulative sub-zone figures, and transparent disclosure of unavailable data',
  },
];

export const GENERAL_STARTER_PROMPTS: { ar: string; en: string }[] = [
  {
    ar: 'بصفتي مستثمرًا أجنبيًا، كيف أختار بين قناة السويس (SCZone) وجبل علي (JAFZA)؟',
    en: 'As a foreign investor, how should I choose between SCZone and JAFZA?',
  },
  {
    ar: 'قارن الحوافز الضريبية والجمركية السارية حاليًا وشروط الاستفادة منها',
    en: 'Compare active tax and customs incentives and their eligibility conditions',
  },
  {
    ar: 'هل يمكنني الجمع بين المنطقتين (تصنيع في السويس وتوزيع في جافزا)؟',
    en: 'Can I combine both hubs (manufacture in SCZone and distribute via JAFZA)?',
  },
  {
    ar: 'ما تكاليف الأراضي والمرافق والتراخيص وتحويل الأرباح في كل منطقة؟',
    en: 'How do land, utilities, licensing, and profit repatriation compare?',
  },
  {
    ar: 'كيف أفسر أرقام العقود والاستثمارات المجتذبة وما البيانات غير المتاحة؟',
    en: 'How do I read contracted vs. attracted figures and what data is unavailable?',
  },
  {
    ar: 'كيف أطبّق الحاسبة المالية بشكل سليم لحساب NPV وIRR؟',
    en: 'How should I configure the Feasibility Calculator for accurate NPV and IRR?',
  },
];

export const PAGE_CONTEXT_PROMPTS: Record<PageId, { ar: string; en: string }[]> = {
  landing: GENERAL_STARTER_PROMPTS.slice(0, 4),
  advisor: [
    {
      ar: 'ما الأنشطة المؤهلة للأولوية القصوى في كل من SCZone وJAFZA؟',
      en: 'Which activities hold top priority status in SCZone vs. JAFZA?',
    },
    {
      ar: 'ما شروط الحصول على الرخصة الذهبية ورد 50% من قيمة الأرض في مصر؟',
      en: 'What conditions unlock the Golden License and 50% land refund in SCZone?',
    },
    {
      ar: 'متى تخضع شركتي في جافزا لضريبة 0% ومتى تطبق 9%؟',
      en: 'When does a JAFZA company qualify for 0% vs. 9% UAE corporate tax?',
    },
  ],
  dashboard: [
    {
      ar: 'أعطني ملخصًا تنفيذيًا سريعًا للفارق الجوهري بين SCZone وJAFZA في 2026',
      en: 'Give me an executive brief on the core SCZone vs. JAFZA trade-offs in 2026',
    },
    {
      ar: 'ما أحدث أرقام التعاقدات والشركات المعلنة في المنطقتين؟',
      en: 'What are the latest verified company and contract counts across both zones?',
    },
  ],
  zones: [
    {
      ar: 'قارن بين المناطق الصناعية الأربع في SCZone (السخنة، القنطرة، الإسماعيلية، بورسعيد)',
      en: 'Compare the 4 industrial zones in SCZone (Sokhna, Qantara, Ismailia, Port Said)',
    },
    {
      ar: 'كيف يعمل الممر البحري-الجوي في جافزا وما دور DP World في ميناء السخنة؟',
      en: 'How does JAFZA Sea-Air Corridor work and what is DP World role at Sokhna?',
    },
  ],
  incentives: [
    {
      ar: 'لماذا ألغت مصر السعر الضريبي 10% في 2015 وما البديل الساري حاليًا بالقطاع أ؟',
      en: 'Why was the 10% tax rate suspended in 2015 and what active Sector A relief applies?',
    },
    {
      ar: 'اشرح قاعدة احتساب الجمارك على المكون الأجنبي فقط عند البيع داخل مصر',
      en: 'Explain the foreign-component-only customs rule when selling from SCZone into Egypt',
    },
  ],
  compare: [
    {
      ar: 'ما أبرز الفروق في تكاليف التشغيل وسلاسل الإمداد وتحويل الأرباح بين المنطقتين؟',
      en: 'What are the main operating cost, supply-chain, and repatriation differences?',
    },
    {
      ar: 'أي منطقة تتفوق للتصدير إلى أوروبا وأفريقيا مقابل أسواق الخليج وآسيا؟',
      en: 'Which zone wins for Europe & Africa FTAs vs. GCC and Asia distribution?',
    },
  ],
  indicators: [
    {
      ar: 'ما الفرق بين التعاقدات المؤكدة (12.96 مليار) والاستثمارات المجتذبة (15 مليار) وتيدا؟',
      en: 'Explain the difference between $12.96B contracts, $15B attracted, and TEDA data',
    },
    {
      ar: 'لماذا لا تتوفر سلاسل سنوية مفصولة لجافزا أو تدفقات FDI نقدية لـ SCZone؟',
      en: 'Why are standalone JAFZA annual series and isolated SCZone cash FDI unpublished?',
    },
  ],
  calculator: [
    {
      ar: 'ما معدل الضريبة الواقعي الذي يجب إدخاله عند محاكاة مشروع في SCZone مقابل JAFZA؟',
      en: 'What realistic tax rate should I model for SCZone vs. JAFZA scenarios?',
    },
    {
      ar: 'كيف أفسر نتائج NPV وIRR وفترة الاسترداد عند اختلاف تكلفة رأس المال؟',
      en: 'How should I interpret NPV, IRR, and Payback under discount-rate sensitivity?',
    },
  ],
  assistant: GENERAL_STARTER_PROMPTS.slice(0, 4),
  account: [
    {
      ar: 'ما الخطوات الأساسية التي يجب تجهيزها قبل تقديم ملف التأسيس والترخيص؟',
      en: 'What key steps and documents should I prepare before filing zone incorporation?',
    },
  ],
};

function createWelcomeMessage(lang: Language): AIChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    headline:
      lang === 'ar'
        ? 'أهلًا بك في المستشار الاستثماري الشامل InvestIQ AI'
        : 'Welcome to InvestIQ AI Comprehensive Advisor',
    summary:
      lang === 'ar'
        ? 'مستشارك الذكي المعتمد على قاعدة البيانات الكاملة لـ SCZone (مصر) وJAFZA (دبي): الحوافز والشروط القانونية، الأنشطة المؤهلة، التكاليف، الأسواق والاتفاقيات، المؤشرات الاقتصادية 2014–2026، ونمذجة الجدوى.'
        : 'Your intelligent advisor backed by the complete SCZone & JAFZA knowledge base: active incentives & conditions, eligible clusters, costs, FTA access, 2014–2026 metrics, and feasibility modeling.',
    text:
      lang === 'ar'
        ? 'اسألني أي سؤال عن مشروعك أو خطتك الاستثمارية — من اختيار المنطقة المناسبة وفحص شروط الإعفاءات والجمارك، إلى حساب الجدوى أو خطوات التأسيس وتجنب المخاطر التنظيمية.'
        : 'Ask anything about your investment plan — from zone selection and eligibility rules to customs, cost factors, FTA reach, financial modeling, or structuring across both hubs.',
    investorGuidance:
      lang === 'ar'
        ? 'ابدأ بذكر طبيعة نشاطك والأسواق التي تستهدفها وحجم الاستثمار التقريبي، أو اختر أحد المحاور السريعة أدناه للحصول على توجيه فوري.'
        : 'Share your sector, target markets, and approximate CAPEX — or select one of the contextual prompts below for immediate guidance.',
    keyHighlights:
      lang === 'ar'
        ? [
            'تغطية كاملة لقانون 83/2002، 27/2015، 72/2017 (مصر) والمرسوم 47/2022 وقانون دبي 19/2021.',
            'تمييز صارم بين الحوافز السارية والتاريخية والجوازية، وبين التعاقدات والتدفقات الفعلية.',
            'توجيه عملي يربط إجاباتك مباشرة بأدوات المنصة (المحلل، الحاسبة، المستكشف، والمقارنة).',
          ]
        : [
            'Complete statutory grounding across Egypt Laws 83/2002, 27/2015, 72/2017 & UAE Decree-Law 47/2022.',
            'Strict separation of active vs. historical incentives and confirmed contracts vs. cash FDI.',
            'Actionable guidance linking directly to InvestIQ Advisor, Calculator, Incentives & Comparison tools.',
          ],
    followUps:
      lang === 'ar'
        ? [
            'أي منطقة أنسب لمشروعي الصناعي أو اللوجستي؟',
            'قارن الضرائب والجمارك السارية حاليًا في المنطقتين',
          ]
        : [
            'Which zone fits my manufacturing or logistics project best?',
            'Compare active tax and customs rules across SCZone & JAFZA',
          ],
    sources: [
      lang === 'ar'
        ? 'التشريعات والمصادر الرسمية المعتمدة لـ SCZone وJAFZA (2014–2026)'
        : 'Official SCZone & JAFZA Statutes & Disclosures (2014–2026)',
    ],
  };
}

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
  const [messages, setMessages] = useState<AIChatMessage[]>(() => [createWelcomeMessage(lang)]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastFailedQuery, setLastFailedQuery] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [createWelcomeMessage(lang)];
      }
      return prev;
    });
  }, [lang]);

  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  const resetChat = useCallback(() => {
    if (isLoading) return;
    setMessages([createWelcomeMessage(lang)]);
    setLastFailedQuery(null);
    setInput('');
  }, [isLoading, lang]);

  const seedInputText = useCallback((prompt: string) => {
    setInput(prompt);
  }, []);

  const openDrawerWithPrompt = useCallback((prompt: string) => {
    setInput(prompt);
    setDrawerOpen(true);
  }, []);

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

        const data = (await response.json()) as {
          headline?: string;
          summary?: string;
          answer?: string;
          investorGuidance?: string;
          dataGapDisclosure?: string;
          recommendedAction?: RecommendedAction;
          keyHighlights?: string[];
          followUps?: string[];
          sources?: string[];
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
