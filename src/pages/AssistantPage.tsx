import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpLeft,
  ArrowUpRight,
  BotMessageSquare,
  Bookmark,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  History,
  Lightbulb,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AI_FOCUS_MODES,
  type AIChatMessage,
  type FocusModeId,
  useAIChat,
} from '../context/AIChatContext';
import { useAuth } from '../context/AuthContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { deleteUserAIConversation, saveUserAIConversation } from '../firebase';
import { Language, PageId } from '../types';
import {
  AnimatedIconBadge,
  EASE_EXPO,
  MotionButton,
  SPRING_SILK,
  SlidingTabPill,
} from '../components/MotionPrimitives';

interface AssistantPageProps {
  lang: Language;
  initialPromptSeed?: { prompt: string; seq: number } | null;
  onNavigate?: (page: PageId) => void;
}

function renderFormattedLines(text: string) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return (
    <div className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
      {lines.map((line, i) => {
        const cleanBold = line.replace(/\*\*(.*?)\*\*/g, '$1');
        const isBullet =
          cleanBold.startsWith('•') ||
          cleanBold.startsWith('- ') ||
          cleanBold.startsWith('* ') ||
          /^\d+[.)]\s/.test(cleanBold);

        if (isBullet) {
          return (
            <div key={i} className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
              <p className="flex-1">{cleanBold.replace(/^[•\-*]\s*/, '')}</p>
            </div>
          );
        }

        const isHeading = cleanBold.endsWith(':') && cleanBold.length < 75;
        if (isHeading) {
          return (
            <p key={i} className="font-bold text-[#0B192C] pt-1">
              {cleanBold}
            </p>
          );
        }

        return <p key={i}>{cleanBold}</p>;
      })}
    </div>
  );
}

export const AssistantPage: React.FC<AssistantPageProps> = ({
  lang,
  initialPromptSeed,
  onNavigate,
}) => {
  const {
    messages,
    focusMode,
    input,
    isLoading,
    lastFailedQuery,
    setFocusMode,
    setInput,
    submitQuery,
    resetChat,
    loadSavedThread,
    seedInputText,
  } = useAIChat();

  const { user, emailVerified, aiConversations, refreshWorkspaceData, recordActivity } = useAuth();
  const { investorTier } = useInvestorProfile();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingThread, setSavingThread] = useState(false);
  const [threadSavedMsg, setThreadSavedMsg] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const lastSeedSeqRef = useRef<number>(0);

  const handleSaveThread = async () => {
    if (!user || !emailVerified || messages.length === 0 || savingThread) return;
    setSavingThread(true);
    setThreadSavedMsg(null);
    try {
      const validMsgs = messages.filter((m) => !m.isError);
      if (validMsgs.length === 0) return;
      const firstUser = validMsgs.find((m) => m.role === 'user')?.text ?? 'Consultation';
      const lastUser = [...validMsgs].reverse().find((m) => m.role === 'user')?.text ?? firstUser;
      const dbFocusMode =
        focusMode === 'tax_customs'
          ? 'incentives'
          : focusMode === 'markets_sectors'
            ? 'compare'
            : focusMode === 'feasibility'
              ? 'compare'
              : focusMode === 'indicators'
                ? 'general'
                : 'general';

      await saveUserAIConversation(user.uid, {
        title: firstUser.slice(0, 120),
        focusMode: dbFocusMode,
        messageCount: validMsgs.length,
        lastUserQuery: lastUser.slice(0, 500),
        messages: validMsgs.map((m) => ({
          role: m.role,
          text: [m.headline, m.summary, m.text].filter(Boolean).join('\n'),
          timestamp: Date.now(),
        })),
      });
      await recordActivity({
        actionType: 'ai_session',
        title: lang === 'ar' ? 'حفظ محادثة المستشار الذكي' : 'Saved AI Assistant thread',
        detail: firstUser.slice(0, 180),
        targetPage: 'assistant',
      });
      await refreshWorkspaceData();
      setThreadSavedMsg(lang === 'ar' ? 'تم الحفظ في سجل الاستشارات' : 'Saved to session history');
      setTimeout(() => setThreadSavedMsg(null), 2500);
    } finally {
      setSavingThread(false);
    }
  };

  useEffect(() => {
    if (initialPromptSeed && initialPromptSeed.seq !== lastSeedSeqRef.current) {
      lastSeedSeqRef.current = initialPromptSeed.seq;
      seedInputText(initialPromptSeed.prompt);
    }
  }, [initialPromptSeed, seedInputText]);

  useEffect(() => {
    if (messages.length > 0 || isLoading) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, isLoading]);

  const handleCopy = async (msg: AIChatMessage) => {
    const parts = [msg.headline, msg.summary, msg.text, msg.investorGuidance]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(parts);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((curr) => (curr === msg.id ? null : curr)), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts; ignore silently
    }
  };

  const FollowUpArrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Executive Copilot Top Workspace Header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, ease: EASE_EXPO }}
        className="bg-[#0B192C] text-white rounded-2xl p-4 sm:p-6 border border-slate-800 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AnimatedIconBadge className="w-11 h-11 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 shrink-0">
              <BotMessageSquare className="w-5 h-5" />
            </AnimatedIconBadge>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-emerald-300 font-medium">
                <span>ZERRONM Invest AI</span>
                <span aria-hidden="true">·</span>
                <span>
                  {lang === 'ar'
                    ? 'المستشار الاستثماري الشامل'
                    : 'Comprehensive Investment Advisor'}
                </span>
              </div>
              <h2 className="text-base sm:text-xl font-bold text-white truncate">
                {investorTier === 'micro_retail'
                  ? lang === 'ar'
                    ? 'مساعد المستثمر المبتدئ ورأس المال الصغير (بمصادر رسمية)'
                    : 'Small & Beginner Investor Grounded Advisor'
                  : lang === 'ar'
                    ? 'إرشاد شامل ومقارن بين SCZone وJAFZA في كافة الجوانب'
                    : 'Comprehensive Comparative Advisory Across SCZone & JAFZA'}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            {user && emailVerified && (
              <MotionButton
                type="button"
                onClick={() => setHistoryOpen((v) => !v)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {lang === 'ar'
                    ? `السجل (${aiConversations.length})`
                    : `History (${aiConversations.length})`}
                </span>
              </MotionButton>
            )}
            {user && emailVerified && messages.length > 0 && (
              <MotionButton
                type="button"
                disabled={savingThread || isLoading}
                onClick={() => void handleSaveThread()}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-200 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                <Bookmark className="w-3.5 h-3.5 text-amber-300" />
                <span>{lang === 'ar' ? 'حفظ الجلسة' : 'Save Session'}</span>
              </MotionButton>
            )}
            <MotionButton
              type="button"
              disabled={isLoading || messages.length === 0}
              onClick={resetChat}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-300" />
              <span>{lang === 'ar' ? 'محادثة جديدة' : 'New Session'}</span>
            </MotionButton>
          </div>
        </div>
        {threadSavedMsg && (
          <p className="text-xs text-emerald-300 font-semibold">{threadSavedMsg}</p>
        )}

        {/* Interactive Advisory Lens Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {AI_FOCUS_MODES.map((mode) => {
            const active = focusMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setFocusMode(mode.id)}
                className={`relative min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#0B192C]' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {active && (
                  <SlidingTabPill
                    layoutId="assistantFocusPill"
                    className="bg-emerald-400 rounded-xl shadow-xs"
                  />
                )}
                <span className="relative z-10">{mode.label[lang]}</span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {historyOpen && user && emailVerified && (
        <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B192C]">
              {lang === 'ar' ? 'المحادثات الاستثمارية المحفوظة' : 'Saved AI Consultations'}
            </h3>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-[#0B192C] cursor-pointer"
            >
              {lang === 'ar' ? 'إغلاق' : 'Close'}
            </button>
          </div>
          {aiConversations.length === 0 ? (
            <p className="text-xs text-slate-500">
              {lang === 'ar'
                ? 'لا توجد محادثات محفوظة بعد. استخدم زر "حفظ الجلسة" لحفظ استشاراتك.'
                : 'No saved threads yet. Use "Save Session" above to store consultations in your account.'}
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {aiConversations.map((conv) => (
                <div
                  key={conv.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const mode: FocusModeId =
                        conv.focusMode === 'incentives'
                          ? 'tax_customs'
                          : conv.focusMode === 'compare'
                            ? 'markets_sectors'
                            : 'general';
                      loadSavedThread(conv.messages, mode);
                      setHistoryOpen(false);
                    }}
                    className="text-start flex-1 min-w-0 cursor-pointer"
                  >
                    <p className="text-xs font-bold text-[#0B192C] truncate">{conv.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {conv.messageCount}{' '}
                      {lang === 'ar' ? 'رسائل' : 'messages'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteUserAIConversation(user.uid, conv.id);
                      await refreshWorkspaceData();
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label={lang === 'ar' ? 'حذف المحادثة' : 'Delete thread'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Clean Full-Width Conversation Canvas */}
      <div className="flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {/* Messages Stream */}
        <div className="flex-1 p-3.5 sm:p-6 space-y-5 min-h-[360px] lg:min-h-[480px] lg:max-h-[65vh] overflow-y-auto">
          {messages.length === 0 && !isLoading && (
            <div className="h-full min-h-[280px] lg:min-h-[380px] flex flex-col items-center justify-center text-center px-4 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[#0B192C] inline-flex items-center justify-center">
                <BotMessageSquare className="w-6 h-6 text-emerald-700" />
              </div>
              <div className="space-y-1 max-w-lg">
                <p className="text-sm font-semibold text-[#0B192C]">
                  {lang === 'ar'
                    ? 'المحادثة جاهزة — اسأل وسنجيبك بمصادر رسمية حية دون أي افتراضات مختلقة'
                    : 'Chat is ready — ask anything for verified, source-backed guidance'}
                </p>
                <p className="text-xs text-slate-500">
                  {investorTier === 'micro_retail'
                    ? lang === 'ar'
                      ? 'الوضع النشط: المستثمر الصغير والمبتدئ (10,000 ج.م فأكثر — شهادات بنكية، صناديق، أذون خزانة، مشروعات صغيرة).'
                      : 'Active Track: Small & Beginner Investor (regulated retail & micro-enterprise vehicles).'
                    : lang === 'ar'
                      ? 'الوضع النشط: الشركات والمصانع الكبرى (SCZone مقابل JAFZA).'
                      : 'Active Track: Enterprise & Industrial Zones (SCZone vs JAFZA).'}
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5 max-w-2xl w-full text-start">
                {(investorTier === 'micro_retail'
                  ? [
                      lang === 'ar'
                        ? 'معي 10,000 جنيه مصري، إيه الخيارات الرسمية المتاحة لي قانونًا اليوم؟'
                        : 'I have 10,000 EGP—what official regulated vehicles fit me today?',
                      lang === 'ar'
                        ? 'ما أحدث عائد رسمي لشهادات البنوك الحكومية وأذون الخزانة وكم الضريبة؟'
                        : 'What are the latest published Egyptian Bank CD & T-Bill rates and withholding tax?',
                    ]
                  : [
                      lang === 'ar'
                        ? 'اشرح لي شروط الاستفادة من حافز الـ 50% في قانون 72/2017 داخل SCZone'
                        : 'Explain eligibility for SCZone Law 72 50% CAPEX tax deduction',
                      lang === 'ar'
                        ? 'قارن بين ضريبة 0% في JAFZA و22.5% في مصر لمشروع تصدير دولي'
                        : 'Compare JAFZA 0% QFZP tax vs Egypt 22.5% CIT for an export hub',
                    ]
                ).map((promptText, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void submitQuery(promptText)}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#0B192C] hover:text-white text-xs font-medium text-slate-700 transition-colors text-start cursor-pointer"
                  >
                    {promptText}
                  </button>
                ))}
              </div>
            </div>
          )}
          <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={SPRING_SILK}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[90%] sm:max-w-[78%] rounded-2xl rounded-ee-md px-4 py-3 bg-[#0B192C] text-white text-sm leading-relaxed shadow-xs">
                      {msg.text}
                    </div>
                  ) : msg.isError ? (
                    <div className="w-full rounded-2xl p-4 sm:p-5 bg-red-50 border border-red-200 text-red-900 space-y-2.5">
                      <div className="flex items-center gap-2 font-bold text-xs text-red-700">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{lang === 'ar' ? 'تعذر إتمام الاستشارة' : 'Request Error'}</span>
                      </div>
                      <p className="text-sm leading-relaxed">{msg.text}</p>
                      {lastFailedQuery && (
                        <button
                          type="button"
                          onClick={() => void submitQuery(lastFailedQuery)}
                          className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 hover:underline cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}</span>
                        </button>
                      )}
                    </div>
                  ) : (() => {
                    const hasExecutiveChrome = Boolean(
                      msg.headline ||
                        msg.summary ||
                        msg.investorGuidance ||
                        (msg.keyHighlights && msg.keyHighlights.length > 0)
                    );
                    const isConversational =
                      msg.replyStyle === 'conversational' ||
                      (!hasExecutiveChrome &&
                        !msg.dataGapDisclosure &&
                        !msg.recommendedAction &&
                        (!msg.sources || msg.sources.length === 0) &&
                        (!msg.followUps || msg.followUps.length === 0));

                    if (isConversational || !hasExecutiveChrome) {
                      return (
                        <div className="max-w-[92%] sm:max-w-[82%] rounded-2xl rounded-es-md border border-slate-200 bg-slate-50/90 px-4 py-3 space-y-2.5 shadow-2xs">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              {renderFormattedLines(msg.text)}
                              {msg.fallbackNote && (
                                <p className="mt-1.5 text-[10px] leading-snug text-amber-700/90">
                                  {msg.fallbackNote}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg)}
                              className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-[#0B192C] hover:bg-slate-200/70 transition-colors shrink-0 cursor-pointer"
                              aria-label={lang === 'ar' ? 'نسخ الإجابة' : 'Copy answer'}
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          {msg.dataGapDisclosure && (
                            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1 text-amber-950">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                <span>
                                  {lang === 'ar'
                                    ? 'إفصاح نقص البيانات'
                                    : 'Data-Gap Notice'}
                                </span>
                              </div>
                              <p className="text-xs leading-relaxed text-amber-900">
                                {msg.dataGapDisclosure}
                              </p>
                            </div>
                          )}

                          {msg.recommendedAction && onNavigate && (
                            <div>
                              <MotionButton
                                type="button"
                                onClick={() => onNavigate(msg.recommendedAction!.pageId)}
                                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                <span>{msg.recommendedAction.label}</span>
                                <FollowUpArrow className="w-3.5 h-3.5 shrink-0" />
                              </MotionButton>
                            </div>
                          )}

                          {msg.followUps && msg.followUps.length > 0 && (
                            <div className="pt-2 border-t border-slate-200/70 flex flex-wrap gap-1.5">
                              {msg.followUps.map((fq, idx) => (
                                <MotionButton
                                  key={idx}
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() => void submitQuery(fq)}
                                  className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-[#0B192C] text-[#0B192C] hover:text-white border border-slate-200 text-xs font-medium transition-colors text-start cursor-pointer disabled:opacity-50"
                                >
                                  <span>{fq}</span>
                                  <FollowUpArrow className="w-3 h-3 shrink-0 opacity-75" />
                                </MotionButton>
                              ))}
                            </div>
                          )}

                          {((msg.sources && msg.sources.length > 0) ||
                            (msg.webSources && msg.webSources.length > 0)) && (
                            <div className="pt-2 border-t border-slate-200/70 space-y-2 text-[11px] text-slate-500">
                              {msg.sources && msg.sources.length > 0 && (
                                <div className="flex items-start gap-1.5">
                                  <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                  <p className="leading-relaxed">
                                    <span className="font-semibold text-slate-700">
                                      {lang === 'ar' ? 'المصدر: ' : 'Source: '}
                                    </span>
                                    {msg.sources.join(' · ')}
                                  </p>
                                </div>
                              )}
                              {msg.webSources && msg.webSources.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {msg.webSources.map((ws, idx) => (
                                    <a
                                      key={idx}
                                      href={ws.uri}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-emerald-700 hover:underline font-medium"
                                    >
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                      <span className="truncate max-w-[230px]">{ws.title}</span>
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                    <article className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden">
                      {/* Advisory Header */}
                      <div className="px-4 sm:px-5 py-3 bg-white border-b border-slate-100 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                            <Compass className="w-3.5 h-3.5" />
                          </span>
                          <h3 className="text-sm font-bold text-[#0B192C] truncate">
                            {msg.headline || (lang === 'ar' ? 'تحليل ZERRONM Invest AI' : 'ZERRONM Invest AI Brief')}
                          </h3>
                          {msg.fallbackNote && (
                            <span className="shrink-0 text-[10px] text-amber-700/90 max-w-[45%] truncate">
                              {msg.fallbackNote}
                            </span>
                          )}
                          {msg.answerMode === 'local' && (
                            <span
                              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                              title={
                                lang === 'ar'
                                  ? 'إجابة من قاعدة المعرفة داخل التطبيق، بدون الموديل الخارجي'
                                  : 'Answered from the in-app knowledge base, not the hosted model'
                              }
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'قاعدة المعرفة' : 'Knowledge base'}</span>
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleCopy(msg)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 hover:text-[#0B192C] hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                          aria-label={lang === 'ar' ? 'نسخ الإجابة' : 'Copy answer'}
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">
                                {lang === 'ar' ? 'تم النسخ' : 'Copied'}
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">
                                {lang === 'ar' ? 'نسخ' : 'Copy'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="p-4 sm:p-5 space-y-4">
                        {/* Executive Bottom-Line Summary */}
                        {msg.summary && (
                          <p className="text-sm font-semibold text-[#0B192C] leading-relaxed bg-emerald-50/55 border border-emerald-200/70 rounded-xl p-3.5">
                            {msg.summary}
                          </p>
                        )}

                        {/* Structured Narrative Body */}
                        {renderFormattedLines(msg.text)}

                        {/* Practical Investor Guidance & Deep-Link Action */}
                        {msg.investorGuidance && (
                          <div className="rounded-xl bg-[#0B192C] text-white p-4 space-y-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                              <Lightbulb className="w-4 h-4 shrink-0" />
                              <span>
                                {lang === 'ar'
                                  ? 'التوجيه العملي والخطوة التالية للمستثمر'
                                  : 'Practical Investor Guidance & Next Step'}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                              {msg.investorGuidance}
                            </p>
                            {msg.recommendedAction && onNavigate && (
                              <MotionButton
                                type="button"
                                onClick={() => onNavigate(msg.recommendedAction!.pageId)}
                                className="mt-1 min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B192C] text-xs font-bold transition-colors cursor-pointer"
                              >
                                <span>{msg.recommendedAction.label}</span>
                                <FollowUpArrow className="w-3.5 h-3.5 shrink-0" />
                              </MotionButton>
                            )}
                          </div>
                        )}

                        {/* Explicit Data-Gap & Availability Disclosure */}
                        {msg.dataGapDisclosure && (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5 text-amber-950">
                            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                              <span>
                                {lang === 'ar'
                                  ? 'إفصاح نقص البيانات وعدم التوافر'
                                  : 'Data-Gap & Availability Disclosure'}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed text-amber-900">
                              {msg.dataGapDisclosure}
                            </p>
                          </div>
                        )}

                        {/* Key Highlights */}
                        {msg.keyHighlights && msg.keyHighlights.length > 0 && (
                          <div className="pt-3 border-t border-slate-200/80 space-y-2">
                            <p className="text-xs font-bold text-[#0B192C]">
                              {lang === 'ar' ? 'الخلاصة التنفيذية للمستثمر:' : 'Key Investor Takeaways:'}
                            </p>
                            <div className="grid sm:grid-cols-2 gap-2">
                              {msg.keyHighlights.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-start gap-2 bg-white border border-slate-200/80 rounded-xl p-2.5 text-xs text-slate-700 leading-relaxed"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                  <span>{item}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Smart Follow-up Actions */}
                        {msg.followUps && msg.followUps.length > 0 && (
                          <div className="pt-3 border-t border-slate-200/80 space-y-2">
                            <p className="text-[11px] font-semibold text-slate-500">
                              {lang === 'ar' ? 'متابعة الاستشارة:' : 'Continue Exploring:'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {msg.followUps.map((fq, idx) => (
                                <MotionButton
                                  key={idx}
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() => void submitQuery(fq)}
                                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#0B192C] text-[#0B192C] hover:text-white border border-slate-200 text-xs font-medium transition-colors text-start cursor-pointer disabled:opacity-50"
                                >
                                  <span>{fq}</span>
                                  <FollowUpArrow className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                </MotionButton>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Evidence Separation (Comprehensive Only) */}
                        {msg.replyStyle === 'comprehensive' &&
                          msg.factSplit &&
                          ((msg.factSplit.verifiedFacts?.length ?? 0) > 0 ||
                            (msg.factSplit.analyticalInterpretations?.length ?? 0) > 0 ||
                            (msg.factSplit.estimates?.length ?? 0) > 0 ||
                            (msg.factSplit.missingData?.length ?? 0) > 0) && (
                            <div className="pt-3 border-t border-slate-200/80 grid sm:grid-cols-2 gap-2.5 text-xs">
                              {(msg.factSplit.verifiedFacts?.length ?? 0) > 0 && (
                                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-2.5 space-y-1">
                                  <p className="font-bold text-emerald-900">
                                    {lang === 'ar' ? 'حقائق موثقة رسميًا' : 'Verified Official Facts'}
                                  </p>
                                  <ul className="space-y-1 text-emerald-950 list-disc ps-4">
                                    {msg.factSplit.verifiedFacts!.map((f, i) => (
                                      <li key={i}>{f}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              {(msg.factSplit.analyticalInterpretations?.length ?? 0) > 0 && (
                                <div className="rounded-xl bg-slate-100 border border-slate-200 p-2.5 space-y-1">
                                  <p className="font-bold text-[#0B192C]">
                                    {lang === 'ar' ? 'تفسيرات واستنتاجات تحليلية' : 'Analytical Interpretations'}
                                  </p>
                                  <ul className="space-y-1 text-slate-700 list-disc ps-4">
                                    {msg.factSplit.analyticalInterpretations!.map((f, i) => (
                                      <li key={i}>{f}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              {(msg.factSplit.estimates?.length ?? 0) > 0 && (
                                <div className="rounded-xl bg-sky-50 border border-sky-200 p-2.5 space-y-1">
                                  <p className="font-bold text-sky-900">
                                    {lang === 'ar' ? 'تقديرات شرطية / افتراضية' : 'Model-Dependent Estimates'}
                                  </p>
                                  <ul className="space-y-1 text-sky-950 list-disc ps-4">
                                    {msg.factSplit.estimates!.map((f, i) => (
                                      <li key={i}>{f}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              {(msg.factSplit.missingData?.length ?? 0) > 0 && (
                                <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 space-y-1">
                                  <p className="font-bold text-amber-900">
                                    {lang === 'ar' ? 'بيانات غير متاحة أو تتطلب تحققًا' : 'Missing / Unverified Data'}
                                  </p>
                                  <ul className="space-y-1 text-amber-950 list-disc ps-4">
                                    {msg.factSplit.missingData!.map((f, i) => (
                                      <li key={i}>{f}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}

                        {/* Sources Footer */}
                        {((msg.sources && msg.sources.length > 0) ||
                          (msg.webSources && msg.webSources.length > 0)) && (
                          <div className="pt-3 border-t border-slate-200/80 space-y-2 text-[11px] text-slate-500">
                            {msg.sources && msg.sources.length > 0 && (
                              <div className="flex items-start gap-2">
                                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                <p className="leading-relaxed">
                                  <span className="font-semibold text-slate-700">
                                    {lang === 'ar' ? 'المصادر المرجعية: ' : 'Sources: '}
                                  </span>
                                  {msg.sources.join(' · ')}
                                </p>
                              </div>
                            )}
                            {msg.webSources && msg.webSources.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {msg.webSources.map((ws, idx) => (
                                  <a
                                    key={idx}
                                    href={ws.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-emerald-700 hover:underline font-medium"
                                  >
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                    <span className="truncate max-w-[260px]">{ws.title}</span>
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                    );
                  })()}
                </motion.div>
              ))}
            </AnimatePresence>

            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="flex justify-start"
              >
                <div className="w-full sm:w-auto rounded-2xl px-4 py-3.5 bg-slate-50 border border-slate-200 flex items-center gap-3 text-xs font-medium text-slate-700">
                  <span className="inline-flex gap-1">
                    <motion.span
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: 0 }}
                      className="w-2 h-2 rounded-full bg-emerald-600"
                    />
                    <motion.span
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: 0.2 }}
                      className="w-2 h-2 rounded-full bg-emerald-600"
                    />
                    <motion.span
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: 0.4 }}
                      className="w-2 h-2 rounded-full bg-emerald-600"
                    />
                  </span>
                  <span>
                    {lang === 'ar'
                      ? 'جاري تحليل المصادر الرسمية وصياغة التوجيه الاستثماري...'
                      : 'Analyzing verified records and drafting investor guidance...'}
                  </span>
                </div>
              </motion.div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Sticky Ergonomic Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuery(input);
            }}
            className="p-3 sm:p-4 border-t border-slate-200 bg-white flex items-center gap-2"
          >
            <input
              id="assistant-chat-input"
              type="text"
              value={input}
              disabled={isLoading}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'اسأل عن أي موضوع: الحوافز، الأنشطة المؤهلة، التكاليف، الأسواق، أو الجدوى...'
                  : 'Ask anything: incentives, eligible sectors, costs, FTAs, or ROI...'
              }
              className="flex-1 min-h-[46px] px-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C] disabled:opacity-60"
            />
            <MotionButton
              type="submit"
              disabled={isLoading || !input.trim()}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-45"
            >
              <Send className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إرسال' : 'Send'}</span>
            </MotionButton>
          </form>
        </div>
    </div>
  );
};
