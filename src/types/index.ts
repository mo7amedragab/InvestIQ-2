/** A link the assistant actually retrieved from live web search, kept apart from the grounded sources. */
export interface WebSourceLink {
  title: string;
  uri: string;
}

export type Language = 'ar' | 'en';

export type PageId =
  | 'landing'
  | 'advisor'
  | 'dashboard'
  | 'zones'
  | 'incentives'
  | 'compare'
  | 'simulator'
  | 'reports'
  | 'indicators'
  | 'calculator'
  | 'assistant'
  | 'account'
  | 'glossary'
  | 'settings'
  | 'admin';

export type ZoneId = 'sczone' | 'jafza';

export type VerificationBadge = 'Verified' | 'Needs Review' | 'Demo Data' | 'Unavailable';

export type IncentiveCategory =
  | 'tax'
  | 'customs'
  | 'financial'
  | 'legislative'
  | 'administrative';

export type IncentiveStatus =
  | 'verified_active'
  | 'historical'
  | 'needs_verification'
  | 'unknown';

export type CurrencyCode = 'USD' | 'EGP' | 'AED';

export type ProjectScaleId = 'small_medium' | 'large' | 'mega_strategic';

export type InfrastructureNeedId =
  | 'industrial_land_port'
  | 'sea_air_multimodal'
  | 'bonded_warehouse_logistics'
  | 'utilities_special_approvals';

export type InvestorPriorityKey =
  | 'tax'
  | 'customs'
  | 'financial'
  | 'legislative_admin'
  | 'operating_costs'
  | 'geography'
  | 'infrastructure'
  | 'logistics'
  | 'market_access';

export interface LocalizedText {
  ar: string;
  en: string;
}

export type BilingualText = LocalizedText;

export interface SourceRef {
  id: string;
  name: LocalizedText;
  type: 'academic' | 'official_authority' | 'legislation' | 'news_official' | 'international_org';
  yearOrDate: string;
  url?: string;
  lastVerified: string;
  supports: LocalizedText;
  /** Verbatim sentence from the document that carries the figure, in the document's own language. */
  quote?: { text: string; lang: 'ar' | 'en'; page?: string };
  verificationBadge?: VerificationBadge;
}

export interface ZoneProfile {
  id: ZoneId;
  code: string;
  name: LocalizedText;
  country: LocalizedText;
  currency: string;
  establishedYear: number;
  governingAuthority: LocalizedText;
  areaSqKm: string | null;
  summary: LocalizedText;
  geography: LocalizedText;
  infrastructure: {
    ports: LocalizedText[];
    industrialAreas: LocalizedText[];
    airportsAndTransport: LocalizedText;
    logisticsIntegration: LocalizedText;
  };
  sectors: LocalizedText[];
  strategicGoals: LocalizedText;
  headlineStats: {
    label: LocalizedText;
    value: LocalizedText;
    definitionNote: LocalizedText;
    sourceId: string;
    period: string;
  }[];
  dataAvailabilityNote: LocalizedText;
  sourceIds: string[];
  verificationStatus?: VerificationBadge;
}

export interface IncentiveItem {
  id: string;
  zoneId: ZoneId;
  category: IncentiveCategory;
  name: LocalizedText;
  description: LocalizedText;
  eligibility: LocalizedText;
  beneficiaries: LocalizedText;
  restrictions: LocalizedText;
  effectiveStart?: string;
  effectiveEnd?: string;
  legalBasis: LocalizedText;
  status: IncentiveStatus;
  verificationBadge?: VerificationBadge;
  applicableActivities?: ActivityId[];
  sourceId: string;
  lastVerified: string;
}

export type IndicatorMetricType =
  | 'confirmed_contracts'
  | 'approved_projects'
  | 'attracted_investments'
  | 'fdi_share'
  | 'companies_count'
  | 'jobs_count'
  | 'cumulative_zone_investments';

export interface IndicatorObservation {
  id: string;
  zoneId: ZoneId;
  metricType: IndicatorMetricType;
  metricLabel: LocalizedText;
  definition: LocalizedText;
  periodBucket: '2014-2015' | '2016-2020' | '2021-2026' | 'snapshot';
  year: number;
  dateLabel: LocalizedText;
  valueNumeric: number | null;
  unit: LocalizedText;
  displayValue: LocalizedText;
  isPartialYear?: boolean;
  isCumulative?: boolean;
  sourceId: string;
  caveat: LocalizedText;
}

export interface ComparisonRow {
  id: string;
  dimension: 'tax' | 'customs' | 'legislative' | 'financial' | 'geography' | 'infrastructure' | 'logistics' | 'sectors' | 'indicators' | 'data_quality';
  criterion: LocalizedText;
  sczoneValue: LocalizedText;
  jafzaValue: LocalizedText;
  analyticalNote: LocalizedText;
  sourceIds: string[];
  priorityKeys?: InvestorPriorityKey[];
  dataGapNote?: LocalizedText;
}

export interface DemoProjectSummary {
  id: string;
  name: LocalizedText;
  zoneId: ZoneId;
  sector: LocalizedText;
  capitalUSD: number;
  durationYears: number;
  isDemo: true;
}

export type ActivityId =
  | 'green_energy'
  | 'heavy_manufacturing'
  | 'pharma_medical'
  | 'trade_reexport'
  | 'logistics_sea_air'
  | 'tech_datacenters'
  | 'textiles_consumer'
  | 'maritime_services';

export type PrimaryGoalId =
  | 'industrial_localization'
  | 'reexport_hub'
  | 'domestic_egypt_access'
  | 'regional_hq';

export type TargetMarketId =
  | 'eu_africa_fta'
  | 'mena_gcc'
  | 'asia_global'
  | 'egypt_domestic'
  | 'uae_mainland';

export interface CostFactorItem {
  id: string;
  category: LocalizedText;
  sczoneRule: LocalizedText;
  jafzaRule: LocalizedText;
  investorImplication: LocalizedText;
  sourceIds: string[];
  dataGapNote?: LocalizedText;
}

export interface TargetMarketProfile {
  id: TargetMarketId;
  label: LocalizedText;
  description: LocalizedText;
  sczoneAccess: LocalizedText;
  jafzaAccess: LocalizedText;
  advantageZone: ZoneId | 'balanced';
  sourceIds: string[];
}

export interface EligibleActivityProfile {
  id: ActivityId;
  label: LocalizedText;
  sczoneStatus: 'priority' | 'eligible' | 'conditional';
  jafzaStatus: 'priority' | 'eligible' | 'conditional';
  sczoneCluster: LocalizedText;
  jafzaCluster: LocalizedText;
  eligibilitySummary: LocalizedText;
  sourceIds: string[];
}

export interface InvestorProjectInput {
  projectName: string;
  projectDescription?: string;
  activityId: ActivityId;
  primaryGoal: PrimaryGoalId;
  targetMarkets: TargetMarketId[];
  capexUsd: number;
  expectedJobs: number;
  productionWithinTwoYears: boolean;
  strategicGoldenLicense: boolean;
  importsHeavyEquipment: boolean;
  needsSeaAirCorridor: boolean;
  costSensitivity: 'capex_opex_relief' | 'speed_clearance' | 'balanced';
  taxPriority: 'ongoing_zero_qualifying' | 'capex_deduction' | 'balanced';
  freeZoneSubstanceReady: boolean;
  unrestrictedRepatriationPriority: boolean;
  customNotes: string;
  currency?: CurrencyCode;
  projectScale?: ProjectScaleId;
  productsServices?: string;
  infrastructureNeed?: InfrastructureNeedId;
  transportRequirements?: string;
  shippingRequirements?: string;
  portAccessNeed?: string;
  priorities?: Record<InvestorPriorityKey, number>;
  /** Fields the investor actually changed, so defaults are never presented as answers. */
  answeredFields?: string[];
}

export type IncentiveApplicabilityStatus = 'applicable' | 'conditional' | 'not_applicable';

export interface IncentiveEvaluation {
  incentive: IncentiveItem;
  source: SourceRef | undefined;
  applicability: IncentiveApplicabilityStatus;
  reason: LocalizedText;
  actionNote: LocalizedText;
}

export interface CriterionScoreBreakdown {
  id: 'tax_exemptions' | 'customs_markets' | 'infrastructure_logistics' | 'costs_governance';
  label: LocalizedText;
  sczoneScore: number;
  jafzaScore: number;
  maxScore: number;
  rationale: LocalizedText;
  sourceIds: string[];
}

export interface PriorityDimensionScore {
  key: InvestorPriorityKey;
  label: LocalizedText;
  weight: number;
  sczoneRawScore: number;
  jafzaRawScore: number;
  sczoneWeightedScore: number;
  jafzaWeightedScore: number;
  /** False when no published fact exists for this dimension. */
  computed?: boolean;
  sczoneFact?: import('../data/scoringFacts').ZoneFact;
  jafzaFact?: import('../data/scoringFacts').ZoneFact;
  gapReason?: LocalizedText;
}

export interface DataGapItem {
  id: string;
  zoneScope: 'sczone' | 'jafza' | 'both';
  title: LocalizedText;
  reason: LocalizedText;
  impactOnDecision: LocalizedText;
  sourceIds: string[];
}

export interface CalculatorSeedConfig {
  name: string;
  zoneId: ZoneId;
  sector: string;
  currency: 'USD' | 'EGP' | 'AED';
  initialInvestment: number;
  suggestedAnnualRevenue?: number;
  suggestedAnnualOpex?: number;
  suggestedDurationYears?: number;
  useSectorAShield?: boolean;
  taxRatePct: number;
}

export interface ZoneRecommendationResult {
  recommendedZone: ZoneId | 'dual_fit';
  marginLevel: 'clear' | 'moderate' | 'close';
  sczoneTotalScore: number;
  jafzaTotalScore: number;
  headline: LocalizedText;
  executiveSummary: LocalizedText;
  recommendedSubHub: LocalizedText;
  alternativeRoleNote: LocalizedText;
  criteriaBreakdown: CriterionScoreBreakdown[];
  weightedDimensions: PriorityDimensionScore[];
  /** How many of the nine dimensions are computed from a published fact. */
  scoringCoverage?: { computed: number; total: number };
  /** True when too few dimensions carry a published fact to name a winner. */
  partialComparison?: boolean;
  profileGaps: LocalizedText[];
  missingDataGaps: DataGapItem[];
  isInconclusive: boolean;
  inconclusiveReason?: LocalizedText | null;
  primaryReasons: {
    title: LocalizedText;
    detail: LocalizedText;
    sourceIds: string[];
    /** Priority dimensions whose weights made this reason rank where it did. */
    weightKeys?: InvestorPriorityKey[];
  }[];
  caveatsAndRisks: {
    title: LocalizedText;
    detail: LocalizedText;
    sourceIds: string[];
  }[];
  incentiveEvaluations: IncentiveEvaluation[];
  matchedCosts: CostFactorItem[];
  matchedMarkets: TargetMarketProfile[];
  activityProfile: EligibleActivityProfile;
  citedSources: SourceRef[];
  calculatorSeed: CalculatorSeedConfig;
}

export interface ShiftedIncentiveSummary {
  incentiveId: string;
  name: LocalizedText;
  zoneId: ZoneId;
  fromStatus: IncentiveApplicabilityStatus;
  toStatus: IncentiveApplicabilityStatus;
}

export interface WhatIfComparisonResult {
  baseline: ZoneRecommendationResult;
  simulated: ZoneRecommendationResult;
  zoneFlipped: boolean;
  sczoneDelta: number;
  jafzaDelta: number;
  criterionDeltas: {
    id: CriterionScoreBreakdown['id'];
    label: LocalizedText;
    sczoneDelta: number;
    jafzaDelta: number;
  }[];
  shiftedIncentives: ShiftedIncentiveSummary[];
  causalSummary: LocalizedText[];
}

export interface ScoringConfigValues {
  id: string;
  sczoneCalibration: number;
  jafzaCalibration: number;
  incentiveWeightMultiplier: number;
  logisticsWeightMultiplier: number;
  infrastructureWeightMultiplier: number;
  notes: string;
  updatedBy?: string;
  updatedAtMs?: number;
}

export interface CatalogRegulationItem {
  id: string;
  zoneId: ZoneId | 'both';
  titleAr: string;
  titleEn: string;
  lawReference: string;
  summaryAr: string;
  summaryEn: string;
  status: IncentiveStatus;
  verificationBadge: VerificationBadge;
  sourceId: string;
  updatedBy: string;
  updatedAtMs: number;
}

export interface UpdateHistoryEntry {
  id: string;
  entityType: 'zone' | 'incentive' | 'regulation' | 'source' | 'scoring' | 'user_role';
  entityId: string;
  action: 'create' | 'update' | 'delete';
  summary: string;
  adminEmail: string;
  createdAtMs: number;
}

export interface FactSplitPayload {
  verifiedFacts?: string[];
  analyticalInterpretations?: string[];
  estimates?: string[];
  missingData?: string[];
}

/* Micro-investor scaffolding (ported from the AI Studio commit).
   Types only: no figure is attached to them here. */
export type InvestorTier = 'micro_retail' | 'enterprise_zone';

export type MicroGoalId =
  | 'capital_preservation_income'
  | 'balanced_growth'
  | 'inflation_hedge'
  | 'micro_business_launch';

export type MicroLiquidityId = 'anytime' | 'short_6_12m' | 'long_3y_plus';

export type MicroRiskTolerance = 'low' | 'moderate' | 'high';

export interface MicroInvestorInput {
  investorName: string;
  budgetAmount: number;
  currency: 'EGP' | 'USD' | 'AED';
  goal: MicroGoalId;
  liquidityNeed: MicroLiquidityId;
  riskTolerance: MicroRiskTolerance;
  businessIdea: string;
  wantsIslamicSharia: boolean;
}

