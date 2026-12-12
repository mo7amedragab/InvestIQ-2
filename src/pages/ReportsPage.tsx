import React, { useMemo, useState } from 'react';
import {
  Archive,
  Eye,
  FileText,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { DecisionReportView } from '../components/DecisionReportView';
import { AnimatedIconBadge, MotionButton } from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { analyzeProjectFit } from '../engine/decisionEngine';
import {
  deleteUserReport,
  formatFirestoreUiError,
  type SavedReportRecord,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import { CalculatorSeedConfig, Language, PageId } from '../types';

interface ReportsPageProps {
  lang: Language;
  onNavigate: (page: PageId) => void;
  onOpenInCalculator: (seed: CalculatorSeedConfig) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  lang,
  onNavigate,
  onOpenInCalculator,
}) => {
  const { user, reports, refreshWorkspaceData } = useAuth();
  const { incentives, scoringConfig, sources } = useCatalog();
  const { investorTier, profile } = useInvestorProfile();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inspectingReport, setInspectingReport] = useState<SavedReportRecord | null>(null);

  const result = useMemo(
    () => analyzeProjectFit(profile, { incentives, scoringConfig, sources }),
    [profile, incentives, scoringConfig, sources]
  );

  const handleDeleteReport = async (reportId: string) => {
    if (!user) return;
    setErrorMsg(null);
    setBusyId(reportId);
    try {
      await deleteUserReport(user.uid, reportId);
      if (inspectingReport?.id === reportId) {
        setInspectingReport(null);
      }
      await refreshWorkspaceData();
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, lang));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs sm:text-sm text-red-900 no-print">
          {errorMsg}
        </div>
      )}

      {/* Active Decision Report (Small Retail or 11-Section Enterprise) */}
      <DecisionReportView
        lang={lang}
        input={profile}
        result={result}
        onNavigate={onNavigate}
        onOpenInCalculator={onOpenInCalculator}
      />

      {/* Saved Reports Archive */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <AnimatedIconBadge className="w-9 h-9 rounded-xl bg-[#0B192C] text-amber-300">
              <Archive className="w-4 h-4" />
            </AnimatedIconBadge>
            <div>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar'
                  ? 'أرشيف التقارير الاستثمارية المحفوظة'
                  : 'Saved Decision Reports Archive'}
              </h3>
              <p className="text-xs text-slate-500">
                {investorTier === 'micro_retail'
                  ? lang === 'ar'
                    ? 'يمكنك حفظ لقطة من تقرير المستثمر الصغير ومراجعتها أو طباعتها في أي وقت.'
                    : 'Archive snapshots of your Small Investor Decision Report for review or printing.'
                  : lang === 'ar'
                    ? 'يمكنك حفظ لقطة من التقرير أعلاه ومراجعتها أو طباعتها في أي وقت.'
                    : 'Save snapshots from the 11-section report above to review or print anytime.'}
              </p>
            </div>
          </div>

          {!user && (
            <MotionButton
              type="button"
              onClick={() => onNavigate('account')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-amber-300" />
              <span>{t(UI_TEXT.common.signIn, lang)}</span>
            </MotionButton>
          )}
        </div>

        {!user ? (
          <p className="text-xs sm:text-sm text-slate-600 py-4">
            {lang === 'ar'
              ? 'سجّل الدخول لحفظ نسخ تقاريرك الاستثمارية في حسابك واستعراض سجل قراراتك.'
              : 'Sign in to archive your investment decision reports in your account.'}
          </p>
        ) : reports.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-600 py-4">
            {lang === 'ar'
              ? 'لا توجد تقارير محفوظة في أرشيفك بعد. اضغط «حفظ التقرير في الحساب» في الأعلى لإضافة أول تقرير.'
              : 'No archived reports yet. Click "Save Report" above to archive your first decision report.'}
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      {rep.recommendedZone === 'sczone'
                        ? 'SCZone'
                        : rep.recommendedZone === 'jafza'
                          ? 'JAFZA'
                          : lang === 'ar'
                            ? 'توازن مزدوج'
                            : 'Dual Fit'}
                    </span>
                    <span className="font-mono-num text-slate-500">
                      {new Date(rep.createdAtMs).toLocaleDateString(
                        lang === 'ar' ? 'ar-EG' : 'en-US'
                      )}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#0B192C]">{rep.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-2">{rep.summaryHeadline}</p>
                  <p className="text-[11px] font-mono-num text-slate-500">
                    SCZone {rep.sczoneScore}/100 · JAFZA {rep.jafzaScore}/100
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                  <MotionButton
                    type="button"
                    onClick={() => setInspectingReport(rep)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t(UI_TEXT.common.viewDetails, lang)}</span>
                  </MotionButton>

                  <button
                    type="button"
                    disabled={busyId === rep.id}
                    onClick={() => void handleDeleteReport(rep.id)}
                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-50"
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

      {/* Saved Report Snapshot Modal */}
      {inspectingReport && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  {UI_TEXT.brand.name} · {lang === 'ar' ? 'نسخة تقرير محفوظة' : 'Archived Report Snapshot'}
                </p>
                <h3 className="text-lg font-bold text-[#0B192C] mt-0.5">{inspectingReport.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#0B192C] cursor-pointer"
                  aria-label="Print"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setInspectingReport(null)}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-[#0B192C] text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="text-slate-400">{lang === 'ar' ? 'الملخص التنفيذي' : 'Headline'}</p>
                <p className="font-bold text-sm text-white mt-0.5">{inspectingReport.summaryHeadline}</p>
              </div>
              <div className="font-mono-num text-amber-300 font-bold">
                SCZone {inspectingReport.sczoneScore} · JAFZA {inspectingReport.jafzaScore}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              {Object.entries(inspectingReport.reportData).map(([sectionKey, sectionVal]) => {
                if (typeof sectionVal === 'string' || typeof sectionVal === 'number') {
                  return null;
                }
                return (
                  <div key={sectionKey} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
                    <p className="font-bold text-[#0B192C] uppercase tracking-wide text-[11px]">
                      {sectionKey.replace(/_/g, ' ')}
                    </p>
                    <pre className="whitespace-pre-wrap break-words text-[11px] text-slate-700 font-sans leading-relaxed">
                      {JSON.stringify(sectionVal, null, 2)}
                    </pre>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
