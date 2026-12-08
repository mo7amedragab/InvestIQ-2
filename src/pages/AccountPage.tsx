import React, { useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  CircleUserRound,
  Compass,
  Download,
  FolderKanban,
  LogIn,
  LogOut,
  Printer,
  RefreshCw,
  Scale,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import {
  archiveUserProject,
  deleteUserAssessment,
  deleteUserComparison,
  deleteUserProject,
  type SavedAssessmentRecord,
  type SavedComparisonRecord,
  type SavedProjectRecord,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import { Language, PageId } from '../types';
import {
  AnimatedIconBadge,
  MotionButton,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';
import { PWAInstallButton } from '../components/PWAInstallButton';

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
    clearAuthError,
  } = useAuth();
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const handleArchiveProject = async (projectId: string) => {
    if (!user) return;
    setActionBusyId(projectId);
    try {
      await archiveUserProject(user.uid, projectId);
      await refreshWorkspaceData();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!user) return;
    setActionBusyId(projectId);
    try {
      await deleteUserProject(user.uid, projectId);
      await refreshWorkspaceData();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteComparison = async (comparisonId: string) => {
    if (!user) return;
    setActionBusyId(comparisonId);
    try {
      await deleteUserComparison(user.uid, comparisonId);
      await refreshWorkspaceData();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteAssessment = async (assessmentId: string) => {
    if (!user) return;
    setActionBusyId(assessmentId);
    try {
      await deleteUserAssessment(user.uid, assessmentId);
      await refreshWorkspaceData();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleExportAllProjectsCsv = () => {
    if (projects.length === 0) return;
    downloadCsv(
      'investiq_saved_projects.csv',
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
        {authError && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs sm:text-sm text-red-900"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="p-1.5 rounded-lg hover:bg-red-100 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-10 border border-slate-800 relative overflow-hidden"
        >
          <div className="max-w-2xl space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2.5 text-emerald-300 text-xs font-semibold">
              <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                <CircleUserRound className="w-5 h-5" />
              </AnimatedIconBadge>
              <span>
                {lang === 'ar'
                  ? 'بوابة المستثمر الموثقة · InvestIQ Account'
                  : 'Verified Investor Portal · InvestIQ Account'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
              {lang === 'ar'
                ? 'سجّل الدخول لحفظ دراسات الجدوى والمقارنات في سحابتك الخاصة'
                : 'Sign In to Persist Feasibility Models & Zone Benchmarks'}
            </h2>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'احفظ سيناريوهات الحاسبة الاستثمارية، ووثّق مقارناتك المخصصة بين SCZone وJAFZA، وصدّر تقارير CSV الاحترافية مع المزامنة الفورية عبر أجهزة الكمبيوتر والأندرويد.'
                : 'Save financial feasibility models from the Calculator, bookmark tailored SCZone vs. JAFZA comparisons, and export CSV portfolios seamlessly across desktop and Android.'}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <MotionButton
                type="button"
                disabled={authBusy}
                onClick={loginWithGoogle}
                enterDelay={0.08}
                className="min-h-[48px] inline-flex items-center gap-3 px-6 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#0B192C] font-bold text-sm shadow-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>
                  {authBusy
                    ? lang === 'ar'
                      ? 'جاري تسجيل الدخول...'
                      : 'Signing in...'
                    : t(UI_TEXT.common.signInGoogle, lang)}
                </span>
                <LogIn className="w-4 h-4 text-emerald-700" />
              </MotionButton>

              <MotionButton
                type="button"
                onClick={() => onNavigate('calculator')}
                enterDelay={0.14}
                className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-emerald-400" />
                <span>{lang === 'ar' ? 'تجربة الحاسبة أولًا' : 'Try Calculator First'}</span>
              </MotionButton>
            </div>
          </div>
        </motion.section>

        <StaggerSection className="grid md:grid-cols-3 gap-5">
          {[
            {
              icon: FolderKanban,
              title: {
                ar: 'حفظ نماذج الجدوى المالية',
                en: 'Save Financial Feasibility Models',
              },
              desc: {
                ar: 'خزّن خطط المشروعات بتفاصيل رأس المال وNPV وIRR وفترة الاسترداد وأعد تحميلها بنقرة واحدة.',
                en: 'Store CAPEX, NPV, IRR, and payback scenarios securely and reload them anytime.',
              },
            },
            {
              icon: Scale,
              title: {
                ar: 'أرشفة مصفوفات المقارنة',
                en: 'Bookmark Custom Comparisons',
              },
              desc: {
                ar: 'احفظ محاور المقارنة التي تهم قطاعك بين قناة السويس وجبل علي مع ملاحظاتك التحليلية.',
                en: 'Persist selected SCZone vs. JAFZA evaluation dimensions alongside strategic notes.',
              },
            },
            {
              icon: ShieldCheck,
              title: {
                ar: 'حماية وعزل كامل للبيانات',
                en: 'Strict Per-Investor Isolation',
              },
              desc: {
                ar: 'كل سجل معزول ومرتبط بحسابك الشخصي الموثق مع دعم تصدير الجداول بصيغة CSV.',
                en: 'All records are strictly isolated per verified account with instant CSV export.',
              },
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <StaggerCard
                key={idx}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3"
              >
                <AnimatedIconBadge
                  enterDelay={0.08 + idx * 0.05}
                  className="w-10 h-10 rounded-xl bg-slate-100 text-[#0B192C]"
                >
                  <Icon className="w-5 h-5" />
                </AnimatedIconBadge>
                <h3 className="text-base font-bold text-[#0B192C]">{t(item.title, lang)}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{t(item.desc, lang)}</p>
              </StaggerCard>
            );
          })}
        </StaggerSection>

        <PWAInstallButton lang={lang} variant="card" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {authError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3 text-xs sm:text-sm text-red-900">
          <span>{authError}</span>
          <button type="button" onClick={clearAuthError} className="p-1 cursor-pointer">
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
              className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-400/50 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white font-bold text-xl flex items-center justify-center shrink-0">
              {(user.displayName || user.email || 'I')[0].toUpperCase()}
            </div>
          )}

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold truncate">
                {profile?.displayName || user.displayName || 'InvestIQ Investor'}
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                <span>{lang === 'ar' ? 'حساب موثق' : 'Verified'}</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 truncate">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
          <MotionButton
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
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
            {lang === 'ar' ? 'تقييمات الملاءمة والتوصية' : 'Saved Zone Assessments'}
          </p>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">{assessments.length}</p>
          <p className="text-xs text-slate-600">
            {lang === 'ar' ? 'تقييمات مشروعات موثقة' : 'Project fit evaluations'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-slate-500">
            {lang === 'ar' ? 'المشاريع المالية المحفوظة' : 'Saved Financial Models'}
          </p>
          <p className="text-2xl font-bold text-[#0B192C] font-mono-num">{projects.length}</p>
          <p className="text-xs text-slate-600">
            {lang === 'ar' ? 'مرتبطة بحسابك الشخصي' : 'Persisted in your workspace'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-slate-500">
            {lang === 'ar' ? 'لقطات المقارنة المحفوظة' : 'Saved Comparisons'}
          </p>
          <p className="text-2xl font-bold text-emerald-700 font-mono-num">{comparisons.length}</p>
          <p className="text-xs text-slate-600">
            {lang === 'ar' ? 'محاور مقارنة SCZone × JAFZA' : 'Custom SCZone × JAFZA axes'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">
              {lang === 'ar' ? 'إجراء سريع' : 'Quick Action'}
            </p>
            <p className="text-sm font-bold text-[#0B192C] mt-1">
              {lang === 'ar' ? 'تقييم مشروع جديد الآن' : 'Evaluate a New Project'}
            </p>
          </div>
          <MotionButton
            type="button"
            onClick={() => onNavigate('advisor')}
            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B192C] hover:bg-[#13294B] text-white text-xs font-semibold cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t(UI_TEXT.nav.advisor, lang)}</span>
          </MotionButton>
        </StaggerCard>
      </StaggerSection>

      {/* Saved Project Fit Assessments Section */}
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
                  ? 'أعد فتح أي تقييم لاستعراض الحوافز المنطبقة وأسباب التوصية والمصادر.'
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
          <div className="py-8 text-center space-y-2">
            <p className="text-sm text-slate-600">
              {lang === 'ar'
                ? 'لا توجد تقييمات مشروعات محفوظة بعد. ابدأ بتقييم مشروعك في محلل الملاءمة.'
                : 'No saved project assessments yet. Run an evaluation in Project Fit Advisor.'}
            </p>
          </div>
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
                    CAPEX: ${asmt.capexUsd.toLocaleString('en-US')} · {asmt.expectedJobs}{' '}
                    {lang === 'ar' ? 'وظيفة' : 'jobs'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <MotionButton
                    type="button"
                    onClick={() => onLoadAssessment(asmt)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{lang === 'ar' ? 'فتح في المحلل' : 'Open in Advisor'}</span>
                  </MotionButton>
                  <button
                    type="button"
                    disabled={actionBusyId === asmt.id}
                    onClick={() => void handleDeleteAssessment(asmt.id)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Financial Projects Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-slate-100 text-[#0B192C]">
              <FolderKanban className="w-4 h-4" />
            </AnimatedIconBadge>
            <div>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'المشاريع الاستثمارية المحفوظة' : 'Saved Investment Projects'}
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
          <div className="py-10 text-center space-y-3">
            <FolderKanban className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-600">
              {lang === 'ar'
                ? 'لا توجد مشاريع محفوظة في حسابك حتى الآن.'
                : 'No saved projects in your account yet.'}
            </p>
            <MotionButton
              type="button"
              onClick={() => onNavigate('calculator')}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
            >
              <span>{lang === 'ar' ? 'انتقل إلى الحاسبة واحفظ أول مشروع' : 'Go to Calculator & Save First Model'}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </MotionButton>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {projects.map((proj) => (
              <motion.div
                key={proj.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 hover:border-slate-300 transition-colors"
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

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-2.5 border-y border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500">{lang === 'ar' ? 'رأس المال' : 'CAPEX'}</p>
                    <p className="font-bold text-[#0B192C] font-mono-num mt-0.5">
                      {proj.currency} {proj.initialInvestment.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">NPV</p>
                    <p
                      className={`font-bold font-mono-num mt-0.5 ${
                        proj.npv >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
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
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B192C] hover:bg-[#13294B] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{lang === 'ar' ? 'فتح في الحاسبة' : 'Load in Calculator'}</span>
                  </MotionButton>

                  <div className="flex items-center gap-1.5">
                    {proj.status === 'active' && (
                      <button
                        type="button"
                        disabled={actionBusyId === proj.id}
                        onClick={() => void handleArchiveProject(proj.id)}
                        className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs text-slate-600 cursor-pointer disabled:opacity-50"
                        title={lang === 'ar' ? 'أرشفة' : 'Archive'}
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
                      <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Comparisons Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700">
              <BookmarkCheck className="w-4 h-4" />
            </AnimatedIconBadge>
            <div>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'لقطات المقارنة المحفوظة' : 'Saved Comparison Snapshots'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'استرجع مجموعات محاور المقارنة وملاحظاتك الاستثمارية.'
                  : 'Restore saved comparison axes and evaluation notes.'}
              </p>
            </div>
          </div>

          <MotionButton
            type="button"
            onClick={() => onNavigate('compare')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5 text-emerald-700" />
            <span>{t(UI_TEXT.nav.compare, lang)}</span>
          </MotionButton>
        </div>

        {comparisons.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-sm text-slate-600">
              {lang === 'ar'
                ? 'لا توجد مقارنات محفوظة بعد. يمكنك حفظ أي مقارنة من صفحة المقارنة التفاعلية.'
                : 'No saved comparisons yet. Save any matrix from the Interactive Comparison page.'}
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {comparisons.map((cmp) => (
              <div
                key={cmp.id}
                className="border border-slate-200 rounded-xl p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-emerald-700">
                      {cmp.focusZone === 'sczone'
                        ? lang === 'ar'
                          ? 'تركيز SCZone'
                          : 'SCZone Focus'
                        : cmp.focusZone === 'jafza'
                          ? lang === 'ar'
                            ? 'تركيز JAFZA'
                            : 'JAFZA Focus'
                          : lang === 'ar'
                            ? 'مقارنة متوازنة'
                            : 'Balanced Benchmark'}
                    </span>
                    <span className="text-slate-500 font-mono-num">
                      {cmp.selectedDimensions.length} {lang === 'ar' ? 'محاور' : 'axes'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#0B192C]">{cmp.title}</h4>
                  {cmp.notes && (
                    <p className="text-xs text-slate-600 leading-relaxed">{cmp.notes}</p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <MotionButton
                    type="button"
                    onClick={() => onLoadComparison(cmp)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{lang === 'ar' ? 'فتح المقارنة' : 'Open Matrix'}</span>
                  </MotionButton>
                  <button
                    type="button"
                    disabled={actionBusyId === cmp.id}
                    onClick={() => void handleDeleteComparison(cmp.id)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
