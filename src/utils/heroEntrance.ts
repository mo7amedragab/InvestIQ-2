/**
 * Hero -> app hand-over: the app shell rises over the hero like a sheet.
 *
 * The landing page arms this before it navigates. The app shell then positions
 * itself off the bottom edge in a layout effect, which runs before the browser
 * paints, so the shell is never seen in its resting place first. The landing
 * page animates it up and releases the inline styles when it settles.
 *
 * Kept in its own module because both the landing page and the layout need it
 * and neither should import the other.
 */
export const HERO_ENTRANCE_KEY = 'zr-hero-entrance';

export const HERO_SHEET_ARMED_ATTR = 'data-zr-sheet-armed';

/** A stale arming must never leave the shell parked off-screen. */
const ARM_WINDOW_MS = 1500;

let armedAt = 0;
let inFlight = false;

export const armHeroSheet = () => {
  armedAt = performance.now();
};

export const isHeroSheetArmed = () =>
  armedAt > 0 && performance.now() - armedAt < ARM_WINDOW_MS;

export const disarmHeroSheet = () => {
  armedAt = 0;
};

/** Runs before paint, so the shell starts below the fold instead of on screen. */
export const attachHeroSheet = (el: HTMLElement | null) => {
  if (!el || !isHeroSheetArmed()) return;
  armedAt = 0;
  inFlight = true;
  el.setAttribute(HERO_SHEET_ARMED_ATTR, '');
  el.style.position = 'relative';
  el.style.zIndex = '70';
  el.style.transform = 'translate3d(0, 100%, 0)';
  el.style.borderTopLeftRadius = '16px';
  el.style.borderTopRightRadius = '16px';
  el.style.boxShadow = '0 -24px 60px rgba(2, 6, 23, 0.45)';
  el.style.overflow = 'hidden';
  el.style.willChange = 'transform';
};

export const isHeroSheetInFlight = () => inFlight;

export const releaseHeroSheet = (el: HTMLElement) => {
  inFlight = false;
  el.removeAttribute(HERO_SHEET_ARMED_ATTR);
  el.style.position = '';
  el.style.zIndex = '';
  el.style.transform = '';
  el.style.borderTopLeftRadius = '';
  el.style.borderTopRightRadius = '';
  el.style.boxShadow = '';
  el.style.overflow = '';
  el.style.willChange = '';
};
