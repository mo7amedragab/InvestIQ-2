import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpenText, ChevronDown, HelpCircle } from 'lucide-react';
import { GLOSSARY, TERMS_BY_ID, plainPageIntro } from '../data/glossary';
import type { Language, PageId } from '../types';
import { EASE_EXPO, SPRING_SILK } from './MotionPrimitives';

/**
 * A quiet, plain-language strip that sits at the top of a working screen and
 * tells a first-time visitor what this screen is for and where to start.
 */
export const PlainIntro: React.FC<{ page: PageId; lang: Language }> = ({ page, lang }) => {
  const intro = plainPageIntro(page, lang);
  if (!intro) return null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_EXPO }}
      className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-white border border-emerald-200 text-emerald-700 inline-flex items-center justify-center shrink-0">
          <BookOpenText className="w-4 h-4" />
        </span>
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-[#0B192C]">{intro.title}</h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700">
              {lang === 'ar' ? 'لو أول مرة' : 'First time?'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{intro.body}</p>
          <p className="text-[11px] font-semibold text-emerald-800">
            {lang === 'ar' ? `ابدأ بـ: ${intro.first}` : `Start with: ${intro.first}`}
          </p>
        </div>
      </div>
    </motion.section>
  );
};

/**
 * An inline term a beginner may not know. Tapping it opens one plain sentence,
 * right under the word, so nobody has to leave the screen to understand it.
 */
export const Term: React.FC<{ id: string; lang: Language }> = ({ id, lang }) => {
  const [open, setOpen] = useState(false);
  const entry = TERMS_BY_ID[id];
  if (!entry) return null;

  return (
    <span className="inline">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex items-baseline gap-1 align-baseline text-inherit underline decoration-dotted decoration-emerald-500/70 decoration-2 underline-offset-4 hover:decoration-emerald-700 cursor-pointer"
      >
        <span>{entry.term[lang]}</span>
        <HelpCircle className="w-3 h-3 shrink-0 self-center text-emerald-600" aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.span
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={SPRING_SILK}
            className="mt-1.5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 shadow-xs"
          >
            <span className="font-bold text-emerald-800 shrink-0">{entry.term[lang]}:</span>
            <span>{entry.plain[lang]}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};

/** The full glossary, written for someone who has never read an investment page. */
export const GlossaryList: React.FC<{ lang: Language; className?: string }> = ({
  lang,
  className = '',
}) => (
  <div className={`divide-y divide-slate-100 ${className}`}>
    {GLOSSARY.map((entry) => (
      <details key={entry.id} className="group py-2.5">
        <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-semibold text-[#0B192C] marker:hidden">
          <span>{entry.term[lang]}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{entry.plain[lang]}</p>
      </details>
    ))}
  </div>
);
