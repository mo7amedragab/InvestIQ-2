import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpLeft,
  ArrowUpRight,
  BotMessageSquare,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  Lightbulb,
  Maximize2,
  Plus,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AI_FOCUS_MODES,
  type AIChatMessage,
  useAIChat,
} from '../context/AIChatContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { UI_TEXT, t } from '../i18n/translations';
import { Language, PageId } from '../types';
import { EASE_EXPO, MotionButton, SPRING_MAGNETIC, SPRING_SILK } from './MotionPrimitives';

interface FloatingAIAssistantProps {
  lang: Language;
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

function renderFormattedLines(text: string) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return (
    <div className="space-y-2 text-[13px] text-slate-700 leading-relaxed">
      {lines.map((line, i) => {
        const cleanBold = line.replace(/\*\*(.*?)\*\*/g, '$1');
        const isBullet =
          cleanBold.startsWith('•') ||
          cleanBold.startsWith('- ') ||
          cleanBold.startsWith('* ') ||
          /^\d+[.)]\s/.test(cleanBold);

        if (isBullet) {
          return (
            <div key={i} className="flex items-start gap-2">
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

export const FloatingAIAssistant: React.FC<FloatingAIAssistantProps> = ({
  lang,
  activePage,
  onNavigate,
}) => {
  const {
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
  } = useAIChat();
  const { investorTier } = useInvestorProfile();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (drawerOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [drawerOpen, messages.length, isLoading]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, setDrawerOpen]);

  const handleCopy = async (msg: AIChatMessage) => {
    const parts = [msg.headline, msg.summary, msg.text, msg.investorGuidance]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(parts);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((curr) => (curr === msg.id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const handleNavigateAction = (pageId: PageId) => {
    onNavigate(pageId);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setDrawerOpen(false);
    }
  };

  useEffect(() => {
    if (activePage === 'assistant' && drawerOpen) {
      setDrawerOpen(false);
    }
  }, [activePage, drawerOpen, setDrawerOpen]);

  const FollowUpArrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;

  const handleLauncherClick = () => {
    toggleDrawer();
  };

  return (
    <>
      {/* Subtle Mobile Backdrop when Floating Drawer is Open */}
      <AnimatePresence>
        {drawerOpen && activePage !== 'assistant' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setDrawerOpen(false)}
            className="no-print fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[1px] sm:hidden"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Global Floating AI Copilot Panel */}
      <AnimatePresence>
        {drawerOpen && activePage !== 'assistant' && (
          <motion.section
            role="dialog"
            aria-label={lang === 'ar' ? 'المساعد الاستثماري العائم ZERRONM Invest AI' : 'Floating ZERRONM Invest AI Advisor'}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={SPRING_SILK}
            className="no-print fixed z-50 bottom-[148px] lg:bottom-24 end-3 sm:end-6 w-[calc(100vw-1.5rem)] sm:w-[440px] md:w-[470px] h-[min(68dvh,calc(100dvh-212px),600px)] lg:h-[min(70vh,600px)] bg-white/95 backdrop-blur-2xl border border-slate-200/90 rounded-2xl shadow-[0_24px_64px_rgba(11,25,44,0.28)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#0B192C] text-white px-4 py-3 border-b border-slate-800 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 inline-flex items-center justify-center shrink-0">
                    <BotMessageSquare className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                      <span>ZERRONM Invest AI</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate text-slate-300">
                        {t(UI_TEXT.nav[activePage], lang)}
                      </span>
                    </div>
                    <h2 className="text-sm font-bold text-white truncate">
                      {lang === 'ar'
                        ? 'المستشار الاستثماري الشامل'
                        : 'Comprehensive Investment Advisor'}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isLoading || messages.length === 0}
                    onClick={resetChat}
                    title={lang === 'ar' ? 'محادثة جديدة' : 'New session'}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
                    aria-label={lang === 'ar' ? 'محادثة جديدة' : 'New session'}
                  >
                    <Plus className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('assistant');
                      setDrawerOpen(false);
                    }}
                    title={lang === 'ar' ? 'فتح بملء الشاشة' : 'Open full workspace'}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label={lang === 'ar' ? 'فتح بملء الشاشة' : 'Open full workspace'}
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label={lang === 'ar' ? 'إغلاق المساعد' : 'Close assistant'}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Focus Lens Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {AI_FOCUS_MODES.map((mode) => {
                  const active = focusMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setFocusMode(mode.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-emerald-400 text-[#0B192C]'
                          : 'bg-white/8 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      {mode.label[lang]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conversation Stream */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 bg-white">
              {messages.length === 0 && !isLoading && (
                <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-3 space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 inline-flex items-center justify-center">
                    <BotMessageSquare className="w-5 h-5 text-emerald-700" />
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-slate-600">
                    {lang === 'ar'
                      ? 'اسأل أي سؤال وسأجيبك بمصادر رسمية وبدون أرقام مختلقة:'
                      : 'Ask any question for verified, source-grounded guidance:'}
                  </p>
                  <div className="w-full space-y-1.5 text-start">
                    {(investorTier === 'micro_retail'
                      ? [
                          lang === 'ar'
                            ? 'معي 10,000 جنيه مصري، ما الخيارات الرسمية المتاحة قانونًا الآن؟'
                            : 'I have 10,000 EGP; what official regulated options exist?',
                          lang === 'ar'
                            ? 'ما أحدث عائد رسمي معلن لشهادات البنوك المصرية وأذون الخزانة وضريبتها؟'
                            : 'What are latest published Egyptian bank CD & T-bill yields and tax rules?',
                        ]
                      : [
                          lang === 'ar'
                            ? 'ما شروط خصم الـ50% في قانون 72/2017 داخل SCZone مقارنة بـ 0% في JAFZA؟'
                            : 'Compare SCZone Law 72 50% CAPEX shield vs JAFZA 0% Qualifying Tax',
                          lang === 'ar'
                            ? 'أيهما أنسب لمصنع تصدير لأوروبا وأفريقيا: قناة السويس أم جبل علي؟'
                            : 'Which zone fits an EU & Africa export manufacturing plant better?',
                        ]
                    ).map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => void submitQuery(q)}
                        className="w-full text-start px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#0B192C] hover:text-white text-[11px] font-medium text-slate-700 transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[88%] rounded-2xl rounded-ee-sm px-3.5 py-2.5 bg-[#0B192C] text-white text-[13px] leading-relaxed shadow-xs">
                      {msg.text}
                    </div>
                  ) : msg.isError ? (
                    <div className="w-full rounded-xl p-3.5 bg-red-50 border border-red-200 text-red-900 space-y-2">
                      <div className="flex items-center gap-2 font-bold text-xs text-red-700">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{lang === 'ar' ? 'تعذر إتمام الاستشارة' : 'Request Error'}</span>
                      </div>
                      <p className="text-xs leading-relaxed">{msg.text}</p>
                      {lastFailedQuery && (
                        <button
                          type="button"
                          onClick={() => void submitQuery(lastFailedQuery)}
                          className="min-h-[34px] inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 hover:underline cursor-pointer"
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
                        <div className="max-w-[90%] rounded-2xl rounded-es-sm border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              {renderFormattedLines(msg.text)}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg)}
                              className="min-h-[26px] min-w-[26px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-[#0B192C] hover:bg-slate-200/70 shrink-0 cursor-pointer"
                              aria-label={lang === 'ar' ? 'نسخ الإجابة' : 'Copy answer'}
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>

                          {msg.dataGapDisclosure && (
                            <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 space-y-0.5 text-amber-950">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                                <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
                                <span>
                                  {lang === 'ar' ? 'إفصاح نقص البيانات' : 'Data-Gap Notice'}
                                </span>
                              </div>
                              <p className="text-[11px] leading-relaxed text-amber-900">
                                {msg.dataGapDisclosure}
                              </p>
                            </div>
                          )}

                          {msg.recommendedAction && (
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleNavigateAction(msg.recommendedAction!.pageId)
                                }
                                className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                <span>{msg.recommendedAction.label}</span>
                                <FollowUpArrow className="w-3 h-3 shrink-0" />
                              </button>
                            </div>
                          )}

                          {msg.followUps && msg.followUps.length > 0 && (
                            <div className="pt-1.5 border-t border-slate-200/70 flex flex-wrap gap-1.5">
                              {msg.followUps.map((fq, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() => void submitQuery(fq)}
                                  className="min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-[#0B192C] text-[#0B192C] hover:text-white border border-slate-200 text-[11px] font-medium transition-colors text-start cursor-pointer disabled:opacity-50"
                                >
                                  <span>{fq}</span>
                                  <FollowUpArrow className="w-3 h-3 shrink-0 opacity-75" />
                                </button>
                              ))}
                            </div>
                          )}

                          {((msg.sources && msg.sources.length > 0) ||
                            (msg.webSources && msg.webSources.length > 0)) && (
                            <div className="pt-1.5 border-t border-slate-200/70 space-y-1.5 text-[10px] text-slate-500">
                              {msg.sources && msg.sources.length > 0 && (
                                <div className="flex items-start gap-1.5">
                                  <FileText className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                                  <p className="leading-relaxed">{msg.sources.join(' · ')}</p>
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
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-emerald-700 hover:underline max-w-full"
                                    >
                                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                      <span className="truncate max-w-[190px]">{ws.title}</span>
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
                    <article className="w-full rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
                      <div className="px-3.5 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                            <Compass className="w-3.5 h-3.5" />
                          </span>
                          <h3 className="text-xs font-bold text-[#0B192C] truncate">
                            {msg.headline || (lang === 'ar' ? 'توجيه ZERRONM Invest AI' : 'ZERRONM Invest AI Brief')}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg)}
                          className="min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 hover:text-[#0B192C] hover:bg-slate-100 shrink-0 cursor-pointer"
                          aria-label={lang === 'ar' ? 'نسخ الإجابة' : 'Copy answer'}
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="p-3.5 space-y-3">
                        {msg.summary && (
                          <p className="text-[13px] font-semibold text-[#0B192C] leading-relaxed bg-emerald-50/70 border border-emerald-200/80 rounded-lg p-2.5">
                            {msg.summary}
                          </p>
                        )}

                        {renderFormattedLines(msg.text)}

                        {msg.investorGuidance && (
                          <div className="rounded-lg bg-slate-900 text-white p-3 space-y-1">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                              <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {lang === 'ar' ? 'توصية عملية للمستثمر' : 'Practical Investor Step'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-100 leading-relaxed">
                              {msg.investorGuidance}
                            </p>
                            {msg.recommendedAction && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleNavigateAction(msg.recommendedAction!.pageId)
                                }
                                className="mt-1.5 min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0B192C] text-xs font-bold transition-colors cursor-pointer"
                              >
                                <span>{msg.recommendedAction.label}</span>
                                <FollowUpArrow className="w-3.5 h-3.5 shrink-0" />
                              </button>
                            )}
                          </div>
                        )}

                        {msg.dataGapDisclosure && (
                          <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 space-y-1 text-amber-950">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                              <span>
                                {lang === 'ar'
                                  ? 'إفصاح نقص البيانات وعدم التوافر'
                                  : 'Data-Gap & Availability Disclosure'}
                              </span>
                            </div>
                            <p className="text-[11px] leading-relaxed text-amber-900">
                              {msg.dataGapDisclosure}
                            </p>
                          </div>
                        )}

                        {msg.keyHighlights && msg.keyHighlights.length > 0 && (
                          <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                            {msg.keyHighlights.map((item, idx) => (
                              <div
                                key={idx}
                                className="flex items-start gap-2 bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 leading-relaxed"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {msg.followUps && msg.followUps.length > 0 && (
                          <div className="pt-2 border-t border-slate-200/80 flex flex-wrap gap-1.5">
                            {msg.followUps.map((fq, idx) => (
                              <button
                                key={idx}
                                type="button"
                                disabled={isLoading}
                                onClick={() => void submitQuery(fq)}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-[#0B192C] text-[#0B192C] hover:text-white border border-slate-200 text-[11px] font-medium transition-colors text-start cursor-pointer disabled:opacity-50"
                              >
                                <span>{fq}</span>
                                <FollowUpArrow className="w-3 h-3 shrink-0 opacity-75" />
                              </button>
                            ))}
                          </div>
                        )}

                        {msg.replyStyle === 'comprehensive' &&
                          msg.factSplit &&
                          ((msg.factSplit.verifiedFacts?.length ?? 0) > 0 ||
                            (msg.factSplit.analyticalInterpretations?.length ?? 0) > 0 ||
                            (msg.factSplit.estimates?.length ?? 0) > 0 ||
                            (msg.factSplit.missingData?.length ?? 0) > 0) && (
                            <div className="pt-2 border-t border-slate-200/80 space-y-1.5 text-[11px]">
                              {(msg.factSplit.verifiedFacts?.length ?? 0) > 0 && (
                                <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2">
                                  <span className="font-bold text-emerald-900">
                                    {lang === 'ar' ? 'حقائق موثقة: ' : 'Verified Facts: '}
                                  </span>
                                  <span className="text-emerald-950">
                                    {msg.factSplit.verifiedFacts!.join(' · ')}
                                  </span>
                                </div>
                              )}
                              {(msg.factSplit.analyticalInterpretations?.length ?? 0) > 0 && (
                                <div className="rounded-lg bg-slate-100 border border-slate-200 p-2">
                                  <span className="font-bold text-[#0B192C]">
                                    {lang === 'ar' ? 'تفسير تحليلي: ' : 'Analysis: '}
                                  </span>
                                  <span className="text-slate-700">
                                    {msg.factSplit.analyticalInterpretations!.join(' · ')}
                                  </span>
                                </div>
                              )}
                              {(msg.factSplit.missingData?.length ?? 0) > 0 && (
                                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2">
                                  <span className="font-bold text-amber-900">
                                    {lang === 'ar' ? 'بيانات غير متاحة: ' : 'Missing Data: '}
                                  </span>
                                  <span className="text-amber-950">
                                    {msg.factSplit.missingData!.join(' · ')}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                        {((msg.sources && msg.sources.length > 0) ||
                          (msg.webSources && msg.webSources.length > 0)) && (
                          <div className="pt-2 border-t border-slate-200/80 space-y-1.5 text-[10px] text-slate-500">
                            {msg.sources && msg.sources.length > 0 && (
                              <div className="flex items-start gap-1.5">
                                <FileText className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                                <p className="leading-relaxed">{msg.sources.join(' · ')}</p>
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
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-emerald-700 hover:underline"
                                  >
                                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                    <span className="truncate max-w-[200px]">{ws.title}</span>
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
                </div>
              ))}

              {isLoading && (
                <div className="rounded-xl px-3.5 py-2.5 bg-slate-50 border border-slate-200 flex items-center gap-2.5 text-xs font-medium text-slate-700">
                  <span className="inline-flex gap-1">
                    <motion.span
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: 0 }}
                      className="w-1.5 h-1.5 rounded-full bg-emerald-600"
                    />
                    <motion.span
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: 0.2 }}
                      className="w-1.5 h-1.5 rounded-full bg-emerald-600"
                    />
                    <motion.span
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: 0.4 }}
                      className="w-1.5 h-1.5 rounded-full bg-emerald-600"
                    />
                  </span>
                  <span>
                    {lang === 'ar'
                      ? 'جاري تحليل قاعدة البيانات وصياغة التوجيه...'
                      : 'Analyzing verified sources and drafting guidance...'}
                  </span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitQuery(input);
              }}
              className="p-2.5 sm:p-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                disabled={isLoading}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'اسأل أي سؤال حول الاستثمار أو الحوافز أو الجدوى...'
                    : 'Ask anything about zones, laws, costs, or ROI...'
                }
                className="flex-1 min-h-[44px] px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C] disabled:opacity-60"
              />
              <MotionButton
                type="submit"
                disabled={isLoading || !input.trim()}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white transition-colors shrink-0 cursor-pointer disabled:opacity-45"
                aria-label={lang === 'ar' ? 'إرسال' : 'Send'}
              >
                <Send className="w-4 h-4" />
              </MotionButton>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating AI Launcher Button (hidden on the dedicated AI page & while drawer is open) */}
      <AnimatePresence>
        {activePage !== 'assistant' && !drawerOpen && (
          <motion.button
            type="button"
            onClick={handleLauncherClick}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            transition={{ ...SPRING_MAGNETIC, opacity: { duration: 0.2, ease: EASE_EXPO } }}
            aria-expanded={false}
            aria-label={
              lang === 'ar'
                ? 'اسأل المستشار الذكي ZERRONM Invest AI'
                : 'Open ZERRONM Invest AI Advisor'
            }
            className="no-print fixed z-50 bottom-[94px] lg:bottom-6 end-3.5 lg:end-6 min-h-[50px] inline-flex items-center gap-2.5 px-3.5 lg:px-4 rounded-full bg-[#0B192C]/88 backdrop-blur-xl text-white border border-emerald-400/50 hover:bg-[#13294B] shadow-[0_16px_42px_rgba(11,25,44,0.42)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
          >
            <span className="w-9 h-9 rounded-full bg-emerald-500 text-[#0B192C] inline-flex items-center justify-center shrink-0 transition-colors">
              <BotMessageSquare className="w-5 h-5" strokeWidth={2.1} />
            </span>
            <span className="hidden lg:inline text-xs font-bold whitespace-nowrap pe-1">
              {lang === 'ar' ? 'اسأل الذكاء الاصطناعي' : 'Ask ZERRONM Invest AI'}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
};
