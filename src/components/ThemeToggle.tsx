import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { Language } from '../types';

interface ThemeToggleProps {
  lang: Language;
}

/**
 * Light / dark / follow-system switch.
 *
 * The icon shows the mode in force; the accessible label and the tooltip name
 * the mode the next click will apply, so the three states are reachable by
 * keyboard and screen reader as well as by tap.
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({ lang }) => {
  const { mode, cycle } = useTheme();

  const nextLabel =
    mode === 'light'
      ? lang === 'ar'
        ? 'الوضع الغامق'
        : 'Dark mode'
      : mode === 'dark'
        ? lang === 'ar'
          ? 'اتباع إعداد الجهاز'
          : 'Follow system setting'
        : lang === 'ar'
          ? 'الوضع الفاتح'
          : 'Light mode';

  const Icon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={nextLabel}
      title={nextLabel}
      data-theme-mode={mode}
      className="min-h-[36px] sm:min-h-[38px] w-8 sm:w-10 inline-flex items-center justify-center py-1.5 text-ink-muted hover:text-ink border border-line rounded-full transition-colors shrink-0 cursor-pointer"
    >
      <Icon className="w-4 h-4" aria-hidden="true" />
    </button>
  );
};
