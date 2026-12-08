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
  FileText,
  Lightbulb,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AI_FOCUS_MODES,
  GENERAL_STARTER_PROMPTS,
  type AIChatMessage,
  useAIChat,
} from '../context/AIChatContext';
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
    seedInputText,
  } = useAIChat();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const lastSeedSeqRef = useRef<number>(0);

  useEffect(() => {
    if (initialPromptSeed && initialPromptSeed.seq !== lastSeedSeqRef.current) {
      lastSeedSeqRef.current = initialPromptSeed.seq;
      seedInputText(initialPromptSeed.prompt);
    }
  }, [initialPromptSeed, seedInputText]);

  useEffect(() => {
    if (messages.length > 1 || isLoading) {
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
                <span>InvestIQ AI</span>
                <span aria-hidden="true">·</span>
                <span>
                  {lang === 'ar'
                    ? 'المستشار الاستثماري الشامل'
                    : 'Comprehensive Investment Advisor'}
                </span>
              </div>
              <h2 className="text-base sm:text-xl font-bold text-white truncate">
                {lang === 'ar'
                  ? 'إرشاد شامل ومقارن بين SCZone وJAFZA في كافة الجوانب'
                  : 'Comprehensive Comparative Advisory Across SCZone & JAFZA'}
              </h2>
            </div>
          </div>

          <MotionButton
            type="button"
            disabled={isLoading || messages.length <= 1}
            onClick={resetChat}
            className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-300" />
            <span>{lang === 'ar' ? 'محادثة جديدة' : 'New Session'}</span>
          </MotionButton>
        </div>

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

      {/* Main Responsive Split: Desktop Side Guidance + Primary Conversation Stream */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Conversation Canvas */}
        <div className="lg:col-span-8 lg:order-2 flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          {/* Mobile Horizontal Quick Starter Strip */}
          <div className="lg:hidden border-b border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-500 mb-2">
              {lang === 'ar' ? 'استفسارات سريعة للمستثمر:' : 'Quick Investor Prompts:'}
            </p>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {GENERAL_STARTER_PROMPTS.map((q, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void submitQuery(q[lang])}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-[#0B192C] whitespace-nowrap shrink-0 active:scale-[0.98] cursor-pointer disabled:opacity-50"
                >
                  {q[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-3.5 sm:p-6 space-y-5 lg:min-h-[480px] lg:max-h-[64vh] lg:overflow-y-auto">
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
                  ) : (
                    <article className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden">
                      {/* Advisory Header */}
                      <div className="px-4 sm:px-5 py-3 bg-white border-b border-slate-100 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                            <Compass className="w-3.5 h-3.5" />
                          </span>
                          <h3 className="text-sm font-bold text-[#0B192C] truncate">
                            {msg.headline || (lang === 'ar' ? 'تحليل InvestIQ AI' : 'InvestIQ AI Brief')}
                          </h3>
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

                        {/* Sources Footer */}
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="pt-3 border-t border-slate-200/80 flex items-start gap-2 text-[11px] text-slate-500">
                            <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <p className="leading-relaxed">
                              <span className="font-semibold text-slate-700">
                                {lang === 'ar' ? 'المصادر المرجعية: ' : 'Sources: '}
                              </span>
                              {msg.sources.join(' · ')}
                            </p>
                          </div>
                        )}
                      </div>
                    </article>
                  )}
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

        {/* Desktop Sidebar: Starter Prompts & Accuracy Standards */}
        <div className="hidden lg:block lg:col-span-4 lg:order-1 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0B192C]">
              {lang === 'ar' ? 'استشارات ومحاور جاهزة' : 'Comprehensive Investor Prompts'}
            </h3>
            <div className="space-y-2">
              {GENERAL_STARTER_PROMPTS.map((q, idx) => (
                <MotionButton
                  key={idx}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void submitQuery(q[lang])}
                  className="w-full min-h-[44px] text-start p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs text-slate-800 leading-relaxed transition-colors cursor-pointer disabled:opacity-50"
                >
                  {q[lang]}
                </MotionButton>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs text-slate-600">
            <div className="flex items-center gap-2.5 font-bold text-[#0B192C]">
              <AnimatedIconBadge className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700">
                <ShieldCheck className="w-4 h-4" />
              </AnimatedIconBadge>
              <span>{lang === 'ar' ? 'تغطية قاعدة المعرفة الكاملة' : 'Full Grounded Coverage'}</span>
            </div>
            <ul className="space-y-2 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? '12 مصدرًا رسميًا، و12 حافزًا عبر 5 تصنيفات (ضريبية، جمركية، مالية، تشريعية، إدارية) بشروطها القانونية.'
                    : '12 official registries and 12 statutory incentives across 5 categories (Tax, Customs, Financial, Legislative, Administrative).'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? '8 قطاعات مؤهلة، 5 أسواق واتفاقيات، 5 محاور تكلفة، و6 موانئ و4 مناطق صناعية.'
                    : '8 eligible sectors, 5 FTA market profiles, 5 cost pillars, ports & sub-zones.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'إفصاح شفاف عن الفجوات البيانية دون تقدير غير موثق أو ضمان للأرباح.'
                    : 'Transparent disclosure of data gaps with zero fabricated estimates.'}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
