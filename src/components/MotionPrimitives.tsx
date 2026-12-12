import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { isHeroSheetInFlight } from '../utils/heroEntrance';

export const EASE_EXPO = [0.16, 1, 0.3, 1] as const;
export const EASE_PREMIUM = EASE_EXPO;

export const SPRING_MAGNETIC = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 32,
  mass: 0.72,
};

/**
 * High-energy elastic dock spring so the active circular medallion
 * visibly races across the floating bar and locks crisply into place.
 */
export const SPRING_DOCK = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 29,
  mass: 0.65,
};

export const SPRING_SNAPPY = SPRING_MAGNETIC;
export const SPRING_SILK = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 30,
  mass: 0.85,
};

/**
 * Executive page transition tuned for zero-lag clarity and subtle depth.
 */
export const PageTransition: React.FC<{
  pageKey: string;
  children: React.ReactNode;
}> = ({ pageKey, children }) => {
  // During the hero hand-over the sheet rise and its stagger are the transition;
  // a second fade on top of them would wash the content out as it arrives.
  if (isHeroSheetInFlight()) {
    return <div key={pageKey}>{children}</div>;
  }
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 12, filter: 'blur(3px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.34, ease: EASE_EXPO }}
      className="will-change-[transform,opacity,filter]"
    >
      {children}
    </motion.div>
  );
};

/**
 * Domain-authentic architectural maritime & capital-flow vector backdrop
 * connecting Red Sea / Suez (SCZone) and Arabian Gulf (JAFZA) corridors.
 */
export const CorridorFlowBackdrop: React.FC<{ className?: string }> = ({ className = '' }) => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Subtle Radial Institutional Lighting */}
      <div
        className="absolute -top-32 -end-24 w-[520px] h-[520px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.28) 0%, rgba(11,25,44,0) 70%)',
        }}
      />
      <div
        className="absolute -bottom-36 -start-24 w-[480px] h-[480px] rounded-full opacity-20 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(11,25,44,0) 70%)',
        }}
      />

      {/* Precision SVG Coordinate Grid & Animated Trade-Corridor Arcs */}
      <svg
        viewBox="0 0 1200 560"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-45"
      >
        <defs>
          <pattern id="investGrid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path
              d="M 60 0 L 0 0 0 60"
              stroke="rgba(148,163,184,0.09)"
              strokeWidth="1"
            />
          </pattern>
          <linearGradient id="corridorArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#34D399" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="corridorSubArc" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.12" />
            <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        <rect width="1200" height="560" fill="url(#investGrid)" />

        {/* Subtle Topographic Horizon Curves */}
        <motion.path
          d="M -40 430 Q 280 340 580 390 T 1240 280"
          stroke="url(#corridorSubArc)"
          strokeWidth="1.25"
          strokeDasharray="5 7"
          initial={{ pathLength: prefersReduced ? 1 : 0, opacity: 0.25 }}
          animate={{ pathLength: 1, opacity: 0.6 }}
          transition={{ duration: 1.4, ease: EASE_EXPO }}
        />

        {/* Primary Suez -> Jebel Ali Maritime Capital Arc */}
        <motion.path
          id="primaryCorridorArc"
          d="M 140 365 C 390 155, 760 140, 1055 245"
          stroke="url(#corridorArcGrad)"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: prefersReduced ? 1 : 0, opacity: 0.2 }}
          animate={{ pathLength: 1, opacity: 0.85 }}
          transition={{ duration: 1.65, ease: EASE_EXPO }}
        />

        {/* Secondary Investment Return Arc */}
        <motion.path
          d="M 140 365 C 440 460, 770 420, 1055 245"
          stroke="url(#corridorSubArc)"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={{ pathLength: prefersReduced ? 1 : 0, opacity: 0.15 }}
          animate={{ pathLength: 1, opacity: 0.5 }}
          transition={{ duration: 1.85, delay: 0.15, ease: EASE_EXPO }}
        />

        {/* Traveling Capital Signal Pulse Along Corridor Arc */}
        {!prefersReduced && (
          <motion.circle
            r="4"
            fill="#34D399"
            initial={{ offsetDistance: '0%', opacity: 0 }}
            animate={{
              offsetDistance: ['0%', '100%'],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: 5.5,
              repeat: Infinity,
              ease: 'easeInOut',
              repeatDelay: 0.8,
            }}
            style={{
              offsetPath: "path('M 140 365 C 390 155, 760 140, 1055 245')",
              filter: 'drop-shadow(0 0 8px rgba(52, 211, 153, 0.9))',
            }}
          />
        )}

        {/* SCZone Node Marker */}
        <g transform="translate(140, 365)">
          {!prefersReduced && (
            <motion.circle
              r="22"
              stroke="#34D399"
              strokeWidth="1"
              strokeOpacity="0.4"
              animate={{ scale: [0.85, 1.35, 0.85], opacity: [0.55, 0.1, 0.55] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <circle r="5" fill="#34D399" />
          <circle r="11" stroke="#34D399" strokeOpacity="0.45" strokeWidth="1.2" />
        </g>

        {/* JAFZA Node Marker */}
        <g transform="translate(1055, 245)">
          {!prefersReduced && (
            <motion.circle
              r="24"
              stroke="#FBBF24"
              strokeWidth="1"
              strokeOpacity="0.4"
              animate={{ scale: [0.9, 1.4, 0.9], opacity: [0.5, 0.1, 0.5] }}
              transition={{ duration: 4.1, delay: 0.7, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <circle r="5" fill="#FBBF24" />
          <circle r="12" stroke="#FBBF24" strokeOpacity="0.45" strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  );
};

/**
 * Institutional horizontal metric bar animating via GPU transform scaleX.
 */
export const MetricProgressTrack: React.FC<{
  ratio: number; // 0 to 1
  colorClass?: string;
  trackClass?: string;
  heightClass?: string;
  delay?: number;
}> = ({
  ratio,
  colorClass = 'bg-emerald-600',
  trackClass = 'bg-surface-3',
  heightClass = 'h-1',
  delay = 0.08,
}) => {
  const clamped = Math.max(0.04, Math.min(1, ratio));
  return (
    <div className={`w-full ${heightClass} ${trackClass} rounded-full overflow-hidden`}>
      <motion.div
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: clamped }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.75, delay, ease: EASE_EXPO }}
        className={`w-full h-full ${colorClass} rounded-full origin-start will-change-transform`}
        style={{ transformOrigin: 'inline-start' }}
      />
    </div>
  );
};

/**
 * Above-the-fold stagger container (animates immediately on mount).
 */
export const StaggerSection: React.FC<
  HTMLMotionProps<'div'> & { delay?: number }
> = ({ children, delay = 0, className = '', ...rest }) => (
  <motion.div
    initial="hidden"
    animate="visible"
    variants={{
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: {
          delayChildren: delay,
          staggerChildren: 0.055,
        },
      },
    }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);

/**
 * Below-the-fold scroll-triggered stagger container.
 */
export const RevealSection: React.FC<
  HTMLMotionProps<'div'> & { delay?: number }
> = ({ children, delay = 0, className = '', ...rest }) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.1 }}
    variants={{
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: {
          delayChildren: delay,
          staggerChildren: 0.065,
        },
      },
    }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);

export const StaggerCard: React.FC<HTMLMotionProps<'div'>> = ({
  children,
  className = '',
  ...rest
}) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 18, scale: 0.985 },
      visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.44, ease: EASE_EXPO },
      },
    }}
    whileHover={{ y: -3, transition: { duration: 0.18, ease: EASE_EXPO } }}
    whileTap={{ scale: 0.99, transition: { duration: 0.1 } }}
    className={`transition-shadow duration-200 hover:shadow-lg hover:shadow-slate-900/8 will-change-transform ${className}`}
    {...rest}
  >
    {children}
  </motion.div>
);

export const RevealBlock: React.FC<
  HTMLMotionProps<'div'> & { delay?: number }
> = ({ children, delay = 0, className = '', ...rest }) => (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.45, delay, ease: EASE_EXPO }}
    className={`will-change-[transform,opacity] ${className}`}
    {...rest}
  >
    {children}
  </motion.div>
);

export const MotionButton: React.FC<
  HTMLMotionProps<'button'> & { enterDelay?: number; animateEnter?: boolean }
> = ({ children, enterDelay = 0, animateEnter = false, className = '', ...rest }) => (
  <motion.button
    initial={animateEnter ? { opacity: 0, y: 6 } : false}
    animate={animateEnter ? { opacity: 1, y: 0 } : undefined}
    transition={
      animateEnter
        ? { duration: 0.26, delay: enterDelay, ease: EASE_EXPO }
        : { duration: 0.14, ease: EASE_EXPO }
    }
    whileHover={{ y: -1.5, transition: { duration: 0.14, ease: EASE_EXPO } }}
    whileTap={{ scale: 0.965, transition: { duration: 0.08 } }}
    className={`will-change-transform ${className}`}
    {...rest}
  >
    {children}
  </motion.button>
);

export const AnimatedIconBadge: React.FC<{
  children: React.ReactNode;
  className?: string;
  enterDelay?: number;
}> = ({ children, className = '', enterDelay = 0 }) => (
  <motion.span
    initial={{ opacity: 0, scale: 0.84 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.34, delay: enterDelay, ease: EASE_EXPO }}
    whileHover={{ scale: 1.08, rotate: 2, transition: { duration: 0.16, ease: EASE_EXPO } }}
    whileTap={{ scale: 0.94 }}
    className={`inline-flex items-center justify-center will-change-transform ${className}`}
  >
    {children}
  </motion.span>
);

export const SlidingTabPill: React.FC<{
  layoutId: string;
  className?: string;
}> = ({ layoutId, className = 'bg-surface shadow-xs' }) => (
  <motion.span
    layoutId={layoutId}
    transition={SPRING_DOCK}
    className={`absolute inset-0 rounded-lg pointer-events-none ${className}`}
  />
);

export const SmoothCollapse: React.FC<{
  open: boolean;
  children: React.ReactNode;
}> = ({ open, children }) => (
  <AnimatePresence initial={false}>
    {open && (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.28, ease: EASE_EXPO }}
        className="overflow-hidden"
      >
        {children}
      </motion.div>
    )}
  </AnimatePresence>
);

/**
 * Smooth EaseOutExpo numeric interpolation for executive KPIs and computed values.
 */
export const AnimatedNumber: React.FC<{
  value: number;
  format?: (val: number) => string;
  durationMs?: number;
}> = ({ value, format = (v) => String(Math.round(v)), durationMs = 560 }) => {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(value);
  const fromRef = useRef<number>(0);

  useEffect(() => {
    if (prefersReduced || !Number.isFinite(value)) {
      setDisplay(value);
      fromRef.current = value;
      return;
    }

    const startVal = fromRef.current;
    const delta = value - startVal;
    if (Math.abs(delta) < 1e-6) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / durationMs, 1);
      // easeOutExpo
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const current = startVal + delta * eased;
      setDisplay(current);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReduced]);

  return <>{format(display)}</>;
};
