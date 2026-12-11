import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  ensureUserProfile,
  fetchUserActivityHistory,
  fetchUserAIConversations,
  fetchUserAssessments,
  fetchUserComparisons,
  fetchUserProjects,
  fetchUserReports,
  fetchUserSimulations,
  formatFirestoreUiError,
  logUserActivity,
  registerWithEmailAccount,
  sendPasswordResetForEmail,
  sendVerificationForCurrentUser,
  signInWithEmailAccount,
  signInWithGoogle,
  signOutAccount,
  testFirestoreConnection,
  updateUserProfileFields,
  type InvestorProfileDoc,
  type SavedAIConversationRecord,
  type SavedAssessmentRecord,
  type SavedComparisonRecord,
  type SavedProjectRecord,
  type SavedReportRecord,
  type SavedSimulationRecord,
  type UserActivityRecord,
} from '../firebase';
import { CurrencyCode, Language } from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'mohamedragabjh@gmail.com';

interface AuthContextValue {
  user: User | null;
  profile: InvestorProfileDoc | null;
  isAdmin: boolean;
  emailVerified: boolean;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  authNotice: string | null;
  projects: SavedProjectRecord[];
  comparisons: SavedComparisonRecord[];
  assessments: SavedAssessmentRecord[];
  simulations: SavedSimulationRecord[];
  reports: SavedReportRecord[];
  aiConversations: SavedAIConversationRecord[];
  activityHistory: UserActivityRecord[];
  dataLoading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerification: () => Promise<boolean>;
  updateProfileMetadata: (updates: {
    displayName?: string;
    companyName?: string;
    defaultCurrency?: CurrencyCode;
    phone?: string;
    preferredLang?: Language;
  }) => Promise<boolean>;
  recordActivity: (input: Omit<UserActivityRecord, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  logout: () => Promise<void>;
  refreshWorkspaceData: () => Promise<void>;
  clearAuthMessages: () => void;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{
  lang: Language;
  children: React.ReactNode;
}> = ({ lang, children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<InvestorProfileDoc | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [projects, setProjects] = useState<SavedProjectRecord[]>([]);
  const [comparisons, setComparisons] = useState<SavedComparisonRecord[]>([]);
  const [assessments, setAssessments] = useState<SavedAssessmentRecord[]>([]);
  const [simulations, setSimulations] = useState<SavedSimulationRecord[]>([]);
  const [reports, setReports] = useState<SavedReportRecord[]>([]);
  const [aiConversations, setAiConversations] = useState<SavedAIConversationRecord[]>([]);
  const [activityHistory, setActivityHistory] = useState<UserActivityRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const langRef = useRef<Language>(lang);
  langRef.current = lang;

  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  const loadWorkspaceData = useCallback(async (uid: string) => {
    setDataLoading(true);
    try {
      const [projList, cmpList, asmtList, simList, repList, aiList, actList] = await Promise.all([
        fetchUserProjects(uid),
        fetchUserComparisons(uid),
        fetchUserAssessments(uid),
        fetchUserSimulations(uid),
        fetchUserReports(uid),
        fetchUserAIConversations(uid),
        fetchUserActivityHistory(uid),
      ]);
      setProjects(projList);
      setComparisons(cmpList);
      setAssessments(asmtList);
      setSimulations(simList);
      setReports(repList);
      setAiConversations(aiList);
      setActivityHistory(actList);
    } catch (err) {
      setAuthError(formatFirestoreUiError(err, langRef.current));
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setProjects([]);
        setComparisons([]);
        setAssessments([]);
        setSimulations([]);
        setReports([]);
        setAiConversations([]);
        setActivityHistory([]);
        setAuthReady(true);
        return;
      }

      try {
        if (!nextUser.emailVerified) {
          setProfile({
            uid: nextUser.uid,
            email: nextUser.email || '',
            displayName: nextUser.displayName || nextUser.email?.split('@')[0] || 'Investor',
            photoURL: nextUser.photoURL || undefined,
            preferredLang: langRef.current,
            role: 'investor',
          });
          setAuthReady(true);
          return;
        }

        const ensured = await ensureUserProfile(nextUser, langRef.current);
        setProfile(ensured);
        await loadWorkspaceData(nextUser.uid);
      } catch (err) {
        setAuthError(formatFirestoreUiError(err, langRef.current));
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [loadWorkspaceData]);

  const formatAuthError = useCallback(
    (err: unknown): string => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
        return lang === 'ar'
          ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية. يمكنك المحاولة مجددًا.'
          : 'The sign-in window was closed before completion. Please try again.';
      }
      if (code.includes('popup-blocked')) {
        return lang === 'ar'
          ? 'قام المتصفح بحظر نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة لهذا الموقع.'
          : 'Browser blocked the sign-in popup. Please allow popups for this site and retry.';
      }
      if (code.includes('email-already-in-use')) {
        return lang === 'ar'
          ? 'هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول أو استعادة كلمة المرور.'
          : 'This email address is already registered. Please sign in or reset your password.';
      }
      if (code.includes('weak-password')) {
        return lang === 'ar'
          ? 'كلمة المرور ضعيفة. يرجى استخدام 6 أحرف على الأقل.'
          : 'Password is too weak. Please enter at least 6 characters.';
      }
      if (
        code.includes('invalid-credential') ||
        code.includes('wrong-password') ||
        code.includes('user-not-found')
      ) {
        return lang === 'ar'
          ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
          : 'Invalid email address or password.';
      }
      if (code.includes('invalid-email')) {
        return lang === 'ar'
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.';
      }
      if (code.includes('too-many-requests')) {
        return lang === 'ar'
          ? 'تم إرسال عدة محاولات متكررة. يرجى الانتظار قليلًا ثم المحاولة.'
          : 'Too many attempts detected. Please wait a moment and try again.';
      }
      if (code.includes('network-request-failed')) {
        return lang === 'ar'
          ? 'تعذر الاتصال بخدمة المصادقة بسبب ضعف الشبكة. تحقق من الاتصال وأعد المحاولة.'
          : 'Network error while connecting to authentication service. Check your connection and retry.';
      }
      if (code.includes('unauthorized-domain')) {
        return lang === 'ar'
          ? 'النطاق الحالي غير مصرح به في إعدادات مصادقة Firebase.'
          : 'The current domain is not authorized in Firebase Authentication settings.';
      }
      return err instanceof Error ? err.message : String(err);
    },
    [lang]
  );

  const loginWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, [formatAuthError]);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setAuthBusy(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        const signed = await signInWithEmailAccount(email, password);
        if (!signed.emailVerified) {
          setAuthNotice(
            lang === 'ar'
              ? 'تم تسجيل الدخول. يرجى تفعيل رابط البريد الإلكتروني المرسل إليك لتفعيل المزامنة السحابية.'
              : 'Signed in. Please click the verification link in your inbox to unlock cloud sync.'
          );
        }
        return true;
      } catch (err) {
        setAuthError(formatAuthError(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [formatAuthError, lang]
  );

  const registerWithEmail = useCallback(
    async (email: string, password: string, displayName: string): Promise<boolean> => {
      setAuthBusy(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        await registerWithEmailAccount(email, password, displayName);
        setAuthNotice(
          lang === 'ar'
            ? 'تم إنشاء الحساب وإرسال رابط تأكيد إلى بريدك الإلكتروني. يرجى تأكيد البريد ثم تحديث الصفحة.'
            : 'Account created! A verification email has been sent to your inbox. Verify it to enable cloud saves.'
        );
        return true;
      } catch (err) {
        setAuthError(formatAuthError(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [formatAuthError, lang]
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<boolean> => {
      setAuthBusy(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        await sendPasswordResetForEmail(email);
        setAuthNotice(
          lang === 'ar'
            ? 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.'
            : 'Password reset link has been sent to your email address.'
        );
        return true;
      } catch (err) {
        setAuthError(formatAuthError(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [formatAuthError, lang]
  );

  const resendVerification = useCallback(async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendVerificationForCurrentUser();
      setAuthNotice(
        lang === 'ar'
          ? 'تم إعادة إرسال رسالة التأكيد إلى بريدك الإلكتروني.'
          : 'Verification email resent to your inbox.'
      );
      return true;
    } catch (err) {
      setAuthError(formatAuthError(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, [formatAuthError, lang]);

  const updateProfileMetadata = useCallback(
    async (updates: {
      displayName?: string;
      companyName?: string;
      defaultCurrency?: CurrencyCode;
      phone?: string;
      preferredLang?: Language;
    }): Promise<boolean> => {
      if (!user || !user.emailVerified) return false;
      try {
        await updateUserProfileFields(user.uid, updates);
        setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
        await logUserActivity(user.uid, {
          actionType: 'account_updated',
          title: langRef.current === 'ar' ? 'تحديث بيانات الحساب' : 'Account settings updated',
          detail: updates.companyName
            ? `${updates.displayName || profile?.displayName || ''} (${updates.companyName})`
            : updates.displayName || profile?.displayName || '',
          targetPage: 'settings',
        });
        await loadWorkspaceData(user.uid);
        return true;
      } catch (err) {
        setAuthError(formatFirestoreUiError(err, langRef.current));
        return false;
      }
    },
    [loadWorkspaceData, profile?.displayName, user]
  );

  const recordActivity = useCallback(
    async (input: Omit<UserActivityRecord, 'id' | 'ownerId' | 'createdAtMs'>) => {
      if (!user || !user.emailVerified) return;
      await logUserActivity(user.uid, input);
    },
    [user]
  );

  const logout = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signOutAccount();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, [formatAuthError]);

  const refreshWorkspaceData = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    await loadWorkspaceData(user.uid);
  }, [loadWorkspaceData, user]);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return profile?.role === 'admin' || user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
  }, [profile?.role, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        emailVerified: Boolean(user?.emailVerified),
        authReady,
        authBusy,
        authError,
        authNotice,
        projects,
        comparisons,
        assessments,
        simulations,
        reports,
        aiConversations,
        activityHistory,
        dataLoading,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendPasswordReset,
        resendVerification,
        updateProfileMetadata,
        recordActivity,
        logout,
        refreshWorkspaceData,
        clearAuthMessages: () => {
          setAuthError(null);
          setAuthNotice(null);
        },
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
