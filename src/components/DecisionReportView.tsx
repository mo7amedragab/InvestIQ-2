import React from 'react';
import {
  AlertTriangle,
  Award,
  Calculator,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  HelpCircle,
  Printer,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import {
  OFFICIAL_DATA_GAPS_REGISTRY,
  RESEARCH_SOURCES,
} from '../data/researchData';
import { DEFAULT_PRIORITIES } from '../engine/decisionEngine';
import { UI_TEXT, t } from '../i18n/translations';
import {
  CalculatorSeedConfig,
  InvestorPriorityKey,
  InvestorProjectInput,
  Language,
  ZoneRecommendationResult,
} from '../types';
import { MotionButton } from './MotionPrimitives';

interface DecisionReportViewProps {
  lang: Language;
  input: InvestorProjectInput;
  result: ZoneRecommendationResult;
  onOpenInCalculator: (seed: CalculatorSeedConfig) => void;
}

const PRIORITY_KEYS: InvestorPriorityKey[] = [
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

export const DecisionReportView: React.FC<DecisionReportViewProps> = ({
  lang,
  input,
  result,
  onOpenInCalculator,
}) => {
  const priorities = { ...DEFAULT_PRIORITIES, ...(input.priorities ?? {}) };
  const generatedDate = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const applicableIncentives = result.incentiveEvaluations.filter(
    (e) => e.applicability === 'applicable'
  );
  const conditionalIncentives = result.incentiveEvaluations.filter(
    (e) => e.applicability === 'conditional'
  );

  const handleExportJson = () => {
    const payload = {
      platform: 'InvestIQ',
      generatedAt: new Date().toISOString(),
      section1_projectProfile: {
        projectName: input.projectName || t(result.activityProfile.label, lang),
        activity: t(result.activityProfile.label, lang),
        productsServices: input.productsServices || null,
        projectScale: input.projectScale ?? 'large',
        capexUsd: input.capexUsd,
        currency: input.currency ?? 'USD',
        expectedJobs: input.expectedJobs,
        primaryGoal: input.primaryGoal,
        targetMarkets: result.matchedMarkets.map((m) => t(m.label, lang)),
      },
      section2_needsAndPriorities: {
        infrastructureNeed: input.infrastructureNeed ?? 'industrial_land_port',
        priorities,
      },
      section3_weightedComparison: {
        sczoneTotalScore: result.sczoneTotalScore,
        jafzaTotalScore: result.jafzaTotalScore,
        criteriaBreakdown: result.criteriaBreakdown.map((c) => ({
          criterion: t(c.label, lang),
          sczoneScore: c.sczoneScore,
          jafzaScore: c.jafzaScore,
          maxScore: c.maxScore,
        })),
        weightedDimensions: result.weightedDimensions.map((d) => ({
          dimension: t(d.label, lang),
          weight: d.weight,
          sczoneRawScore: d.sczoneRawScore,
          jafzaRawScore: d.jafzaRawScore,
          sczoneWeightedScore: d.sczoneWeightedScore,
          jafzaWeightedScore: d.jafzaWeightedScore,
        })),
      },
      section4_relevantIncentives: result.incentiveEvaluations
        .filter((e) => e.applicability !== 'not_applicable')
        .map((e) => ({
          zone: e.incentive.zoneId.toUpperCase(),
          category: t(UI_TEXT.categories[e.incentive.category], lang),
          name: t(e.incentive.name, lang),
          applicability: e.applicability,
          legalBasis: t(e.incentive.legalBasis, lang),
          effectivePeriod: `${e.incentive.effectiveStart || ''} -> ${e.incentive.effectiveEnd || 'Ongoing'}`,
          lastVerified: e.incentive.lastVerified,
        })),
      section5_advantagesAndRestrictions: {
        advantages: result.primaryReasons.map((r) => ({
          title: t(r.title, lang),
          detail: t(r.detail, lang),
        })),
        restrictions: result.caveatsAndRisks.map((c) => ({
          title: t(c.title, lang),
          detail: t(c.detail, lang),
        })),
      },
      section6_recommendation: {
        recommendedZone: result.recommendedZone,
        headline: t(result.headline, lang),
        executiveSummary: t(result.executiveSummary, lang),
        recommendedSubHub: t(result.recommendedSubHub, lang),
        alternativeRoleNote: t(result.alternativeRoleNote, lang),
        isInconclusive: result.isInconclusive,
        inconclusiveReason: result.inconclusiveReason ? t(result.inconclusiveReason, lang) : null,
      },
      section7_unavailableDataAndGaps: {
        profileCompletenessPct: result.dataCompletenessPct,
        profileGaps: result.profileGaps.map((g) => t(g, lang)),
        officialDataGaps: result.missingDataGaps.map((g) => ({
          title: t(g.title, lang),
          reason: t(g.reason, lang),
          impactOnDecision: t(g.impactOnDecision, lang),
        })),
      },
      section8_officialSources: result.citedSources.map((s) => ({
        name: t(s.name, lang),
        yearOrDate: s.yearOrDate,
        lastVerified: s.lastVerified,
        url: s.url || null,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'investiq_8_section_decision_report.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportFullCsv = () => {
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = ['Section', 'Item', 'Zone / Value', 'Details / Constraints', 'Source / Verified'];
    const rows: (string | number)[][] = [
      [
        '1. Project Data',
        input.projectName || t(result.activityProfile.label, lang),
        `$${input.capexUsd.toLocaleString('en-US')} (${input.currency ?? 'USD'}) · ${input.expectedJobs} jobs`,
        `${t(result.activityProfile.label, lang)} | ${input.productsServices || '-'}`,
        input.projectScale ?? 'large',
      ],
      ...PRIORITY_KEYS.map((k) => [
        '2. Priority Weights',
        t(UI_TEXT.priorities[k], lang),
        `${priorities[k]}/5`,
        input.infrastructureNeed ?? 'industrial_land_port',
        '-',
      ]),
      ...result.weightedDimensions.map((d) => [
        '3. Weighted Comparison',
        t(d.label, lang),
        `SCZone ${d.sczoneWeightedScore} vs JAFZA ${d.jafzaWeightedScore}`,
        `Raw: SCZone ${d.sczoneRawScore}/10 · JAFZA ${d.jafzaRawScore}/10 (Weight ${d.weight}/5)`,
        'Weighted Matrix',
      ]),
      ...result.incentiveEvaluations.map((ev) => [
        '4. Incentives',
        t(ev.incentive.name, lang),
        `${ev.incentive.zoneId.toUpperCase()} (${ev.applicability})`,
        `${t(ev.reason, lang)} | Restrictions: ${t(ev.incentive.restrictions, lang)}`,
        `${t(ev.incentive.legalBasis, lang)} (${ev.incentive.lastVerified})`,
      ]),
      ...result.primaryReasons.map((r) => [
        '5. Advantages',
        t(r.title, lang),
        result.recommendedZone.toUpperCase(),
        t(r.detail, lang),
        r.sourceIds.map((id) => RESEARCH_SOURCES[id]?.name[lang] ?? id).join('; '),
      ]),
      ...result.caveatsAndRisks.map((c) => [
        '5. Restrictions & Caveats',
        t(c.title, lang),
        result.recommendedZone.toUpperCase(),
        t(c.detail, lang),
        c.sourceIds.map((id) => RESEARCH_SOURCES[id]?.name[lang] ?? id).join('; '),
      ]),
      [
        '6. Recommendation',
        t(result.headline, lang),
        `SCZone ${result.sczoneTotalScore}/100 | JAFZA ${result.jafzaTotalScore}/100`,
        t(result.executiveSummary, lang),
        t(result.recommendedSubHub, lang),
      ],
      ...result.missingDataGaps.map((g) => [
        '7. Data Gaps',
        t(g.title, lang),
        g.zoneScope.toUpperCase(),
        `${t(g.reason, lang)} | Impact: ${t(g.impactOnDecision, lang)}`,
        'Official Disclosure Registry',
      ]),
      ...result.citedSources.map((s) => [
        '8. Sources',
        t(s.name, lang),
        s.yearOrDate,
        t(s.supports, lang),
        `${s.lastVerified}${s.url ? ` (${s.url})` : ''}`,
      ]),
    ];

    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'investiq_8_section_decision_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const scaleLabel = UI_TEXT.projectScales[input.projectScale ?? 'large'];
  const infraLabel = UI_TEXT.infrastructureNeeds[input.infrastructureNeed ?? 'industrial_land_port'];

  return (
    <div className="space-y-6">
      {/* Report Toolbar Header */}
      <section className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-7 border border-slate-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-300">
              <FileText className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'التقرير الاستثماري المخصص المكون من 8 أقسام'
                  : 'Custom 8-Section Investment Decision Report'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-slate-300">{generatedDate}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {input.projectName.trim() || t(result.activityProfile.label, lang)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
              {lang === 'ar'
                ? 'وثيقة قرار تنفيذية موحدة تجمع بيانات مشروعك، وأولوياتك التسع، والمقارنة المرجحة، والحوافز المنطبقة، والقيود، وفجوات البيانات غير المتاحة.'
                : 'Consolidated executive decision brief uniting your project profile, 9 priority weights, weighted scoring, eligible incentives, statutory constraints, and explicit data-gap disclosures.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <MotionButton
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'طباعة / تصدير PDF' : 'Print / Save PDF'}</span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={handleExportFullCsv}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0B192C] hover:bg-slate-100 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
            </MotionButton>

            <MotionButton
              type="button"
              onClick={handleExportJson}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-emerald-400" />
              <span>{lang === 'ar' ? 'تصدير JSON' : 'Export JSON'}</span>
            </MotionButton>
          </div>
        </div>
      </section>

      {/* Section 1: Project Data */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white text-xs font-bold font-mono-num flex items-center justify-center">
            1
          </span>
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar' ? 'بيانات المشروع الأساسية' : 'Project Core Data'}
          </h3>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'النشاط الاقتصادي' : 'Economic Activity'}</p>
            <p className="font-bold text-[#0B192C]">{t(result.activityProfile.label, lang)}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'حجم المشروع' : 'Project Scale'}</p>
            <p className="font-bold text-[#0B192C]">{t(scaleLabel, lang)}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'رأس المال والعملة' : 'Capital & Currency'}</p>
            <p className="font-bold font-mono-num text-[#0B192C]">
              ${input.capexUsd.toLocaleString('en-US')} USD ({input.currency ?? 'USD'})
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'العمالة المباشرة المتوقعة' : 'Expected Direct Jobs'}</p>
            <p className="font-bold font-mono-num text-[#0B192C]">{input.expectedJobs}</p>
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-3.5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'طبيعة المنتجات أو الخدمات' : 'Products / Services Scope'}</p>
            <p className="font-medium text-slate-800">
              {input.productsServices?.trim()
                ? input.productsServices
                : lang === 'ar'
                  ? 'غير محدد تفصيليًا في الملف الاستثماري'
                  : 'Not explicitly specified in Investor Profile'}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <p className="text-slate-500">{lang === 'ar' ? 'الأسواق المستهدفة' : 'Target Geographic Markets'}</p>
            <p className="font-medium text-slate-800">
              {result.matchedMarkets.map((m) => t(m.label, lang)).join(' · ')}
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Investor Needs & 9 Priorities */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white text-xs font-bold font-mono-num flex items-center justify-center">
              2
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'احتياجات المستثمر وأولوياته التسع' : 'Investor Needs & 9 Weighted Priorities'}
            </h3>
          </div>
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
            <span>{t(infraLabel, lang)}</span>
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRIORITY_KEYS.map((key) => {
            const w = priorities[key];
            return (
              <div
                key={key}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <span className="text-xs font-medium text-[#0B192C]">
                  {t(UI_TEXT.priorities[key], lang)}
                </span>
                <span className="text-xs font-bold font-mono-num text-emerald-800 shrink-0">
                  {w} / 5
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Weighted Comparison Results */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white text-xs font-bold font-mono-num flex items-center justify-center">
              3
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'نتائج المقارنة المرجّحة بالأولويات' : 'Priority-Weighted Comparison Matrix'}
            </h3>
          </div>
          <div className="text-xs font-bold font-mono-num text-[#0B192C]">
            SCZone {result.sczoneTotalScore}/100 <span aria-hidden="true">·</span> JAFZA {result.jafzaTotalScore}/100
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-3 text-start font-semibold">{lang === 'ar' ? 'البُعد التحليلي' : 'Dimension'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">{lang === 'ar' ? 'الوزن' : 'Weight'}</th>
                <th className="py-2.5 px-3 text-start font-semibold">SCZone ({lang === 'ar' ? 'خام / مرجّح' : 'Raw / Weighted'})</th>
                <th className="py-2.5 px-3 text-start font-semibold">JAFZA ({lang === 'ar' ? 'خام / مرجّح' : 'Raw / Weighted'})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.weightedDimensions.map((d) => (
                <tr key={d.key} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-medium text-[#0B192C]">{t(d.label, lang)}</td>
                  <td className="py-2.5 px-3 font-mono-num text-slate-700">{d.weight}/5</td>
                  <td className="py-2.5 px-3 font-mono-num text-[#0B192C]">
                    {d.sczoneRawScore}/10 · <span className="font-bold">{d.sczoneWeightedScore}</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-emerald-800">
                    {d.jafzaRawScore}/10 · <span className="font-bold">{d.jafzaWeightedScore}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: Relevant Incentives */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white text-xs font-bold font-mono-num flex items-center justify-center">
              4
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'الحوافز ذات الصلة ومدى انطباقها' : 'Relevant Incentives & Eligibility Status'}
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            {lang === 'ar'
              ? `منطبق: ${applicableIncentives.length} · مشروط: ${conditionalIncentives.length}`
              : `Applicable: ${applicableIncentives.length} · Conditional: ${conditionalIncentives.length}`}
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-3.5">
          {result.incentiveEvaluations.map((ev) => (
            <div key={ev.incentive.id} className="border border-slate-200 rounded-xl p-4 space-y-2 text-xs bg-slate-50/50">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-600">
                  {ev.incentive.zoneId === 'sczone' ? 'SCZone' : 'JAFZA'} · {t(UI_TEXT.categories[ev.incentive.category], lang)}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#0B192C]">
                  {ev.applicability === 'applicable' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  ) : ev.applicability === 'conditional' ? (
                    <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>
                    {ev.applicability === 'applicable'
                      ? lang === 'ar'
                        ? 'منطبق'
                        : 'Applicable'
                      : ev.applicability === 'conditional'
                        ? lang === 'ar'
                          ? 'مشروط'
                          : 'Conditional'
                        : lang === 'ar'
                          ? 'غير منطبق'
                          : 'Not Applicable'}
                  </span>
                </span>
              </div>
              <p className="font-bold text-[#0B192C] text-sm">{t(ev.incentive.name, lang)}</p>
              <p className="text-slate-600 leading-relaxed">{t(ev.reason, lang)}</p>
              <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/80">
                {t(ev.incentive.legalBasis, lang)} · {ev.incentive.effectiveStart} →{' '}
                {ev.incentive.effectiveEnd === 'Ongoing' || !ev.incentive.effectiveEnd
                  ? lang === 'ar'
                    ? 'ساري'
                    : 'Ongoing'
                  : ev.incentive.effectiveEnd}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: Advantages & Restrictions */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white text-xs font-bold font-mono-num flex items-center justify-center">
            5
          </span>
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar' ? 'المميزات والقيود والاشتراطات التنظيمية' : 'Strategic Advantages & Statutory Restrictions'}
          </h3>
        </div>
        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2.5">
            <p className="font-bold text-emerald-800 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              <span>{lang === 'ar' ? 'أبرز المزايا المتحققة' : 'Key Advantages'}</span>
            </p>
            {result.primaryReasons.map((r, i) => (
              <div key={i} className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-3 space-y-1">
                <p className="font-bold text-[#0B192C]">{t(r.title, lang)}</p>
                <p className="text-slate-700 leading-relaxed">{t(r.detail, lang)}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2.5">
            <p className="font-bold text-amber-800 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>{lang === 'ar' ? 'القيود والضوابط الحاكمة' : 'Restrictions & Compliance Conditions'}</span>
            </p>
            {result.caveatsAndRisks.map((c, i) => (
              <div key={i} className="bg-amber-50/50 border border-amber-200 rounded-xl p-3 space-y-1">
                <p className="font-bold text-[#0B192C]">{t(c.title, lang)}</p>
                <p className="text-slate-700 leading-relaxed">{t(c.detail, lang)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Recommendation & Causal Rationale */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white text-xs font-bold font-mono-num flex items-center justify-center">
              6
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'التوصية الاستثمارية وأسبابها المسبّبة' : 'Investment Recommendation & Causal Rationale'}
            </h3>
          </div>
          <MotionButton
            type="button"
            onClick={() => onOpenInCalculator(result.calculatorSeed)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer no-print"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'نمذجة الجدوى' : 'Model Financials'}</span>
          </MotionButton>
        </div>

        {result.isInconclusive && result.inconclusiveReason && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{t(result.inconclusiveReason, lang)}</span>
          </div>
        )}

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold">
            <Compass className="w-4 h-4" />
            <span>{t(result.headline, lang)}</span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{t(result.executiveSummary, lang)}</p>
          <div className="grid sm:grid-cols-2 gap-3 pt-2 text-xs">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <p className="font-bold text-[#0B192C] mb-1">
                {lang === 'ar' ? 'المجمع المقترح داخل المنطقة' : 'Suggested Hub / Cluster'}
              </p>
              <p className="text-slate-600">{t(result.recommendedSubHub, lang)}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <p className="font-bold text-[#0B192C] mb-1">
                {lang === 'ar' ? 'الدور البديل أو المكمّل' : 'Complementary Role'}
              </p>
              <p className="text-slate-600">{t(result.alternativeRoleNote, lang)}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Unavailable Data & Gaps */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white text-xs font-bold font-mono-num flex items-center justify-center">
              7
            </span>
            <h3 className="text-base font-bold text-[#0B192C]">
              {lang === 'ar' ? 'البيانات غير المتاحة وفجوات الإفصاح' : 'Unavailable Data & Disclosure Gaps'}
            </h3>
          </div>
          <span className="text-xs font-mono-num font-semibold text-slate-600">
            {lang === 'ar'
              ? `اكتمال ملف المشروع: ${result.dataCompletenessPct}%`
              : `Profile Completeness: ${result.dataCompletenessPct}%`}
          </span>
        </div>

        {result.profileGaps.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5 text-xs text-amber-950">
            <p className="font-bold">
              {lang === 'ar' ? 'بيانات ناقصة في مدخلات المستثمر:' : 'Incomplete Investor Profile Inputs:'}
            </p>
            <ul className="space-y-1">
              {result.profileGaps.map((gap, idx) => (
                <li key={idx}>• {t(gap, lang)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-3.5 text-xs">
          {(result.missingDataGaps.length > 0 ? result.missingDataGaps : OFFICIAL_DATA_GAPS_REGISTRY).map(
            (gap) => (
              <div key={gap.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0B192C]">{t(gap.title, lang)}</span>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    {gap.zoneScope === 'both'
                      ? 'SCZone · JAFZA'
                      : gap.zoneScope === 'sczone'
                        ? 'SCZone'
                        : 'JAFZA'}
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">{t(gap.reason, lang)}</p>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/80">
                  <Scale className="w-3 h-3 inline me-1 text-emerald-700" />
                  {t(gap.impactOnDecision, lang)}
                </p>
              </div>
            )
          )}
        </div>
      </section>

      {/* Section 8: Official Sources & Last Verified Dates */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white text-xs font-bold font-mono-num flex items-center justify-center">
            8
          </span>
          <h3 className="text-base font-bold text-[#0B192C]">
            {lang === 'ar' ? 'المصادر الرسمية وتواريخ آخر مراجعة' : 'Official Sources & Verification Dates'}
          </h3>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {result.citedSources.map((src) => (
            <div key={src.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-semibold text-[#0B192C]">{t(src.name, lang)}</p>
                <p className="text-slate-600">{t(src.supports, lang)}</p>
              </div>
              <div className="flex items-center gap-3 text-slate-500 shrink-0">
                <span className="font-mono-num">
                  {t(UI_TEXT.common.lastVerified, lang)}: {src.lastVerified}
                </span>
                {src.url && (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold"
                  >
                    <span>{lang === 'ar' ? 'رابط رسمي' : 'Official Link'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
