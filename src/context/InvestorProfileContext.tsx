import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_INVESTOR_PROFILE,
  DEFAULT_MICRO_PROFILE,
  DEFAULT_PRIORITIES,
  PRIORITY_PRESETS,
} from '../engine/decisionEngine';
import type { SavedAssessmentRecord } from '../firebase';
import type {
  InvestorPriorityKey,
  InvestorProjectInput,
  InvestorTier,
  MicroInvestorInput,
} from '../types';

const ACTIVE_PROFILE_KEY = 'zerronm_invest_active_profile_v2';
const MICRO_PROFILE_KEY = 'zerronm_invest_micro_profile_v1';
const INVESTOR_TIER_KEY = 'zerronm_investor_tier_v1';
const EXT_PROFILE_PREFIX = 'zerronm_invest_ext_profile_';
const LEGACY_EXT_PREFIX = 'investiq_ext_profile_';

interface ExtendedProfileFields {
  projectDescription?: string;
  currency?: InvestorProjectInput['currency'];
  projectScale?: InvestorProjectInput['projectScale'];
  productsServices?: string;
  infrastructureNeed?: InvestorProjectInput['infrastructureNeed'];
  transportRequirements?: string;
  shippingRequirements?: string;
  portAccessNeed?: string;
  priorities?: Record<InvestorPriorityKey, number>;
}

function readStoredActiveProfile(): InvestorProjectInput {
  if (typeof window === 'undefined') return DEFAULT_INVESTOR_PROFILE;
  try {
    const raw = window.localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (!raw) return DEFAULT_INVESTOR_PROFILE;
    const parsed = JSON.parse(raw) as Partial<InvestorProjectInput>;
    // One-time migration: earlier builds shipped a default profile with
    // 180 jobs and a "large" scale that nobody entered. Drop them so they are
    // never shown as the investor's own answers.
    const looksLikeOldDefault =
      parsed.expectedJobs === 180 &&
      parsed.projectScale === 'large' &&
      parsed.capexUsd === 8000000;
    const migrated: Partial<InvestorProjectInput> = looksLikeOldDefault
      ? { ...parsed, expectedJobs: 0, projectScale: undefined, capexUsd: 0 }
      : parsed;
    return {
      ...DEFAULT_INVESTOR_PROFILE,
      ...migrated,
      priorities: {
        ...DEFAULT_PRIORITIES,
        ...(parsed.priorities ?? {}),
      },
      targetMarkets:
        Array.isArray(migrated.targetMarkets) && migrated.targetMarkets.length > 0
          ? migrated.targetMarkets
          : DEFAULT_INVESTOR_PROFILE.targetMarkets,
    };
  } catch {
    return DEFAULT_INVESTOR_PROFILE;
  }
}

function readStoredMicroProfile(): MicroInvestorInput {
  if (typeof window === 'undefined') return DEFAULT_MICRO_PROFILE;
  try {
    const raw = window.localStorage.getItem(MICRO_PROFILE_KEY);
    if (!raw) return DEFAULT_MICRO_PROFILE;
    const parsed = JSON.parse(raw) as Partial<MicroInvestorInput>;
    return { ...DEFAULT_MICRO_PROFILE, ...parsed };
  } catch {
    return DEFAULT_MICRO_PROFILE;
  }
}

function readStoredTier(): InvestorTier {
  if (typeof window === 'undefined') return 'micro_retail';
  try {
    const saved = window.localStorage.getItem(INVESTOR_TIER_KEY);
    return saved === 'enterprise_zone' ? 'enterprise_zone' : 'micro_retail';
  } catch {
    return 'micro_retail';
  }
}

export function saveExtendedFieldsForAssessment(
  assessmentId: string,
  profile: InvestorProjectInput
): void {
  if (typeof window === 'undefined' || !assessmentId) return;
  try {
    const ext: ExtendedProfileFields = {
      projectDescription: profile.projectDescription,
      currency: profile.currency,
      projectScale: profile.projectScale,
      productsServices: profile.productsServices,
      infrastructureNeed: profile.infrastructureNeed,
      transportRequirements: profile.transportRequirements,
      shippingRequirements: profile.shippingRequirements,
      portAccessNeed: profile.portAccessNeed,
      priorities: profile.priorities,
    };
    window.localStorage.setItem(`${EXT_PROFILE_PREFIX}${assessmentId}`, JSON.stringify(ext));
  } catch {
    // Ignore storage quota errors
  }
}

export function readExtendedFieldsForAssessment(assessmentId: string): ExtendedProfileFields | null {
  if (typeof window === 'undefined' || !assessmentId) return null;
  try {
    const raw =
      window.localStorage.getItem(`${EXT_PROFILE_PREFIX}${assessmentId}`) ??
      window.localStorage.getItem(`${LEGACY_EXT_PREFIX}${assessmentId}`);
    if (!raw) return null;
    return JSON.parse(raw) as ExtendedProfileFields;
  } catch {
    return null;
  }
}

interface InvestorProfileContextValue {
  investorTier: InvestorTier;
  setInvestorTier: React.Dispatch<React.SetStateAction<InvestorTier>>;
  profile: InvestorProjectInput;
  setProfile: React.Dispatch<React.SetStateAction<InvestorProjectInput>>;
  microProfile: MicroInvestorInput;
  setMicroProfile: React.Dispatch<React.SetStateAction<MicroInvestorInput>>;
  updatePriority: (key: InvestorPriorityKey, weight: number) => void;
  applyPriorityPreset: (presetId: keyof typeof PRIORITY_PRESETS) => void;
  loadFromAssessment: (record: SavedAssessmentRecord) => InvestorProjectInput;
  resetProfile: () => void;
  resetMicroProfile: () => void;
}

const InvestorProfileContext = createContext<InvestorProfileContextValue | null>(null);

export function InvestorProfileProvider({ children }: { children: React.ReactNode }) {
  const [investorTier, setInvestorTier] = useState<InvestorTier>(readStoredTier);
  const [profile, setProfile] = useState<InvestorProjectInput>(readStoredActiveProfile);
  const [microProfile, setMicroProfile] = useState<MicroInvestorInput>(readStoredMicroProfile);

  useEffect(() => {
    try {
      window.localStorage.setItem(INVESTOR_TIER_KEY, investorTier);
    } catch {
      // ignore
    }
  }, [investorTier]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage restrictions
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MICRO_PROFILE_KEY, JSON.stringify(microProfile));
    } catch {
      // ignore
    }
  }, [microProfile]);

  const updatePriority = useCallback((key: InvestorPriorityKey, weight: number) => {
    const clamped = Math.min(5, Math.max(1, Math.round(weight)));
    setProfile((prev) => ({
      ...prev,
      priorities: {
        ...DEFAULT_PRIORITIES,
        ...(prev.priorities ?? {}),
        [key]: clamped,
      },
    }));
  }, []);

  const applyPriorityPreset = useCallback((presetId: keyof typeof PRIORITY_PRESETS) => {
    const preset = PRIORITY_PRESETS[presetId];
    if (!preset) return;
    setProfile((prev) => ({
      ...prev,
      priorities: { ...preset.weights },
    }));
  }, []);

  const loadFromAssessment = useCallback((record: SavedAssessmentRecord) => {
    const ext = readExtendedFieldsForAssessment(record.id);
    const merged: InvestorProjectInput = {
      ...DEFAULT_INVESTOR_PROFILE,
      projectName: record.projectName,
      projectDescription: record.projectDescription || ext?.projectDescription || '',
      activityId: record.activityId,
      primaryGoal: record.primaryGoal,
      targetMarkets: record.targetMarkets,
      capexUsd: record.capexUsd,
      expectedJobs: record.expectedJobs,
      productionWithinTwoYears: record.productionWithinTwoYears,
      strategicGoldenLicense: record.strategicGoldenLicense,
      importsHeavyEquipment: record.importsHeavyEquipment,
      needsSeaAirCorridor: record.needsSeaAirCorridor,
      costSensitivity: record.costSensitivity,
      taxPriority: record.taxPriority,
      freeZoneSubstanceReady: record.freeZoneSubstanceReady,
      unrestrictedRepatriationPriority: record.unrestrictedRepatriationPriority,
      customNotes: record.customNotes,
      currency: record.currency ?? ext?.currency ?? 'USD',
      projectScale:
        record.projectScale ??
        ext?.projectScale ??
        (record.capexUsd >= 25000000
          ? 'mega_strategic'
          : record.capexUsd >= 3000000
            ? 'large'
            : 'small_medium'),
      productsServices: record.productsServices || ext?.productsServices || '',
      infrastructureNeed:
        record.infrastructureNeed ??
        ext?.infrastructureNeed ??
        (record.needsSeaAirCorridor ? 'sea_air_multimodal' : 'industrial_land_port'),
      transportRequirements: record.transportRequirements || ext?.transportRequirements || '',
      shippingRequirements: record.shippingRequirements || ext?.shippingRequirements || '',
      portAccessNeed: record.portAccessNeed || ext?.portAccessNeed || '',
      priorities: {
        ...DEFAULT_PRIORITIES,
        ...(ext?.priorities ?? {}),
        ...(record.priorities ?? {}),
      },
    };
    setInvestorTier('enterprise_zone');
    setProfile(merged);
    return merged;
  }, []);

  const resetProfile = useCallback(() => {
    setProfile(DEFAULT_INVESTOR_PROFILE);
  }, []);

  const resetMicroProfile = useCallback(() => {
    setMicroProfile(DEFAULT_MICRO_PROFILE);
  }, []);

  return (
    <InvestorProfileContext.Provider
      value={{
        investorTier,
        setInvestorTier,
        profile,
        setProfile,
        microProfile,
        setMicroProfile,
        updatePriority,
        applyPriorityPreset,
        loadFromAssessment,
        resetProfile,
        resetMicroProfile,
      }}
    >
      {children}
    </InvestorProfileContext.Provider>
  );
}

export function useInvestorProfile(): InvestorProfileContextValue {
  const ctx = useContext(InvestorProfileContext);
  if (!ctx) {
    throw new Error('useInvestorProfile must be used inside InvestorProfileProvider');
  }
  return ctx;
}
