import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  Compass,
  ExternalLink,
  HelpCircle,
  History,
  Info,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_EXPO, MotionButton, SlidingTabPill } from '../components/MotionPrimitives';
import { useCatalog } from '../context/CatalogContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { ELIGIBLE_ACTIVITIES_DATA } from '../data/researchData';
import { analyzeProjectFit } from '../engine/decisionEngine';
import { UI_TEXT, t } from '../i18n/translations';
import {
  ActivityId,
  IncentiveApplicabilityStatus,
  IncentiveCategory,
  IncentiveItem,
  IncentiveStatus,
  Language,
  VerificationBadge,
  ZoneId,
} from '../types';

interface IncentivesPageProps {
  lang: Language;
}

const CATEGORIES: ('all' | IncentiveCategory)[] = [
  'all',
  'tax',
  'customs',
  'financial',
  'legislative',
  'administrative',
];

const STATUS_ICON: Record<IncentiveStatus, React.ComponentType<{ className?: string }>> = {
  verified_active: CheckCircle2,
  historical: History,
  needs_verification: Clock,
  unknown: HelpCircle,
};

const STATUS_STYLE: Record<IncentiveStatus, string> = {
  verified_active: 'text-success',
  historical: 'text-ink-muted',
  needs_verification: 'text-warn',
  unknown: 'text-ink-subtle',
};

const VERIFICATION_BADGE_STYLE: Record<VerificationBadge, string> = {
  Verified: 'bg-success-soft text-success-ink border-success-line',
  'Needs Review': 'bg-warn-soft text-warn-ink border-warn-line',
  'Demo Data': 'bg-surface-3 text-ink-muted border-line',
  Unavailable: 'bg-surface-3 text-ink-subtle border-line',
};

export const IncentivesPage: React.FC<IncentivesPageProps> = ({ lang }) => {
  const { profile } = useInvestorProfile();
  const { incentives, sources, scoringConfig, getIncentiveBadge } = useCatalog();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | IncentiveCategory>('all');
  const [selectedZone, setSelectedZone] = useState<'all' | ZoneId>('all');
  const [selectedActivity, setSelectedActivity] = useState<'all' | ActivityId>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | IncentiveStatus>('all');
  const [matchActiveProfile, setMatchActiveProfile] = useState(true);
  const [selectedFitStatus, setSelectedFitStatus] = useState<'all' | IncentiveApplicabilityStatus>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [detailItem, setDetailItem] = useState<IncentiveItem | null>(null);

  const profileFitMap = useMemo(() => {
    const res = analyzeProjectFit(profile, { incentives, scoringConfig, sources });
    return new Map(res.incentiveEvaluations.map((ev) => [ev.incentive.id, ev]));
  }, [profile, incentives, scoringConfig, sources]);

  const filteredIncentives = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incentives.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedZone !== 'all' && item.zoneId !== selectedZone) return false;
      if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;
      if (
        selectedActivity !== 'all' &&
        item.applicableActivities &&
        item.applicableActivities.length > 0 &&
        !item.applicableActivities.includes(selectedActivity)
      ) {
        return false;
      }
      if (matchActiveProfile && selectedFitStatus !== 'all') {
        const fit = profileFitMap.get(item.id);
        if (!fit || fit.applicability !== selectedFitStatus) return false;
      }
      if (!q) return true;
      const src = sources[item.sourceId];
      const haystack = [
        item.name.ar,
        item.name.en,
        item.description.ar,
        item.description.en,
        item.eligibility.ar,
        item.eligibility.en,
        item.beneficiaries.ar,
        item.beneficiaries.en,
        item.restrictions.ar,
        item.restrictions.en,
        item.legalBasis.ar,
        item.legalBasis.en,
        src?.name.ar ?? '',
        src?.name.en ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [
    incentives,
    sources,
    search,
    selectedCategory,
    selectedZone,
    selectedActivity,
    selectedStatus,
    matchActiveProfile,
    selectedFitStatus,
    profileFitMap,
  ]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedZone('all');
    setSelectedActivity('all');
    setSelectedStatus('all');
    setSelectedFitStatus('all');
  };

  const renderFieldOrUnavailable = (val?: { ar: string; en: string }) => {
    const text = val ? val[lang]?.trim() : '';
    if (!text) return t(UI_TEXT.common.infoUnavailable, lang);
    return text;
  };

  return (
    <div className="space-y-6">
      {/* Friendly Guidance Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-warn-soft/80 border border-warn-line rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-warn-ink"
      >
        <AlertTriangle className="w-4 h-4 text-warn shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {lang === 'ar'
            ? 'هنا تجد كل الإعفاءات الضريبية والجمارك والدعم الحكومي في المنطقتين. اضغط على أي بطاقة لتعرف ببساطة هل تناسب مشروعك وما شروطها.'
            : 'Browse every tax break, customs exemption, and government incentive across SCZone and JAFZA. Click any card to see eligibility and plain-language rules.'}
        </p>
      </motion.div>

      {/* Filters & Search Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04 }}
        className="bg-surface border border-line rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* 5-Category Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-3 rounded-xl">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`relative min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {active && <SlidingTabPill layoutId="incentiveCategoryPill" />}
                  <span className="relative z-10">
                    {cat === 'all'
                      ? t(UI_TEXT.common.all, lang)
                      : t(UI_TEXT.categories[cat], lang)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setMatchActiveProfile((prev) => !prev)}
              className={`min-h-[38px] inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                matchActiveProfile
                  ? 'bg-success-soft border-success-line text-success-ink'
                  : 'bg-surface-2 border-line text-ink-muted'
              }`}
            >
              {matchActiveProfile ? (
                <CheckSquare className="w-3.5 h-3.5 text-success shrink-0" />
              ) : (
                <Square className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
              )}
              <span>
                {lang === 'ar' ? 'تقييم الانطباق مع ملفي النشط' : 'Match My Active Profile'}
              </span>
            </button>

            <MotionButton
              type="button"
              onClick={resetFilters}
              className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t(UI_TEXT.common.resetFilters, lang)}</span>
            </MotionButton>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-ink-subtle absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(UI_TEXT.common.searchPlaceholder, lang)}
              className="w-full min-h-[44px] ps-9 pe-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
            />
          </div>

          {/* Zone Select */}
          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value as 'all' | ZoneId)}
            aria-label={lang === 'ar' ? 'تصفية حسب المنطقة' : 'Filter by zone'}
            className="min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
          >
            <option value="all">
              {lang === 'ar' ? 'كل المناطق (مصر ودبي)' : 'All Zones (Egypt & Dubai)'}
            </option>
            <option value="sczone">{t(UI_TEXT.common.sczoneShort, lang)}</option>
            <option value="jafza">{t(UI_TEXT.common.jafzaShort, lang)}</option>
          </select>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((prev) => !prev)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-line bg-surface-2 hover:bg-surface-3 text-xs font-semibold text-ink text-start flex items-center justify-between cursor-pointer"
          >
            <span>
              {showAdvancedFilters
                ? lang === 'ar'
                  ? 'إخفاء الفلاتر المتقدمة'
                  : 'Hide Advanced Filters'
                : lang === 'ar'
                  ? 'فلاتر متقدمة (القطاع / الحالة)'
                  : 'More Filters (Sector / Status)'}
            </span>
            <span>{showAdvancedFilters ? '−' : '+'}</span>
          </button>
        </div>

        {showAdvancedFilters && (
          <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-line-soft">

          {/* Sector Filter */}
          <select
            value={selectedActivity}
            onChange={(e) => setSelectedActivity(e.target.value as 'all' | ActivityId)}
            aria-label={lang === 'ar' ? 'تصفية حسب القطاع' : 'Filter by sector'}
            className="min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
          >
            <option value="all">
              {lang === 'ar' ? 'كل القطاعات الاقتصادية' : 'All Investment Sectors'}
            </option>
            {ELIGIBLE_ACTIVITIES_DATA.map((act) => (
              <option key={act.id} value={act.id}>
                {t(act.label, lang)}
              </option>
            ))}
          </select>

          {/* Status Select */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as 'all' | IncentiveStatus)}
            aria-label={lang === 'ar' ? 'تصفية حسب الحالة التشريعية' : 'Filter by statutory status'}
            className="min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
          >
            <option value="all">
              {lang === 'ar' ? 'كل الحالات التشريعية' : 'All Statutory Statuses'}
            </option>
            <option value="verified_active">{t(UI_TEXT.statuses.verified_active, lang)}</option>
            <option value="needs_verification">{t(UI_TEXT.statuses.needs_verification, lang)}</option>
            <option value="historical">{t(UI_TEXT.statuses.historical, lang)}</option>
            <option value="unknown">{t(UI_TEXT.statuses.unknown, lang)}</option>
          </select>

          {/* Profile Applicability Filter */}
          {matchActiveProfile ? (
            <select
              value={selectedFitStatus}
              onChange={(e) =>
                setSelectedFitStatus(e.target.value as 'all' | IncentiveApplicabilityStatus)
              }
              aria-label={lang === 'ar' ? 'تصفية حسب الانطباق على مشروعك' : 'Filter by project fit'}
              className="min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
            >
              <option value="all">
                {lang === 'ar' ? 'كل درجات الانطباق لمشروعك' : 'All Project Fit Statuses'}
              </option>
              <option value="applicable">
                {lang === 'ar' ? 'منطبق على مشروعك' : 'Applicable to Project'}
              </option>
              <option value="conditional">
                {lang === 'ar' ? 'منطبق بشروط' : 'Conditional Fit'}
              </option>
              <option value="not_applicable">
                {lang === 'ar' ? 'غير منطبق / منتهٍ' : 'Not Applicable'}
              </option>
            </select>
          ) : (
            <div className="hidden lg:flex items-center justify-center text-xs text-ink-subtle">
              {lang === 'ar' ? 'فعّل مطابقة الملف لتصفية الأهلية' : 'Enable Profile Match to filter fit'}
            </div>
          )}
        </div>
        )}

        <p className="text-xs text-ink-subtle">
          {lang === 'ar'
            ? `عرض ${filteredIncentives.length} من أصل ${incentives.length} حافزًا مسجلًا عبر التصنيفات الخمسة`
            : `Showing ${filteredIncentives.length} of ${incentives.length} documented incentives across all 5 categories`}
        </p>
      </motion.div>

      {/* Incentives List */}
      {filteredIncentives.length === 0 ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-ink-muted">
            {lang === 'ar'
              ? 'لا توجد حوافز مطابقة لمعايير البحث والتصفية الحالية.'
              : 'No incentives match your current search and filter criteria.'}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-lg bg-brand text-white text-xs font-semibold cursor-pointer"
          >
            {t(UI_TEXT.common.resetFilters, lang)}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredIncentives.map((inc) => {
            const src = sources[inc.sourceId];
            const StatusIcon = STATUS_ICON[inc.status];
            const fitEval = matchActiveProfile ? profileFitMap.get(inc.id) : undefined;
            const badge = getIncentiveBadge(inc);
            const startDisplay = inc.effectiveStart?.trim()
              ? inc.effectiveStart
              : t(UI_TEXT.common.infoUnavailable, lang);
            const endDisplay = !inc.effectiveEnd?.trim()
              ? t(UI_TEXT.common.infoUnavailable, lang)
              : inc.effectiveEnd === 'Ongoing'
                ? lang === 'ar'
                  ? 'ساري (دون تاريخ انتهاء محدد)'
                  : 'Ongoing'
                : inc.effectiveEnd;

            return (
              <motion.article
                key={inc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: EASE_EXPO }}
                className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4"
              >
                {/* Metadata Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line-soft pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                    <span className="font-semibold text-ink">
                      {inc.zoneId === 'sczone'
                        ? t(UI_TEXT.common.sczoneShort, lang)
                        : t(UI_TEXT.common.jafzaShort, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t(UI_TEXT.categories[inc.category], lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[11px] text-ink-subtle">
                      {lang === 'ar' ? 'جودة البيانات: ' : 'Data quality: '}
                      {t(UI_TEXT.verificationBadges[badge], lang)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {fitEval ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                          fitEval.applicability === 'applicable'
                            ? 'bg-success-soft border-success-line text-success-ink'
                            : fitEval.applicability === 'conditional'
                              ? 'bg-warn-soft border-warn-line text-warn-ink'
                              : 'bg-surface-2 border-line text-ink-muted'
                        }`}
                      >
                        {fitEval.applicability === 'applicable' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : fitEval.applicability === 'conditional' ? (
                          <Info className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {fitEval.applicability === 'applicable'
                            ? lang === 'ar'
                              ? 'ينطبق على مشروعك'
                              : 'Applies to your project'
                            : fitEval.applicability === 'conditional'
                              ? lang === 'ar'
                                ? 'ينطبق بشروط'
                                : 'Applies with conditions'
                              : lang === 'ar'
                                ? 'لا ينطبق'
                                : 'Does not apply'}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-surface-2 border-line text-ink-muted">
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'لسه مفيش مشروع مسجل للحكم'
                            : 'No saved project to judge against'}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Title & Description */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-2">
                    <h3 className="text-base sm:text-lg font-bold text-ink">
                      {renderFieldOrUnavailable(inc.name)}
                    </h3>
                    <p className="text-sm text-ink-muted leading-relaxed">
                      {renderFieldOrUnavailable(inc.description)}
                    </p>
                  </div>
                  <MotionButton
                    type="button"
                    onClick={() => setDetailItem(inc)}
                    className="self-start shrink-0 min-h-[36px] px-3 py-1.5 rounded-lg border border-line hover:bg-surface-2 text-xs font-semibold text-ink cursor-pointer"
                  >
                    {t(UI_TEXT.common.viewDetails, lang)}
                  </MotionButton>
                </div>

                {/* Profile Fit Rationale */}
                {fitEval && (
                  <div className="bg-surface-2 border border-line rounded-xl p-3 flex items-start gap-2.5 text-xs text-ink-muted">
                    {fitEval.applicability === 'applicable' ? (
                      <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                    ) : fitEval.applicability === 'conditional' ? (
                      <Info className="w-4 h-4 text-warn shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-ink-subtle shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <p className="font-semibold text-ink">
                        {lang === 'ar'
                          ? `تقييم الانطباق لملف «${profile.projectName || t(UI_TEXT.navFull.advisor, lang)}»:`
                          : `Fit assessment for "${profile.projectName || 'Your Active Profile'}":`}
                      </p>
                      <p className="leading-relaxed">{t(fitEval.reason, lang)}</p>
                    </div>
                  </div>
                )}

                {/* Eligibility, Beneficiaries & Restrictions */}
                <div className="grid md:grid-cols-3 gap-4 pt-2 border-t border-line-soft text-xs sm:text-sm">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-ink-subtle">
                      {lang === 'ar' ? 'شروط الاستفادة' : 'Eligibility Conditions'}
                    </p>
                    <p className="text-ink-muted leading-relaxed">
                      {renderFieldOrUnavailable(inc.eligibility)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-ink-subtle">
                      {lang === 'ar' ? 'الفئات / الأنشطة المستفيدة' : 'Eligible Beneficiaries'}
                    </p>
                    <p className="text-ink-muted leading-relaxed">
                      {renderFieldOrUnavailable(inc.beneficiaries)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-ink-subtle">
                      {lang === 'ar' ? 'القيود والاستثناءات' : 'Restrictions & Exceptions'}
                    </p>
                    <p className="text-ink-muted leading-relaxed">
                      {renderFieldOrUnavailable(inc.restrictions)}
                    </p>
                  </div>
                </div>

                {/* Legal Basis, Source + Link, Effective Dates & Last Verified Footer */}
                <div className="pt-3 border-t border-line-soft flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-subtle">
                  <div className="space-y-0.5">
                    <details className="group">
                      <summary className="cursor-pointer list-none font-semibold text-ink-muted hover:text-ink">
                        {lang === 'ar' ? 'السند القانوني والتفاصيل' : 'Legal basis & details'}
                        <span className="ms-1 text-ink-subtle group-open:hidden">+</span>
                        <span className="ms-1 text-ink-subtle hidden group-open:inline">−</span>
                      </summary>
                      <p className="mt-1 leading-relaxed text-ink-muted">
                        {renderFieldOrUnavailable(inc.legalBasis)}
                      </p>
                    </details>
                    <p>
                      <span className="font-semibold text-ink-muted">
                        {t(UI_TEXT.common.sourceLabel, lang)}:
                      </span>{' '}
                      {src ? t(src.name, lang) : t(UI_TEXT.common.infoUnavailable, lang)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span className="font-mono-num">
                      {lang === 'ar'
                        ? `السريان: ${startDisplay} ← ${endDisplay}`
                        : `Effective: ${startDisplay} → ${endDisplay}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {t(UI_TEXT.common.lastVerified, lang)}:{' '}
                      {inc.lastVerified || t(UI_TEXT.common.infoUnavailable, lang)}
                    </span>
                    {src?.url && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-success hover:text-success-ink font-semibold"
                      >
                        <span>{lang === 'ar' ? 'المصدر الرسمي' : 'Source Link'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Incentive Detail Modal */}
      <AnimatePresence>
        {detailItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailItem(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-surface border border-line rounded-2xl shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-line-soft pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                    <span className="font-bold text-ink">
                      {detailItem.zoneId === 'sczone'
                        ? t(UI_TEXT.common.sczoneShort, lang)
                        : t(UI_TEXT.common.jafzaShort, lang)}
                    </span>
                    <span>·</span>
                    <span>{t(UI_TEXT.categories[detailItem.category], lang)}</span>
                    <span>·</span>
                    <span>{t(UI_TEXT.verificationBadges[getIncentiveBadge(detailItem)], lang)}</span>
                  </div>
                  <h3 className="text-lg font-bold text-ink">
                    {renderFieldOrUnavailable(detailItem.name)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  className="p-2 rounded-lg text-ink-subtle hover:bg-surface-3 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs sm:text-sm">
                <div>
                  <p className="text-xs font-semibold text-ink-subtle mb-1">
                    {lang === 'ar' ? 'الوصف الكامل للحافز' : 'Full Incentive Description'}
                  </p>
                  <p className="text-ink-muted leading-relaxed">
                    {renderFieldOrUnavailable(detailItem.description)}
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-surface-2 border border-line rounded-xl p-3.5 space-y-1">
                    <p className="text-xs font-bold text-ink">
                      {lang === 'ar' ? 'شروط الاستفادة' : 'Eligibility Conditions'}
                    </p>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      {renderFieldOrUnavailable(detailItem.eligibility)}
                    </p>
                  </div>
                  <div className="bg-surface-2 border border-line rounded-xl p-3.5 space-y-1">
                    <p className="text-xs font-bold text-ink">
                      {lang === 'ar' ? 'القيود والاستثناءات' : 'Restrictions & Exceptions'}
                    </p>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      {renderFieldOrUnavailable(detailItem.restrictions)}
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-ink-subtle">
                      {lang === 'ar' ? 'القطاعات المرتبطة' : 'Eligible Sectors'}
                    </p>
                    <p className="text-ink mt-0.5">
                      {detailItem.applicableActivities && detailItem.applicableActivities.length > 0
                        ? detailItem.applicableActivities
                            .map((aid) => {
                              const act = ELIGIBLE_ACTIVITIES_DATA.find((a) => a.id === aid);
                              return act ? t(act.label, lang) : aid;
                            })
                            .join(' · ')
                        : t(UI_TEXT.common.infoUnavailable, lang)}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-ink-subtle">
                      {lang === 'ar' ? 'السند القانوني وفترة السريان' : 'Legal Basis & Effective Window'}
                    </p>
                    <p className="text-ink mt-0.5">
                      {renderFieldOrUnavailable(detailItem.legalBasis)} (
                      {detailItem.effectiveStart || t(UI_TEXT.common.infoUnavailable, lang)} →{' '}
                      {detailItem.effectiveEnd || t(UI_TEXT.common.infoUnavailable, lang)})
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-line-soft flex items-center justify-between text-xs text-ink-subtle">
                  <span>
                    {t(UI_TEXT.common.lastVerified, lang)}:{' '}
                    {detailItem.lastVerified || t(UI_TEXT.common.infoUnavailable, lang)}
                  </span>
                  {sources[detailItem.sourceId]?.url && (
                    <a
                      href={sources[detailItem.sourceId].url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-success font-semibold"
                    >
                      <span>{t(sources[detailItem.sourceId].name, lang)}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
