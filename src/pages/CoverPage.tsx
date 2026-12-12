import React, { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Language } from '../types';

interface CoverPageProps {
  lang: Language;
  /** Called once the cover has finished its exit, or immediately when motion is reduced. */
  onEnter: () => void;
}

/**
 * The cover screen at "/": the hero4 artwork, one button, nothing else.
 *
 * It is its own route, rendered outside the app shell, so there is no header nav,
 * no bottom bar and no assistant on it. The document cannot scroll while it is
 * mounted: it is the only content and it fills the viewport, so there is nothing
 * underneath to reach. The button is the only way past it.
 */
const CoverPage: React.FC<CoverPageProps> = ({ lang, onEnter }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const leaving = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('zr-cover-lock');
    window.scrollTo(0, 0);
    return () => root.classList.remove('zr-cover-lock');
  }, []);

  const handleEnter = () => {
    if (leaving.current) return;
    leaving.current = true;
    const el = rootRef.current;
    let reduce = false;
    try {
      reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      reduce = false;
    }
    if (!el || reduce) {
      onEnter();
      return;
    }
    const animation = el.animate(
      [
        { transform: 'translate3d(0, 0, 0)' },
        { transform: 'translate3d(0, -100%, 0)' },
      ],
      { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
    animation.onfinish = () => onEnter();
  };

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div ref={rootRef} className="fixed inset-0 isolate overflow-hidden bg-brand text-white">
      <picture>
        <source media="(max-width: 767px)" srcSet="/hero/hero4-mobile-900x1200.avif" type="image/avif" />
        <source media="(max-width: 767px)" srcSet="/hero/hero4-mobile-900x1200.webp" type="image/webp" />
        <source media="(max-width: 767px)" srcSet="/hero/hero4-mobile-900x1200.jpg" type="image/jpeg" />
        <source srcSet="/hero/hero4-desktop-1920.avif" type="image/avif" />
        <source srcSet="/hero/hero4-desktop-1920.webp" type="image/webp" />
        <img
          src="/hero/hero4-desktop-1920.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          fetchPriority="high"
        />
      </picture>

      {/* Scrim only under the button, so the art keeps its own edges. */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#04070d]/85 via-[#04070d]/35 to-transparent" />

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-end px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={handleEnter}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-7 py-3.5 text-sm font-bold text-[#0B192C] shadow-lg shadow-black/30 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 cursor-pointer sm:text-base"
        >
          <span>{lang === 'ar' ? 'ابدأ المقارنة' : 'Start the comparison'}</span>
          <ArrowIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default CoverPage;
