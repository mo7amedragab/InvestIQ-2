import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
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
  CatalogRegulationItem,
  ComparisonRow,
  CurrencyCode,
  IncentiveCategory,
  IncentiveItem,
  IncentiveStatus,
  InfrastructureNeedId,
  InvestorPriorityKey,
  InvestorProjectInput,
  Language,
  PrimaryGoalId,
  ProjectScaleId,
  ScoringConfigValues,
  SourceRef,
  TargetMarketId,
  UpdateHistoryEntry,
  VerificationBadge,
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

export function formatFirestoreUiError(error: unknown, lang: Language): string {
  const rawMessage = error instanceof Error ? error.message : String(error);
  let innerError = rawMessage;
  try {
    const parsed = JSON.parse(rawMessage) as { error?: string };
    if (typeof parsed?.error === 'string' && parsed.error.trim().length > 0) {
      innerError = parsed.error;
    }
  } catch {
    // Plain string error
  }

  const normalized = innerError.toLowerCase();
  if (normalized.includes('permission-denied') || normalized.includes('missing or insufficient permissions')) {
    return lang === 'ar'
      ? 'يرجى تأكيد عنوان بريدك الإلكتروني أو التحقق من صلاحية الجلسة للمزامنة السحابية.'
      : 'Please verify your email address or check session permissions to sync with cloud storage.';
  }
  if (normalized.includes('offline') || normalized.includes('unavailable') || normalized.includes('network')) {
    return lang === 'ar'
      ? 'تعذر الاتصال بقاعدة البيانات السحابية حاليًا. تحقق من اتصال الإنترنت وأعد المحاولة.'
      : 'Unable to reach cloud storage right now. Check your internet connection and retry.';
  }
  if (normalized.includes('unauthenticated')) {
    return lang === 'ar'
      ? 'انتهت جلسة تسجيل الدخول. يرجى إعادة تسجيل الدخول والمحاولة مجددًا.'
      : 'Your session has expired. Please sign in again to continue.';
  }
  if (normalized.includes('not-found')) {
    return lang === 'ar'
      ? 'السجل المطلوب غير موجود أو تم حذفه مسبقًا.'
      : 'The requested record could not be found or was already removed.';
  }

  return lang === 'ar'
    ? 'حدث خطأ أثناء المزامنة السحابية للبيانات. يرجى المحاولة مجددًا.'
    : 'A cloud sync error occurred while saving or loading records. Please try again.';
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

export async function registerWithEmailAccount(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 120) });
  }
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function signInWithEmailAccount(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function sendPasswordResetForEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function sendVerificationForCurrentUser(): Promise<void> {
  if (!auth.currentUser) throw new Error('No signed-in user');
  await sendEmailVerification(auth.currentUser);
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
  companyName?: string;
  defaultCurrency?: CurrencyCode;
  phone?: string;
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

export interface SavedSimulationRecord {
  id: string;
  ownerId: string;
  title: string;
  baselineZone: 'sczone' | 'jafza' | 'dual_fit';
  simulatedZone: 'sczone' | 'jafza' | 'dual_fit';
  baselineSczoneScore: number;
  baselineJafzaScore: number;
  simulatedSczoneScore: number;
  simulatedJafzaScore: number;
  zoneFlipped: boolean;
  scenarioSummary: Record<string, string | number | boolean>;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SavedReportRecord {
  id: string;
  ownerId: string;
  title: string;
  projectName: string;
  activityId: string;
  recommendedZone: 'sczone' | 'jafza' | 'dual_fit';
  sczoneScore: number;
  jafzaScore: number;
  lang: Language;
  summaryHeadline: string;
  reportData: Record<string, unknown>;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SavedAIConversationRecord {
  id: string;
  ownerId: string;
  title: string;
  focusMode: 'general' | 'compare' | 'incentives' | 'sczone' | 'jafza';
  messageCount: number;
  lastUserQuery: string;
  messages: { role: 'user' | 'assistant'; text: string; timestamp: number }[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserActivityRecord {
  id: string;
  ownerId: string;
  actionType:
    | 'profile_saved'
    | 'comparison_saved'
    | 'simulation_saved'
    | 'report_saved'
    | 'project_saved'
    | 'ai_session'
    | 'account_updated';
  title: string;
  detail: string;
  targetPage: string;
  createdAtMs: number;
}

export interface CatalogZoneOverrideRecord {
  id: ZoneId;
  nameAr: string;
  nameEn: string;
  authorityAr: string;
  authorityEn: string;
  summaryAr: string;
  summaryEn: string;
  areaNoteAr: string;
  areaNoteEn: string;
  verificationStatus: VerificationBadge;
  updatedBy: string;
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
        companyName: data.companyName,
        defaultCurrency: data.defaultCurrency,
        phone: data.phone,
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

export async function updateUserProfileFields(
  uid: string,
  updates: {
    displayName?: string;
    companyName?: string;
    defaultCurrency?: CurrencyCode;
    phone?: string;
    preferredLang?: Language;
  }
): Promise<void> {
  const userPath = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof updates.displayName === 'string' && updates.displayName.trim().length > 0) {
    payload.displayName = updates.displayName.trim().slice(0, 120);
  }
  if (typeof updates.companyName === 'string') {
    payload.companyName = updates.companyName.trim().slice(0, 140);
  }
  if (updates.defaultCurrency && ['USD', 'EGP', 'AED'].includes(updates.defaultCurrency)) {
    payload.defaultCurrency = updates.defaultCurrency;
  }
  if (typeof updates.phone === 'string') {
    payload.phone = updates.phone.trim().slice(0, 40);
  }
  if (updates.preferredLang && ['ar', 'en'].includes(updates.preferredLang)) {
    payload.preferredLang = updates.preferredLang;
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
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
    name: input.name.trim().slice(0, 140) || 'ZERRONM Invest Project',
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
    name: input.name.trim().slice(0, 140) || 'ZERRONM Invest Project',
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

const VALID_COST_SENSITIVITIES = new Set<InvestorProjectInput['costSensitivity']>([
  'capex_opex_relief',
  'speed_clearance',
  'balanced',
]);

const VALID_TAX_PRIORITIES = new Set<InvestorProjectInput['taxPriority']>([
  'ongoing_zero_qualifying',
  'capex_deduction',
  'balanced',
]);

const VALID_ASSESSMENT_ZONES = new Set<'sczone' | 'jafza' | 'dual_fit'>([
  'sczone',
  'jafza',
  'dual_fit',
]);

const VALID_CURRENCIES = new Set<CurrencyCode>(['USD', 'EGP', 'AED']);
const VALID_SCALES = new Set<ProjectScaleId>(['small_medium', 'large', 'mega_strategic']);

function sanitizePrioritiesMap(raw?: Record<InvestorPriorityKey, number>): Record<string, number> {
  const keys: InvestorPriorityKey[] = [
    'tax',
    'customs',
    'financial',
    'legislative_admin',
    'operating_costs',
    'geography',
    'infrastructure',
    'logistics',
    'market_access',
  ];
  const result: Record<string, number> = {};
  for (const key of keys) {
    const val = raw && typeof raw[key] === 'number' ? raw[key] : 3;
    result[key] = Math.min(5, Math.max(1, Math.round(val)));
  }
  return result;
}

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
        projectDescription: typeof data.projectDescription === 'string' ? data.projectDescription : '',
        activityId: VALID_ACTIVITIES.has(data.activityId) ? data.activityId : 'green_energy',
        primaryGoal: VALID_GOALS.has(data.primaryGoal)
          ? data.primaryGoal
          : 'industrial_localization',
        targetMarkets: rawMarkets.length > 0 ? rawMarkets.slice(0, 5) : ['eu_africa_fta'],
        capexUsd: Number(data.capexUsd ?? 5000000),
        currency: VALID_CURRENCIES.has(data.currency) ? data.currency : 'USD',
        projectScale: VALID_SCALES.has(data.projectScale) ? data.projectScale : 'large',
        expectedJobs: Math.round(Number(data.expectedJobs ?? 50)),
        productsServices: typeof data.productsServices === 'string' ? data.productsServices : '',
        infrastructureNeed:
          typeof data.infrastructureNeed === 'string'
            ? (data.infrastructureNeed as InfrastructureNeedId)
            : 'industrial_land_port',
        transportRequirements: typeof data.transportRequirements === 'string' ? data.transportRequirements : '',
        shippingRequirements: typeof data.shippingRequirements === 'string' ? data.shippingRequirements : '',
        portAccessNeed: typeof data.portAccessNeed === 'string' ? data.portAccessNeed : '',
        priorities:
          data.priorities && typeof data.priorities === 'object'
            ? (sanitizePrioritiesMap(data.priorities) as Record<InvestorPriorityKey, number>)
            : undefined,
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
    projectName: input.projectName.trim().slice(0, 140) || 'ZERRONM Invest Assessment',
    projectDescription: (input.projectDescription ?? '').trim().slice(0, 1200),
    activityId: VALID_ACTIVITIES.has(input.activityId) ? input.activityId : 'green_energy',
    primaryGoal: VALID_GOALS.has(input.primaryGoal)
      ? input.primaryGoal
      : 'industrial_localization',
    targetMarkets,
    capexUsd: Math.max(10000, Number.isFinite(input.capexUsd) ? input.capexUsd : 10000),
    currency: input.currency && VALID_CURRENCIES.has(input.currency) ? input.currency : ('USD' as const),
    projectScale:
      input.projectScale && VALID_SCALES.has(input.projectScale) ? input.projectScale : ('large' as const),
    expectedJobs: Math.round(clamp(input.expectedJobs, 1, 100000)),
    productsServices: (input.productsServices ?? '').trim().slice(0, 400),
    infrastructureNeed: (input.infrastructureNeed ?? 'industrial_land_port').slice(0, 60) as InfrastructureNeedId,
    transportRequirements: (input.transportRequirements ?? '').trim().slice(0, 500),
    shippingRequirements: (input.shippingRequirements ?? '').trim().slice(0, 500),
    portAccessNeed: (input.portAccessNeed ?? '').trim().slice(0, 400),
    priorities: sanitizePrioritiesMap(input.priorities) as Record<InvestorPriorityKey, number>,
    productionWithinTwoYears: Boolean(input.productionWithinTwoYears),
    strategicGoldenLicense: Boolean(input.strategicGoldenLicense),
    importsHeavyEquipment: Boolean(input.importsHeavyEquipment),
    needsSeaAirCorridor: Boolean(input.needsSeaAirCorridor),
    costSensitivity: VALID_COST_SENSITIVITIES.has(input.costSensitivity)
      ? input.costSensitivity
      : 'balanced',
    taxPriority: VALID_TAX_PRIORITIES.has(input.taxPriority)
      ? input.taxPriority
      : 'balanced',
    freeZoneSubstanceReady: Boolean(input.freeZoneSubstanceReady),
    unrestrictedRepatriationPriority: Boolean(input.unrestrictedRepatriationPriority),
    recommendedZone: VALID_ASSESSMENT_ZONES.has(input.recommendedZone)
      ? input.recommendedZone
      : 'dual_fit',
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
    projectName: input.projectName.trim().slice(0, 140) || 'ZERRONM Invest Assessment',
    projectDescription: (input.projectDescription ?? '').trim().slice(0, 1200),
    activityId: VALID_ACTIVITIES.has(input.activityId) ? input.activityId : 'green_energy',
    primaryGoal: VALID_GOALS.has(input.primaryGoal)
      ? input.primaryGoal
      : 'industrial_localization',
    targetMarkets,
    capexUsd: Math.max(10000, Number.isFinite(input.capexUsd) ? input.capexUsd : 10000),
    currency: input.currency && VALID_CURRENCIES.has(input.currency) ? input.currency : ('USD' as const),
    projectScale:
      input.projectScale && VALID_SCALES.has(input.projectScale) ? input.projectScale : ('large' as const),
    expectedJobs: Math.round(clamp(input.expectedJobs, 1, 100000)),
    productsServices: (input.productsServices ?? '').trim().slice(0, 400),
    infrastructureNeed: (input.infrastructureNeed ?? 'industrial_land_port').slice(0, 60) as InfrastructureNeedId,
    transportRequirements: (input.transportRequirements ?? '').trim().slice(0, 500),
    shippingRequirements: (input.shippingRequirements ?? '').trim().slice(0, 500),
    portAccessNeed: (input.portAccessNeed ?? '').trim().slice(0, 400),
    priorities: sanitizePrioritiesMap(input.priorities) as Record<InvestorPriorityKey, number>,
    productionWithinTwoYears: Boolean(input.productionWithinTwoYears),
    strategicGoldenLicense: Boolean(input.strategicGoldenLicense),
    importsHeavyEquipment: Boolean(input.importsHeavyEquipment),
    needsSeaAirCorridor: Boolean(input.needsSeaAirCorridor),
    costSensitivity: VALID_COST_SENSITIVITIES.has(input.costSensitivity)
      ? input.costSensitivity
      : 'balanced',
    taxPriority: VALID_TAX_PRIORITIES.has(input.taxPriority)
      ? input.taxPriority
      : 'balanced',
    freeZoneSubstanceReady: Boolean(input.freeZoneSubstanceReady),
    unrestrictedRepatriationPriority: Boolean(input.unrestrictedRepatriationPriority),
    recommendedZone: VALID_ASSESSMENT_ZONES.has(input.recommendedZone)
      ? input.recommendedZone
      : 'dual_fit',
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

// ---------- SIMULATIONS ----------
export async function fetchUserSimulations(uid: string): Promise<SavedSimulationRecord[]> {
  const colPath = `users/${uid}/simulations`;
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
      return {
        id: String(data.id ?? d.id),
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? ''),
        baselineZone: VALID_ASSESSMENT_ZONES.has(data.baselineZone) ? data.baselineZone : 'dual_fit',
        simulatedZone: VALID_ASSESSMENT_ZONES.has(data.simulatedZone) ? data.simulatedZone : 'dual_fit',
        baselineSczoneScore: Number(data.baselineSczoneScore ?? 0),
        baselineJafzaScore: Number(data.baselineJafzaScore ?? 0),
        simulatedSczoneScore: Number(data.simulatedSczoneScore ?? 0),
        simulatedJafzaScore: Number(data.simulatedJafzaScore ?? 0),
        zoneFlipped: Boolean(data.zoneFlipped),
        scenarioSummary:
          data.scenarioSummary && typeof data.scenarioSummary === 'object'
            ? (data.scenarioSummary as Record<string, string | number | boolean>)
            : {},
        notes: String(data.notes ?? ''),
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserSimulation(
  uid: string,
  input: Omit<SavedSimulationRecord, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>
): Promise<SavedSimulationRecord> {
  const simId = sanitizeId(`sim_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `users/${uid}/simulations/${simId}`;
  const clamp = (val: number) => Math.min(100, Math.max(0, Number.isFinite(val) ? Number(val.toFixed(1)) : 0));

  const safePayload = {
    id: simId,
    ownerId: uid,
    title: input.title.trim().slice(0, 140) || 'What-If Simulation',
    baselineZone: input.baselineZone,
    simulatedZone: input.simulatedZone,
    baselineSczoneScore: clamp(input.baselineSczoneScore),
    baselineJafzaScore: clamp(input.baselineJafzaScore),
    simulatedSczoneScore: clamp(input.simulatedSczoneScore),
    simulatedJafzaScore: clamp(input.simulatedJafzaScore),
    zoneFlipped: Boolean(input.zoneFlipped),
    scenarioSummary: input.scenarioSummary,
    notes: input.notes.trim().slice(0, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, docPath), safePayload);
    const now = Date.now();
    return { ...safePayload, createdAtMs: now, updatedAtMs: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteUserSimulation(uid: string, simulationId: string): Promise<void> {
  const docPath = `users/${uid}/simulations/${sanitizeId(simulationId)}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ---------- SAVED REPORTS ----------
export async function fetchUserReports(uid: string): Promise<SavedReportRecord[]> {
  const colPath = `users/${uid}/reports`;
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
      return {
        id: String(data.id ?? d.id),
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? ''),
        projectName: String(data.projectName ?? ''),
        activityId: String(data.activityId ?? 'green_energy'),
        recommendedZone: VALID_ASSESSMENT_ZONES.has(data.recommendedZone) ? data.recommendedZone : 'dual_fit',
        sczoneScore: Number(data.sczoneScore ?? 0),
        jafzaScore: Number(data.jafzaScore ?? 0),
        lang: data.lang === 'en' ? 'en' : 'ar',
        summaryHeadline: String(data.summaryHeadline ?? ''),
        reportData:
          data.reportData && typeof data.reportData === 'object'
            ? (data.reportData as Record<string, unknown>)
            : {},
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserReport(
  uid: string,
  input: Omit<SavedReportRecord, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>
): Promise<SavedReportRecord> {
  const reportId = sanitizeId(`rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `users/${uid}/reports/${reportId}`;
  const clamp = (val: number) => Math.min(100, Math.max(0, Number.isFinite(val) ? Number(val.toFixed(1)) : 0));

  const safePayload = {
    id: reportId,
    ownerId: uid,
    title: input.title.trim().slice(0, 160) || 'ZERRONM Invest Decision Report',
    projectName: input.projectName.trim().slice(0, 140) || 'Project',
    activityId: input.activityId.trim().slice(0, 100) || 'green_energy',
    recommendedZone: input.recommendedZone,
    sczoneScore: clamp(input.sczoneScore),
    jafzaScore: clamp(input.jafzaScore),
    lang: input.lang,
    summaryHeadline: input.summaryHeadline.trim().slice(0, 400),
    reportData: input.reportData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, docPath), safePayload);
    const now = Date.now();
    return { ...safePayload, createdAtMs: now, updatedAtMs: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteUserReport(uid: string, reportId: string): Promise<void> {
  const docPath = `users/${uid}/reports/${sanitizeId(reportId)}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ---------- AI CONVERSATIONS ----------
export async function fetchUserAIConversations(uid: string): Promise<SavedAIConversationRecord[]> {
  const colPath = `users/${uid}/aiConversations`;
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
      return {
        id: String(data.id ?? d.id),
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? ''),
        focusMode:
          data.focusMode === 'compare' ||
          data.focusMode === 'incentives' ||
          data.focusMode === 'sczone' ||
          data.focusMode === 'jafza'
            ? data.focusMode
            : 'general',
        messageCount: Number(data.messageCount ?? 1),
        lastUserQuery: String(data.lastUserQuery ?? ''),
        messages: Array.isArray(data.messages) ? data.messages : [],
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserAIConversation(
  uid: string,
  input: Omit<SavedAIConversationRecord, 'id' | 'ownerId' | 'createdAtMs' | 'updatedAtMs'>
): Promise<SavedAIConversationRecord> {
  const convId = sanitizeId(`ai_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `users/${uid}/aiConversations/${convId}`;
  const cleanMessages = input.messages.slice(-40).map((m) => ({
    role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
    text: String(m.text ?? '').slice(0, 3500),
    timestamp: Number(m.timestamp ?? Date.now()),
  }));
  if (cleanMessages.length === 0) {
    cleanMessages.push({ role: 'user', text: input.lastUserQuery || 'Session', timestamp: Date.now() });
  }

  const safePayload = {
    id: convId,
    ownerId: uid,
    title: input.title.trim().slice(0, 140) || 'AI Consultation',
    focusMode: input.focusMode,
    messageCount: Math.max(1, Math.min(50, cleanMessages.length)),
    lastUserQuery: input.lastUserQuery.trim().slice(0, 500),
    messages: cleanMessages,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, docPath), safePayload);
    const now = Date.now();
    return { ...safePayload, createdAtMs: now, updatedAtMs: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteUserAIConversation(uid: string, convId: string): Promise<void> {
  const docPath = `users/${uid}/aiConversations/${sanitizeId(convId)}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ---------- USER ACTIVITY LOG ----------
export async function fetchUserActivityHistory(uid: string): Promise<UserActivityRecord[]> {
  const colPath = `users/${uid}/activityHistory`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        ownerId: String(data.ownerId ?? uid),
        actionType: (data.actionType ?? 'profile_saved') as UserActivityRecord['actionType'],
        title: String(data.title ?? ''),
        detail: String(data.detail ?? ''),
        targetPage: String(data.targetPage ?? 'dashboard'),
        createdAtMs: toMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function logUserActivity(
  uid: string,
  input: Omit<UserActivityRecord, 'id' | 'ownerId' | 'createdAtMs'>
): Promise<UserActivityRecord | null> {
  const actId = sanitizeId(`act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const docPath = `users/${uid}/activityHistory/${actId}`;
  const safePayload = {
    id: actId,
    ownerId: uid,
    actionType: input.actionType,
    title: input.title.trim().slice(0, 160) || 'Activity',
    detail: input.detail.trim().slice(0, 400),
    targetPage: input.targetPage.trim().slice(0, 40) || 'dashboard',
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, docPath), safePayload);
    return { ...safePayload, createdAtMs: Date.now() };
  } catch {
    // Do not interrupt primary save actions if unverified email blocks activity log
    return null;
  }
}

// ---------- PUBLIC REFERENCE CATALOG & ADMIN GOVERNANCE ----------
export async function fetchCatalogZones(): Promise<CatalogZoneOverrideRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'catalogZones'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id === 'jafza' ? 'jafza' : 'sczone',
        nameAr: String(data.nameAr ?? ''),
        nameEn: String(data.nameEn ?? ''),
        authorityAr: String(data.authorityAr ?? ''),
        authorityEn: String(data.authorityEn ?? ''),
        summaryAr: String(data.summaryAr ?? ''),
        summaryEn: String(data.summaryEn ?? ''),
        areaNoteAr: String(data.areaNoteAr ?? ''),
        areaNoteEn: String(data.areaNoteEn ?? ''),
        verificationStatus: (data.verificationStatus ?? 'Verified') as VerificationBadge,
        updatedBy: String(data.updatedBy ?? ''),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchCatalogIncentives(): Promise<IncentiveItem[]> {
  try {
    const snap = await getDocs(collection(db, 'catalogIncentives'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        zoneId: data.zoneId === 'jafza' ? 'jafza' : 'sczone',
        category: (data.category ?? 'tax') as IncentiveCategory,
        name: { ar: String(data.titleAr ?? ''), en: String(data.titleEn ?? '') },
        description: { ar: String(data.summaryAr ?? ''), en: String(data.summaryEn ?? '') },
        eligibility: { ar: String(data.eligibilityAr ?? ''), en: String(data.eligibilityEn ?? '') },
        beneficiaries: { ar: String(data.eligibilityAr ?? ''), en: String(data.eligibilityEn ?? '') },
        restrictions: { ar: String(data.restrictionsAr ?? ''), en: String(data.restrictionsEn ?? '') },
        effectiveStart: String(data.effectiveStart ?? ''),
        effectiveEnd: String(data.effectiveEnd ?? ''),
        legalBasis: { ar: String(data.legalBasisAr ?? ''), en: String(data.legalBasisEn ?? '') },
        status: (data.statutoryStatus ?? 'verified_active') as IncentiveStatus,
        verificationBadge: (data.verificationBadge ?? 'Verified') as VerificationBadge,
        applicableActivities: Array.isArray(data.applicableActivities)
          ? (data.applicableActivities as ActivityId[])
          : undefined,
        sourceId: String(data.sourceId ?? 'thesis_primary'),
        lastVerified: String(data.lastVerified ?? ''),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchCatalogRegulations(): Promise<CatalogRegulationItem[]> {
  try {
    const snap = await getDocs(collection(db, 'catalogRegulations'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        zoneId: data.zoneId === 'sczone' || data.zoneId === 'jafza' ? data.zoneId : 'both',
        titleAr: String(data.titleAr ?? ''),
        titleEn: String(data.titleEn ?? ''),
        lawReference: String(data.lawReference ?? ''),
        summaryAr: String(data.summaryAr ?? ''),
        summaryEn: String(data.summaryEn ?? ''),
        status: (data.status ?? 'verified_active') as IncentiveStatus,
        verificationBadge: (data.verificationBadge ?? 'Verified') as VerificationBadge,
        sourceId: String(data.sourceId ?? 'thesis_primary'),
        updatedBy: String(data.updatedBy ?? ''),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchCatalogSources(): Promise<SourceRef[]> {
  try {
    const snap = await getDocs(collection(db, 'catalogSources'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        name: { ar: String(data.titleAr ?? ''), en: String(data.titleEn ?? '') },
        type: 'official_authority',
        yearOrDate: String(data.publishedDate ?? ''),
        url: String(data.url ?? '') || undefined,
        lastVerified: String(data.publishedDate ?? ''),
        supports: { ar: String(data.authorityAr ?? ''), en: String(data.authorityEn ?? '') },
        verificationBadge: (data.verificationBadge ?? 'Verified') as VerificationBadge,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchScoringConfig(): Promise<ScoringConfigValues | null> {
  try {
    const snap = await getDoc(doc(db, 'scoringConfig', 'default'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: String(data.id ?? 'default'),
      sczoneCalibration: Number(data.sczoneCalibration ?? 0),
      jafzaCalibration: Number(data.jafzaCalibration ?? 0),
      incentiveWeightMultiplier: Number(data.incentiveWeightMultiplier ?? 1),
      logisticsWeightMultiplier: Number(data.logisticsWeightMultiplier ?? 1),
      infrastructureWeightMultiplier: Number(data.infrastructureWeightMultiplier ?? 1),
      notes: String(data.notes ?? ''),
      updatedBy: String(data.updatedBy ?? ''),
      updatedAtMs: toMs(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function fetchUpdateHistoryAdmin(): Promise<UpdateHistoryEntry[]> {
  try {
    const q = query(collection(db, 'updateHistory'), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        entityType: data.entityType,
        entityId: String(data.entityId ?? ''),
        action: data.action,
        summary: String(data.summary ?? ''),
        adminEmail: String(data.adminEmail ?? ''),
        createdAtMs: toMs(data.createdAt),
      };
    });
  } catch {
    return [];
  }
}

export async function appendUpdateHistoryAdmin(
  entry: Omit<UpdateHistoryEntry, 'id' | 'createdAtMs'>
): Promise<void> {
  const logId = sanitizeId(`log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const docPath = `updateHistory/${logId}`;
  try {
    await setDoc(doc(db, docPath), {
      id: logId,
      entityType: entry.entityType,
      entityId: sanitizeId(entry.entityId),
      action: entry.action,
      summary: entry.summary.trim().slice(0, 300),
      adminEmail: entry.adminEmail.trim().slice(0, 254),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function saveCatalogZoneAdmin(
  zone: Omit<CatalogZoneOverrideRecord, 'updatedAtMs'>
): Promise<void> {
  const docPath = `catalogZones/${zone.id}`;
  try {
    await setDoc(doc(db, docPath), {
      ...zone,
      updatedAt: serverTimestamp(),
    });
    await appendUpdateHistoryAdmin({
      entityType: 'zone',
      entityId: zone.id,
      action: 'update',
      summary: `Updated zone metadata & status (${zone.verificationStatus}) for ${zone.id.toUpperCase()}`,
      adminEmail: zone.updatedBy,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function saveCatalogIncentiveAdmin(
  item: {
    id: string;
    zoneId: ZoneId;
    category: IncentiveCategory;
    titleAr: string;
    titleEn: string;
    summaryAr: string;
    summaryEn: string;
    eligibilityAr: string;
    eligibilityEn: string;
    legalBasisAr: string;
    legalBasisEn: string;
    statutoryStatus: IncentiveStatus;
    verificationBadge: VerificationBadge;
    applicableActivities: ActivityId[];
    effectiveStart: string;
    effectiveEnd: string;
    restrictionsAr: string;
    restrictionsEn: string;
    sourceId: string;
    lastVerified: string;
    updatedBy: string;
  },
  isNew: boolean
): Promise<void> {
  const safeId = sanitizeId(item.id);
  const docPath = `catalogIncentives/${safeId}`;
  try {
    await setDoc(doc(db, docPath), {
      ...item,
      id: safeId,
      applicableActivities: item.applicableActivities.length > 0 ? item.applicableActivities : ['green_energy'],
      updatedAt: serverTimestamp(),
    });
    await appendUpdateHistoryAdmin({
      entityType: 'incentive',
      entityId: safeId,
      action: isNew ? 'create' : 'update',
      summary: `${isNew ? 'Added' : 'Updated'} incentive "${item.titleEn}" (${item.zoneId.toUpperCase()})`,
      adminEmail: item.updatedBy,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteCatalogIncentiveAdmin(id: string, adminEmail: string): Promise<void> {
  const safeId = sanitizeId(id);
  const docPath = `catalogIncentives/${safeId}`;
  try {
    await deleteDoc(doc(db, docPath));
    await appendUpdateHistoryAdmin({
      entityType: 'incentive',
      entityId: safeId,
      action: 'delete',
      summary: `Removed custom incentive ${safeId}`,
      adminEmail,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveCatalogRegulationAdmin(
  reg: Omit<CatalogRegulationItem, 'updatedAtMs'>,
  isNew: boolean
): Promise<void> {
  const safeId = sanitizeId(reg.id);
  const docPath = `catalogRegulations/${safeId}`;
  try {
    await setDoc(doc(db, docPath), {
      ...reg,
      id: safeId,
      updatedAt: serverTimestamp(),
    });
    await appendUpdateHistoryAdmin({
      entityType: 'regulation',
      entityId: safeId,
      action: isNew ? 'create' : 'update',
      summary: `${isNew ? 'Added' : 'Updated'} regulation "${reg.titleEn}"`,
      adminEmail: reg.updatedBy,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteCatalogRegulationAdmin(id: string, adminEmail: string): Promise<void> {
  const safeId = sanitizeId(id);
  const docPath = `catalogRegulations/${safeId}`;
  try {
    await deleteDoc(doc(db, docPath));
    await appendUpdateHistoryAdmin({
      entityType: 'regulation',
      entityId: safeId,
      action: 'delete',
      summary: `Deleted regulation ${safeId}`,
      adminEmail,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveCatalogSourceAdmin(
  src: {
    id: string;
    zoneId: ZoneId | 'both';
    titleAr: string;
    titleEn: string;
    authorityAr: string;
    authorityEn: string;
    url: string;
    publishedDate: string;
    verificationBadge: VerificationBadge;
    updatedBy: string;
  },
  isNew: boolean
): Promise<void> {
  const safeId = sanitizeId(src.id);
  const docPath = `catalogSources/${safeId}`;
  try {
    await setDoc(doc(db, docPath), {
      ...src,
      id: safeId,
      updatedAt: serverTimestamp(),
    });
    await appendUpdateHistoryAdmin({
      entityType: 'source',
      entityId: safeId,
      action: isNew ? 'create' : 'update',
      summary: `${isNew ? 'Added' : 'Updated'} source "${src.titleEn}"`,
      adminEmail: src.updatedBy,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteCatalogSourceAdmin(id: string, adminEmail: string): Promise<void> {
  const safeId = sanitizeId(id);
  const docPath = `catalogSources/${safeId}`;
  try {
    await deleteDoc(doc(db, docPath));
    await appendUpdateHistoryAdmin({
      entityType: 'source',
      entityId: safeId,
      action: 'delete',
      summary: `Deleted source ${safeId}`,
      adminEmail,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveScoringConfigAdmin(
  config: Omit<ScoringConfigValues, 'updatedAtMs'> & { updatedBy: string }
): Promise<void> {
  const docPath = `scoringConfig/default`;
  try {
    await setDoc(doc(db, docPath), {
      ...config,
      id: 'default',
      updatedAt: serverTimestamp(),
    });
    await appendUpdateHistoryAdmin({
      entityType: 'scoring',
      entityId: 'default',
      action: 'update',
      summary: `Updated decision scoring calibration (SCZone: ${config.sczoneCalibration}, JAFZA: ${config.jafzaCalibration})`,
      adminEmail: config.updatedBy,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function listAllUsersAdmin(): Promise<InvestorProfileDoc[]> {
  try {
    const q = query(collection(db, 'users'), orderBy('updatedAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InvestorProfileDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

/* ==========================================================================
   Published capital requirements + change-review proposals
   ========================================================================== */

export interface CatalogRequirementRecord {
  id: string;
  statementAr: string;
  statementEn: string;
  amountLocal?: number;
  sourceUrl: string;
  sourceNameAr: string;
  sourceNameEn: string;
  checkedOn: string;
}

export async function fetchCatalogRequirements(): Promise<CatalogRequirementRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'catalogRequirements'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        statementAr: String(data.statementAr ?? ''),
        statementEn: String(data.statementEn ?? ''),
        amountLocal:
          typeof data.amountLocal === 'number' && Number.isFinite(data.amountLocal)
            ? data.amountLocal
            : undefined,
        sourceUrl: String(data.sourceUrl ?? ''),
        sourceNameAr: String(data.sourceNameAr ?? ''),
        sourceNameEn: String(data.sourceNameEn ?? ''),
        checkedOn: String(data.checkedOn ?? ''),
      };
    });
  } catch {
    return [];
  }
}

export async function saveCatalogRequirementAdmin(
  record: CatalogRequirementRecord,
  adminEmail: string,
  note: string
): Promise<void> {
  const safeId = sanitizeId(record.id);
  const docPath = `catalogRequirements/${safeId}`;
  try {
    await setDoc(doc(db, docPath), {
      ...record,
      id: safeId,
      updatedAt: serverTimestamp(),
    });
    await appendUpdateHistoryAdmin({
      entityType: 'regulation',
      entityId: safeId,
      action: 'update',
      summary: `${note} (${record.sourceUrl})`,
      adminEmail,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export interface ProposedChangeRecord {
  id: string;
  sourceId: string;
  sourceName: { ar: string; en: string };
  sourceUrl: string;
  targetCollection: string;
  targetId: string;
  field: string;
  fieldLabel: { ar: string; en: string };
  currentValue: string;
  proposedValue: string | null;
  quote: string | null;
  errorCode?: string;
  checkedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  quoteHash: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export async function fetchProposedChangesAdmin(): Promise<ProposedChangeRecord[]> {
  try {
    const q = query(collection(db, 'proposedChanges'), orderBy('checkedAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        sourceId: String(data.sourceId ?? ''),
        sourceName: {
          ar: String(data.sourceNameAr ?? ''),
          en: String(data.sourceNameEn ?? ''),
        },
        sourceUrl: String(data.sourceUrl ?? ''),
        targetCollection: String(data.targetCollection ?? ''),
        targetId: String(data.targetId ?? ''),
        field: String(data.field ?? ''),
        fieldLabel: {
          ar: String(data.fieldLabelAr ?? ''),
          en: String(data.fieldLabelEn ?? ''),
        },
        currentValue: String(data.currentValue ?? ''),
        proposedValue: typeof data.proposedValue === 'string' ? data.proposedValue : null,
        quote: typeof data.quote === 'string' ? data.quote : null,
        errorCode: typeof data.errorCode === 'string' ? data.errorCode : undefined,
        checkedAt: String(data.checkedAt ?? ''),
        status:
          data.status === 'approved'
            ? 'approved'
            : data.status === 'rejected'
              ? 'rejected'
              : 'pending',
        quoteHash: String(data.quoteHash ?? ''),
        resolvedAt: typeof data.resolvedAt === 'string' ? data.resolvedAt : undefined,
        resolvedBy: typeof data.resolvedBy === 'string' ? data.resolvedBy : undefined,
      };
    });
  } catch {
    return [];
  }
}

export async function saveProposedChangeAdmin(
  proposal: ProposedChangeRecord
): Promise<void> {
  const safeId = sanitizeId(proposal.id);
  const docPath = `proposedChanges/${safeId}`;
  try {
    await setDoc(doc(db, docPath), {
      id: safeId,
      sourceId: proposal.sourceId,
      sourceNameAr: proposal.sourceName.ar,
      sourceNameEn: proposal.sourceName.en,
      sourceUrl: proposal.sourceUrl,
      targetCollection: proposal.targetCollection,
      targetId: proposal.targetId,
      field: proposal.field,
      fieldLabelAr: proposal.fieldLabel.ar,
      fieldLabelEn: proposal.fieldLabel.en,
      currentValue: proposal.currentValue,
      proposedValue: proposal.proposedValue,
      quote: proposal.quote,
      errorCode: proposal.errorCode ?? null,
      checkedAt: proposal.checkedAt,
      status: proposal.status,
      quoteHash: proposal.quoteHash,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function resolveProposedChangeAdmin(
  id: string,
  status: 'approved' | 'rejected',
  adminEmail: string
): Promise<void> {
  const safeId = sanitizeId(id);
  const docPath = `proposedChanges/${safeId}`;
  try {
    await updateDoc(doc(db, docPath), {
      status,
      resolvedAt: new Date().toISOString(),
      resolvedBy: adminEmail,
    });
    await appendUpdateHistoryAdmin({
      entityType: 'regulation',
      entityId: safeId,
      action: status === 'approved' ? 'update' : 'delete',
      summary:
        status === 'approved'
          ? `Approved proposed change ${safeId}`
          : `Rejected proposed change ${safeId} (kept so it is not proposed again unchanged)`,
      adminEmail,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}
