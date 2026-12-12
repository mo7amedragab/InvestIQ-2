import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Award,
  BarChart3,
  BookOpen,
  BotMessageSquare,
  Calculator,
  Compass,
  FileText,
  FlaskConical,
  Languages,
  MapPinned,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { UI_TEXT, t } from '../i18n/translations';
import { Language, PageId } from '../types';
import { EASE_EXPO } from './MotionPrimitives';

interface CommandPaletteProps {
  lang: Language;
  open: boolean;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
  onToggleLang: () => void;
}

const PAGE_ITEMS: {
  id: PageId;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
  adminOnly?: boolean;
}[] = [
  { id: 'landing', icon: Compass, keywords: 'home landing overview الرئيسية البداية' },
  { id: 'dashboard', icon: BarChart3, keywords: 'dashboard analytics executive لوحة التحكم' },
  { id: 'advisor', icon: SlidersHorizontal, keywords: 'advisor fit recommendation profile مشروع توصية ملف المستثمر' },
  { id: 'compare', icon: ArrowLeftRight, keywords: 'compare matrix benchmark مقارنة' },
  { id: 'simulator', icon: FlaskConical, keywords: 'simulator what-if scenario محاكي القرار سيناريو' },
  { id: 'incentives', icon: Award, keywords: 'incentives tax customs law 72 83 47 الحوافز الضرائب الجمارك' },
  { id: 'assistant', icon: BotMessageSquare, keywords: 'ai assistant gemini chat المساعد الذكي' },
  { id: 'glossary', icon: BookOpen, keywords: 'glossary beginner terms irr roi capex npv opex دليل المبتدئ المصطلحات العامية' },
  { id: 'reports', icon: FileText, keywords: 'reports pdf json export التقرير تقارير القرار' },
  { id: 'zones', icon: MapPinned, keywords: 'zones sczone jafza ports المناطق الموانئ' },
  { id: 'indicators', icon: Activity, keywords: 'indicators fdi المؤشرات الاقتصادية' },
  { id: 'calculator', icon: Calculator, keywords: 'calculator npv irr roi payback الحاسبة الجدوى' },
  { id: 'account', icon: UserCheck, keywords: 'account profile portfolio saved الحساب المحفظة المشاريع' },
  { id: 'settings', icon: Settings, keywords: 'settings language currency الإعدادات اللغة العملة' },
  { id: 'admin', icon: ShieldCheck, keywords: 'admin governance catalog الإدارة التحكم', adminOnly: true },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  lang,
  open,
  onClose,
  onNavigate,
  onToggleLang,
}) => {
  const { isAdmin } = useAuth();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const filteredPages = useMemo(() => {
    const allowed = PAGE_ITEMS.filter((item) => !item.adminOnly || isAdmin);
    const q = query.trim().toLowerCase();
    if (!q) return allowed;
    return allowed.filter((item) => {
      const arTitle = UI_TEXT.navFull[item.id].ar.toLowerCase();
      const enTitle = UI_TEXT.navFull[item.id].en.toLowerCase();
      return (
        arTitle.includes(q) ||
        enTitle.includes(q) ||
        item.keywords.toLowerCase().includes(q)
      );
    });
  }, [query, isAdmin]);

  return (
    <AnimatePresence>
      {open && (
        <div className="no-print fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'ar' ? 'التنقل السريع في المنصة' : 'Quick Platform Navigation'}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_EXPO }}
            className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onClose();
                  if (e.key === 'Enter' && filteredPages.length > 0) {
                    onNavigate(filteredPages[0].id);
                    onClose();
                  }
                }}
                placeholder={
                  lang === 'ar'
                    ? 'انتقل إلى أداة أو صفحة... (مثال: الحاسبة، الحوافز، جبل علي)'
                    : 'Jump to module... (e.g. Calculator, Incentives, JAFZA)'
                }
                className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[54vh] overflow-y-auto p-2 space-y-1">
              {filteredPages.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onNavigate(id);
                    onClose();
                  }}
                  className="w-full min-h-[44px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 text-start transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-slate-100 text-[#0B192C] inline-flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-medium text-[#0B192C] truncate">
                      {t(UI_TEXT.navFull[id], lang)}
                    </span>
                  </span>
                  <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                    /{id}
                  </span>
                </button>
              ))}

              {filteredPages.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-500">
                  {lang === 'ar' ? 'لا توجد نتائج مطابقة' : 'No matching modules found'}
                </p>
              )}
            </div>

            <div className="px-3 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onToggleLang();
                    onClose();
                  }}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
                >
                  <Languages className="w-3.5 h-3.5" />
                  <span>{t(UI_TEXT.common.switchLang, lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.print();
                  }}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'طباعة PDF' : 'Print PDF'}</span>
                </button>
              </div>
              <span className="hidden sm:inline font-mono-num text-[11px] text-slate-400">
                ESC
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
