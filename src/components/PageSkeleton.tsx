import React from 'react';
import { Language } from '../types';

/**
 * Lightweight placeholder for a route that is still loading.
 *
 * Routes are code-split, so the first paint of a page can land before its
 * chunk arrives. This keeps that frame cheap and stable: no charts, no data,
 * just the shape of the page at roughly its final height, so nothing jumps
 * when the real content takes over.
 */
export const PageSkeleton: React.FC<{ lang?: Language }> = ({ lang = 'ar' }) => (
  <div
    className="mx-auto w-full max-w-[1360px] space-y-4 px-3 py-4 sm:px-6 sm:py-6"
    role="status"
    aria-live="polite"
    aria-label={lang === 'ar' ? 'جارٍ تحميل الصفحة' : 'Loading page'}
  >
    <div className="h-7 w-56 rounded-md bg-surface-3 motion-safe:animate-pulse" />
    <div className="h-4 w-80 max-w-full rounded bg-surface-3/70 motion-safe:animate-pulse" />
    <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-line bg-surface p-4 shadow-sm"
          style={{ minHeight: 148 }}
        >
          <div className="mb-3 h-4 w-24 rounded bg-surface-3 motion-safe:animate-pulse" />
          <div className="mb-2 h-3 w-full rounded bg-surface-3/70" />
          <div className="mb-2 h-3 w-5/6 rounded bg-surface-3/70" />
          <div className="h-3 w-2/3 rounded bg-surface-3/70" />
        </div>
      ))}
    </div>
    <div
      className="rounded-2xl border border-line bg-surface p-4 shadow-sm"
      style={{ minHeight: 220 }}
    >
      <div className="mb-3 h-4 w-40 rounded bg-surface-3 motion-safe:animate-pulse" />
      <div className="h-3 w-full rounded bg-surface-3/70" />
    </div>
  </div>
);

export default PageSkeleton;
