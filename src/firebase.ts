import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  ActivityId,
  ComparisonRow,
  InvestorProjectInput,
  Language,
  PrimaryGoalId,
  TargetMarketId,
  ZoneId,
} from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export interface InvestorProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  preferredLang: Language;
  role: 'investor' | 'admin';
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface SavedProjectRecord {
  id: string;
  ownerId: string;
  name: string;
  zoneId: ZoneId;
  sector: string;
  currency: 'USD' | 'EGP' | 'AED';
  initialInvestment: number;
  annualRevenue: number;
  annualOpex: number;
  revenueGrowthPct: number;
  opexGrowthPct: number;
  durationYears: number;
  discountRatePct: number;
  taxRatePct: number;
  npv: number;
  roiPct: number;
  irrPct: number | null;
  simplePayback: number | null;
  status: 'active' | 'archived';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SavedComparisonRecord {
  id: string;
  ownerId: string;
  title: string;
  focusZone: 'sczone' | 'jafza' | 'balanced';
  selectedDimensions: ComparisonRow['dimension'][];
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `item_${Date.now()}`;
}

function toMs(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

export async function ensureUserProfile(
  user: User,
  preferredLang: Language
): Promise<InvestorProfileDoc> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Investor')
      .trim()
      .slice(0, 120);
    const email = (user.email || '').trim().slice(0, 254);
    const photoURL = user.photoURL ? user.photoURL.trim().slice(0, 500) : undefined;

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid,
        email,
        displayName,
        preferredLang,
        role: 'investor',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(ref, payload);
      return {
        uid,
        email,
        displayName,
        photoURL,
        preferredLang,
        role: 'investor',
      };
    } else {
      const data = snap.data() as InvestorProfileDoc;
      return {
        ...data,
        uid,
        email: data.email || email,
        displayName: data.displayName || displayName,
        photoURL: data.photoURL || photoURL,
        preferredLang: data.preferredLang || preferredLang,
        role: data.role || 'investor',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateUserPreferredLang(uid: string, preferredLang: Language): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferredLang,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function fetchUserProjects(uid: string): Promise<SavedProjectRecord[]> {
  const colPath = `users/${uid}/projects`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        ownerId: String(data.ownerId ?? uid),
        name: String(data.name ?? ''),
        zoneId: data.zoneId === 'jafza' ? 'jafza' : 'sczone',
        sector: String(data.sector ?? ''),
        currency: data.currency === 'EGP' || data.currency === 'AED' ? data.currency : 'USD',
        initialInvestment: Number(data.initialInvestment ?? 0),
        annualRevenue: Number(data.annualRevenue ?? 0),
        annualOpex: Number(data.annualOpex ?? 0),
        revenueGrowthPct: Number(data.revenueGrowthPct ?? 0),
        opexGrowthPct: Number(data.opexGrowthPct ?? 0),
        durationYears: Number(data.durationYears ?? 5),
        discountRatePct: Number(data.discountRatePct ?? 10),
        taxRatePct: Number(data.taxRatePct ?? 0),
        npv: Number(data.npv ?? 0),
        roiPct: Number(data.roiPct ?? 0),
        irrPct: typeof data.irrPct === 'number' && Number.isFinite(data.irrPct) ? data.irrPct : null,
        simplePayback:
          typeof data.simplePayback === 'number' && Number.isFinite(data.simplePayback)
            ? data.simplePayback
            : null,
        status: data.status === 'archived' ? 'archived' : 'active',
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export interface CreateProjectInput {
  name: string;
  zoneId: ZoneId;
  sector: string;
  currency: 'USD' | 'EGP' | 'AED';
  initialInvestment: number;
  annualRevenue: number;
  annualOpex: number;
  revenueGrowthPct: number;
  opexGrowthPct: number;
  durationYears: number;
  discountRatePct: number;
  taxRatePct: number;
  npv: number;
  roiPct: number;
  irrPct: number | null;
  simplePayback: number | null;
}

export async function saveUserProject(
  uid: string,
  input: CreateProjectInput
): Promise<SavedProjectRecord> {
  const projectId = sanitizeId(`proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `users/${uid}/projects/${projectId}`;

  const clamp = (val: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Number.isFinite(val) ? val : min));

  const safePayload = {
    id: projectId,
    ownerId: uid,
    name: input.name.trim().slice(0, 140) || 'InvestIQ Project',
    zoneId: input.zoneId,
    sector: input.sector.trim().slice(0, 100) || 'Industrial & Logistics',
    currency: input.currency,
    initialInvestment: Math.max(1, Number.isFinite(input.initialInvestment) ? input.initialInvestment : 1),
    annualRevenue: Math.max(0, Number.isFinite(input.annualRevenue) ? input.annualRevenue : 0),
    annualOpex: Math.max(0, Number.isFinite(input.annualOpex) ? input.annualOpex : 0),
    revenueGrowthPct: clamp(input.revenueGrowthPct, -50, 200),
    opexGrowthPct: clamp(input.opexGrowthPct, -50, 200),
    durationYears: Math.round(clamp(input.durationYears, 1, 25)),
    discountRatePct: clamp(input.discountRatePct, 0, 100),
    taxRatePct: clamp(input.taxRatePct, 0, 60),
    npv: Number.isFinite(input.npv) ? Number(input.npv.toFixed(2)) : 0,
    roiPct: Number.isFinite(input.roiPct) ? Number(input.roiPct.toFixed(2)) : 0,
    irrPct:
      input.irrPct !== null && Number.isFinite(input.irrPct)
        ? Number(input.irrPct.toFixed(2))
        : null,
    simplePayback:
      input.simplePayback !== null && Number.isFinite(input.simplePayback)
        ? Number(input.simplePayback.toFixed(2))
        : null,
    status: 'active' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, docPath), safePayload);
    const now = Date.now();
    return {
      ...safePayload,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateUserProject(
  uid: string,
  projectId: string,
  createdAtMs: number,
  input: CreateProjectInput
): Promise<SavedProjectRecord> {
  const safeId = sanitizeId(projectId);
  const docPath = `users/${uid}/projects/${safeId}`;
  const clamp = (val: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Number.isFinite(val) ? val : min));

  const updatePayload = {
    name: input.name.trim().slice(0, 140) || 'InvestIQ Project',
    zoneId: input.zoneId,
    sector: input.sector.trim().slice(0, 100) || 'Industrial & Logistics',
    currency: input.currency,
    initialInvestment: Math.max(1, Number.isFinite(input.initialInvestment) ? input.initialInvestment : 1),
    annualRevenue: Math.max(0, Number.isFinite(input.annualRevenue) ? input.annualRevenue : 0),
    annualOpex: Math.max(0, Number.isFinite(input.annualOpex) ? input.annualOpex : 0),
    revenueGrowthPct: clamp(input.revenueGrowthPct, -50, 200),
    opexGrowthPct: clamp(input.opexGrowthPct, -50, 200),
    durationYears: Math.round(clamp(input.durationYears, 1, 25)),
    discountRatePct: clamp(input.discountRatePct, 0, 100),
    taxRatePct: clamp(input.taxRatePct, 0, 60),
    npv: Number.isFinite(input.npv) ? Number(input.npv.toFixed(2)) : 0,
    roiPct: Number.isFinite(input.roiPct) ? Number(input.roiPct.toFixed(2)) : 0,
    irrPct:
      input.irrPct !== null && Number.isFinite(input.irrPct)
        ? Number(input.irrPct.toFixed(2))
        : null,
    simplePayback:
      input.simplePayback !== null && Number.isFinite(input.simplePayback)
        ? Number(input.simplePayback.toFixed(2))
        : null,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, docPath), updatePayload);
    return {
      id: safeId,
      ownerId: uid,
      ...updatePayload,
      status: 'active',
      createdAtMs,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function archiveUserProject(uid: string, projectId: string): Promise<void> {
  const safeId = sanitizeId(projectId);
  const docPath = `users/${uid}/projects/${safeId}`;
  try {
    await updateDoc(doc(db, docPath), {
      status: 'archived',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteUserProject(uid: string, projectId: string): Promise<void> {
  const safeId = sanitizeId(projectId);
  const docPath = `users/${uid}/projects/${safeId}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

const VALID_DIMENSIONS = new Set<ComparisonRow['dimension']>([
  'tax',
  'customs',
  'legislative',
  'financial',
  'geography',
  'infrastructure',
  'logistics',
  'sectors',
  'indicators',
  'data_quality',
]);

export async function fetchUserComparisons(uid: string): Promise<SavedComparisonRecord[]> {
  const colPath = `users/${uid}/comparisons`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const dims = Array.isArray(data.selectedDimensions)
        ? data.selectedDimensions.filter((dim): dim is ComparisonRow['dimension'] =>
            VALID_DIMENSIONS.has(dim)
          )
        : (['tax'] as ComparisonRow['dimension'][]);
      return {
        id: String(data.id ?? d.id),
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? ''),
        focusZone:
          data.focusZone === 'sczone' || data.focusZone === 'jafza'
            ? data.focusZone
            : 'balanced',
        selectedDimensions: dims.length > 0 ? dims.slice(0, 10) : ['tax'],
        notes: String(data.notes ?? ''),
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserComparison(
  uid: string,
  input: {
    title: string;
    focusZone: 'sczone' | 'jafza' | 'balanced';
    selectedDimensions: ComparisonRow['dimension'][];
    notes: string;
  }
): Promise<SavedComparisonRecord> {
  const comparisonId = sanitizeId(`cmp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `users/${uid}/comparisons/${comparisonId}`;
  const cleanDims = Array.from(
    new Set(input.selectedDimensions.filter((d) => VALID_DIMENSIONS.has(d)))
  ).slice(0, 10);
  const selectedDimensions: ComparisonRow['dimension'][] =
    cleanDims.length > 0 ? cleanDims : ['tax'];

  const safePayload = {
    id: comparisonId,
    ownerId: uid,
    title: input.title.trim().slice(0, 140) || 'SCZone vs JAFZA Snapshot',
    focusZone: input.focusZone,
    selectedDimensions,
    notes: input.notes.trim().slice(0, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, docPath), safePayload);
    const now = Date.now();
    return {
      ...safePayload,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateUserComparison(
  uid: string,
  comparisonId: string,
  createdAtMs: number,
  input: {
    title: string;
    focusZone: 'sczone' | 'jafza' | 'balanced';
    selectedDimensions: ComparisonRow['dimension'][];
    notes: string;
  }
): Promise<SavedComparisonRecord> {
  const safeId = sanitizeId(comparisonId);
  const docPath = `users/${uid}/comparisons/${safeId}`;
  const cleanDims = Array.from(
    new Set(input.selectedDimensions.filter((d) => VALID_DIMENSIONS.has(d)))
  ).slice(0, 10);
  const selectedDimensions: ComparisonRow['dimension'][] =
    cleanDims.length > 0 ? cleanDims : ['tax'];

  const updatePayload = {
    title: input.title.trim().slice(0, 140) || 'SCZone vs JAFZA Snapshot',
    focusZone: input.focusZone,
    selectedDimensions,
    notes: input.notes.trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, docPath), updatePayload);
    return {
      id: safeId,
      ownerId: uid,
      ...updatePayload,
      createdAtMs,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteUserComparison(uid: string, comparisonId: string): Promise<void> {
  const safeId = sanitizeId(comparisonId);
  const docPath = `users/${uid}/comparisons/${safeId}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export interface SavedAssessmentRecord extends InvestorProjectInput {
  id: string;
  ownerId: string;
  recommendedZone: 'sczone' | 'jafza' | 'dual_fit';
  sczoneScore: number;
  jafzaScore: number;
  createdAtMs: number;
  updatedAtMs: number;
}

const VALID_ACTIVITIES = new Set<ActivityId>([
  'green_energy',
  'heavy_manufacturing',
  'pharma_medical',
  'trade_reexport',
  'logistics_sea_air',
  'tech_datacenters',
  'textiles_consumer',
  'maritime_services',
]);

const VALID_GOALS = new Set<PrimaryGoalId>([
  'industrial_localization',
  'reexport_hub',
  'domestic_egypt_access',
  'regional_hq',
]);

const VALID_MARKETS = new Set<TargetMarketId>([
  'eu_africa_fta',
  'mena_gcc',
  'asia_global',
  'egypt_domestic',
  'uae_mainland',
]);

export async function fetchUserAssessments(uid: string): Promise<SavedAssessmentRecord[]> {
  const colPath = `users/${uid}/assessments`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const rawMarkets = Array.isArray(data.targetMarkets)
        ? data.targetMarkets.filter((m): m is TargetMarketId => VALID_MARKETS.has(m))
        : (['eu_africa_fta'] as TargetMarketId[]);
      return {
        id: String(data.id ?? d.id),
        ownerId: String(data.ownerId ?? uid),
        projectName: String(data.projectName ?? ''),
        activityId: VALID_ACTIVITIES.has(data.activityId) ? data.activityId : 'green_energy',
        primaryGoal: VALID_GOALS.has(data.primaryGoal)
          ? data.primaryGoal
          : 'industrial_localization',
        targetMarkets: rawMarkets.length > 0 ? rawMarkets.slice(0, 5) : ['eu_africa_fta'],
        capexUsd: Number(data.capexUsd ?? 5000000),
        expectedJobs: Math.round(Number(data.expectedJobs ?? 50)),
        productionWithinTwoYears: Boolean(data.productionWithinTwoYears),
        strategicGoldenLicense: Boolean(data.strategicGoldenLicense),
        importsHeavyEquipment: Boolean(data.importsHeavyEquipment),
        needsSeaAirCorridor: Boolean(data.needsSeaAirCorridor),
        costSensitivity:
          data.costSensitivity === 'capex_opex_relief' || data.costSensitivity === 'speed_clearance'
            ? data.costSensitivity
            : 'balanced',
        taxPriority:
          data.taxPriority === 'ongoing_zero_qualifying' || data.taxPriority === 'capex_deduction'
            ? data.taxPriority
            : 'balanced',
        freeZoneSubstanceReady: Boolean(data.freeZoneSubstanceReady),
        unrestrictedRepatriationPriority: Boolean(data.unrestrictedRepatriationPriority),
        recommendedZone:
          data.recommendedZone === 'sczone' || data.recommendedZone === 'jafza'
            ? data.recommendedZone
            : 'dual_fit',
        sczoneScore: Number(data.sczoneScore ?? 0),
        jafzaScore: Number(data.jafzaScore ?? 0),
        customNotes: String(data.customNotes ?? ''),
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserAssessment(
  uid: string,
  input: InvestorProjectInput & {
    recommendedZone: 'sczone' | 'jafza' | 'dual_fit';
    sczoneScore: number;
    jafzaScore: number;
  }
): Promise<SavedAssessmentRecord> {
  const assessmentId = sanitizeId(
    `asmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const docPath = `users/${uid}/assessments/${assessmentId}`;

  const cleanMarkets = Array.from(
    new Set(input.targetMarkets.filter((m) => VALID_MARKETS.has(m)))
  ).slice(0, 5);
  const targetMarkets: TargetMarketId[] =
    cleanMarkets.length > 0 ? cleanMarkets : ['eu_africa_fta'];

  const clamp = (val: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Number.isFinite(val) ? val : min));

  const safePayload = {
    id: assessmentId,
    ownerId: uid,
    projectName: input.projectName.trim().slice(0, 140) || 'InvestIQ Assessment',
    activityId: VALID_ACTIVITIES.has(input.activityId) ? input.activityId : 'green_energy',
    primaryGoal: VALID_GOALS.has(input.primaryGoal)
      ? input.primaryGoal
      : 'industrial_localization',
    targetMarkets,
    capexUsd: Math.max(10000, Number.isFinite(input.capexUsd) ? input.capexUsd : 10000),
    expectedJobs: Math.round(clamp(input.expectedJobs, 1, 100000)),
    productionWithinTwoYears: Boolean(input.productionWithinTwoYears),
    strategicGoldenLicense: Boolean(input.strategicGoldenLicense),
    importsHeavyEquipment: Boolean(input.importsHeavyEquipment),
    needsSeaAirCorridor: Boolean(input.needsSeaAirCorridor),
    costSensitivity: input.costSensitivity,
    taxPriority: input.taxPriority,
    freeZoneSubstanceReady: Boolean(input.freeZoneSubstanceReady),
    unrestrictedRepatriationPriority: Boolean(input.unrestrictedRepatriationPriority),
    recommendedZone: input.recommendedZone,
    sczoneScore: clamp(Number(input.sczoneScore.toFixed(1)), 0, 100),
    jafzaScore: clamp(Number(input.jafzaScore.toFixed(1)), 0, 100),
    customNotes: input.customNotes.trim().slice(0, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, docPath), safePayload);
    const now = Date.now();
    return {
      ...safePayload,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateUserAssessment(
  uid: string,
  assessmentId: string,
  createdAtMs: number,
  input: InvestorProjectInput & {
    recommendedZone: 'sczone' | 'jafza' | 'dual_fit';
    sczoneScore: number;
    jafzaScore: number;
  }
): Promise<SavedAssessmentRecord> {
  const safeId = sanitizeId(assessmentId);
  const docPath = `users/${uid}/assessments/${safeId}`;

  const cleanMarkets = Array.from(
    new Set(input.targetMarkets.filter((m) => VALID_MARKETS.has(m)))
  ).slice(0, 5);
  const targetMarkets: TargetMarketId[] =
    cleanMarkets.length > 0 ? cleanMarkets : ['eu_africa_fta'];

  const clamp = (val: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Number.isFinite(val) ? val : min));

  const updatePayload = {
    projectName: input.projectName.trim().slice(0, 140) || 'InvestIQ Assessment',
    activityId: VALID_ACTIVITIES.has(input.activityId) ? input.activityId : 'green_energy',
    primaryGoal: VALID_GOALS.has(input.primaryGoal)
      ? input.primaryGoal
      : 'industrial_localization',
    targetMarkets,
    capexUsd: Math.max(10000, Number.isFinite(input.capexUsd) ? input.capexUsd : 10000),
    expectedJobs: Math.round(clamp(input.expectedJobs, 1, 100000)),
    productionWithinTwoYears: Boolean(input.productionWithinTwoYears),
    strategicGoldenLicense: Boolean(input.strategicGoldenLicense),
    importsHeavyEquipment: Boolean(input.importsHeavyEquipment),
    needsSeaAirCorridor: Boolean(input.needsSeaAirCorridor),
    costSensitivity: input.costSensitivity,
    taxPriority: input.taxPriority,
    freeZoneSubstanceReady: Boolean(input.freeZoneSubstanceReady),
    unrestrictedRepatriationPriority: Boolean(input.unrestrictedRepatriationPriority),
    recommendedZone: input.recommendedZone,
    sczoneScore: clamp(Number(input.sczoneScore.toFixed(1)), 0, 100),
    jafzaScore: clamp(Number(input.jafzaScore.toFixed(1)), 0, 100),
    customNotes: input.customNotes.trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, docPath), updatePayload);
    return {
      id: safeId,
      ownerId: uid,
      ...updatePayload,
      createdAtMs,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteUserAssessment(uid: string, assessmentId: string): Promise<void> {
  const safeId = sanitizeId(assessmentId);
  const docPath = `users/${uid}/assessments/${safeId}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

