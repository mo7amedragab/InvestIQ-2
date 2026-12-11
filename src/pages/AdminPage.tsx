import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  Database,
  Edit3,
  Globe,
  History,
  Lock,
  Plus,
  RefreshCw,
  XCircle,
  Save,
  ShieldAlert,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AnimatedIconBadge,
  MotionButton,
  SlidingTabPill,
} from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_SCORING_CONFIG, useCatalog } from '../context/CatalogContext';
import { MONITORED_SOURCES } from '../data/monitoredSources';
import { buildProposals, type ProposalRecord } from '../data/proposals';
import {
  EGYPT_JOINT_STOCK_REQUIREMENT,
  EGYPT_LLC_REQUIREMENT,
  JAFZA_REQUIREMENT,
  SCZONE_REQUIREMENT,
} from '../data/capitalRequirements';
import {
  fetchCatalogRequirements,
  fetchProposedChangesAdmin,
  resolveProposedChangeAdmin,
  saveCatalogRequirementAdmin,
  saveProposedChangeAdmin,
  type CatalogRequirementRecord,
  type ProposedChangeRecord,
} from '../firebase';
import { ELIGIBLE_ACTIVITIES_DATA } from '../data/researchData';
import {
  deleteCatalogIncentiveAdmin,
  deleteCatalogRegulationAdmin,
  deleteCatalogSourceAdmin,
  fetchUpdateHistoryAdmin,
  formatFirestoreUiError,
  listAllUsersAdmin,
  saveCatalogIncentiveAdmin,
  saveCatalogRegulationAdmin,
  saveCatalogSourceAdmin,
  saveCatalogZoneAdmin,
  saveScoringConfigAdmin,
  type InvestorProfileDoc,
} from '../firebase';
import { UI_TEXT, t } from '../i18n/translations';
import {
  ActivityId,
  IncentiveCategory,
  IncentiveStatus,
  Language,
  PageId,
  UpdateHistoryEntry,
  VerificationBadge,
  ZoneId,
} from '../types';

interface AdminPageProps {
  lang: Language;
  onNavigate: (page: PageId) => void;
}

type AdminTab =
  | 'zones'
  | 'incentives'
  | 'regulations'
  | 'changes'
  | 'scoring'
  | 'users'
  | 'history';

const BADGES: VerificationBadge[] = ['Verified', 'Needs Review', 'Demo Data', 'Unavailable'];
const STATUSES: IncentiveStatus[] = ['verified_active', 'needs_verification', 'historical', 'unknown'];
const CATEGORIES: IncentiveCategory[] = ['tax', 'customs', 'financial', 'legislative', 'administrative'];

export const AdminPage: React.FC<AdminPageProps> = ({ lang, onNavigate }) => {
  const { user, isAdmin } = useAuth();
  const {
    zones,
    incentives,
    sources,
    regulations,
    scoringConfig,
    customIncentiveIds,
    customSourceIds,
    reloadCatalog,
  } = useCatalog();

  const [tab, setTab] = useState<AdminTab>('zones');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  /* ---------- Proposed changes from published sources ---------- */
  const [proposals, setProposals] = useState<ProposedChangeRecord[]>([]);
  const [proposalsLoading, setProposalsLoading] = useState(false);
  const [checkingSources, setCheckingSources] = useState(false);
  const [checkNote, setCheckNote] = useState<string | null>(null);

  const requirementDefaults: Record<string, CatalogRequirementRecord> = {
    sczone_minimum: {
      id: 'sczone_minimum',
      statementAr: SCZONE_REQUIREMENT.statement.ar,
      statementEn: SCZONE_REQUIREMENT.statement.en,
      sourceUrl: SCZONE_REQUIREMENT.sourceUrl,
      sourceNameAr: SCZONE_REQUIREMENT.sourceName.ar,
      sourceNameEn: SCZONE_REQUIREMENT.sourceName.en,
      checkedOn: SCZONE_REQUIREMENT.checkedOn,
    },
    jafza_minimum: {
      id: 'jafza_minimum',
      statementAr: JAFZA_REQUIREMENT.statement.ar,
      statementEn: JAFZA_REQUIREMENT.statement.en,
      sourceUrl: JAFZA_REQUIREMENT.sourceUrl,
      sourceNameAr: JAFZA_REQUIREMENT.sourceName.ar,
      sourceNameEn: JAFZA_REQUIREMENT.sourceName.en,
      checkedOn: JAFZA_REQUIREMENT.checkedOn,
    },
    egypt_joint_stock_minimum: {
      id: 'egypt_joint_stock_minimum',
      statementAr: EGYPT_JOINT_STOCK_REQUIREMENT.statement.ar,
      statementEn: EGYPT_JOINT_STOCK_REQUIREMENT.statement.en,
      amountLocal: EGYPT_JOINT_STOCK_REQUIREMENT.amountLocal,
      sourceUrl: EGYPT_JOINT_STOCK_REQUIREMENT.sourceUrl,
      sourceNameAr: EGYPT_JOINT_STOCK_REQUIREMENT.sourceName.ar,
      sourceNameEn: EGYPT_JOINT_STOCK_REQUIREMENT.sourceName.en,
      checkedOn: EGYPT_JOINT_STOCK_REQUIREMENT.checkedOn,
    },
    egypt_llc_minimum: {
      id: 'egypt_llc_minimum',
      statementAr: EGYPT_LLC_REQUIREMENT.statement.ar,
      statementEn: EGYPT_LLC_REQUIREMENT.statement.en,
      sourceUrl: EGYPT_LLC_REQUIREMENT.sourceUrl,
      sourceNameAr: EGYPT_LLC_REQUIREMENT.sourceName.ar,
      sourceNameEn: EGYPT_LLC_REQUIREMENT.sourceName.en,
      checkedOn: EGYPT_LLC_REQUIREMENT.checkedOn,
    },
  };

  useEffect(() => {
    if (tab !== 'changes') return;
    let cancelled = false;
    setProposalsLoading(true);
    void fetchProposedChangesAdmin().then((list) => {
      if (!cancelled) {
        setProposals(list);
        setProposalsLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const currentValueForSource = (
    sourceId: string,
    overrides: CatalogRequirementRecord[]
  ): string => {
    const source = MONITORED_SOURCES.find((item) => item.id === sourceId);
    if (!source) return '';
    const base =
      overrides.find((record) => record.id === source.targetId) ??
      requirementDefaults[source.targetId];
    if (!base) return '';
    if (source.field === 'amountLocal') {
      return typeof base.amountLocal === 'number' ? String(base.amountLocal) : '';
    }
    return source.field === 'statementAr' ? base.statementAr : base.statementEn;
  };

  const handleCheckSources = async () => {
    setCheckingSources(true);
    setCheckNote(null);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/catalog/check-sources', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sources: MONITORED_SOURCES.map((source) => ({
            id: source.id,
            url: source.sourceUrl,
            question: source.question,
          })),
        }),
      });
      const payload = (await response.json()) as {
        checkedAt?: string;
        results?: { id: string; quote: string | null; error?: string }[];
        message?: string;
      };
      if (!response.ok || !Array.isArray(payload.results)) {
        throw new Error(payload.message ?? 'SOURCE_CHECK_FAILED');
      }

      const overrides = await fetchCatalogRequirements();
      const currentValues: Record<string, string> = {};
      for (const source of MONITORED_SOURCES) {
        currentValues[source.id] = currentValueForSource(source.id, overrides);
      }
      const existing = await fetchProposedChangesAdmin();
      const existingHashes = new Set(existing.map((item) => item.quoteHash));
      const fresh = buildProposals(
        payload.results,
        MONITORED_SOURCES,
        currentValues,
        payload.checkedAt ?? new Date().toISOString(),
        existingHashes
      );
      for (const proposal of fresh) {
        await saveProposedChangeAdmin(proposal as ProposedChangeRecord);
      }
      setProposals(await fetchProposedChangesAdmin());
      setCheckNote(
        fresh.length === 0
          ? lang === 'ar'
            ? 'تم فحص المصادر: مفيش أي تغيير جديد. القيم الحالية مطابقة للمنشور.'
            : 'Sources checked: no new changes. Stored values match the published text.'
          : lang === 'ar'
            ? `تم الفحص: ${fresh.length} تغيير مقترح محتاج اعتمادك. مفيش أي حاجة اتغيرت لوحدها.`
            : `Checked: ${fresh.length} proposed change(s) waiting for your approval. Nothing changed automatically.`
      );
    } catch (error) {
      setErrorMsg(
        lang === 'ar'
          ? `تعذّر إتمام الفحص: ${error instanceof Error ? error.message : String(error)}`
          : `Source check failed: ${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
      setCheckingSources(false);
    }
  };

  const handleApproveProposal = async (proposal: ProposedChangeRecord) => {
    if (!proposal.proposedValue) {
      setErrorMsg(
        lang === 'ar'
          ? 'مفيش قيمة موثوقة في الاقتراح ده، فمينفعش يتعتمد. تقدر ترفضه أو تفتح المصدر وتتأكد بنفسك.'
          : 'This proposal has no verified value, so it cannot be approved. Reject it or open the source yourself.'
      );
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const overrides = await fetchCatalogRequirements();
      const base =
        overrides.find((record) => record.id === proposal.targetId) ??
        requirementDefaults[proposal.targetId];
      if (!base) throw new Error('REQUIREMENT_NOT_FOUND');
      const next: CatalogRequirementRecord = {
        ...base,
        checkedOn: proposal.checkedAt.slice(0, 10),
        sourceUrl: proposal.sourceUrl,
      };
      if (proposal.field === 'amountLocal') {
        next.amountLocal = Number(proposal.proposedValue);
      } else if (proposal.field === 'statementAr') {
        next.statementAr = proposal.proposedValue;
      } else {
        next.statementEn = proposal.proposedValue;
      }
      await saveCatalogRequirementAdmin(
        next,
        user?.email ?? 'unknown',
        `Approved change from ${proposal.sourceUrl} (checked ${proposal.checkedAt})`
      );
      await resolveProposedChangeAdmin(proposal.id, 'approved', user?.email ?? 'unknown');
      await reloadCatalog();
      setProposals(await fetchProposedChangesAdmin());
      setNotice(lang === 'ar' ? 'تم اعتماد التغيير وكتابته في البيانات.' : 'Change approved and written.');
    } catch (error) {
      setErrorMsg(formatFirestoreUiError(error, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleRejectProposal = async (proposal: ProposedChangeRecord) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await resolveProposedChangeAdmin(proposal.id, 'rejected', user?.email ?? 'unknown');
      setProposals(await fetchProposedChangesAdmin());
      setNotice(
        lang === 'ar'
          ? 'تم رفض الاقتراح. هيفضل مسجل، ومش هيتقترح تاني بنفس النص.'
          : 'Proposal rejected. It stays on record and will not be proposed again unchanged.'
      );
    } catch (error) {
      setErrorMsg(formatFirestoreUiError(error, lang));
    } finally {
      setBusy(false);
    }
  };


  // Zones state
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>('sczone');
  const [zoneForm, setZoneForm] = useState({
    nameAr: zones.sczone.name.ar,
    nameEn: zones.sczone.name.en,
    authorityAr: zones.sczone.governingAuthority.ar,
    authorityEn: zones.sczone.governingAuthority.en,
    summaryAr: zones.sczone.summary.ar,
    summaryEn: zones.sczone.summary.en,
    areaNoteAr: zones.sczone.dataAvailabilityNote.ar,
    areaNoteEn: zones.sczone.dataAvailabilityNote.en,
    verificationStatus: (zones.sczone.verificationStatus ?? 'Verified') as VerificationBadge,
  });

  useEffect(() => {
    const z = zones[selectedZoneId];
    setZoneForm({
      nameAr: z.name.ar,
      nameEn: z.name.en,
      authorityAr: z.governingAuthority.ar,
      authorityEn: z.governingAuthority.en,
      summaryAr: z.summary.ar,
      summaryEn: z.summary.en,
      areaNoteAr: z.dataAvailabilityNote.ar,
      areaNoteEn: z.dataAvailabilityNote.en,
      verificationStatus: (z.verificationStatus ?? 'Verified') as VerificationBadge,
    });
  }, [selectedZoneId, zones]);

  // Incentives form state
  const emptyIncentiveForm = {
    id: `inc_${Date.now()}`,
    isNew: true,
    zoneId: 'sczone' as ZoneId,
    category: 'tax' as IncentiveCategory,
    titleAr: '',
    titleEn: '',
    summaryAr: '',
    summaryEn: '',
    eligibilityAr: '',
    eligibilityEn: '',
    legalBasisAr: '',
    legalBasisEn: '',
    statutoryStatus: 'verified_active' as IncentiveStatus,
    verificationBadge: 'Verified' as VerificationBadge,
    applicableActivities: ['green_energy', 'heavy_manufacturing'] as ActivityId[],
    effectiveStart: '2025-01-01',
    effectiveEnd: 'Ongoing',
    restrictionsAr: '',
    restrictionsEn: '',
    sourceId: 'thesis_primary',
    lastVerified: new Date().toISOString().slice(0, 10),
  };
  const [incForm, setIncForm] = useState(emptyIncentiveForm);

  // Regulation form state
  const emptyRegForm = {
    id: `reg_${Date.now()}`,
    isNew: true,
    zoneId: 'sczone' as ZoneId | 'both',
    titleAr: '',
    titleEn: '',
    lawReference: '',
    summaryAr: '',
    summaryEn: '',
    status: 'verified_active' as IncentiveStatus,
    verificationBadge: 'Verified' as VerificationBadge,
    sourceId: 'thesis_primary',
  };
  const [regForm, setRegForm] = useState(emptyRegForm);

  // Source form state
  const emptySrcForm = {
    id: `src_${Date.now()}`,
    isNew: true,
    zoneId: 'both' as ZoneId | 'both',
    titleAr: '',
    titleEn: '',
    authorityAr: '',
    authorityEn: '',
    url: '',
    publishedDate: new Date().toISOString().slice(0, 10),
    verificationBadge: 'Verified' as VerificationBadge,
  };
  const [srcForm, setSrcForm] = useState(emptySrcForm);

  // Scoring state
  const [scoringForm, setScoringForm] = useState(scoringConfig);
  useEffect(() => {
    setScoringForm(scoringConfig);
  }, [scoringConfig]);

  // Users & audit log
  const [usersList, setUsersList] = useState<InvestorProfileDoc[]>([]);
  const [historyList, setHistoryList] = useState<UpdateHistoryEntry[]>([]);

  useEffect(() => {
    if (!isAdmin) return;
    if (tab === 'users') {
      void listAllUsersAdmin().then(setUsersList).catch((e) => setErrorMsg(formatFirestoreUiError(e, lang)));
    }
    if (tab === 'history') {
      void fetchUpdateHistoryAdmin().then(setHistoryList).catch((e) => setErrorMsg(formatFirestoreUiError(e, lang)));
    }
  }, [tab, isAdmin, lang]);

  if (!user || !isAdmin) {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-700 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#0B192C]">
          {lang === 'ar' ? 'منطقة مخصصة لإدارة المنصة فقط' : 'Restricted Admin Governance Console'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
          {lang === 'ar'
            ? 'لا تملك جلستك الحالية صلاحية الوصول إلى لوحة التحكم الإدارية. سجّل الدخول بحساب مدير النظام الموثق.'
            : 'Your active session does not hold administrator privileges. Sign in with an authorized verified admin account.'}
        </p>
        <div className="flex items-center justify-center gap-2.5">
          <MotionButton
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
          >
            {t(UI_TEXT.common.openDashboard, lang)}
          </MotionButton>
          <MotionButton
            type="button"
            onClick={() => onNavigate('account')}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-[#0B192C] text-xs font-semibold cursor-pointer"
          >
            {t(UI_TEXT.nav.account, lang)}
          </MotionButton>
        </div>
      </section>
    );
  }

  const adminEmail = user.email || 'admin@zerronm.invest';

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      await saveCatalogZoneAdmin({
        id: selectedZoneId,
        ...zoneForm,
        updatedBy: adminEmail,
      });
      await reloadCatalog();
      setNotice(
        lang === 'ar'
          ? `تم تحديث بيانات منطقة ${selectedZoneId.toUpperCase()} ومستوى التوثيق بنجاح.`
          : `Updated ${selectedZoneId.toUpperCase()} metadata and verification status.`
      );
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveIncentive = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      await saveCatalogIncentiveAdmin(
        {
          id: incForm.id,
          zoneId: incForm.zoneId,
          category: incForm.category,
          titleAr: incForm.titleAr.trim() || incForm.titleEn.trim(),
          titleEn: incForm.titleEn.trim() || incForm.titleAr.trim(),
          summaryAr: incForm.summaryAr.trim(),
          summaryEn: incForm.summaryEn.trim(),
          eligibilityAr: incForm.eligibilityAr.trim(),
          eligibilityEn: incForm.eligibilityEn.trim(),
          legalBasisAr: incForm.legalBasisAr.trim(),
          legalBasisEn: incForm.legalBasisEn.trim(),
          statutoryStatus: incForm.statutoryStatus,
          verificationBadge: incForm.verificationBadge,
          applicableActivities: incForm.applicableActivities,
          effectiveStart: incForm.effectiveStart,
          effectiveEnd: incForm.effectiveEnd,
          restrictionsAr: incForm.restrictionsAr.trim(),
          restrictionsEn: incForm.restrictionsEn.trim(),
          sourceId: incForm.sourceId,
          lastVerified: incForm.lastVerified,
          updatedBy: adminEmail,
        },
        incForm.isNew
      );
      await reloadCatalog();
      setIncForm({ ...emptyIncentiveForm, id: `inc_${Date.now()}` });
      setNotice(lang === 'ar' ? 'تم حفظ الحافز في سجل المنصة الحي.' : 'Incentive saved to live catalog.');
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteIncentive = async (id: string) => {
    setNotice(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      await deleteCatalogIncentiveAdmin(id, adminEmail);
      await reloadCatalog();
      setNotice(lang === 'ar' ? 'تم حذف السجل المخصص للحافز.' : 'Custom incentive entry removed.');
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRegulation = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      await saveCatalogRegulationAdmin(
        {
          id: regForm.id,
          zoneId: regForm.zoneId,
          titleAr: regForm.titleAr.trim() || regForm.titleEn.trim(),
          titleEn: regForm.titleEn.trim() || regForm.titleAr.trim(),
          lawReference: regForm.lawReference.trim(),
          summaryAr: regForm.summaryAr.trim(),
          summaryEn: regForm.summaryEn.trim(),
          status: regForm.status,
          verificationBadge: regForm.verificationBadge,
          sourceId: regForm.sourceId,
          updatedBy: adminEmail,
        },
        regForm.isNew
      );
      await reloadCatalog();
      setRegForm({ ...emptyRegForm, id: `reg_${Date.now()}` });
      setNotice(lang === 'ar' ? 'تم حفظ التشريع بنجاح.' : 'Regulation record saved.');
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      await saveCatalogSourceAdmin(
        {
          id: srcForm.id,
          zoneId: srcForm.zoneId,
          titleAr: srcForm.titleAr.trim() || srcForm.titleEn.trim(),
          titleEn: srcForm.titleEn.trim() || srcForm.titleAr.trim(),
          authorityAr: srcForm.authorityAr.trim(),
          authorityEn: srcForm.authorityEn.trim(),
          url: srcForm.url.trim(),
          publishedDate: srcForm.publishedDate.trim(),
          verificationBadge: srcForm.verificationBadge,
          updatedBy: adminEmail,
        },
        srcForm.isNew
      );
      await reloadCatalog();
      setSrcForm({ ...emptySrcForm, id: `src_${Date.now()}` });
      setNotice(lang === 'ar' ? 'تم حفظ المصدر الرسمي بنجاح.' : 'Official source saved.');
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveScoring = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      await saveScoringConfigAdmin({
        id: 'default',
        sczoneCalibration: Number(scoringForm.sczoneCalibration),
        jafzaCalibration: Number(scoringForm.jafzaCalibration),
        incentiveWeightMultiplier: Number(scoringForm.incentiveWeightMultiplier),
        logisticsWeightMultiplier: Number(scoringForm.logisticsWeightMultiplier),
        infrastructureWeightMultiplier: Number(scoringForm.infrastructureWeightMultiplier),
        notes: scoringForm.notes.trim(),
        updatedBy: adminEmail,
      });
      await reloadCatalog();
      setNotice(
        lang === 'ar'
          ? 'تم تحديث معايرة أوزان محرك القرار فورًا.'
          : 'Decision engine calibration weights updated live.'
      );
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <section className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-7 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AnimatedIconBadge className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300">
              <Database className="w-5 h-5" />
            </AnimatedIconBadge>
            <div>
              <p className="text-xs font-semibold text-amber-300">
                {lang === 'ar' ? 'بوابة الحوكمة والإدارة — ZERRONM Invest' : 'Admin Governance Console — ZERRONM Invest'}
              </p>
              <h2 className="text-xl font-bold text-white">{t(UI_TEXT.navFull.admin, lang)}</h2>
            </div>
          </div>

          <MotionButton
            type="button"
            onClick={() => void reloadCatalog()}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
            <span>{lang === 'ar' ? 'تحديث القاعدة الحية' : 'Reload Live Catalog'}</span>
          </MotionButton>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#11233D] rounded-xl overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'zones', icon: Globe, ar: 'المناطق', en: 'Zones' },
              { id: 'incentives', icon: Award, ar: 'الحوافز', en: 'Incentives' },
              { id: 'regulations', icon: BookOpen, ar: 'التشريعات والمصادر', en: 'Laws & Sources' },
              { id: 'scoring', icon: Sliders, ar: 'أوزان التقييم', en: 'Scoring Weights' },
              { id: 'users', icon: Users, ar: 'الحسابات', en: 'Users' },
              { id: 'changes', icon: RefreshCw, ar: 'تغييرات مقترحة', en: 'Proposed Changes' },
              { id: 'history', icon: History, ar: 'سجل التعديلات', en: 'Audit Log' },
            ] as const
          ).map((tItem) => {
            const Icon = tItem.icon;
            const active = tab === tItem.id;
            return (
              <button
                key={tItem.id}
                type="button"
                onClick={() => setTab(tItem.id)}
                className={`relative min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  active ? 'text-[#0B192C]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {active && <SlidingTabPill layoutId="adminTabPill" />}
                <Icon className={`w-3.5 h-3.5 relative z-10 ${active ? 'text-[#0B192C]' : 'text-amber-300'}`} />
                <span className="relative z-10">{tItem[lang]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2 text-xs sm:text-sm text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-2 text-xs sm:text-sm text-red-900">
          <ShieldAlert className="w-4 h-4 text-red-700 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB 1: ZONES MANAGEMENT */}
      {tab === 'zones' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'تحديث بيانات المناطق الاستثمارية وشارات التوثيق' : 'Update Zone Metadata & Verification Status'}
            </h3>
            <div className="flex items-center gap-2">
              {(['sczone', 'jafza'] as const).map((zid) => (
                <button
                  key={zid}
                  type="button"
                  onClick={() => setSelectedZoneId(zid)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    selectedZoneId === zid
                      ? 'bg-[#0B192C] text-amber-300'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {zid.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={(e) => void handleSaveZone(e)} className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Arabic Name</label>
                <input
                  type="text"
                  required
                  value={zoneForm.nameAr}
                  onChange={(e) => setZoneForm((p) => ({ ...p, nameAr: e.target.value }))}
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">English Name</label>
                <input
                  type="text"
                  required
                  value={zoneForm.nameEn}
                  onChange={(e) => setZoneForm((p) => ({ ...p, nameEn: e.target.value }))}
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Governing Authority (AR)</label>
                <input
                  type="text"
                  value={zoneForm.authorityAr}
                  onChange={(e) => setZoneForm((p) => ({ ...p, authorityAr: e.target.value }))}
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Governing Authority (EN)</label>
                <input
                  type="text"
                  value={zoneForm.authorityEn}
                  onChange={(e) => setZoneForm((p) => ({ ...p, authorityEn: e.target.value }))}
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Summary (AR)</label>
                <textarea
                  rows={3}
                  value={zoneForm.summaryAr}
                  onChange={(e) => setZoneForm((p) => ({ ...p, summaryAr: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Summary (EN)</label>
                <textarea
                  rows={3}
                  value={zoneForm.summaryEn}
                  onChange={(e) => setZoneForm((p) => ({ ...p, summaryEn: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Availability Note (AR)</label>
                <input
                  type="text"
                  maxLength={300}
                  value={zoneForm.areaNoteAr}
                  onChange={(e) => setZoneForm((p) => ({ ...p, areaNoteAr: e.target.value }))}
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Availability Note (EN)</label>
                <input
                  type="text"
                  maxLength={300}
                  value={zoneForm.areaNoteEn}
                  onChange={(e) => setZoneForm((p) => ({ ...p, areaNoteEn: e.target.value }))}
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Verification Badge</label>
                <select
                  value={zoneForm.verificationStatus}
                  onChange={(e) =>
                    setZoneForm((p) => ({ ...p, verificationStatus: e.target.value as VerificationBadge }))
                  }
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                >
                  {BADGES.map((b) => (
                    <option key={b} value={b}>
                      {t(UI_TEXT.verificationBadges[b], lang)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <MotionButton
              type="submit"
              disabled={busy}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{t(UI_TEXT.common.saveChanges, lang)}</span>
            </MotionButton>
          </form>
        </section>
      )}

      {/* TAB 2: INCENTIVES MANAGEMENT */}
      {tab === 'incentives' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#0B192C]">
                {incForm.isNew
                  ? lang === 'ar'
                    ? 'إضافة حافز استثماري جديد'
                    : 'Add New Incentive'
                  : lang === 'ar'
                    ? 'تعديل بيانات الحافز'
                    : 'Edit Incentive'}
              </h3>
              <button
                type="button"
                onClick={() => setIncForm({ ...emptyIncentiveForm, id: `inc_${Date.now()}` })}
                className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'جديد' : 'Reset'}</span>
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveIncentive(e)} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={incForm.zoneId}
                  onChange={(e) => setIncForm((p) => ({ ...p, zoneId: e.target.value as ZoneId }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                >
                  <option value="sczone">SCZone</option>
                  <option value="jafza">JAFZA</option>
                </select>
                <select
                  value={incForm.category}
                  onChange={(e) =>
                    setIncForm((p) => ({ ...p, category: e.target.value as IncentiveCategory }))
                  }
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {t(UI_TEXT.categories[c], lang)}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                required
                placeholder="Title (Arabic)"
                value={incForm.titleAr}
                onChange={(e) => setIncForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full min-h-[38px] px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
              <input
                type="text"
                required
                placeholder="Title (English)"
                value={incForm.titleEn}
                onChange={(e) => setIncForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full min-h-[38px] px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
              <textarea
                rows={2}
                placeholder="Summary / Details (Arabic)"
                value={incForm.summaryAr}
                onChange={(e) => setIncForm((p) => ({ ...p, summaryAr: e.target.value }))}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
              <textarea
                rows={2}
                placeholder="Summary / Details (English)"
                value={incForm.summaryEn}
                onChange={(e) => setIncForm((p) => ({ ...p, summaryEn: e.target.value }))}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Legal Basis (AR)"
                  value={incForm.legalBasisAr}
                  onChange={(e) => setIncForm((p) => ({ ...p, legalBasisAr: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                />
                <input
                  type="text"
                  placeholder="Legal Basis (EN)"
                  value={incForm.legalBasisEn}
                  onChange={(e) => setIncForm((p) => ({ ...p, legalBasisEn: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={incForm.statutoryStatus}
                  onChange={(e) =>
                    setIncForm((p) => ({ ...p, statutoryStatus: e.target.value as IncentiveStatus }))
                  }
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {t(UI_TEXT.statuses[st], lang)}
                    </option>
                  ))}
                </select>
                <select
                  value={incForm.verificationBadge}
                  onChange={(e) =>
                    setIncForm((p) => ({
                      ...p,
                      verificationBadge: e.target.value as VerificationBadge,
                    }))
                  }
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                >
                  {BADGES.map((b) => (
                    <option key={b} value={b}>
                      {t(UI_TEXT.verificationBadges[b], lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Start Date (2025-01-01)"
                  value={incForm.effectiveStart}
                  onChange={(e) => setIncForm((p) => ({ ...p, effectiveStart: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 font-mono-num"
                />
                <input
                  type="text"
                  placeholder="End / Ongoing"
                  value={incForm.effectiveEnd}
                  onChange={(e) => setIncForm((p) => ({ ...p, effectiveEnd: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 font-mono-num"
                />
              </div>

              <div>
                <p className="font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'القطاعات المشمولة:' : 'Applicable Sectors:'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ELIGIBLE_ACTIVITIES_DATA.map((act) => {
                    const checked = incForm.applicableActivities.includes(act.id);
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() =>
                          setIncForm((p) => {
                            const has = p.applicableActivities.includes(act.id);
                            if (has && p.applicableActivities.length <= 1) return p;
                            return {
                              ...p,
                              applicableActivities: has
                                ? p.applicableActivities.filter((a) => a !== act.id)
                                : [...p.applicableActivities, act.id],
                            };
                          })
                        }
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer border ${
                          checked
                            ? 'bg-[#0B192C] text-amber-300 border-[#0B192C]'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {t(act.label, lang)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <MotionButton
                type="submit"
                disabled={busy}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{lang === 'ar' ? 'حفظ في قاعدة البيانات' : 'Save to Catalog'}</span>
              </MotionButton>
            </form>
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0B192C] border-b border-slate-100 pb-2.5">
              {lang === 'ar'
                ? `سجل الحوافز الحي (${incentives.length})`
                : `Live Incentives Registry (${incentives.length})`}
            </h3>
            <div className="space-y-2.5 max-h-[650px] overflow-y-auto pe-1">
              {incentives.map((item) => {
                const isCustom = customIncentiveIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-xl p-3.5 flex items-start justify-between gap-3 text-xs bg-slate-50/50"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#0B192C]">{item.zoneId.toUpperCase()}</span>
                        <span>·</span>
                        <span className="text-slate-600">{t(UI_TEXT.categories[item.category], lang)}</span>
                        {isCustom && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                            Cloud Override
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-[#0B192C]">{t(item.name, lang)}</p>
                      <p className="text-slate-600 line-clamp-2">{t(item.description, lang)}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setIncForm({
                            id: item.id,
                            isNew: !isCustom,
                            zoneId: item.zoneId,
                            category: item.category,
                            titleAr: item.name.ar,
                            titleEn: item.name.en,
                            summaryAr: item.description.ar,
                            summaryEn: item.description.en,
                            eligibilityAr: item.eligibility.ar,
                            eligibilityEn: item.eligibility.en,
                            legalBasisAr: item.legalBasis.ar,
                            legalBasisEn: item.legalBasis.en,
                            statutoryStatus: item.status,
                            verificationBadge: item.verificationBadge ?? 'Verified',
                            applicableActivities: item.applicableActivities ?? ['green_energy'],
                            effectiveStart: item.effectiveStart ?? '',
                            effectiveEnd: item.effectiveEnd ?? 'Ongoing',
                            restrictionsAr: item.restrictions.ar,
                            restrictionsEn: item.restrictions.en,
                            sourceId: item.sourceId,
                            lastVerified: item.lastVerified,
                          })
                        }
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-[#0B192C] cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteIncentive(item.id)}
                          className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-700 cursor-pointer"
                          title="Delete custom override"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: REGULATIONS & SOURCES */}
      {tab === 'regulations' && (
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {/* Regulations CRUD */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-[#0B192C] border-b border-slate-100 pb-2">
              {lang === 'ar' ? 'إدارة التشريعات والقوانين الحاكمة' : 'Governing Regulations CRUD'}
            </h3>
            <form onSubmit={(e) => void handleSaveRegulation(e)} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={regForm.zoneId}
                  onChange={(e) => setRegForm((p) => ({ ...p, zoneId: e.target.value as ZoneId | 'both' }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                >
                  <option value="sczone">SCZone</option>
                  <option value="jafza">JAFZA</option>
                  <option value="both">Both</option>
                </select>
                <input
                  type="text"
                  placeholder="Law Ref (e.g. Law 72/2017)"
                  value={regForm.lawReference}
                  onChange={(e) => setRegForm((p) => ({ ...p, lawReference: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Regulation Title (AR)"
                value={regForm.titleAr}
                onChange={(e) => setRegForm((p) => ({ ...p, titleAr: e.target.value }))}
                className="w-full min-h-[38px] px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
              <input
                type="text"
                required
                placeholder="Regulation Title (EN)"
                value={regForm.titleEn}
                onChange={(e) => setRegForm((p) => ({ ...p, titleEn: e.target.value }))}
                className="w-full min-h-[38px] px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
              <textarea
                rows={2}
                placeholder="Summary (AR)"
                value={regForm.summaryAr}
                onChange={(e) => setRegForm((p) => ({ ...p, summaryAr: e.target.value }))}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
              <textarea
                rows={2}
                placeholder="Summary (EN)"
                value={regForm.summaryEn}
                onChange={(e) => setRegForm((p) => ({ ...p, summaryEn: e.target.value }))}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
              <MotionButton
                type="submit"
                disabled={busy}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-700 text-white font-semibold cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ التشريع' : 'Save Regulation'}
              </MotionButton>
            </form>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              {regulations.map((reg) => (
                <div key={reg.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#0B192C]">
                      {reg.zoneId.toUpperCase()} · {lang === 'ar' ? reg.titleAr : reg.titleEn}
                    </p>
                    <p className="text-slate-500">{reg.lawReference}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void deleteCatalogRegulationAdmin(reg.id, adminEmail).then(() => reloadCatalog())
                    }
                    className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Official Sources CRUD */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-[#0B192C] border-b border-slate-100 pb-2">
              {lang === 'ar' ? 'إدارة المصادر الرسمية وتواريخها' : 'Official Sources Registry'}
            </h3>
            <form onSubmit={(e) => void handleSaveSource(e)} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Source Title (AR)"
                  value={srcForm.titleAr}
                  onChange={(e) => setSrcForm((p) => ({ ...p, titleAr: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                />
                <input
                  type="text"
                  required
                  placeholder="Source Title (EN)"
                  value={srcForm.titleEn}
                  onChange={(e) => setSrcForm((p) => ({ ...p, titleEn: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Authority Scope (AR)"
                  value={srcForm.authorityAr}
                  onChange={(e) => setSrcForm((p) => ({ ...p, authorityAr: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                />
                <input
                  type="text"
                  placeholder="Authority Scope (EN)"
                  value={srcForm.authorityEn}
                  onChange={(e) => setSrcForm((p) => ({ ...p, authorityEn: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="url"
                  placeholder="https://..."
                  value={srcForm.url}
                  onChange={(e) => setSrcForm((p) => ({ ...p, url: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
                />
                <input
                  type="text"
                  placeholder="Date (2026-04-01)"
                  value={srcForm.publishedDate}
                  onChange={(e) => setSrcForm((p) => ({ ...p, publishedDate: e.target.value }))}
                  className="min-h-[38px] px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 font-mono-num"
                />
              </div>
              <MotionButton
                type="submit"
                disabled={busy}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-[#0B192C] text-white font-semibold cursor-pointer"
              >
                {lang === 'ar' ? 'إضافة / تحديث المصدر' : 'Save Official Source'}
              </MotionButton>
            </form>

            <div className="space-y-2 pt-2 border-t border-slate-100 max-h-[380px] overflow-y-auto">
              {Object.values(sources).map((src) => {
                const isCustom = customSourceIds.has(src.id);
                return (
                  <div key={src.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#0B192C]">{t(src.name, lang)}</p>
                      <p className="text-slate-500 font-mono-num">{src.lastVerified}</p>
                    </div>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() =>
                          void deleteCatalogSourceAdmin(src.id, adminEmail).then(() => reloadCatalog())
                        }
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: SCORING CALIBRATION */}
      {tab === 'changes' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'تغييرات مقترحة من المصادر المنشورة' : 'Proposed changes from published sources'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {lang === 'ar'
                ? 'الفحص بيقرأ صفحات المصادر الرسمية ويقارنها بالقيم المحفوظة. مفيش أي قيمة بتتغير لوحدها: كل تغيير بيظهر هنا كنص مقتبس من المصدر، وتقدر تفتح المصدر بنفسك، وبعدين تعتمد أو ترفض. الرفض بيتسجل عشان ميتقترحش تاني بنفس النص.'
                : 'The check re-reads the official source pages and compares them with the stored values. Nothing changes on its own: every change appears here with the quoted source text, you can open the source yourself, then approve or reject. A rejection is recorded so the same text is not proposed again.'}
            </p>
            <p className="text-[11px] text-slate-500">
              {lang === 'ar'
                ? `المصادر المراقبة حالياً: ${MONITORED_SOURCES.length} مصادر (الحد الأدنى لرأس المال: SCZone، جافزا، دليل هيئة الاستثمار، قانون 159/1981).`
                : `Currently monitored: ${MONITORED_SOURCES.length} sources (capital requirements: SCZone, JAFZA, GAFI guide, Law 159/1981).`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <MotionButton
              type="button"
              disabled={checkingSources || busy}
              onClick={() => void handleCheckSources()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-[#16294a] text-xs font-bold text-amber-300 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingSources ? 'animate-spin' : ''}`} />
              <span>
                {checkingSources
                  ? lang === 'ar'
                    ? 'جاري فحص المصادر...'
                    : 'Checking sources...'
                  : lang === 'ar'
                    ? 'افحص التحديثات'
                    : 'Check for updates'}
              </span>
            </MotionButton>
            {checkNote && <span className="text-xs text-emerald-800">{checkNote}</span>}
          </div>

          {proposalsLoading ? (
            <p className="text-xs text-slate-500">
              {lang === 'ar' ? 'جاري تحميل الاقتراحات...' : 'Loading proposals...'}
            </p>
          ) : proposals.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
              {lang === 'ar'
                ? 'مفيش اقتراحات. اضغط «افحص التحديثات» عشان تقارن المصادر بالقيم الحالية.'
                : 'No proposals yet. Press "Check for updates" to compare the sources with the stored values.'}
            </p>
          ) : (
            <div className="space-y-3">
              {proposals.map((proposal) => (
                <article
                  key={proposal.id}
                  className={`border rounded-xl p-4 space-y-2.5 ${
                    proposal.status === 'pending'
                      ? 'border-amber-300 bg-amber-50/40'
                      : proposal.status === 'approved'
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#0B192C]">
                        {proposal.fieldLabel[lang] || proposal.targetId}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {proposal.sourceName[lang] || proposal.sourceUrl}
                        {' · '}
                        {lang === 'ar' ? 'تاريخ الفحص: ' : 'checked '}
                        {proposal.checkedAt.slice(0, 10)}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-1 rounded-lg ${
                        proposal.status === 'pending'
                          ? 'bg-amber-100 text-amber-900'
                          : proposal.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {proposal.status === 'pending'
                        ? lang === 'ar'
                          ? 'بانتظار قرارك'
                          : 'Awaiting your decision'
                        : proposal.status === 'approved'
                          ? lang === 'ar'
                            ? 'معتمد'
                            : 'Approved'
                          : lang === 'ar'
                            ? 'مرفوض'
                            : 'Rejected'}
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                      <p className="text-[11px] text-slate-500">
                        {lang === 'ar' ? 'القيمة الحالية' : 'Current value'}
                      </p>
                      <p className="text-slate-800 leading-relaxed break-words">
                        {proposal.currentValue || '—'}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                      <p className="text-[11px] text-slate-500">
                        {lang === 'ar' ? 'القيمة المقترحة' : 'Proposed value'}
                      </p>
                      <p className="text-slate-800 leading-relaxed break-words">
                        {proposal.proposedValue
                          ? proposal.proposedValue
                          : lang === 'ar'
                            ? 'تعذّر التحقق — المصدر مش مقروء أو مافيهوش نص واضح'
                            : 'Could not verify — the source was unreadable or had no clear text'}
                      </p>
                    </div>
                  </div>

                  {proposal.quote && (
                    <blockquote className="text-xs text-slate-700 bg-white border-s-4 border-amber-400 rounded-lg p-2.5 leading-relaxed">
                      «{proposal.quote}»
                    </blockquote>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={proposal.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-emerald-800 underline break-all"
                    >
                      {lang === 'ar' ? 'افتح المصدر واتأكد بنفسك' : 'Open the source yourself'}
                    </a>
                    {proposal.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <MotionButton
                          type="button"
                          disabled={busy || !proposal.proposedValue}
                          onClick={() => void handleApproveProposal(proposal)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-[11px] font-bold text-white cursor-pointer disabled:opacity-40"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'اعتماد' : 'Approve'}</span>
                        </MotionButton>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRejectProposal(proposal)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 border border-slate-300 cursor-pointer disabled:opacity-40"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'رفض' : 'Reject'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'scoring' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'معايرة أوزان محرك التوصية والمقارنة' : 'Decision Engine Calibration Weights'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'اضبط معاملات الموازنة المؤسسية ومضاعفات المعايير لتحديث التوصيات الحية.'
                  : 'Adjust baseline zone calibrations and dimension multipliers applied across the engine.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScoringForm(DEFAULT_SCORING_CONFIG)}
              className="text-xs font-semibold text-slate-600 hover:text-[#0B192C] cursor-pointer"
            >
              {t(UI_TEXT.common.resetFilters, lang)}
            </button>
          </div>

          <form onSubmit={(e) => void handleSaveScoring(e)} className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  SCZone Calibration (-15 to +15)
                </label>
                <input
                  type="number"
                  min={-15}
                  max={15}
                  step={0.5}
                  value={scoringForm.sczoneCalibration}
                  onChange={(e) =>
                    setScoringForm((p) => ({ ...p, sczoneCalibration: Number(e.target.value) }))
                  }
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  JAFZA Calibration (-15 to +15)
                </label>
                <input
                  type="number"
                  min={-15}
                  max={15}
                  step={0.5}
                  value={scoringForm.jafzaCalibration}
                  onChange={(e) =>
                    setScoringForm((p) => ({ ...p, jafzaCalibration: Number(e.target.value) }))
                  }
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Incentive Multiplier (0.5 – 2.0)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={scoringForm.incentiveWeightMultiplier}
                  onChange={(e) =>
                    setScoringForm((p) => ({
                      ...p,
                      incentiveWeightMultiplier: Number(e.target.value),
                    }))
                  }
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Logistics Multiplier (0.5 – 2.0)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={scoringForm.logisticsWeightMultiplier}
                  onChange={(e) =>
                    setScoringForm((p) => ({
                      ...p,
                      logisticsWeightMultiplier: Number(e.target.value),
                    }))
                  }
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Infrastructure Multiplier (0.5 – 2.0)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={scoringForm.infrastructureWeightMultiplier}
                  onChange={(e) =>
                    setScoringForm((p) => ({
                      ...p,
                      infrastructureWeightMultiplier: Number(e.target.value),
                    }))
                  }
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Calibration Notes</label>
                <input
                  type="text"
                  maxLength={500}
                  value={scoringForm.notes}
                  onChange={(e) => setScoringForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
            </div>

            <MotionButton
              type="submit"
              disabled={busy}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{lang === 'ar' ? 'حفظ معايرة الأوزان' : 'Save Scoring Calibration'}</span>
            </MotionButton>
          </form>
        </section>
      )}

      {/* TAB 5: USERS */}
      {tab === 'users' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar'
              ? `الحسابات المسجلة (${usersList.length})`
              : `Registered Accounts (${usersList.length})`}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-3 text-start">Name</th>
                  <th className="py-2.5 px-3 text-start">Email</th>
                  <th className="py-2.5 px-3 text-start">Role</th>
                  <th className="py-2.5 px-3 text-start">Company</th>
                  <th className="py-2.5 px-3 text-start">Lang / Currency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-[#0B192C]">{u.displayName}</td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-600">{u.email}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0B192C] font-semibold">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{u.companyName || '-'}</td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-600">
                      {u.preferredLang?.toUpperCase()} · {u.defaultCurrency || 'USD'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 6: UPDATE AUDIT LOG */}
      {tab === 'history' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0B192C] flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-700" />
            <span>{lang === 'ar' ? 'سجل التعديلات الإدارية غير القابل للحذف' : 'Immutable Admin Audit Trail'}</span>
          </h3>
          {historyList.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              {lang === 'ar' ? 'لا توجد تعديلات مسجلة بعد.' : 'No audit log entries recorded yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {historyList.map((entry) => (
                <div key={entry.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#0B192C]">
                      [{entry.entityType.toUpperCase()} · {entry.action.toUpperCase()}] {entry.summary}
                    </p>
                    <p className="text-slate-500 font-mono-num">{entry.adminEmail}</p>
                  </div>
                  <span className="text-slate-400 font-mono-num shrink-0">
                    {new Date(entry.createdAtMs).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
