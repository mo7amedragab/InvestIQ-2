import React, { createContext, useCallback, useContext, useMemo, useRef } from 'react';
import type { PageId } from '../types';

export type ExplainSnapshot = Record<string, unknown>;

interface ExplainContextValue {
  register: (page: PageId, snapshot: ExplainSnapshot) => void;
  get: (page: PageId) => ExplainSnapshot;
}

const ExplainContext = createContext<ExplainContextValue | null>(null);

/**
 * Holds a small snapshot of what each screen currently shows, so the "اشرح لي"
 * panel can send real values to the explanation endpoint. Nothing here can write
 * back into page state: the snapshot is read-only input for the model.
 */
export function ExplainProvider({ children }: { children: React.ReactNode }) {
  const store = useRef<Record<string, ExplainSnapshot>>({});

  const register = useCallback((page: PageId, snapshot: ExplainSnapshot) => {
    store.current[page] = snapshot;
  }, []);

  const get = useCallback((page: PageId) => store.current[page] ?? {}, []);

  const value = useMemo(() => ({ register, get }), [register, get]);

  return <ExplainContext.Provider value={value}>{children}</ExplainContext.Provider>;
}

export function useExplainContext(): ExplainContextValue {
  const ctx = useContext(ExplainContext);
  if (!ctx) throw new Error('useExplainContext must be used inside ExplainProvider');
  return ctx;
}

/** Publish what this screen is showing. Call from any page with a memoised object. */
export function useExplainSnapshot(page: PageId, snapshot: ExplainSnapshot): void {
  const { register } = useExplainContext();
  const serialized = JSON.stringify(snapshot);
  // Re-register only when the values actually change.
  useMemo(() => {
    register(page, JSON.parse(serialized) as ExplainSnapshot);
    return serialized;
  }, [page, register, serialized]);
}
