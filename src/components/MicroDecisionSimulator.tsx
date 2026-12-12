import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator as CalculatorIcon,
  FlaskConical,
  Info,
  Minus,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import { evaluateMicroInvestorOptions } from '../engine/decisionEngine';
import { t } from '../i18n/translations';
import type { CurrencyCode, Language, MicroInvestorInput } from '../types';

interface MicroDecisionSimulatorProps {
  lang: Language;
}

/**
 * Each vehicle keeps the tax treatment the platform already documents for it.
 * A vehicle with no documented rate gets `ratePct: null` and says so in its row
 * instead of quietly inheriting someone else's number.
 */
const DOCUMENTED_TAX: Record<
  string,
  { ratePct: number | null; ar: string; en: string }
> = {
  egypt_bank_cds: {
    ratePct: 0,
    ar: 'معفاة (0%) — عوائد شهادات الأفراد معفاة من ضريبة الدخل',
    en: 'Exempt (0%) - individual CD interest is income-tax exempt',
  },
  egypt_tbills: {
    ratePct: 20,
    ar: 'قطعية 20% تُخصم من المنبع',
    en: '20% final withholding, deducted at source',
  },
  uae_retail_regulated: {
    ratePct: 0,
    ar: '0% — لا ضريبة دخل شخصي على الأفراد في الإمارات',
    en: '0% - no UAE personal income tax',
  },
  fra_mutual_funds: {
    ratePct: null,
    ar: 'المعاملة تختلف حسب نوع الصندوق (نقدي / أسهم / ذهب) — مفيش نسبة واحدة موثقة',
    en: 'Varies by fund type (money market / equity / gold) - no single documented rate',
  },
  regulated_gold: {
    ratePct: null,
    ar: 'مفيش نسبة ضريبة دخل موثقة على الذهب كأصل حفظ قيمة',
    en: 'No documented income-tax rate on gold as a store of value',
  },
  msmeda_micro_enterprise: {
    ratePct: null,
    ar: 'ضريبة مبسطة على رقم الأعمال بعد الترخيص — مفيش نسبة موثقة قبل الترخيص',
    en: 'Simplified turnover tax after registration - no documented rate before it',
  },
};

interface SimulationRow {
  channelId: string;
  channelName: string;
  regulator: string;
  minAmountNote: string;
  fitScore: number;
  taxRatePct: number | null;
  taxLabel: string;
  endingValue: number;
  netGain: number;
  taxAmount: number;
  realEndingValue: number | null;
  monthlyIncome: number;
}

interface SimulationRun {
  budget: number;
  currency: CurrencyCode;
  months: number;
  ratePct: number;
  inflationPct: number | null;
  rows: SimulationRow[];
}

const parseNum = (raw: string): number | null => {
  if (raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

const fmt = (value: number): string =>
  value.toLocaleString('en-US', { maximumFractionDigits: 0 });

/**
 * A real simulator for the small/beginner track: it takes the investor's own
 * numbers, computes an outcome for every regulated vehicle using that vehicle's
 * own documented tax treatment, and can be varied and re-run. The annual rate is
 * the investor's shared assumption; nothing here borrows a rate from anywhere.
 */
export const MicroDecisionSimulator: React.FC<MicroDecisionSimulatorProps> = ({ lang }) => {
  const { microProfile, setMicroProfile } = useInvestorProfile();

  const [budgetDraft, setBudgetDraft] = useState<string>(
    microProfile.budgetAmount > 0 ? String(microProfile.budgetAmount) : ''
  );
  const [currency, setCurrency] = useState<CurrencyCode>(microProfile.currency);
  const [monthsDraft, setMonthsDraft] = useState<string>('12');
  const [rateDraft, setRateDraft] = useState<string>('');
  const [inflationDraft, setInflationDraft] = useState<string>('');

  const [run, setRun] = useState<SimulationRun | null>(null);
  const [previousRun, setPreviousRun] = useState<SimulationRun | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const budget = parseNum(budgetDraft);
  const months = parseNum(monthsDraft);
  const ratePct = parseNum(rateDraft);
  const inflationPct = parseNum(inflationDraft);

  const canRun =
    budget !== null && budget > 0 && months !== null && months > 0 && ratePct !== null;

  const eligibilityProfile = useMemo<MicroInvestorInput>(
    () => ({
      ...microProfile,
      budgetAmount: budget ?? 0,
      currency,
    }),
    [budget, currency, microProfile]
  );

  const evaluations = useMemo(
    () => evaluateMicroInvestorOptions(eligibilityProfile),
    [eligibilityProfile]
  );

  const simulate = useCallback(() => {
    setNotice(null);
    if (!canRun || budget === null || months === null || ratePct === null) {
      setNotice(
        lang === 'ar'
          ? 'محتاج المبلغ والمدة والمعدل السنوي الافتراضي قبل ما المحاكي يشتغل. مفيش معدل محفوظ في المنصة، والمعدل بيتحدد منك.'
          : 'The simulator needs the amount, the horizon and an assumed annual rate. No rate is stored in the platform; you set it.'
      );
      return;
    }

    const years = months / 12;
    const growth = Math.pow(1 + ratePct / 100, years);
    const inflationFactor =
      inflationPct !== null && inflationPct > -100
        ? Math.pow(1 + inflationPct / 100, years)
        : null;

    const rows: SimulationRow[] = evaluations
      .filter((ev) => ev.eligibleForBudget)
      .map((ev) => {
        const tax = DOCUMENTED_TAX[ev.channel.id] ?? {
          ratePct: null,
          ar: 'مفيش معاملة ضريبية موثقة للأداة دي',
          en: 'No documented tax treatment for this vehicle',
        };
        const endingValue = budget * growth;
        const grossGain = endingValue - budget;
        const taxAmount =
          tax.ratePct !== null && grossGain > 0 ? (grossGain * tax.ratePct) / 100 : 0;
        const netEnding = endingValue - taxAmount;
        return {
          channelId: ev.channel.id,
          channelName: t(ev.channel.name, lang),
          regulator: t(ev.channel.regulator, lang),
          minAmountNote: t(ev.channel.minAmountNote, lang),
          fitScore: ev.fitScore,
          taxRatePct: tax.ratePct,
          taxLabel: lang === 'ar' ? tax.ar : tax.en,
          endingValue: netEnding,
          netGain: netEnding - budget,
          taxAmount,
          realEndingValue: inflationFactor ? netEnding / inflationFactor : null,
          monthlyIncome: (netEnding - budget) / months,
        };
      })
      .sort((a, b) => b.fitScore - a.fitScore);

    const nextRun: SimulationRun = {
      budget,
      currency,
      months,
      ratePct,
      inflationPct,
      rows,
    };

    setPreviousRun(run);
    setRun(nextRun);
    setMicroProfile((prev) => ({ ...prev, budgetAmount: budget, currency }));
  }, [budget, canRun, currency, evaluations, inflationPct, lang, microProfile, months, ratePct, run, setMicroProfile]);

  const adjustRate = (delta: number) => {
    const current = ratePct ?? 0;
    const next = Math.max(0, Math.min(60, current + delta));
    setRateDraft(String(Number(next.toFixed(2))));
  };

  const adjustMonths = (delta: number) => {
    const current = months ?? 12;
    const next = Math.max(1, Math.min(360, current + delta));
    setMonthsDraft(String(next));
  };

  const reset = () => {
    setBudgetDraft(microProfile.budgetAmount > 0 ? String(microProfile.budgetAmount) : '');
    setCurrency(microProfile.currency);
    setMonthsDraft('12');
    setRateDraft('');
    setInflationDraft('');
    setRun(null);
    setPreviousRun(null);
    setNotice(null);
  };

  const maxEnding = run && run.rows.length > 0 ? Math.max(...run.rows.map((r) => r.endingValue)) : 0;

  const baselineByChannel = useMemo(() => {
    const map = new Map<string, number>();
    previousRun?.rows.forEach((row) => map.set(row.channelId, row.endingValue));
    return map;
  }, [previousRun]);

  return (
    <section className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-start gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 inline-flex items-center justify-center shrink-0">
              <FlaskConical className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'محاكي القرار — تشغيل فعلي على أرقامك' : 'Decision Simulator - a real run on your numbers'}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed">
                {lang === 'ar'
                  ? 'غيّر المبلغ أو المدة أو المعدل، وشغّل المحاكاة، وشوف النتيجة المحسوبة لكل وعاء مرخّص بمعاملته الضريبية الموثقة.'
                  : 'Change the amount, the horizon or the rate, run it, and see a computed outcome per regulated vehicle using that vehicle’s documented tax treatment.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0B192C] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {lang === 'ar' ? 'المبلغ (رأس المال)' : 'Amount (capital)'}
            </label>
            <input
              type="number"
              min={0}
              inputMode="decimal"
              value={budgetDraft}
              onChange={(e) => setBudgetDraft(e.target.value)}
              placeholder={lang === 'ar' ? 'مثلاً 10000' : 'e.g. 10000'}
              className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {lang === 'ar' ? 'العملة' : 'Currency'}
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
            >
              <option value="EGP">EGP</option>
              <option value="AED">AED</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {lang === 'ar' ? 'المدة (بالشهور)' : 'Horizon (months)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                inputMode="numeric"
                value={monthsDraft}
                onChange={(e) => setMonthsDraft(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
              />
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => adjustMonths(-6)}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label={lang === 'ar' ? 'أقل 6 شهور' : 'Minus 6 months'}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustMonths(6)}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label={lang === 'ar' ? 'أكثر 6 شهور' : 'Plus 6 months'}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {lang === 'ar' ? 'معدل العائد السنوي الافتراضي (%)' : 'Assumed annual rate (%)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                step={0.25}
                inputMode="decimal"
                value={rateDraft}
                onChange={(e) => setRateDraft(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتبه أنت' : 'You set it'}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
              />
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => adjustRate(-1)}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label={lang === 'ar' ? 'أنقص 1%' : 'Minus 1%'}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustRate(1)}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label={lang === 'ar' ? 'زيد 1%' : 'Plus 1%'}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {lang === 'ar' ? 'التضخم السنوي (%) — اختياري' : 'Annual inflation (%) - optional'}
            </label>
            <input
              type="number"
              step={0.5}
              inputMode="decimal"
              value={inflationDraft}
              onChange={(e) => setInflationDraft(e.target.value)}
              placeholder={lang === 'ar' ? 'لسنبة القيمة الحقيقية' : 'For real value'}
              className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
            />
          </div>
          <div className="flex items-end">
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {lang === 'ar'
                ? 'الضريبة مش مدخل هنا: كل وعاء بياخد معاملته الموثقة هو، واللي ملهاش نسبة موثقة بيظهر كده في صفه.'
                : 'Tax is not an input here: each vehicle uses its own documented treatment, and a vehicle without a documented rate says so in its row.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={simulate}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] text-sm font-bold cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>{lang === 'ar' ? 'شغّل المحاكاة' : 'Run the simulation'}</span>
          </button>
          {run && (
            <p className="text-[11px] text-slate-500 font-mono-num">
              {lang === 'ar' ? 'آخر تشغيل: ' : 'Last run: '}
              {fmt(run.budget)} {run.currency} · {run.months} {lang === 'ar' ? 'شهر' : 'months'} ·{' '}
              {run.ratePct}%
            </p>
          )}
        </div>

        {notice && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed">
            {notice}
          </p>
        )}

        <p className="text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          <span>
            {lang === 'ar'
              ? 'طريقة الحساب: المبلغ × (1 + المعدل السنوي)^(المدة بالسنين)، وبعدها بتتخصم ضريبة الوعاء الموثقة من المكسب، وبعدها القيمة بتتقسم على معامل التضخم لو أدخلته. النتيجة تقدير حسابي على افتراضاتك، مش عائد مضمون ولا رقم منشور.'
              : 'Method: amount x (1 + annual rate)^(horizon in years), then the vehicle’s documented tax is deducted from the gain, then the value is divided by the inflation factor if you entered one. The result is an arithmetic estimate on your own assumptions, not a guaranteed return and not a published figure.'}
          </span>
        </p>
      </div>

      {run && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0B192C]">
              {lang === 'ar' ? 'النتيجة المحسوبة لكل وعاء مرخّص' : 'Computed outcome per regulated vehicle'}
            </h3>
            <span className="text-[11px] text-amber-700 font-bold">
              {lang === 'ar' ? 'تقدير محسوب — ليس عائدًا مضمونًا' : 'Computed estimate - not a guaranteed return'}
            </span>
          </div>
          {run.rows.length === 0 ? (
            <p className="p-5 text-xs text-slate-600">
              {lang === 'ar'
                ? 'مفيش وعاء مرخّص بيقبل المبلغ ده. جرّب مبلغ أكبر أو راجع الحد الأدنى لكل أداة في صفحة المستشار.'
                : 'No regulated vehicle accepts this amount. Try a larger amount, or check each vehicle minimum on the advisor page.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2 px-3.5 text-start font-semibold">
                      {lang === 'ar' ? 'الوعاء' : 'Vehicle'}
                    </th>
                    <th className="py-2 px-3.5 text-start font-semibold">
                      {lang === 'ar' ? 'المعاملة الضريبية الموثقة' : 'Documented tax treatment'}
                    </th>
                    <th className="py-2 px-3.5 text-end font-semibold">
                      {lang === 'ar' ? 'ملاءمة' : 'Fit'}
                    </th>
                    <th className="py-2 px-3.5 text-end font-semibold">
                      {lang === 'ar' ? 'القيمة المتوقعة' : 'Projected value'}
                    </th>
                    <th className="py-2 px-3.5 text-end font-semibold">
                      {lang === 'ar' ? 'صافي المكسب' : 'Net gain'}
                    </th>
                    <th className="py-2 px-3.5 text-end font-semibold">
                      {lang === 'ar' ? 'الضريبة' : 'Tax'}
                    </th>
                    {run.inflationPct !== null && (
                      <th className="py-2 px-3.5 text-end font-semibold">
                        {lang === 'ar' ? 'القيمة الحقيقية' : 'Real value'}
                      </th>
                    )}
                    <th className="py-2 px-3.5 text-end font-semibold">
                      {lang === 'ar' ? 'شهريًا' : 'Per month'}
                    </th>
                    {previousRun && (
                      <th className="py-2 px-3.5 text-end font-semibold">
                        {lang === 'ar' ? 'الفرق عن التشغيل السابق' : 'vs previous run'}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {run.rows.map((row) => {
                    const baseline = baselineByChannel.get(row.channelId);
                    const delta = baseline !== undefined ? row.endingValue - baseline : null;
                    return (
                      <tr key={row.channelId} className="border-b border-slate-100 last:border-0">
                        <td className="py-2.5 px-3.5">
                          <p className="font-bold text-[#0B192C]">{row.channelName}</p>
                          <p className="text-[11px] text-slate-500">
                            {row.regulator} · {row.minAmountNote}
                          </p>
                          <div className="mt-1 h-1.5 w-full max-w-[160px] bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600"
                              style={{
                                width: `${maxEnding > 0 ? Math.max(2, (row.endingValue / maxEnding) * 100) : 0}%`,
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 text-[11px] text-slate-600 max-w-[240px] leading-relaxed">
                          {row.taxRatePct !== null && (
                            <span className="inline-block mb-0.5 px-1.5 py-0.5 rounded bg-slate-100 font-mono-num font-bold text-[#0B192C]">
                              {row.taxRatePct}%
                            </span>
                          )}
                          <span className={row.taxRatePct !== null ? ' block' : 'block text-amber-800'}>
                            {row.taxLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-end font-mono-num text-slate-600">
                          {row.fitScore}/100
                        </td>
                        <td
                          dir="ltr"
                          className="py-2.5 px-3.5 text-end font-mono-num font-bold text-[#0B192C]"
                        >
                          {fmt(row.endingValue)} {run.currency}
                        </td>
                        <td
                          dir="ltr"
                          className={`py-2.5 px-3.5 text-end font-mono-num font-bold ${
                            row.netGain >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {row.netGain >= 0 ? '+' : ''}
                          {fmt(row.netGain)}
                        </td>
                        <td dir="ltr" className="py-2.5 px-3.5 text-end font-mono-num text-slate-600">
                          {row.taxRatePct !== null ? fmt(row.taxAmount) : '—'}
                        </td>
                        {run.inflationPct !== null && (
                          <td dir="ltr" className="py-2.5 px-3.5 text-end font-mono-num text-slate-600">
                            {row.realEndingValue !== null ? fmt(row.realEndingValue) : '—'}
                          </td>
                        )}
                        <td dir="ltr" className="py-2.5 px-3.5 text-end font-mono-num text-slate-600">
                          {fmt(row.monthlyIncome)}
                        </td>
                        {previousRun && (
                          <td
                            dir="ltr"
                            className={`py-2.5 px-3.5 text-end font-mono-num ${
                              delta === null
                                ? 'text-slate-400'
                                : delta >= 0
                                  ? 'text-emerald-700'
                                  : 'text-red-700'
                            }`}
                          >
                            {delta === null
                              ? lang === 'ar'
                                ? 'مش في التشغيل السابق'
                                : 'not in previous run'
                              : `${delta >= 0 ? '+' : ''}${fmt(delta)}`}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-5 py-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {lang === 'ar'
                ? 'الأرقام دي محسوبة من مدخلاتك أنت. الأوعية اللي ليها نفس المعاملة الضريبية هتطلع بنفس القيمة لأن معدل العائد افتراض واحد كتبته أنت — والاختلاف بينها في الحد الأدنى والملاءمة والضريبة الموثقة. غيّر المعدل أو المدة وهتتغير.'
                : 'These figures are computed from your own inputs. Vehicles that share a tax treatment show the same value because the rate is one assumption you set - what differs is their minimum, their fit and their documented tax. Change the rate or the horizon and they change.'}
            </span>
          </div>
        </div>
      )}

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-start gap-2.5 text-[11px] text-slate-600 leading-relaxed">
        <CalculatorIcon className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <span>
          {lang === 'ar'
            ? 'لو عايز أرقام حاسبة العائد بالتفصيل (قبل/بعد الضريبة والقيمة الحقيقية) افتح «حاسبة العائد والتضخم» من صفحة المستشار، وهي نفس الأرقام اللي المحاكي بيبني عليها.'
            : 'For the full yield calculator (gross, after tax and real value) open the yield calculator from the advisor page; the simulator builds on the same numbers.'}
        </span>
      </div>
    </section>
  );
};
