import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INCENTIVES_DATA, RESEARCH_SOURCES, ZONES_DATA } from '../data/researchData';
import { setActiveJointStockMinimumEgp } from '../data/capitalRequirements';
import {
  fetchCatalogRequirements,
  fetchCatalogIncentives,
  fetchCatalogRegulations,
  fetchCatalogSources,
  fetchCatalogZones,
  fetchScoringConfig,
  type CatalogRequirementRecord,
  type CatalogZoneOverrideRecord,
} from '../firebase';
import type {
  CatalogRegulationItem,
  IncentiveItem,
  ScoringConfigValues,
  SourceRef,
  VerificationBadge,
  ZoneId,
  ZoneProfile,
} from '../types';

export const DEFAULT_SCORING_CONFIG: ScoringConfigValues = {
  id: 'default',
  sczoneCalibration: 0,
  jafzaCalibration: 0,
  incentiveWeightMultiplier: 1,
  logisticsWeightMultiplier: 1,
  infrastructureWeightMultiplier: 1,
  notes: '',
};

interface CatalogContextValue {
  zones: Record<ZoneId, ZoneProfile>;
  incentives: IncentiveItem[];
  sources: Record<string, SourceRef>;
  regulations: CatalogRegulationItem[];
  scoringConfig: ScoringConfigValues;
  zoneOverrides: CatalogZoneOverrideRecord[];
  customIncentiveIds: Set<string>;
  customSourceIds: Set<string>;
  catalogLoading: boolean;
  reloadCatalog: () => Promise<void>;
  getIncentiveBadge: (item: IncentiveItem) => VerificationBadge;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [zoneOverrides, setZoneOverrides] = useState<CatalogZoneOverrideRecord[]>([]);
  const [catalogIncentives, setCatalogIncentives] = useState<IncentiveItem[]>([]);
  const [regulations, setRegulations] = useState<CatalogRegulationItem[]>([]);
  const [catalogSources, setCatalogSources] = useState<SourceRef[]>([]);
  const [scoringConfig, setScoringConfig] = useState<ScoringConfigValues>(DEFAULT_SCORING_CONFIG);
  const [catalogRequirements, setCatalogRequirements] = useState<CatalogRequirementRecord[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const reloadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [z, inc, reg, src, sc, reqs] = await Promise.all([
        fetchCatalogZones(),
        fetchCatalogIncentives(),
        fetchCatalogRegulations(),
        fetchCatalogSources(),
        fetchScoringConfig(),
        fetchCatalogRequirements(),
      ]);
      setZoneOverrides(z);
      setCatalogIncentives(inc);
      setRegulations(reg);
      setCatalogSources(src);
      setScoringConfig(sc ?? DEFAULT_SCORING_CONFIG);
      setCatalogRequirements(reqs);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadCatalog();
  }, [reloadCatalog]);

  const zones = useMemo(() => {
    const merged: Record<ZoneId, ZoneProfile> = {
      sczone: { ...ZONES_DATA.sczone, verificationStatus: 'Verified' },
      jafza: { ...ZONES_DATA.jafza, verificationStatus: 'Verified' },
    };
    for (const ov of zoneOverrides) {
      const base = merged[ov.id];
      if (!base) continue;
      merged[ov.id] = {
        ...base,
        name: {
          ar: ov.nameAr || base.name.ar,
          en: ov.nameEn || base.name.en,
        },
        governingAuthority: {
          ar: ov.authorityAr || base.governingAuthority.ar,
          en: ov.authorityEn || base.governingAuthority.en,
        },
        summary: {
          ar: ov.summaryAr || base.summary.ar,
          en: ov.summaryEn || base.summary.en,
        },
        dataAvailabilityNote: {
          ar: ov.areaNoteAr || base.dataAvailabilityNote.ar,
          en: ov.areaNoteEn || base.dataAvailabilityNote.en,
        },
        verificationStatus: ov.verificationStatus,
      };
    }
    return merged;
  }, [zoneOverrides]);

  const incentives = useMemo(() => {
    const map = new Map<string, IncentiveItem>();
    for (const item of INCENTIVES_DATA) {
      const badge: VerificationBadge =
        item.status === 'verified_active'
          ? 'Verified'
          : item.status === 'needs_verification'
            ? 'Needs Review'
            : item.status === 'unknown'
              ? 'Unavailable'
              : 'Needs Review';
      map.set(item.id, { ...item, verificationBadge: badge });
    }
    for (const custom of catalogIncentives) {
      map.set(custom.id, custom);
    }
    return Array.from(map.values());
  }, [catalogIncentives]);

  // The approved capital requirement (Firestore) becomes the single threshold
  // every gate in the app reads; without an approved record the bundled,
  // sourced value stays in force.
  useEffect(() => {
    const jointStock = catalogRequirements.find((r) => r.id === 'egypt_joint_stock_minimum');
    setActiveJointStockMinimumEgp(jointStock?.amountLocal ?? null);
  }, [catalogRequirements]);

  const sources = useMemo(() => {
    const map: Record<string, SourceRef> = { ...RESEARCH_SOURCES };
    for (const src of catalogSources) {
      map[src.id] = src;
    }
    return map;
  }, [catalogSources]);

  const customIncentiveIds = useMemo(
    () => new Set(catalogIncentives.map((i) => i.id)),
    [catalogIncentives]
  );

  const customSourceIds = useMemo(
    () => new Set(catalogSources.map((s) => s.id)),
    [catalogSources]
  );

  const getIncentiveBadge = useCallback((item: IncentiveItem): VerificationBadge => {
    if (item.verificationBadge) return item.verificationBadge;
    if (item.status === 'verified_active') return 'Verified';
    if (item.status === 'unknown') return 'Unavailable';
    return 'Needs Review';
  }, []);

  return (
    <CatalogContext.Provider
      value={{
        zones,
        incentives,
        sources,
        regulations,
        scoringConfig,
        zoneOverrides,
        customIncentiveIds,
        customSourceIds,
        catalogLoading,
        reloadCatalog,
        getIncentiveBadge,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
};

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used inside CatalogProvider');
  }
  return ctx;
}
