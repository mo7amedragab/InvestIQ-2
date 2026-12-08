import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  ensureUserProfile,
  fetchUserAssessments,
  fetchUserComparisons,
  fetchUserProjects,
  signInWithGoogle,
  signOutAccount,
  testFirestoreConnection,
  type InvestorProfileDoc,
  type SavedAssessmentRecord,
  type SavedComparisonRecord,
  type SavedProjectRecord,
} from '../firebase';
import { Language } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: InvestorProfileDoc | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  projects: SavedProjectRecord[];
  comparisons: SavedComparisonRecord[];
  assessments: SavedAssessmentRecord[];
  dataLoading: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshWorkspaceData: () => Promise<void>;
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
  const [projects, setProjects] = useState<SavedProjectRecord[]>([]);
  const [comparisons, setComparisons] = useState<SavedComparisonRecord[]>([]);
  const [assessments, setAssessments] = useState<SavedAssessmentRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  const loadWorkspaceData = useCallback(async (uid: string) => {
    setDataLoading(true);
    try {
      const [projList, cmpList, asmtList] = await Promise.all([
        fetchUserProjects(uid),
        fetchUserComparisons(uid),
        fetchUserAssessments(uid),
      ]);
      setProjects(projList);
      setComparisons(cmpList);
      setAssessments(asmtList);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setAuthError(message);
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
        setAuthReady(true);
        return;
      }

      try {
        const ensured = await ensureUserProfile(nextUser, lang);
        setProfile(ensured);
        await loadWorkspaceData(nextUser.uid);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setAuthError(message);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [lang, loadWorkspaceData]);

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
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, [formatAuthError]);

  const logout = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutAccount();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, [formatAuthError]);

  const refreshWorkspaceData = useCallback(async () => {
    if (!user) return;
    await loadWorkspaceData(user.uid);
  }, [loadWorkspaceData, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        authBusy,
        authError,
        projects,
        comparisons,
        assessments,
        dataLoading,
        loginWithGoogle,
        logout,
        refreshWorkspaceData,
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
