import React, { useState } from 'react';
import {
  Activity,
  Archive,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BotMessageSquare,
  Calculator,
  CheckCircle2,
  CircleUserRound,
  Compass,
  Download,
  FileText,
  FlaskConical,
  FolderKanban,
  KeyRound,
  LogIn,
  LogOut,
  MailCheck,
  Printer,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  AnimatedIconBadge,
  MotionButton,
  SlidingTabPill,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/money';
import {
  archiveUserProject,
  deleteUserAIConversation,
  deleteUserAssessment,
  deleteUserComparison,
  deleteUserProject,
  deleteUserReport,
  deleteUserSimulation,
  formatFirestoreUiError,
  type SavedAssessmentRecord,
  type SavedComparisonRecord,
  type SavedProjectRecord,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import { Language, PageId } from '../types';

interface AccountPageProps {
  lang: Language;
  onNavigate: (page: PageId) => void;
  onLoadProject: (proj: SavedProjectRecord) => void;
  onLoadComparison: (cmp: SavedComparisonRecord) => void;
  onLoadAssessment: (asmt: SavedAssessmentRecord) => void;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csvBody = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const AccountPage: React.FC<AccountPageProps> = ({
  lang,
  onNavigate,
  onLoadProject,
  onLoadComparison,
  onLoadAssessment,
}) => {
  const {
    user,
    profile,
    isAdmin,
    emailVerified,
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
    logout,
    refreshWorkspaceData,
    clearAuthMessages,
    clearAuthError,
  } = useAuth();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');

  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const handleAuthFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthMessages();
    if (authTab === 'login') {
      await loginWithEmail(emailInput, passwordInput);
    } else if (authTab === 'register') {
      await registerWithEmail(emailInput, passwordInput, nameInput);
    } else {
      await sendPasswordReset(emailInput);
    }
  };

  const handleArchiveProject = async (projectId: string) => {
    if (!user) return;
    setActionError(null);
    setActionBusyId(projectId);
    try {
      await archiveUserProject(user.uid, projectId);
      await refreshWorkspaceData();
    } catch (err) {
      setActionError(formatFirestoreUiError(err, lang));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!user) return;
    setActionError(null);
    setActionBusyId(projectId);
    try {
      await deleteUserProject(user.uid, projectId);
      await refreshWorkspaceData();
    } catch (err) {
      setActionError(formatFirestoreUiError(err, lang));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteComparison = async (comparisonId: string) => {
    if (!user) return;
    setActionError(null);
    setActionBusyId(comparisonId);
    try {
      await deleteUserComparison(user.uid, comparisonId);
      await refreshWorkspaceData();
    } catch (err) {
      setActionError(formatFirestoreUiError(err, lang));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteAssessment = async (assessmentId: string) => {
    if (!user) return;
    setActionError(null);
    setActionBusyId(assessmentId);
    try {
      await deleteUserAssessment(user.uid, assessmentId);
      await refreshWorkspaceData();
    } catch (err) {
      setActionError(formatFirestoreUiError(err, lang));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteSimulation = async (simId: string) => {
    if (!user) return;
    setActionError(null);
    setActionBusyId(simId);
    try {
      await deleteUserSimulation(user.uid, simId);
      await refreshWorkspaceData();
    } catch (err) {
      setActionError(formatFirestoreUiError(err, lang));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteReport = async (repId: string) => {
    if (!user) return;
    setActionError(null);
    setActionBusyId(repId);
    try {
      await deleteUserReport(user.uid, repId);
      await refreshWorkspaceData();
    } catch (err) {
      setActionError(formatFirestoreUiError(err, lang));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteAIConv = async (convId: string) => {
    if (!user) return;
    setActionError(null);
    setActionBusyId(convId);
    try {
      await deleteUserAIConversation(user.uid, convId);
      await refreshWorkspaceData();
    } catch (err) {
      setActionError(formatFirestoreUiError(err, lang));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleExportAllProjectsCsv = () => {
    if (projects.length === 0) return;
    downloadCsv(
      'zerronm_invest_saved_projects.csv',
      ['ID', 'Project Name', 'Zone', 'Sector', 'Currency', 'CAPEX', 'Duration (yrs)', 'NPV', 'ROI (%)', 'IRR (%)', 'Payback (yrs)', 'Status'],
      projects.map((p) => [
        p.id,
        p.name,
        p.zoneId.toUpperCase(),
        p.sector,
        p.currency,
        p.initialInvestment,
        p.durationYears,
        p.npv,
        p.roiPct,
        p.irrPct ?? 'N/A',
        p.simplePayback ?? 'Beyond Horizon',
        p.status,
      ])
    );
  };

  if (!authReady) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-[#0B192C] border-t-transparent animate-spin mx-auto" />
        <p className="text-sm text-slate-600">
          {lang === 'ar' ? 'جاري التحقق من حالة الحساب...' : 'Verifying account session...'}
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-6">
        {(authError || authNotice) && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`border rounded-xl p-4 flex items-center justify-between gap-3 text-xs sm:text-sm ${
              authError
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <span>{authError || authNotice}</span>
            <button
              type="button"
              onClick={clearAuthMessages}
              className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Email/Password + Register + Reset + Google OAuth Card */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5 shadow-sm"
          >
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: 'login', ar: 'تسجيل الدخول', en: 'Login' },
                  { id: 'register', ar: 'إنشاء حساب', en: 'Create Account' },
                  { id: 'reset', ar: 'استعادة كلمة المرور', en: 'Reset Password' },
                ] as const
              ).map((item) => {
                const active = authTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      clearAuthMessages();
                      setAuthTab(item.id);
                    }}
                    className={`relative flex-1 min-h-[38px] text-xs font-bold rounded-lg cursor-pointer ${
                      active ? 'text-[#0B192C]' : 'text-slate-600'
                    }`}
                  >
                    {active && <SlidingTabPill layoutId="accountAuthTabPill" />}
                    <span className="relative z-10">{item[lang]}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={(e) => void handleAuthFormSubmit(e)} className="space-y-3.5 text-xs">
              {authTab === 'register' && (
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'الاسم الكامل / اسم المستثمر' : 'Full Name / Investor Name'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: محمد رجب' : 'e.g., Omar Mansour'}
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                />
              </div>

              {authTab !== 'reset' && (
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
              )}

              <MotionButton
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-50"
              >
                {authTab === 'reset' ? (
                  <KeyRound className="w-4 h-4 text-amber-300" />
                ) : (
                  <LogIn className="w-4 h-4 text-amber-300" />
                )}
                <span>
                  {authBusy
                    ? lang === 'ar'
                      ? 'جاري التنفيذ...'
                      : 'Processing...'
                    : authTab === 'login'
                      ? t(UI_TEXT.common.signIn, lang)
                      : authTab === 'register'
                        ? t(UI_TEXT.common.createAccount, lang)
                        : lang === 'ar'
                          ? 'إرسال رابط الاستعادة'
                          : 'Send Reset Link'}
                </span>
              </MotionButton>
            </form>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="flex-shrink mx-3 text-[11px] font-semibold text-slate-400">
                {lang === 'ar' ? 'أو' : 'OR'}
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <MotionButton
              type="button"
              disabled={authBusy}
              onClick={loginWithGoogle}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-3 px-5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#0B192C] font-bold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              <span>{t(UI_TEXT.common.signInGoogle, lang)}</span>
            </MotionButton>
          </motion.section>

          {/* Right: Investor Portal Value Summary */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="lg:col-span-6 bg-[#0B192C] text-white rounded-2xl p-6 sm:p-8 border border-slate-800 space-y-5"
          >
            <div className="inline-flex items-center gap-2.5 text-amber-300 text-xs font-semibold">
              <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300">
                <CircleUserRound className="w-5 h-5" />
              </AnimatedIconBadge>
              <span>
                {lang === 'ar'
                  ? 'بوابة المستثمر الخاصة · ZERRONM Invest'
                  : 'Private Investor Workspace · ZERRONM Invest'}
              </span>
            </div>

            <h2 className="text-2xl font-bold leading-snug">
              {lang === 'ar'
                ? 'احفظ ملفات مشروعاتك، المحاكاة، والتقارير في سحابتك المعزولة'
                : 'Save Profiles, Simulations, Benchmarks & Reports in Your Private Cloud'}
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'كل مستخدم يمتلك مساحة محمية وموثقة لا يطلع عليها سواه لحفظ المقارنات، نتائج محاكاة «ماذا لو؟»، التقارير المكونة من 11 قسمًا، وسجل الأنشطة.'
                : 'Each verified investor gets isolated private storage for saved comparisons, What-If simulations, 11-section decision reports, AI sessions, and full activity history.'}
            </p>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <MotionButton
                type="button"
                onClick={() => onNavigate('advisor')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>{t(UI_TEXT.nav.advisor, lang)}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </MotionButton>
              <MotionButton
                type="button"
                onClick={() => onNavigate('calculator')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-amber-300" />
                <span>{t(UI_TEXT.nav.calculator, lang)}</span>
              </MotionButton>
            </div>
          </motion.section>
        </div>

        <PWAInstallButton lang={lang} variant="card" />
      </div>
    );
  }

  if (!emailVerified) {
    return (
      <div className="space-y-6">
        {(authError || authNotice) && (
          <div
            className={`border rounded-xl p-4 text-xs sm:text-sm ${
              authError
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {authError || authNotice}
          </div>
        )}

        <section className="bg-amber-50 border border-amber-300 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'يرجى تأكيد بريدك الإلكتروني لتفعيل المزامنة السحابية'
                  : 'Email Verification Required to Unlock Cloud Storage'}
              </h2>
              <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                {lang === 'ar'
                  ? `تم إرسال رابط التفعيل إلى (${user.email}). لحماية بياناتك الاستثمارية، تتطلب قواعد الأمان تأكيد البريد الإلكتروني قبل حفظ أو استرجاع المشروعات.`
                  : `A verification link was sent to (${user.email}). Security rules require email verification before storing or loading private investment records.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <MotionButton
              type="button"
              disabled={authBusy}
              onClick={() => void resendVerification()}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
            >
              <MailCheck className="w-4 h-4 text-amber-300" />
              <span>{lang === 'ar' ? 'إعادة إرسال رابط التأكيد' : 'Resend Verification Email'}</span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{lang === 'ar' ? 'قمت بالتأكيد — تحديث الجلسة' : "I've Verified — Refresh"}</span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={() => void logout()}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 bg-white text-red-700 text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t(UI_TEXT.common.signOut, lang)}</span>
            </MotionButton>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {(authError || actionError) && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs sm:text-sm text-red-900">
          <span>{actionError || authError}</span>
          <button
            type="button"
            onClick={() => {
              clearAuthError();
              setActionError(null);
            }}
            className="p-1 cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Investor Profile Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-7 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-5"
      >
        <div className="flex items-center gap-4 min-w-0">
          {user.photoURL && !avatarFailed ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Investor'}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-400/60 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white font-bold text-xl flex items-center justify-center shrink-0">
              {(profile?.displayName || user.displayName || user.email || 'I')[0].toUpperCase()}
            </div>
          )}

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold truncate">
                {profile?.displayName || user.displayName || 'ZERRONM Invest User'}
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                <span>{lang === 'ar' ? 'حساب موثق' : 'Verified'}</span>
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-[#0B192C] text-[11px] font-bold cursor-pointer"
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'لوحة الإدارة' : 'Admin'}</span>
                </button>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-300 truncate">
              {user.email}
              {profile?.companyName ? ` · ${profile.companyName}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
          <MotionButton
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-amber-300" />
            <span>{lang === 'ar' ? 'طباعة المحفظة PDF' : 'Print Portfolio'}</span>
          </MotionButton>

          <MotionButton
            type="button"
            onClick={() => void refreshWorkspaceData()}
            disabled={dataLoading}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
            <span>{lang === 'ar' ? 'تحديث' : 'Refresh'}</span>
          </MotionButton>

          <MotionButton
            type="button"
            onClick={() => void logout()}
            disabled={authBusy}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600/90 hover:bg-red-600 text-xs font-semibold text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t(UI_TEXT.common.signOut, lang)}</span>
          </MotionButton>
        </div>
      </motion.section>

      <PWAInstallButton lang={lang} variant="card" />

      {/* Portfolio KPI Summary */}
      <StaggerSection className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-slate-500">
            {lang === 'ar' ? 'تقييمات ومشروعات محفوظة' : 'Assessments & Models'}
          </p>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">
            {assessments.length + projects.length}
          </p>
          <p className="text-xs text-slate-600">
            {assessments.length} {lang === 'ar' ? 'تقييم' : 'fit'} · {projects.length}{' '}
            {lang === 'ar' ? 'جدوى' : 'models'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-slate-500">
            {lang === 'ar' ? 'لقطات المقارنة المحفوظة' : 'Saved Comparisons'}
          </p>
          <p className="text-2xl font-bold text-emerald-700 font-mono-num">{comparisons.length}</p>
          <p className="text-xs text-slate-600">
            {lang === 'ar' ? 'مقارنات SCZone × JAFZA' : 'SCZone × JAFZA benchmarks'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-slate-500">
            {lang === 'ar' ? 'نتائج المحاكاة المحفوظة' : 'Saved Simulations'}
          </p>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">{simulations.length}</p>
          <p className="text-xs text-slate-600">
            {lang === 'ar' ? 'اختبارات «ماذا لو؟»' : 'What-If scenario runs'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-slate-500">
            {lang === 'ar' ? 'تقارير القرار المحفوظة' : 'Saved Decision Reports'}
          </p>
          <p className="text-2xl font-bold text-amber-700 font-mono-num">{reports.length}</p>
          <p className="text-xs text-slate-600">
            {lang === 'ar' ? 'تقارير شاملة (11 قسمًا)' : '11-section reports'}
          </p>
        </StaggerCard>
      </StaggerSection>

      {/* Saved Project Fit Assessments */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700">
              <Compass className="w-4 h-4" />
            </AnimatedIconBadge>
            <div>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'تقييمات ملاءمة المشروعات المحفوظة' : 'Saved Project Fit Assessments'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'أعد فتح أي تقييم لاستعراض الحوافز المنطبقة وأسباب التوصية.'
                  : 'Re-open any saved assessment to review matched incentives, scores, and sources.'}
              </p>
            </div>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('advisor')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تقييم جديد' : 'New Assessment'}</span>
          </MotionButton>
        </div>

        {assessments.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            {lang === 'ar'
              ? 'لا توجد تقييمات مشروعات محفوظة بعد.'
              : 'No saved project assessments yet.'}
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {assessments.map((asmt) => (
              <div
                key={asmt.id}
                className="border border-slate-200 rounded-xl p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      {asmt.recommendedZone === 'sczone'
                        ? 'SCZone'
                        : asmt.recommendedZone === 'jafza'
                          ? 'JAFZA'
                          : lang === 'ar'
                            ? 'ملاءمة مزدوجة'
                            : 'Dual Fit'}
                    </span>
                    <span className="font-mono-num text-slate-500">
                      SCZone {asmt.sczoneScore} · JAFZA {asmt.jafzaScore}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#0B192C]">{asmt.projectName}</h4>
                  <p className="text-xs text-slate-600 font-mono-num">
                    {lang === 'ar' ? 'رأس المال' : 'CAPEX'}:{' '}
                    {formatMoney(asmt.capexUsd, 'USD', lang)}
                    {asmt.expectedJobs > 0
                      ? ` · ${asmt.expectedJobs} ${lang === 'ar' ? 'وظيفة' : 'jobs'}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <MotionButton
                    type="button"
                    onClick={() => onLoadAssessment(asmt)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-amber-300" />
                    <span>{lang === 'ar' ? 'فتح في الملف الاستثماري' : 'Load Profile'}</span>
                  </MotionButton>
                  <button
                    type="button"
                    disabled={actionBusyId === asmt.id}
                    onClick={() => void handleDeleteAssessment(asmt.id)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t(UI_TEXT.common.deleteAction, lang)}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Reports & What-If Simulations */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-700" />
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'التقارير الاستثمارية المحفوظة' : 'Saved Decision Reports'}
              </h3>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              {t(UI_TEXT.nav.reports, lang)}
            </MotionButton>
          </div>
          {reports.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              {lang === 'ar' ? 'لا توجد تقارير محفوظة بعد.' : 'No saved reports yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <div key={rep.id} className="border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0B192C]">{rep.title}</span>
                    <button
                      type="button"
                      disabled={actionBusyId === rep.id}
                      onClick={() => void handleDeleteReport(rep.id)}
                      className="text-red-700 hover:bg-red-50 p-1 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-slate-600 line-clamp-2">{rep.summaryHeadline}</p>
                  <p className="text-[11px] font-mono-num text-slate-500">
                    SCZone {rep.sczoneScore} · JAFZA {rep.jafzaScore} ·{' '}
                    {new Date(rep.createdAtMs).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-emerald-700" />
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'نتائج محاكاة «ماذا لو؟» المحفوظة' : 'Saved Simulation Results'}
              </h3>
            </div>
            <MotionButton
              type="button"
              onClick={() => onNavigate('simulator')}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              {t(UI_TEXT.nav.simulator, lang)}
            </MotionButton>
          </div>
          {simulations.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              {lang === 'ar' ? 'لا توجد نتائج محاكاة محفوظة بعد.' : 'No saved simulation runs yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {simulations.map((sim) => (
                <div key={sim.id} className="border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0B192C]">{sim.title}</span>
                    <button
                      type="button"
                      disabled={actionBusyId === sim.id}
                      onClick={() => void handleDeleteSimulation(sim.id)}
                      className="text-red-700 hover:bg-red-50 p-1 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-mono-num text-emerald-800 font-semibold">
                    {sim.baselineZone.toUpperCase()} ({sim.baselineSczoneScore}/{sim.baselineJafzaScore}) →{' '}
                    {sim.simulatedZone.toUpperCase()} ({sim.simulatedSczoneScore}/{sim.simulatedJafzaScore})
                    {sim.zoneFlipped
                      ? lang === 'ar'
                        ? ' · تحول القرار'
                        : ' · Verdict Flipped'
                      : ''}
                  </p>
                  {sim.notes && <p className="text-slate-600 line-clamp-2">{sim.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Saved Financial Projects */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-slate-100 text-[#0B192C]">
              <FolderKanban className="w-4 h-4" />
            </AnimatedIconBadge>
            <div>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'المشاريع المالية المحفوظة' : 'Saved Financial Models'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'اضغط «فتح في الحاسبة» لتعديل المعطيات أو استعراض التدفقات الكاملة.'
                  : 'Select Load in Calculator to inspect multi-year cash flows or edit assumptions.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {projects.length > 0 && (
              <MotionButton
                type="button"
                onClick={handleExportAllProjectsCsv}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
              </MotionButton>
            )}
            <MotionButton
              type="button"
              onClick={() => onNavigate('calculator')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'مشروع جديد' : 'New Model'}</span>
            </MotionButton>
          </div>
        </div>

        {projects.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لا توجد مشاريع مالية محفوظة حتى الآن.' : 'No saved financial models yet.'}
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {projects.map((proj) => (
              <motion.div
                key={proj.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-bold text-[#0B192C] bg-slate-100 px-2 py-0.5 rounded">
                        {proj.zoneId === 'sczone' ? 'SCZone' : 'JAFZA'}
                      </span>
                      <span className="text-slate-500">{proj.sector}</span>
                      {proj.status === 'archived' && (
                        <span className="font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                          {lang === 'ar' ? 'مؤرشف' : 'Archived'}
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-[#0B192C] truncate">{proj.name}</h4>
                  </div>
                  <span className="text-xs font-mono-num text-slate-500 shrink-0">
                    {proj.durationYears} {lang === 'ar' ? 'سنوات' : 'yrs'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 py-2.5 border-y border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500">CAPEX</p>
                    <p className="font-bold text-[#0B192C] font-mono-num mt-0.5">
                      {proj.currency} {proj.initialInvestment.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">NPV</p>
                    <p className={`font-bold font-mono-num mt-0.5 ${proj.npv >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                      {proj.currency} {proj.npv.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">ROI / IRR</p>
                    <p className="font-bold text-[#0B192C] font-mono-num mt-0.5">
                      {proj.roiPct.toFixed(1)}%
                      {proj.irrPct !== null ? ` / ${proj.irrPct.toFixed(1)}%` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <MotionButton
                    type="button"
                    onClick={() => onLoadProject(proj)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5 text-amber-300" />
                    <span>{lang === 'ar' ? 'فتح في الحاسبة' : 'Load in Calculator'}</span>
                  </MotionButton>

                  <div className="flex items-center gap-1.5">
                    {proj.status === 'active' && (
                      <button
                        type="button"
                        disabled={actionBusyId === proj.id}
                        onClick={() => void handleArchiveProject(proj.id)}
                        className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs text-slate-600 cursor-pointer disabled:opacity-50"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'أرشفة' : 'Archive'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={actionBusyId === proj.id}
                      onClick={() => void handleDeleteProject(proj.id)}
                      className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-xs text-red-700 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t(UI_TEXT.common.deleteAction, lang)}</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Comparisons */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700">
              <BookmarkCheck className="w-4 h-4" />
            </AnimatedIconBadge>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'لقطات المقارنة المحفوظة' : 'Saved Comparison Snapshots'}
            </h3>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('compare')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#0B192C] cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5 text-emerald-700" />
            <span>{t(UI_TEXT.nav.compare, lang)}</span>
          </MotionButton>
        </div>

        {comparisons.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لا توجد مقارنات محفوظة بعد.' : 'No saved comparisons yet.'}
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {comparisons.map((cmp) => (
              <div key={cmp.id} className="border border-slate-200 rounded-xl p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-emerald-700">{cmp.focusZone.toUpperCase()}</span>
                    <span className="text-slate-500 font-mono-num">
                      {cmp.selectedDimensions.length} {lang === 'ar' ? 'محاور' : 'axes'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#0B192C]">{cmp.title}</h4>
                  {cmp.notes && <p className="text-xs text-slate-600 leading-relaxed">{cmp.notes}</p>}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <MotionButton
                    type="button"
                    onClick={() => onLoadComparison(cmp)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5 text-amber-300" />
                    <span>{lang === 'ar' ? 'فتح المقارنة' : 'Open Matrix'}</span>
                  </MotionButton>
                  <button
                    type="button"
                    disabled={actionBusyId === cmp.id}
                    onClick={() => void handleDeleteComparison(cmp.id)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t(UI_TEXT.common.deleteAction, lang)}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved AI Conversations & User Activity History */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <BotMessageSquare className="w-4 h-4 text-emerald-700" />
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'جلسات المساعد الذكي المحفوظة' : 'Saved AI Sessions'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              {t(UI_TEXT.nav.assistant, lang)}
            </button>
          </div>
          {aiConversations.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              {lang === 'ar' ? 'لا توجد جلسات ذكاء اصطناعي محفوظة بعد.' : 'No saved AI consultations yet.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {aiConversations.map((conv) => (
                <div key={conv.id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-[#0B192C] truncate">{conv.title}</p>
                    <p className="text-slate-500 truncate">{conv.lastUserQuery}</p>
                  </div>
                  <button
                    type="button"
                    disabled={actionBusyId === conv.id}
                    onClick={() => void handleDeleteAIConv(conv.id)}
                    className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Activity className="w-4 h-4 text-amber-700" />
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'سجل نشاط الحساب' : 'Account Activity History'}
            </h3>
          </div>
          {activityHistory.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              {lang === 'ar' ? 'لا توجد أنشطة مسجلة حتى الآن.' : 'No account activity recorded yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto text-xs">
              {activityHistory.map((act) => (
                <div key={act.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0B192C] truncate">{act.title}</p>
                    <p className="text-slate-500 truncate">{act.detail}</p>
                  </div>
                  <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                    {new Date(act.createdAtMs).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
