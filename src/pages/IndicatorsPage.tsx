import React, { useMemo, useState } from 'react';
import { AlertCircle, Info, Printer, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion } from 'motion/react';
import { INDICATOR_OBSERVATIONS, RESEARCH_SOURCES } from '../data/researchData';
import { UI_TEXT, t } from '../i18n/translations';
import { IndicatorMetricType, Language, ZoneId } from '../types';
import { MotionButton, StaggerCard, StaggerSection } from '../components/MotionPrimitives';

interface IndicatorsPageProps {
  lang: Language;
}

export const IndicatorsPage: React.FC<IndicatorsPageProps> = ({ lang }) => {
  const [zoneFilter, setZoneFilter] = useState<'all' | ZoneId>('all');
  const [metricFilter, setMetricFilter] = useState<'all' | IndicatorMetricType>('all');
  const [periodFilter, setPeriodFilter] = useState<
    'all' | '2014-2015' | '2016-2020' | '2021-2026' | 'snapshot'
  >('all');
  const [yearFilter, setYearFilter] = useState<string>('all');

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(INDICATOR_OBSERVATIONS.map((o) => o.year))).sort(
      (a, b) => a - b
    );
    return years;
  }, []);

  const filteredObservations = useMemo(() => {
    return INDICATOR_OBSERVATIONS.filter((obs) => {
      if (zoneFilter !== 'all' && obs.zoneId !== zoneFilter) return false;
      if (metricFilter !== 'all' && obs.metricType !== metricFilter) return false;
      if (periodFilter !== 'all' && obs.periodBucket !== periodFilter) return false;
      if (yearFilter !== 'all' && String(obs.year) !== yearFilter) return false;
      return true;
    });
  }, [zoneFilter, metricFilter, periodFilter, yearFilter]);

  const usdChartData = useMemo(() => {
    return filteredObservations
      .filter(
        (o) =>
          o.valueNumeric !== null &&
          o.zoneId === 'sczone' &&
          o.metricType !== 'companies_count' &&
          o.metricType !== 'jobs_count'
      )
      .map((o) => ({
        name: o.dateLabel[lang],
        value: o.valueNumeric,
        year: o.year,
        label: o.metricLabel[lang],
      }));
  }, [filteredObservations, lang]);

  const subzoneCumulativeData = useMemo(() => {
    return INDICATOR_OBSERVATIONS.filter(
      (o) => o.metricType === 'cumulative_zone_investments' && o.valueNumeric !== null
    ).map((o) => ({
      name: o.metricLabel[lang].replace('إجمالي تراكمي — ', '').replace('Cumulative — ', ''),
      value: o.valueNumeric,
    }));
  }, [lang]);

  const resetFilters = () => {
    setZoneFilter('all');
    setMetricFilter('all');
    setPeriodFilter('all');
    setYearFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Strict Methodological Rules Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-warn-soft/80 border border-warn-line rounded-xl p-4 sm:p-5 space-y-2 text-xs sm:text-sm text-warn-ink"
      >
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-warn shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              {lang === 'ar'
                ? 'ضوابط قراءة المؤشرات'
                : 'Indicator Integrity & Methodology Rules'}
            </p>
            <ul className="list-disc list-inside space-y-1 text-xs text-warn-ink">
              <li>{t(UI_TEXT.common.partial2026Note, lang)}</li>
              <li>
                {lang === 'ar'
                  ? 'لا يجوز خلط الاستثمارات المعتمدة مبدئيًا، والعقود المؤكدة، والاستثمارات المجتذبة، وتدفقات الاستثمار الأجنبي المباشر الفعلية؛ فكل مؤشر له تعريف محاسبي مستقل.'
                  : 'Preliminary approvals, confirmed contracts, attracted investments, and actual FDI inflows are distinct definitions and are never merged.'}
              </li>
              <li>
                {lang === 'ar'
                  ? 'البيانات غير المنشورة من المصدر الرسمي (مثل تدفقات FDI الفعلية لـ SCZone منفردة أو السلاسل السنوية التفصيلية لـ JAFZA) تُعرض كغير متاحة دون استبدالها بصفر.'
                  : 'Undisclosed official series (SCZone isolated actual FDI inflows; JAFZA standalone annual breakdown) are marked unavailable rather than zero-filled.'}
              </li>
            </ul>
          </div>
        </div>
      </motion.div>

      {/* Explicit Missing / Unavailable Official Series Cards */}
      <StaggerSection className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-ink-subtle">
            {lang === 'ar'
              ? 'عقود مؤكدة في SCZone (منذ 2022/2023)'
              : 'SCZone Confirmed Contracts (since FY22/23)'}
          </p>
          <p className="text-xl font-bold text-ink font-mono-num">$12.96B</p>
          <p className="text-[11px] text-ink-muted">
            {lang === 'ar'
              ? 'نحو 380 مشروعًا · رئاسة الوزراء (ديسمبر 2025)'
              : '~380 projects · Cabinet Meeting (Dec 2025)'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-ink-subtle">
            {lang === 'ar'
              ? 'تدفقات FDI الفعلية لـ SCZone منفردة'
              : 'SCZone Isolated Actual FDI Inflows'}
          </p>
          <p className="text-base font-bold text-warn-ink">
            {t(UI_TEXT.common.noVerifiedData, lang)}
          </p>
          <p className="text-[11px] text-ink-muted">
            {lang === 'ar'
              ? 'لم تنشر الهيئة سلسلة تدفقات نقدية فعلية منفردة حتى تاريخه'
              : 'Not separately disclosed by SCZone'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-ink-subtle">
            {lang === 'ar'
              ? 'حصة JAFZA من FDI إمارة دبي'
              : 'JAFZA Share of Dubai FDI Inflows'}
          </p>
          <p className="text-xl font-bold text-success font-mono-num">~23.9%</p>
          <p className="text-[11px] text-ink-muted">
            {lang === 'ar'
              ? 'أكثر من 11,000 شركة و130,000 وظيفة (جافزا)'
              : '11,000+ companies & 130,000+ jobs (JAFZA)'}
          </p>
        </StaggerCard>

        <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-ink-subtle">
            {lang === 'ar'
              ? 'السلاسل السنوية لـ JAFZA'
              : 'JAFZA Standalone Annual Series'}
          </p>
          <p className="text-base font-bold text-warn-ink">
            {t(UI_TEXT.common.noVerifiedData, lang)}
          </p>
          <p className="text-[11px] text-ink-muted">
            {lang === 'ar'
              ? 'غير منشورة بشكل منفصل عن إحصاءات دبي الإجمالية'
              : 'Not published separately from Dubai aggregates'}
          </p>
        </StaggerCard>
      </StaggerSection>

      {/* Filters Toolbar */}
      <div className="bg-surface border border-line rounded-2xl p-5 space-y-4 no-print">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">
            {lang === 'ar'
              ? 'تصفية المؤشرات والملاحظات الزمنية'
              : 'Filter Indicators & Observations'}
          </h2>
          <div className="flex items-center gap-3">
            <MotionButton
              type="button"
              onClick={() => window.print()}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-success cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-success" />
              <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print'}</span>
            </MotionButton>
            <MotionButton
              type="button"
              onClick={resetFilters}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t(UI_TEXT.common.resetFilters, lang)}</span>
            </MotionButton>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value as 'all' | ZoneId)}
            aria-label={lang === 'ar' ? 'الدولة / المنطقة' : 'Country / Zone'}
            className="min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
          >
            <option value="all">
              {lang === 'ar' ? 'كل الدول والمناطق' : 'All Countries & Zones'}
            </option>
            <option value="sczone">
              {lang === 'ar' ? 'مصر — قناة السويس (SCZone)' : 'Egypt — SCZone'}
            </option>
            <option value="jafza">
              {lang === 'ar' ? 'الإمارات — جبل علي (JAFZA)' : 'UAE — JAFZA'}
            </option>
          </select>

          <select
            value={metricFilter}
            onChange={(e) => setMetricFilter(e.target.value as 'all' | IndicatorMetricType)}
            aria-label={lang === 'ar' ? 'نوع المؤشر' : 'Indicator Type'}
            className="min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
          >
            <option value="all">{lang === 'ar' ? 'كل المؤشرات' : 'All Indicator Types'}</option>
            <option value="confirmed_contracts">
              {lang === 'ar' ? 'الاستثمارات المتعاقد عليها' : 'Confirmed Contracts'}
            </option>
            <option value="approved_projects">
              {lang === 'ar' ? 'الاستثمارات المعتمدة / المعلنة' : 'Approved / Announced'}
            </option>
            <option value="attracted_investments">
              {lang === 'ar' ? 'الاستثمارات المجتذبة' : 'Attracted Investments'}
            </option>
            <option value="cumulative_zone_investments">
              {lang === 'ar' ? 'إجمالي تراكمي بالمناطق الفرعية' : 'Sub-Zone Cumulative'}
            </option>
            <option value="companies_count">
              {lang === 'ar' ? 'عدد الشركات' : 'Companies Count'}
            </option>
            <option value="jobs_count">{lang === 'ar' ? 'فرص العمل' : 'Employment'}</option>
            <option value="fdi_share">
              {lang === 'ar' ? 'الحصة من FDI' : 'FDI Share (%)'}
            </option>
          </select>

          <select
            value={periodFilter}
            onChange={(e) =>
              setPeriodFilter(
                e.target.value as 'all' | '2014-2015' | '2016-2020' | '2021-2026' | 'snapshot'
              )
            }
            aria-label={lang === 'ar' ? 'الفترة الزمنية' : 'Time Period'}
            className="min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
          >
            <option value="all">{lang === 'ar' ? 'كل الفترات الزمنية' : 'All Periods'}</option>
            <option value="2014-2015">2014–2015</option>
            <option value="2016-2020">2016–2020</option>
            <option value="2021-2026">2021–2026</option>
            <option value="snapshot">
              {lang === 'ar' ? 'بيانات مرجعية إجمالية' : 'Headline Benchmarks'}
            </option>
          </select>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label={lang === 'ar' ? 'السنة' : 'Year'}
            className="min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
          >
            <option value="all">{lang === 'ar' ? 'كل السنوات' : 'All Years'}</option>
            {availableYears.map((yr) => (
              <option key={yr} value={String(yr)}>
                {yr}
                {yr === 2026 ? (lang === 'ar' ? ' (جزئي)' : ' (Partial)') : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Line & Bar Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-ink">
            {lang === 'ar'
              ? 'رسم خطي: القيم المعلنة في SCZone عبر نقاط الرصد (مليار دولار)'
              : 'Line Chart: SCZone Reported Values Across Milestones (USD B)'}
          </h3>
          <p className="text-xs text-ink-subtle">
            {lang === 'ar'
              ? 'تظهر النقاط المصفاة حسب الفلتر الحالي — القيم ذات تعريفات مختلفة ولا يُحسب بينها معدل نمو.'
              : 'Displays filtered milestones — values reflect distinct definitions and do not form a uniform growth rate.'}
          </p>
          {usdChartData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-ink-subtle border border-dashed border-line rounded-lg">
              {lang === 'ar'
                ? 'لا توجد قيم مالية بالدولار مطابقة للفلتر الحالي.'
                : 'No USD investment series match the current filter.'}
            </div>
          ) : (
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={usdChartData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    angle={-15}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="B" />
                  <Tooltip
                    formatter={(v) => [
                      `$${v ?? ''}B`,
                      lang === 'ar' ? 'القيمة' : 'Value',
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#0B192C"
                    strokeWidth={2.2}
                    dot={{ r: 4, fill: '#15803D' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-ink">
            {lang === 'ar'
              ? 'رسم أعمدة: الاستثمارات التراكمية بالمناطق الصناعية الفرعية (SCZone 2026)'
              : 'Bar Chart: SCZone Sub-Zone Cumulative Investments (2026)'}
          </h3>
          <p className="text-xs text-ink-subtle">
            {lang === 'ar'
              ? 'أرقام تراكمية منذ بدء النشاط (المركز الإعلامي لمجلس الوزراء / تيدا مصر 2026).'
              : 'Cumulative since inception (Cabinet Media Center / TEDA Egypt 2026).'}
          </p>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subzoneCumulativeData}
                margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  angle={-12}
                  textAnchor="end"
                  height={50}
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="B" />
                <Tooltip
                  formatter={(v) => [
                    `$${v ?? ''}B`,
                    lang === 'ar' ? 'تراكمي' : 'Cumulative',
                  ]}
                />
                <Bar dataKey="value" fill="#15803D" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Indicator Observations Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between">
          <h3 className="text-base font-bold text-ink">
            {lang === 'ar'
              ? 'سجل المؤشرات الموثقة بالمصدر والوحدة والتعريف'
              : 'Source-Linked Economic Indicator Register'}
          </h3>
          <span className="text-xs text-ink-subtle font-mono-num">
            {filteredObservations.length}{' '}
            {lang === 'ar' ? 'سجل' : 'records'}
          </span>
        </div>

        {filteredObservations.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <AlertCircle className="w-5 h-5 text-ink-subtle mx-auto" />
            <p className="text-sm text-ink-muted">
              {t(UI_TEXT.common.noVerifiedData, lang)}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-2 border-b border-line text-xs text-ink-muted">
                  <th className="py-3 px-4 text-start font-semibold">
                    {lang === 'ar' ? 'المنطقة / الفترة' : 'Zone / Date'}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold">
                    {lang === 'ar' ? 'المؤشر والتعريف الدقيق' : 'Indicator & Exact Definition'}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold">
                    {lang === 'ar' ? 'القيمة والوحدة' : 'Value & Unit'}
                  </th>
                  <th className="py-3 px-4 text-start font-semibold">
                    {lang === 'ar' ? 'المصدر والتحفظ المنهجي' : 'Source & Caveat'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {filteredObservations.map((obs) => {
                  const src = RESEARCH_SOURCES[obs.sourceId];
                  return (
                    <tr key={obs.id} className="hover:bg-surface-2/70 align-top">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-semibold text-ink">
                          {obs.zoneId === 'sczone' ? 'SCZone' : 'JAFZA'}
                        </p>
                        <p className="text-xs text-ink-subtle font-mono-num mt-0.5">
                          {t(obs.dateLabel, lang)}
                        </p>
                        {obs.isPartialYear && (
                          <p className="text-[11px] font-semibold text-warn mt-1">
                            {lang === 'ar' ? 'بيانات جزئية 2026' : 'Partial 2026'}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 space-y-1 max-w-sm">
                        <p className="font-semibold text-ink">
                          {t(obs.metricLabel, lang)}
                        </p>
                        <p className="text-xs text-ink-muted leading-relaxed">
                          {t(obs.definition, lang)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-ink font-mono-num">
                          {t(obs.displayValue, lang)}
                        </p>
                        <p className="text-xs text-ink-subtle mt-0.5">{t(obs.unit, lang)}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs space-y-1 max-w-sm">
                        <p className="font-medium text-ink-muted">
                          {src ? t(src.name, lang) : '—'}
                        </p>
                        <p className="text-ink-subtle leading-relaxed">
                          {t(obs.caveat, lang)}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
