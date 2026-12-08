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
  Square,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_EXPO, MotionButton, SlidingTabPill } from '../components/MotionPrimitives';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { INCENTIVES_DATA, RESEARCH_SOURCES } from '../data/researchData';
import { analyzeProjectFit } from '../engine/decisionEngine';
import { UI_TEXT, t } from '../i18n/translations';
import {
  IncentiveApplicabilityStatus,
  IncentiveCategory,
  IncentiveStatus,
  Language,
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
  verified_active: 'text-emerald-700',
  historical: 'text-slate-600',
  needs_verification: 'text-amber-700',
  unknown: 'text-slate-500',
};

export const IncentivesPage: React.FC<IncentivesPageProps> = ({ lang }) => {
  const { profile } = useInvestorProfile();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | IncentiveCategory>('all');
  const [selectedZone, setSelectedZone] = useState<'all' | ZoneId>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | IncentiveStatus>('all');
  const [matchActiveProfile, setMatchActiveProfile] = useState(true);
  const [selectedFitStatus, setSelectedFitStatus] = useState<'all' | IncentiveApplicabilityStatus>('all');

  const profileFitMap = useMemo(() => {
    const res = analyzeProjectFit(profile);
    return new Map(res.incentiveEvaluations.map((ev) => [ev.incentive.id, ev]));
  }, [profile]);

  const filteredIncentives = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INCENTIVES_DATA.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedZone !== 'all' && item.zoneId !== selectedZone) return false;
      if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;
      if (matchActiveProfile && selectedFitStatus !== 'all') {
        const fit = profileFitMap.get(item.id);
        if (!fit || fit.applicability !== selectedFitStatus) return false;
      }
      if (!q) return true;
      const src = RESEARCH_SOURCES[item.sourceId];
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
    search,
    selectedCategory,
    selectedZone,
    selectedStatus,
    matchActiveProfile,
    selectedFitStatus,
    profileFitMap,
  ]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedZone('all');
    setSelectedStatus('all');
    setSelectedFitStatus('all');
  };

  return (
    <div className="space-y-6">
      {/* Verification Rule Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950"
      >
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {lang === 'ar'
            ? 'الباحث الذكي للحوافز (خماسي التصنيف: ضريبية · جمركية · مالية · تشريعية · إدارية): تُميز المنصة بين الأحكام التاريخية الملغاة وبين الحوافز السارية الخاضعة للمراجعة الدورية، مع إمكانية مطابقة شروط كل حافز مع ملفك الاستثماري النشط.'
            : 'Smart 5-Category Incentive Finder (Tax · Customs · Financial · Legislative · Administrative): distinguishes superseded provisions from active incentives and evaluates eligibility against your active Investor Profile.'}
        </p>
      </motion.div>

      {/* Filters & Search Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04 }}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* 5-Category Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`relative min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'text-[#0B192C]' : 'text-slate-600 hover:text-[#0B192C]'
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
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {matchActiveProfile ? (
                <CheckSquare className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span>
                {lang === 'ar' ? 'تقييم الانطباق مع ملفي النشط' : 'Match My Active Profile'}
              </span>
            </button>

            <MotionButton
              type="button"
              onClick={resetFilters}
              className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B192C] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t(UI_TEXT.common.resetFilters, lang)}</span>
            </MotionButton>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className={`${matchActiveProfile ? 'sm:col-span-1 lg:col-span-1' : 'sm:col-span-2'} relative`}>
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(UI_TEXT.common.searchPlaceholder, lang)}
              className="w-full min-h-[44px] ps-9 pe-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
            />
          </div>

          {/* Zone Select */}
          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value as 'all' | ZoneId)}
            aria-label={lang === 'ar' ? 'تصفية حسب المنطقة' : 'Filter by zone'}
            className="min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
          >
            <option value="all">
              {lang === 'ar' ? 'كل المناطق (SCZone & JAFZA)' : 'All Zones (SCZone & JAFZA)'}
            </option>
            <option value="sczone">{t(UI_TEXT.common.sczoneShort, lang)}</option>
            <option value="jafza">{t(UI_TEXT.common.jafzaShort, lang)}</option>
          </select>

          {/* Status Select */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as 'all' | IncentiveStatus)}
            aria-label={lang === 'ar' ? 'تصفية حسب الحالة التشريعية' : 'Filter by statutory status'}
            className="min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
          >
            <option value="all">
              {lang === 'ar' ? 'كل الحالات التشريعية' : 'All Statutory Statuses'}
            </option>
            <option value="verified_active">
              {t(UI_TEXT.statuses.verified_active, lang)}
            </option>
            <option value="needs_verification">
              {t(UI_TEXT.statuses.needs_verification, lang)}
            </option>
            <option value="historical">{t(UI_TEXT.statuses.historical, lang)}</option>
            <option value="unknown">{t(UI_TEXT.statuses.unknown, lang)}</option>
          </select>

          {/* Profile Applicability Filter */}
          {matchActiveProfile && (
            <select
              value={selectedFitStatus}
              onChange={(e) =>
                setSelectedFitStatus(e.target.value as 'all' | IncentiveApplicabilityStatus)
              }
              aria-label={lang === 'ar' ? 'تصفية حسب الانطباق على مشروعك' : 'Filter by project fit'}
              className="min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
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
          )}
        </div>

        <p className="text-xs text-slate-500">
          {lang === 'ar'
            ? `عرض ${filteredIncentives.length} من أصل ${INCENTIVES_DATA.length} حافزًا موثقًا عبر التصنيفات الخمسة`
            : `Showing ${filteredIncentives.length} of ${INCENTIVES_DATA.length} documented incentives across all 5 categories`}
        </p>
      </motion.div>

      {/* Incentives List */}
      {filteredIncentives.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            {lang === 'ar'
              ? 'لا توجد حوافز مطابقة لمعايير البحث والتصفية الحالية.'
              : 'No incentives match your current search and filter criteria.'}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-lg bg-[#0B192C] text-white text-xs font-semibold cursor-pointer"
          >
            {t(UI_TEXT.common.resetFilters, lang)}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredIncentives.map((inc) => {
            const src = RESEARCH_SOURCES[inc.sourceId];
            const StatusIcon = STATUS_ICON[inc.status];
            const fitEval = matchActiveProfile ? profileFitMap.get(inc.id) : undefined;
            const endDisplay =
              !inc.effectiveEnd || inc.effectiveEnd === 'Ongoing'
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
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
              >
                {/* Clean Unboxed Metadata Header (Zone, Category, Effective Dates, Statutory Status) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#0B192C]">
                      {inc.zoneId === 'sczone'
                        ? t(UI_TEXT.common.sczoneShort, lang)
                        : t(UI_TEXT.common.jafzaShort, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t(UI_TEXT.categories[inc.category], lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {lang === 'ar'
                        ? `السريان: ${inc.effectiveStart || '—'} → ${endDisplay}`
                        : `Effective: ${inc.effectiveStart || '—'} → ${endDisplay}`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                    {fitEval && (
                      <span
                        className={`inline-flex items-center gap-1 ${
                          fitEval.applicability === 'applicable'
                            ? 'text-emerald-700'
                            : fitEval.applicability === 'conditional'
                              ? 'text-amber-700'
                              : 'text-slate-400'
                        }`}
                      >
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {fitEval.applicability === 'applicable'
                            ? lang === 'ar'
                              ? 'منطبق على مشروعك'
                              : 'Matches Your Profile'
                            : fitEval.applicability === 'conditional'
                              ? lang === 'ar'
                                ? 'منطبق بشروط لمشروعك'
                                : 'Conditional Fit'
                              : lang === 'ar'
                                ? 'غير منطبق لمشروعك'
                                : 'Not Applicable'}
                        </span>
                      </span>
                    )}
                    <span className={`inline-flex items-center gap-1.5 ${STATUS_STYLE[inc.status]}`}>
                      <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{t(UI_TEXT.statuses[inc.status], lang)}</span>
                    </span>
                  </div>
                </div>

                {/* Title & Description (Field 1) */}
                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                    {t(inc.name, lang)}
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {t(inc.description, lang)}
                  </p>
                </div>

                {/* Profile Fit Rationale (when active) */}
                {fitEval && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-slate-700">
                    {fitEval.applicability === 'applicable' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : fitEval.applicability === 'conditional' ? (
                      <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#0B192C]">
                        {lang === 'ar'
                          ? `تقييم الانطباق لملف «${profile.projectName || t(UI_TEXT.navFull.advisor, lang)}»:`
                          : `Fit assessment for "${profile.projectName || 'Your Active Profile'}":`}
                      </p>
                      <p className="leading-relaxed">{t(fitEval.reason, lang)}</p>
                    </div>
                  </div>
                )}

                {/* Eligibility, Beneficiaries & Restrictions (Fields 3, 4, 5) */}
                <div className="grid md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 text-xs sm:text-sm">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-500">
                      {lang === 'ar' ? 'شروط الاستفادة' : 'Eligibility Conditions'}
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      {t(inc.eligibility, lang)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-500">
                      {lang === 'ar' ? 'الفئات / الأنشطة المستفيدة' : 'Eligible Beneficiaries'}
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      {t(inc.beneficiaries, lang)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-500">
                      {lang === 'ar' ? 'القيود والاستثناءات' : 'Restrictions & Exceptions'}
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      {t(inc.restrictions, lang)}
                    </p>
                  </div>
                </div>

                {/* Legal Basis, Source + Link, Effective Dates & Last Verified Footer (Fields 6, 7, 8, 9) */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="space-y-0.5">
                    <p>
                      <span className="font-semibold text-slate-700">
                        {lang === 'ar' ? 'السند القانوني:' : 'Legal Basis:'}
                      </span>{' '}
                      {t(inc.legalBasis, lang)}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-700">
                        {t(UI_TEXT.common.sourceLabel, lang)}:
                      </span>{' '}
                      {src ? t(src.name, lang) : '—'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span className="font-mono-num">
                      {t(UI_TEXT.common.lastVerified, lang)}: {inc.lastVerified}
                    </span>
                    {src?.url && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold"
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
    </div>
  );
};
