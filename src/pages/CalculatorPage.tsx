import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  BookmarkPlus,
  Calculator,
  CheckCircle2,
  Download,
  GitCompareArrows,
  LogIn,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import {
  saveUserProject,
  updateUserProject,
  type SavedProjectRecord,
} from '../firebase';
import { CalculatorSeedConfig, Language, PageId, ZoneId } from '../types';
import {
  AnimatedIconBadge,
  AnimatedNumber,
  MotionButton,
  SmoothCollapse,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';

interface CalculatorPageProps {
  lang: Language;
  loadedProject?: SavedProjectRecord | null;
  onProjectSaved?: (proj: SavedProjectRecord) => void;
  seedConfig?: { config: CalculatorSeedConfig; seq: number } | null;
  onNavigate?: (page: PageId) => void;
}

type CurrencyCode = 'USD' | 'EGP' | 'AED';
type CalcMode = 'single' | 'compare_hubs';

interface YearlyCashFlow {
  year: number;
  revenue: number;
  opex: number;
  ebitda: number;
  tax: number;
  taxSaved: number;
  netCashFlow: number;
  discountedCashFlow: number;
  cumulativeCashFlow: number;
  cumulativeDiscounted: number;
}

interface SimulationResult {
  isValid: true;
  capex: number;
  npv: number;
  roiPct: number;
  irrPct: number | null;
  simplePayback: number | null;
  discountedPayback: number | null;
  totalNetCashInflows: number;
  totalTaxPaid: number;
  totalTaxSaved: number;
  effectiveTaxRatePct: number;
  schedule: YearlyCashFlow[];
}

function calculateIRR(cashFlows: number[]): number | null {
  if (cashFlows.length < 2) return null;
  const hasNeg = cashFlows.some((c) => c < 0);
  const hasPos = cashFlows.some((c) => c > 0);
  if (!hasNeg || !hasPos) return null;

  const npvAt = (rate: number) =>
    cashFlows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + rate, t), 0);

  let low = -0.95;
  let high = 5.0;
  let fLow = npvAt(low);
  let fHigh = npvAt(high);

  if (fLow * fHigh > 0) {
    high = 20.0;
    fHigh = npvAt(high);
    if (fLow * fHigh > 0) return null;
  }

  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    const fMid = npvAt(mid);
    if (Math.abs(fMid) < 1e-6) return mid * 100;
    if (fLow * fMid < 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }
  return ((low + high) / 2) * 100;
}

function simulateCashFlows(params: {
  capex: number;
  rev0: number;
  opex0: number;
  gRev: number;
  gOpex: number;
  years: number;
  discountRate: number;
  taxRate: number;
  useSectorAShield: boolean;
}): SimulationResult {
  const { capex, rev0, opex0, gRev, gOpex, years, discountRate, taxRate, useSectorAShield } = params;
  const schedule: YearlyCashFlow[] = [];
  let cumCF = -capex;
  let cumDiscCF = -capex;
  let simplePayback: number | null = null;
  let discountedPayback: number | null = null;
  // Law 72/2017 Sector A: 50% of CAPEX deductible from taxable profits over Years 1-7 (capped at 80% paid-up capital)
  let remainingShield = useSectorAShield ? Math.min(capex * 0.5, capex * 0.8) : 0;
  let totalEbitdaPos = 0;

  for (let y = 1; y <= years; y++) {
    const revenue = rev0 * Math.pow(1 + gRev, y - 1);
    const opex = opex0 * Math.pow(1 + gOpex, y - 1);
    const ebitda = revenue - opex;
    if (ebitda > 0) totalEbitdaPos += ebitda;

    const shieldUsed =
      useSectorAShield && y <= 7 && ebitda > 0 && remainingShield > 0
        ? Math.min(ebitda, remainingShield)
        : 0;
    remainingShield -= shieldUsed;

    const taxableProfit = ebitda > 0 ? Math.max(0, ebitda - shieldUsed) : 0;
    const tax = taxableProfit * taxRate;
    const taxSaved = shieldUsed * taxRate;
    const netCashFlow = ebitda - tax;
    const discountedCashFlow = netCashFlow / Math.pow(1 + discountRate, y);

    const prevCum = cumCF;
    const prevDisc = cumDiscCF;
    cumCF += netCashFlow;
    cumDiscCF += discountedCashFlow;

    if (simplePayback === null && cumCF >= 0 && netCashFlow > 0) {
      simplePayback = y - 1 + Math.abs(prevCum) / netCashFlow;
    }
    if (discountedPayback === null && cumDiscCF >= 0 && discountedCashFlow > 0) {
      discountedPayback = y - 1 + Math.abs(prevDisc) / discountedCashFlow;
    }

    schedule.push({
      year: y,
      revenue,
      opex,
      ebitda,
      tax,
      taxSaved,
      netCashFlow,
      discountedCashFlow,
      cumulativeCashFlow: cumCF,
      cumulativeDiscounted: cumDiscCF,
    });
  }

  const totalNetCashInflows = schedule.reduce((s, row) => s + row.netCashFlow, 0);
  const totalDiscountedInflows = schedule.reduce((s, row) => s + row.discountedCashFlow, 0);
  const totalTaxPaid = schedule.reduce((s, row) => s + row.tax, 0);
  const totalTaxSaved = schedule.reduce((s, row) => s + row.taxSaved, 0);
  const effectiveTaxRatePct = totalEbitdaPos > 0 ? (totalTaxPaid / totalEbitdaPos) * 100 : 0;
  const npv = totalDiscountedInflows - capex;
  const roiPct = ((totalNetCashInflows - capex) / capex) * 100;
  const irrPct = calculateIRR([-capex, ...schedule.map((row) => row.netCashFlow)]);

  return {
    isValid: true,
    capex,
    npv,
    roiPct,
    irrPct,
    simplePayback,
    discountedPayback,
    totalNetCashInflows,
    totalTaxPaid,
    totalTaxSaved,
    effectiveTaxRatePct,
    schedule,
  };
}

function fmtAxisCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}K`;
  return String(Math.round(value));
}

export const CalculatorPage: React.FC<CalculatorPageProps> = ({
  lang,
  loadedProject,
  onProjectSaved,
  seedConfig,
  onNavigate,
}) => {
  const { user, refreshWorkspaceData } = useAuth();

  const [calcMode, setCalcMode] = useState<CalcMode>('single');
  const [nameDirty, setNameDirty] = useState(false);
  const [sectorDirty, setSectorDirty] = useState(false);

  const [projectName, setProjectName] = useState(
    lang === 'ar' ? 'مشروع صناعي لوجستي افتراضي' : 'Virtual Industrial Logistics Project'
  );
  const [zoneId, setZoneId] = useState<ZoneId>('sczone');
  const [sector, setSector] = useState(
    lang === 'ar' ? 'الطاقة الخضراء واللوجستيات' : 'Green Energy & Logistics'
  );
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [initialInvestment, setInitialInvestment] = useState<string>('5000000');
  const [annualRevenue, setAnnualRevenue] = useState<string>('2900000');
  const [annualOpex, setAnnualOpex] = useState<string>('1560000');
  const [revenueGrowthPct, setRevenueGrowthPct] = useState<string>('5');
  const [opexGrowthPct, setOpexGrowthPct] = useState<string>('3');
  const [durationYears, setDurationYears] = useState<string>('7');
  const [discountRatePct, setDiscountRatePct] = useState<string>('12');
  const [taxRatePct, setTaxRatePct] = useState<string>('22.5');
  const [sectorAShieldEnabled, setSectorAShieldEnabled] = useState<boolean>(true);
  const [jafzaCompareRatePct, setJafzaCompareRatePct] = useState<'0' | '9'>('0');
  const [currencySwitchWarn, setCurrencySwitchWarn] = useState<CurrencyCode | null>(null);
  const [showEquations, setShowEquations] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!nameDirty && !loadedProject && !seedConfig) {
      setProjectName(
        lang === 'ar' ? 'مشروع صناعي لوجستي افتراضي' : 'Virtual Industrial Logistics Project'
      );
    }
    if (!sectorDirty && !loadedProject && !seedConfig) {
      setSector(lang === 'ar' ? 'الطاقة الخضراء واللوجستيات' : 'Green Energy & Logistics');
    }
  }, [lang, nameDirty, sectorDirty, loadedProject, seedConfig]);

  useEffect(() => {
    if (!loadedProject) return;
    setNameDirty(true);
    setSectorDirty(true);
    setProjectName(loadedProject.name);
    setZoneId(loadedProject.zoneId);
    setSector(loadedProject.sector);
    setCurrency(loadedProject.currency);
    setInitialInvestment(String(loadedProject.initialInvestment));
    setAnnualRevenue(String(loadedProject.annualRevenue));
    setAnnualOpex(String(loadedProject.annualOpex));
    setRevenueGrowthPct(String(loadedProject.revenueGrowthPct));
    setOpexGrowthPct(String(loadedProject.opexGrowthPct));
    setDurationYears(String(loadedProject.durationYears));
    setDiscountRatePct(String(loadedProject.discountRatePct));
    setTaxRatePct(String(loadedProject.taxRatePct));
    setSectorAShieldEnabled(loadedProject.zoneId === 'sczone' && loadedProject.taxRatePct >= 15);
    setCurrencySwitchWarn(null);
    setSaveNotice(
      lang === 'ar'
        ? `تم تحميل مشروع «${loadedProject.name}» من محفظتك. يمكنك تعديله وتحديثه مباشرة.`
        : `Loaded "${loadedProject.name}" from your portfolio. You can update it in place or save a copy.`
    );
  }, [loadedProject, lang]);

  useEffect(() => {
    if (!seedConfig) return;
    const { config } = seedConfig;
    setNameDirty(true);
    setSectorDirty(true);
    setProjectName(config.name);
    setZoneId(config.zoneId);
    setSector(config.sector);
    setCurrency(config.currency);
    setInitialInvestment(String(config.initialInvestment));
    if (typeof config.suggestedAnnualRevenue === 'number') {
      setAnnualRevenue(String(config.suggestedAnnualRevenue));
    }
    if (typeof config.suggestedAnnualOpex === 'number') {
      setAnnualOpex(String(config.suggestedAnnualOpex));
    }
    if (typeof config.suggestedDurationYears === 'number') {
      setDurationYears(String(config.suggestedDurationYears));
    }
    setTaxRatePct(String(config.taxRatePct));
    setSectorAShieldEnabled(
      typeof config.useSectorAShield === 'boolean'
        ? config.useSectorAShield
        : config.zoneId === 'sczone'
    );
    setCurrencySwitchWarn(null);
    setSaveNotice(
      lang === 'ar'
        ? `تم نقل معطيات «${config.name}» وتقديرات الإيرادات والتشغيل المبدئية (${config.zoneId === 'sczone' ? 'SCZone' : 'JAFZA'}) بنجاح.`
        : `Pre-filled "${config.name}" with proportional CAPEX, Revenue, OpEx, and ${config.zoneId.toUpperCase()} tax structure.`
    );
  }, [seedConfig, lang]);

  const handleZoneChange = (nextZone: ZoneId) => {
    setZoneId(nextZone);
    if (nextZone === 'sczone') {
      setTaxRatePct('22.5');
      setSectorAShieldEnabled(true);
    } else {
      setTaxRatePct('0');
      setSectorAShieldEnabled(false);
    }
  };

  const handleCurrencyChange = (nextCur: CurrencyCode) => {
    if (nextCur !== currency) {
      setCurrency(nextCur);
      setCurrencySwitchWarn(nextCur);
    }
  };

  const numericInputs = useMemo(() => {
    const capex = Number(initialInvestment);
    const rev0 = Number(annualRevenue);
    const opex0 = Number(annualOpex);
    const gRev = Number(revenueGrowthPct) / 100;
    const gOpex = Number(opexGrowthPct) / 100;
    const years = Math.floor(Number(durationYears));
    const discountRate = Number(discountRatePct) / 100;
    const taxRate = Number(taxRatePct) / 100;

    const isValid =
      Number.isFinite(capex) &&
      capex > 0 &&
      Number.isFinite(rev0) &&
      rev0 >= 0 &&
      Number.isFinite(opex0) &&
      opex0 >= 0 &&
      Number.isFinite(gRev) &&
      Number(revenueGrowthPct) >= -50 &&
      Number(revenueGrowthPct) <= 200 &&
      Number.isFinite(gOpex) &&
      Number(opexGrowthPct) >= -50 &&
      Number(opexGrowthPct) <= 200 &&
      Number.isFinite(years) &&
      years >= 1 &&
      years <= 25 &&
      Number.isFinite(discountRate) &&
      discountRate >= 0 &&
      discountRate <= 1 &&
      Number.isFinite(taxRate) &&
      taxRate >= 0 &&
      taxRate <= 0.6;

    return { isValid, capex, rev0, opex0, gRev, gOpex, years, discountRate, taxRate };
  }, [
    initialInvestment,
    annualRevenue,
    annualOpex,
    revenueGrowthPct,
    opexGrowthPct,
    durationYears,
    discountRatePct,
    taxRatePct,
  ]);

  const parsed = useMemo<SimulationResult | { isValid: false }>(() => {
    if (!numericInputs.isValid) return { isValid: false };
    return simulateCashFlows({
      capex: numericInputs.capex,
      rev0: numericInputs.rev0,
      opex0: numericInputs.opex0,
      gRev: numericInputs.gRev,
      gOpex: numericInputs.gOpex,
      years: numericInputs.years,
      discountRate: numericInputs.discountRate,
      taxRate: numericInputs.taxRate,
      useSectorAShield: zoneId === 'sczone' && sectorAShieldEnabled,
    });
  }, [numericInputs, zoneId, sectorAShieldEnabled]);

  const dualHubComparison = useMemo(() => {
    if (!numericInputs.isValid) return null;
    const scz = simulateCashFlows({
      capex: numericInputs.capex,
      rev0: numericInputs.rev0,
      opex0: numericInputs.opex0,
      gRev: numericInputs.gRev,
      gOpex: numericInputs.gOpex,
      years: numericInputs.years,
      discountRate: numericInputs.discountRate,
      taxRate: 0.225,
      useSectorAShield: true,
    });
    const jaf = simulateCashFlows({
      capex: numericInputs.capex,
      rev0: numericInputs.rev0,
      opex0: numericInputs.opex0,
      gRev: numericInputs.gRev,
      gOpex: numericInputs.gOpex,
      years: numericInputs.years,
      discountRate: numericInputs.discountRate,
      taxRate: jafzaCompareRatePct === '9' ? 0.09 : 0,
      useSectorAShield: false,
    });

    const chartData = scz.schedule.map((row, idx) => ({
      year: row.year,
      sczoneCum: Math.round(row.cumulativeCashFlow),
      jafzaCum: Math.round(jaf.schedule[idx]?.cumulativeCashFlow ?? 0),
    }));

    return { scz, jaf, chartData };
  }, [numericInputs, jafzaCompareRatePct]);

  const fmtMoney = (val: number) =>
    `${currency} ${val.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

  const resetDefaults = () => {
    setNameDirty(false);
    setSectorDirty(false);
    setProjectName(
      lang === 'ar' ? 'مشروع صناعي لوجستي افتراضي' : 'Virtual Industrial Logistics Project'
    );
    setZoneId('sczone');
    setSector(lang === 'ar' ? 'الطاقة الخضراء واللوجستيات' : 'Green Energy & Logistics');
    setCurrency('USD');
    setInitialInvestment('5000000');
    setAnnualRevenue('2900000');
    setAnnualOpex('1560000');
    setRevenueGrowthPct('5');
    setOpexGrowthPct('3');
    setDurationYears('7');
    setDiscountRatePct('12');
    setTaxRatePct('22.5');
    setSectorAShieldEnabled(true);
    setCurrencySwitchWarn(null);
    setSaveNotice(null);
    setSaveError(null);
  };

  const buildProjectPayload = () => {
    if (!parsed.isValid) return null;
    return {
      name: projectName,
      zoneId,
      sector,
      currency,
      initialInvestment: parsed.capex,
      annualRevenue: Number(annualRevenue),
      annualOpex: Number(annualOpex),
      revenueGrowthPct: Number(revenueGrowthPct),
      opexGrowthPct: Number(opexGrowthPct),
      durationYears: Math.round(Number(durationYears)),
      discountRatePct: Number(discountRatePct),
      taxRatePct: Number(taxRatePct),
      npv: parsed.npv,
      roiPct: parsed.roiPct,
      irrPct: parsed.irrPct,
      simplePayback: parsed.simplePayback,
    };
  };

  const canUpdateInPlace = Boolean(loadedProject && loadedProject.status === 'active');

  const handleSaveScenario = async (mode: 'new' | 'update' = 'new') => {
    setSaveError(null);
    setSaveNotice(null);
    if (!user) {
      onNavigate?.('account');
      return;
    }
    const payload = buildProjectPayload();
    if (!payload) return;

    setSaving(true);
    try {
      if (mode === 'update' && loadedProject && loadedProject.status === 'active') {
        const updated = await updateUserProject(
          user.uid,
          loadedProject.id,
          loadedProject.createdAtMs,
          payload
        );
        onProjectSaved?.(updated);
        await refreshWorkspaceData();
        setSaveNotice(
          lang === 'ar'
            ? `تم تحديث نموذج «${updated.name}» في محفظتك بنجاح.`
            : `Updated "${updated.name}" in your portfolio.`
        );
      } else {
        const created = await saveUserProject(user.uid, payload);
        onProjectSaved?.(created);
        await refreshWorkspaceData();
        setSaveNotice(
          lang === 'ar'
            ? 'تم حفظ نموذج المشروع في حسابك بنجاح.'
            : 'Project feasibility scenario saved to your account.'
        );
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleExportScheduleCsv = () => {
    if (!parsed.isValid) return;
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = [
      'Year',
      `Revenue (${currency})`,
      `OpEx (${currency})`,
      `EBITDA (${currency})`,
      `Tax Paid (${currency})`,
      `Sector A Tax Saved (${currency})`,
      `Net CF (${currency})`,
      `Discounted CF (${currency})`,
      `Cumulative CF (${currency})`,
    ];
    const rows = parsed.schedule.map((row) => [
      row.year,
      row.revenue.toFixed(0),
      row.opex.toFixed(0),
      row.ebitda.toFixed(0),
      row.tax.toFixed(0),
      row.taxSaved.toFixed(0),
      row.netCashFlow.toFixed(0),
      row.discountedCashFlow.toFixed(0),
      row.cumulativeCashFlow.toFixed(0),
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
      '\n'
    );
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `investiq_feasibility_${zoneId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Mode Toggle & Print Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 no-print">
        <div className="inline-flex p-1 bg-slate-100 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setCalcMode('single')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              calcMode === 'single'
                ? 'bg-[#0B192C] text-white shadow-sm'
                : 'text-slate-600 hover:text-[#0B192C]'
            }`}
          >
            {lang === 'ar' ? 'نموذج منطقة واحدة' : 'Single Zone Model'}
          </button>
          <button
            type="button"
            onClick={() => setCalcMode('compare_hubs')}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              calcMode === 'compare_hubs'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-[#0B192C]'
            }`}
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'مقارنة SCZone vs JAFZA ماليًا' : 'SCZone vs JAFZA Financial Duel'}</span>
          </button>
        </div>

        <MotionButton
          type="button"
          onClick={() => window.print()}
          className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#0B192C] text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5 text-emerald-700" />
          <span>{lang === 'ar' ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
        </MotionButton>
      </div>

      {/* Mandatory Estimate & Single-Currency Disclaimer */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950"
      >
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {lang === 'ar'
            ? 'تنبيه هام: كافة النتائج الصادرة عن الحاسبة تقديرية وتعتمد كليًا على افتراضات المستثمر المدخلة، ولا تمثل ضمانًا للأرباح. يُحظر خلط العملات داخل الحساب الواحد؛ لذا يجب إدخال كافة التدفقات والتكاليف بالعملة المختارة نفسها.'
            : 'Important Notice: All outputs are estimates derived strictly from user-entered assumptions and do not constitute a profit guarantee. Single-currency discipline applies: all inputs must share the selected currency.'}
        </p>
      </motion.div>

      {currencySwitchWarn && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-blue-950 no-print">
          <span>
            {lang === 'ar'
              ? `تنبيه تغيير العملة: العملة الآن هي (${currencySwitchWarn}). لم يتم تحويل الأرقام السابقة تلقائيًا — تأكد من تحديث قيمة CAPEX والإيراد والتشغيل بعملة ${currencySwitchWarn}.`
              : `Currency changed to ${currencySwitchWarn}. Existing numeric inputs were not auto-converted — please ensure CAPEX, Revenue, and OpEx reflect ${currencySwitchWarn} values.`}
          </span>
          <button
            type="button"
            onClick={() => setCurrencySwitchWarn(null)}
            className="text-xs font-bold underline shrink-0 cursor-pointer"
          >
            {lang === 'ar' ? 'فهمت' : 'Dismiss'}
          </button>
        </div>
      )}

      {saveNotice && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2.5 text-xs sm:text-sm text-emerald-900 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{saveNotice}</span>
        </motion.div>
      )}

      {saveError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs sm:text-sm text-red-900 no-print">
          {saveError}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Inputs Panel */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700">
                <Calculator className="w-4 h-4" />
              </AnimatedIconBadge>
              <h2 className="text-base font-bold text-[#0B192C]">
                {lang === 'ar' ? 'مدخلات المشروع والافتراضات' : 'Project Inputs & Assumptions'}
              </h2>
            </div>
            <MotionButton
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0B192C] cursor-pointer no-print"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'افتراضي' : 'Reset'}</span>
            </MotionButton>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'ar' ? 'اسم المشروع الافتراضي' : 'Project Name'}
              </label>
              <input
                type="text"
                maxLength={140}
                value={projectName}
                onChange={(e) => {
                  setNameDirty(true);
                  setProjectName(e.target.value);
                }}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'المنطقة المستهدفة' : 'Target Zone'}
                </label>
                <select
                  value={zoneId}
                  onChange={(e) => handleZoneChange(e.target.value as ZoneId)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                >
                  <option value="sczone">SCZone (Egypt)</option>
                  <option value="jafza">JAFZA (Dubai, UAE)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'القطاع الاستثماري' : 'Target Sector'}
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={sector}
                  onChange={(e) => {
                    setSectorDirty(true);
                    setSector(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'العملة الموحدة للحساب' : 'Unified Currency'}
                </label>
                <select
                  value={currency}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EGP">EGP (ج.م)</option>
                  <option value="AED">AED (د.إ)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'مدة المشروع (1–25 سنة)' : 'Duration (1–25 yrs)'}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={25}
                  value={durationYears}
                  onChange={(e) => setDurationYears(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'ar'
                  ? `التكلفة الاستثمارية الأولية (${currency})`
                  : `Initial Investment CAPEX (${currency})`}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                value={initialInvestment}
                onChange={(e) => setInitialInvestment(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar'
                    ? `الإيراد السنوي للسنة 1 (${currency})`
                    : `Year 1 Revenue (${currency})`}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={annualRevenue}
                  onChange={(e) => setAnnualRevenue(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar'
                    ? `التكلفة التشغيلية للسنة 1 (${currency})`
                    : `Year 1 OpEx (${currency})`}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={annualOpex}
                  onChange={(e) => setAnnualOpex(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'نمو الإيرادات السنوي (%)' : 'Revenue Growth (%)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={revenueGrowthPct}
                  onChange={(e) => setRevenueGrowthPct(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'نمو التشغيل السنوي (%)' : 'OpEx Growth (%)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={opexGrowthPct}
                  onChange={(e) => setOpexGrowthPct(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'معدل الخصم (%)' : 'Discount Rate (%)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={0}
                  max={100}
                  value={discountRatePct}
                  onChange={(e) => setDiscountRatePct(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar' ? 'الضريبة الاسمية المفترضة (%)' : 'Statutory Tax Rate (%)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={0}
                  max={60}
                  value={taxRatePct}
                  onChange={(e) => setTaxRatePct(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
              </div>
            </div>

            {/* Law 72/2017 Sector A 50% CAPEX Shield Toggle */}
            {zoneId === 'sczone' && (
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sectorAShieldEnabled}
                  onChange={(e) => setSectorAShieldEnabled(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-emerald-700"
                />
                <div className="space-y-0.5">
                  <span className="block text-xs font-bold text-emerald-950">
                    {lang === 'ar'
                      ? 'تطبيق درع خصم 50% CAPEX (القطاع أ — قانون 72/2017)'
                      : 'Apply Law 72/2017 Sector A 50% CAPEX Tax Shield'}
                  </span>
                  <span className="block text-[11px] text-emerald-800 leading-relaxed">
                    {lang === 'ar'
                      ? 'يخصم حتى 50% من التكلفة الاستثمارية من صافي الأرباح الخاضعة للضريبة (22.5%) خلال السنوات 1–7 بحد أقصى 80% من رأس المال.'
                      : 'Deducts up to 50% of CAPEX against taxable profits (22.5%) across Years 1–7, capped at 80% of paid-up capital.'}
                  </span>
                </div>
              </label>
            )}

            {/* Tax Assumption Presets */}
            <div className="pt-2 border-t border-slate-100 space-y-2 no-print">
              <p className="text-[11px] font-semibold text-slate-500">
                {lang === 'ar'
                  ? 'اختبار سيناريو ضريبي سريع:'
                  : 'Quick Tax Regime Preset:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    key: 'jafza-0',
                    rate: '0',
                    shield: false,
                    zone: 'jafza' as ZoneId,
                    label: lang === 'ar' ? '0% دخل مؤهل (JAFZA)' : '0% Qualifying (JAFZA)',
                  },
                  {
                    key: 'jafza-9',
                    rate: '9',
                    shield: false,
                    zone: 'jafza' as ZoneId,
                    label: lang === 'ar' ? '9% دخل غير مؤهل (JAFZA)' : '9% Non-Qualifying (UAE)',
                  },
                  {
                    key: 'scz-shield',
                    rate: '22.5',
                    shield: true,
                    zone: 'sczone' as ZoneId,
                    label:
                      lang === 'ar'
                        ? '22.5% + خصم 50% CAPEX (SCZone)'
                        : '22.5% + Sector A Shield (SCZone)',
                  },
                ].map((preset) => (
                  <MotionButton
                    key={preset.key}
                    type="button"
                    onClick={() => {
                      setZoneId(preset.zone);
                      setTaxRatePct(preset.rate);
                      setSectorAShieldEnabled(preset.shield);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${
                      zoneId === preset.zone &&
                      taxRatePct === preset.rate &&
                      sectorAShieldEnabled === preset.shield
                        ? 'bg-[#0B192C] text-white border-[#0B192C]'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {preset.label}
                  </MotionButton>
                ))}
              </div>
            </div>

            {/* Save & Export Actions */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5 no-print">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {canUpdateInPlace && user ? (
                  <MotionButton
                    type="button"
                    disabled={saving || !parsed.isValid}
                    onClick={() => void handleSaveScenario('update')}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4 text-emerald-400" />
                    <span>
                      {saving
                        ? lang === 'ar'
                          ? 'جاري التحديث...'
                          : 'Updating...'
                        : lang === 'ar'
                          ? 'تحديث النموذج الحالي'
                          : 'Update Current Model'}
                    </span>
                  </MotionButton>
                ) : (
                  <MotionButton
                    type="button"
                    disabled={saving || !parsed.isValid}
                    onClick={() => void handleSaveScenario('new')}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {user ? <BookmarkPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                    <span>
                      {saving
                        ? lang === 'ar'
                          ? 'جاري الحفظ...'
                          : 'Saving...'
                        : user
                          ? lang === 'ar'
                            ? 'حفظ في حسابي'
                            : 'Save to Account'
                          : lang === 'ar'
                            ? 'سجّل للحفظ'
                            : 'Sign In to Save'}
                    </span>
                  </MotionButton>
                )}

                <MotionButton
                  type="button"
                  disabled={!parsed.isValid}
                  onClick={handleExportScheduleCsv}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0B192C] text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-emerald-700" />
                  <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
                </MotionButton>
              </div>

              {canUpdateInPlace && user && (
                <MotionButton
                  type="button"
                  disabled={saving || !parsed.isValid}
                  onClick={() => void handleSaveScenario('new')}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 text-emerald-900 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{lang === 'ar' ? 'حفظ كنسخة جديدة منفصلة' : 'Save as New Copy'}</span>
                </MotionButton>
              )}
            </div>

            <MotionButton
              type="button"
              onClick={() => setShowEquations((v) => !v)}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer no-print"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {showEquations
                  ? lang === 'ar'
                    ? 'إخفاء المعادلات والافتراضات'
                    : 'Hide Equations & Methodology'
                  : lang === 'ar'
                    ? 'عرض طريقة الحساب والمعادلات'
                    : 'Show Calculation Formulas'}
              </span>
            </MotionButton>
          </div>
        </motion.div>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-6">
          {!parsed.isValid ? (
            <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-2">
              <AlertTriangle className="w-6 h-6 text-red-600 mx-auto" />
              <p className="text-sm font-bold text-red-800">
                {lang === 'ar'
                  ? 'البيانات غير كافية أو غير صالحة للحساب'
                  : 'Insufficient or Invalid Data for Calculation'}
              </p>
              <p className="text-xs text-slate-600">
                {lang === 'ar'
                  ? 'تأكد من أن رأس المال الاستثماري أكبر من الصفر وأن مدة المشروع بين 1 و25 سنة.'
                  : 'Ensure Initial CAPEX > 0 and project duration is between 1 and 25 years.'}
              </p>
            </div>
          ) : calcMode === 'compare_hubs' && dualHubComparison ? (
            <>
              {/* Dual-Hub Side-by-Side Comparison */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-[#0B192C]">
                      {lang === 'ar'
                        ? 'مقارنة الجدوى الضريبية والتدفقات على نفس الأرقام'
                        : 'Head-to-Head Financial Modeling: SCZone vs JAFZA'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lang === 'ar'
                        ? 'مقارنة افتراضية محايدة على نفس رأس المال والإيراد والتكلفة التشغيلية لفهم الأثر الضريبي الخالص.'
                        : 'Isolates tax regime impact across identical CAPEX, revenue, and OpEx assumptions.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-[11px] font-semibold shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => setJafzaCompareRatePct('0')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        jafzaCompareRatePct === '0'
                          ? 'bg-[#0B192C] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      {lang === 'ar' ? 'جافزا 0% مؤهل' : 'JAFZA 0%'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setJafzaCompareRatePct('9')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        jafzaCompareRatePct === '9'
                          ? 'bg-[#0B192C] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      {lang === 'ar' ? 'جافزا 9% غير مؤهل' : 'JAFZA 9%'}
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {/* SCZone Card */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#0B192C]">SCZone (Egypt)</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                        {lang === 'ar' ? '22.5% + درع 50% CAPEX' : '22.5% + 50% CAPEX Shield'}
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">{lang === 'ar' ? 'صافي القيمة الحالية (NPV)' : 'NPV'}</span>
                        <span className={`font-bold font-mono-num ${dualHubComparison.scz.npv >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                          {fmtMoney(dualHubComparison.scz.npv)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">{lang === 'ar' ? 'معدل العائد الداخلي (IRR)' : 'IRR'}</span>
                        <span className="font-bold font-mono-num text-[#0B192C]">
                          {dualHubComparison.scz.irrPct !== null ? `${dualHubComparison.scz.irrPct.toFixed(2)}%` : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">{lang === 'ar' ? 'العائد الإجمالي (ROI)' : 'Total ROI'}</span>
                        <span className="font-bold font-mono-num text-[#0B192C]">
                          {dualHubComparison.scz.roiPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">{lang === 'ar' ? 'فترة الاسترداد' : 'Payback'}</span>
                        <span className="font-mono-num font-semibold text-[#0B192C]">
                          {dualHubComparison.scz.simplePayback !== null
                            ? `${dualHubComparison.scz.simplePayback.toFixed(2)} ${lang === 'ar' ? 'سنة' : 'yrs'}`
                            : lang === 'ar'
                              ? 'يتجاوز المدة'
                              : 'Beyond'}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-emerald-200/80 pt-2">
                        <span className="text-slate-600">{lang === 'ar' ? 'الضرائب المدفوعة / الوفورات' : 'Tax Paid / Shield Saved'}</span>
                        <span className="font-mono-num font-semibold text-emerald-800">
                          {fmtMoney(dualHubComparison.scz.totalTaxPaid)} / +{fmtMoney(dualHubComparison.scz.totalTaxSaved)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* JAFZA Card */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#0B192C]">JAFZA (Dubai, UAE)</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-[#0B192C]">
                        {jafzaCompareRatePct === '0'
                          ? lang === 'ar'
                            ? '0% دخل مؤهل'
                            : '0% Qualifying'
                          : lang === 'ar'
                            ? '9% دخل غير مؤهل'
                            : '9% Non-Qualifying'}
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">{lang === 'ar' ? 'صافي القيمة الحالية (NPV)' : 'NPV'}</span>
                        <span className={`font-bold font-mono-num ${dualHubComparison.jaf.npv >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                          {fmtMoney(dualHubComparison.jaf.npv)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">{lang === 'ar' ? 'معدل العائد الداخلي (IRR)' : 'IRR'}</span>
                        <span className="font-bold font-mono-num text-[#0B192C]">
                          {dualHubComparison.jaf.irrPct !== null ? `${dualHubComparison.jaf.irrPct.toFixed(2)}%` : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">{lang === 'ar' ? 'العائد الإجمالي (ROI)' : 'Total ROI'}</span>
                        <span className="font-bold font-mono-num text-[#0B192C]">
                          {dualHubComparison.jaf.roiPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">{lang === 'ar' ? 'فترة الاسترداد' : 'Payback'}</span>
                        <span className="font-mono-num font-semibold text-[#0B192C]">
                          {dualHubComparison.jaf.simplePayback !== null
                            ? `${dualHubComparison.jaf.simplePayback.toFixed(2)} ${lang === 'ar' ? 'سنة' : 'yrs'}`
                            : lang === 'ar'
                              ? 'يتجاوز المدة'
                              : 'Beyond'}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-2">
                        <span className="text-slate-600">{lang === 'ar' ? 'إجمالي الضرائب المدفوعة' : 'Total Tax Paid'}</span>
                        <span className="font-mono-num font-semibold text-[#0B192C]">
                          {fmtMoney(dualHubComparison.jaf.totalTaxPaid)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comparison Summary Callout */}
                <div className="bg-slate-900 text-slate-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">
                    {lang === 'ar'
                      ? `فارق صافي القيمة الحالية (NPV): ${fmtMoney(Math.abs(dualHubComparison.jaf.npv - dualHubComparison.scz.npv))} لصالح ${
                          dualHubComparison.jaf.npv >= dualHubComparison.scz.npv ? 'JAFZA' : 'SCZone'
                        } ضريبيًا`
                      : `Tax-Adjusted NPV Spread: ${fmtMoney(Math.abs(dualHubComparison.jaf.npv - dualHubComparison.scz.npv))} in favor of ${
                          dualHubComparison.jaf.npv >= dualHubComparison.scz.npv ? 'JAFZA' : 'SCZone'
                        }`}
                  </span>
                  <span className="text-slate-300 text-[11px]">
                    {lang === 'ar'
                      ? '* تذكر تعديل مدخلات التكلفة التشغيلية عند مقارنة اقتصادين مختلفين في الإيجار والأجور.'
                      : '* Adjust Year-1 OpEx separately if modeling local rent/wage cost differences.'}
                  </span>
                </div>

                <div className="h-64" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dualHubComparison.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={fmtAxisCompact} />
                      <Tooltip formatter={(val) => fmtMoney(Number(val ?? 0))} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line
                        type="monotone"
                        dataKey="sczoneCum"
                        name={lang === 'ar' ? 'التدفق التراكمي — SCZone' : 'SCZone Cumulative'}
                        stroke="#15803D"
                        strokeWidth={2.5}
                      />
                      <Line
                        type="monotone"
                        dataKey="jafzaCum"
                        name={lang === 'ar' ? 'التدفق التراكمي — JAFZA' : 'JAFZA Cumulative'}
                        stroke="#0B192C"
                        strokeWidth={2.5}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* 4 Financial KPI Result Cards */}
              <StaggerSection className="grid sm:grid-cols-2 gap-4">
                <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-slate-500">
                    {lang === 'ar' ? 'صافي القيمة الحالية (NPV)' : 'Net Present Value (NPV)'}
                  </p>
                  <p
                    className={`text-2xl font-bold font-mono-num ${
                      parsed.npv >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    <AnimatedNumber value={parsed.npv} format={(v) => fmtMoney(v)} durationMs={440} />
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {parsed.npv >= 0
                      ? lang === 'ar'
                        ? 'موجب وفق معدل الخصم المفترض'
                        : 'Positive at assumed discount rate'
                      : lang === 'ar'
                        ? 'سالب وفق معدل الخصم المفترض'
                        : 'Negative at assumed discount rate'}
                  </p>
                </StaggerCard>

                <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-slate-500">
                    {lang === 'ar' ? 'معدل العائد الداخلي (IRR)' : 'Internal Rate of Return (IRR)'}
                  </p>
                  <p className="text-2xl font-bold text-[#0B192C] font-mono-num">
                    {parsed.irrPct !== null ? (
                      <AnimatedNumber
                        value={parsed.irrPct}
                        format={(v) => `${v.toFixed(2)}%`}
                        durationMs={440}
                      />
                    ) : lang === 'ar' ? (
                      'غير قابل للحساب'
                    ) : (
                      'Not Calculable'
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {parsed.irrPct !== null
                      ? parsed.irrPct > Number(discountRatePct)
                        ? lang === 'ar'
                          ? `أعلى من معدل الخصم (${discountRatePct}%)`
                          : `Exceeds discount rate (${discountRatePct}%)`
                        : lang === 'ar'
                          ? `أقل من معدل الخصم (${discountRatePct}%)`
                          : `Below discount rate (${discountRatePct}%)`
                      : lang === 'ar'
                        ? 'التدفقات لا تغير إشارتها لاستخراج جذر'
                        : 'Cash flows do not change sign'}
                  </p>
                </StaggerCard>

                <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'العائد الإجمالي على الاستثمار (ROI)'
                      : 'Total Return on Investment (ROI)'}
                  </p>
                  <p
                    className={`text-2xl font-bold font-mono-num ${
                      parsed.roiPct >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    <AnimatedNumber
                      value={parsed.roiPct}
                      format={(v) => `${v.toFixed(1)}%`}
                      durationMs={440}
                    />
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'ar'
                      ? `إجمالي التدفقات الصافية: ${fmtMoney(parsed.totalNetCashInflows)}`
                      : `Total Net Inflows: ${fmtMoney(parsed.totalNetCashInflows)}`}
                  </p>
                </StaggerCard>

                <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-slate-500">
                    {lang === 'ar' ? 'فترة استرداد رأس المال' : 'Payback Period'}
                  </p>
                  <p className="text-2xl font-bold text-[#0B192C] font-mono-num">
                    {parsed.simplePayback !== null ? (
                      <>
                        <AnimatedNumber
                          value={parsed.simplePayback}
                          format={(v) => v.toFixed(2)}
                          durationMs={440}
                        />{' '}
                        {lang === 'ar' ? 'سنة' : 'yrs'}
                      </>
                    ) : lang === 'ar' ? (
                      'يتجاوز مدة المشروع'
                    ) : (
                      'Beyond Horizon'
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'ar' ? 'الاسترداد المخصوم: ' : 'Discounted Payback: '}
                    <span className="font-mono-num">
                      {parsed.discountedPayback !== null
                        ? `${parsed.discountedPayback.toFixed(2)} ${
                            lang === 'ar' ? 'سنة' : 'yrs'
                          }`
                        : lang === 'ar'
                          ? 'يتجاوز المدة'
                          : 'Beyond Horizon'}
                    </span>
                  </p>
                </StaggerCard>
              </StaggerSection>

              {/* Tax Shield & Effective Tax Strip */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="font-semibold text-[#0B192C]">
                    {lang === 'ar' ? 'المعدل الضريبي الفعلي:' : 'Effective Tax Rate:'}{' '}
                    <span className="font-mono-num text-emerald-700">
                      {parsed.effectiveTaxRatePct.toFixed(2)}%
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono-num">
                  <span className="text-slate-600">
                    {lang === 'ar' ? 'الضرائب المسددة:' : 'Tax Paid:'}{' '}
                    <strong className="text-[#0B192C]">{fmtMoney(parsed.totalTaxPaid)}</strong>
                  </span>
                  {parsed.totalTaxSaved > 0 && (
                    <span className="text-emerald-700 font-bold">
                      {lang === 'ar' ? 'وفورات درع القطاع (أ):' : 'Sector A Shield Saved:'}{' '}
                      +{fmtMoney(parsed.totalTaxSaved)}
                    </span>
                  )}
                </div>
              </div>

              <SmoothCollapse open={showEquations}>
                <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 space-y-3 text-xs leading-relaxed">
                  <h3 className="font-bold text-white text-sm">
                    {lang === 'ar'
                      ? 'المعادلات والافتراضات المستخدمة'
                      : 'Equations & Modeling Assumptions'}
                  </h3>
                  <ul className="space-y-1.5 font-mono-num text-slate-300" dir="ltr">
                    <li>• Taxable Profit_t = max(0, EBITDA_t − SectorAShield_t) [Yrs 1–7]</li>
                    <li>• Net CF_t = (Revenue_t − OpEx_t) − (Taxable Profit_t × TaxRate)</li>
                    <li>• NPV = Σ [Net CF_t / (1 + r)^t] − CAPEX</li>
                    <li>• IRR: Rate r* where NPV(r*) = 0 (solved via numerical bisection)</li>
                    <li>• ROI (%) = [(Σ Net CF_t − CAPEX) / CAPEX] × 100</li>
                  </ul>
                  <p className="text-slate-400">
                    {lang === 'ar'
                      ? 'الافتراضات: تبدأ التدفقات التشغيلية من السنة 1 بعد إنفاق التكلفة الاستثمارية عند السنة 0، وفي حالة تفعيل درع القطاع (أ) يُخصم حتى 50% من CAPEX خلال السنوات السبع الأولى.'
                      : 'Assumptions: Initial CAPEX occurs at t=0; operating cash flows begin at t=1; when Law 72/2017 Sector A Shield is active, up to 50% of CAPEX shields taxable profit over Years 1–7.'}
                  </p>
                </div>
              </SmoothCollapse>

              {/* Cash Flow Charts */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <h3 className="text-sm font-bold text-[#0B192C]">
                  {lang === 'ar'
                    ? `التدفقات النقدية السنوية والتراكمية — ${projectName} (${currency})`
                    : `Annual & Cumulative Cash Flows — ${projectName} (${currency})`}
                </h3>
                <div className="grid md:grid-cols-2 gap-4" dir="ltr">
                  <div className="h-52 sm:h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={parsed.schedule}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 10 }} tickFormatter={fmtAxisCompact} />
                        <Tooltip formatter={(val) => fmtMoney(Number(val ?? 0))} />
                        <Bar
                          dataKey="netCashFlow"
                          name={lang === 'ar' ? 'صافي التدفق السنوي' : 'Net CF'}
                          fill="#0B192C"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="h-52 sm:h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={parsed.schedule}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 10 }} tickFormatter={fmtAxisCompact} />
                        <Tooltip formatter={(val) => fmtMoney(Number(val ?? 0))} />
                        <Line
                          type="monotone"
                          dataKey="cumulativeCashFlow"
                          name={lang === 'ar' ? 'التراكمي' : 'Cumulative'}
                          stroke="#15803D"
                          strokeWidth={2}
                        />
                        <Line
                          type="monotone"
                          dataKey="cumulativeDiscounted"
                          name={lang === 'ar' ? 'المخصوم التراكمي' : 'Cum. Discounted'}
                          stroke="#0B192C"
                          strokeDasharray="4 4"
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Annual Cash Flow Table */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0B192C]">
                    {lang === 'ar' ? 'جدول التدفقات النقدية السنوية' : 'Annual Cash Flow Schedule'}
                  </h3>
                  <span className="text-xs font-mono-num text-slate-500">{currency}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                        <th className="py-2.5 px-3 text-start font-semibold">
                          {lang === 'ar' ? 'السنة' : 'Yr'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold">
                          {lang === 'ar' ? 'الإيراد' : 'Revenue'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold">
                          {lang === 'ar' ? 'التشغيل' : 'OpEx'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold">
                          {lang === 'ar' ? 'الضريبة' : 'Tax'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold">
                          {lang === 'ar' ? 'صافي التدفق' : 'Net CF'}
                        </th>
                        <th className="py-2.5 px-3 text-end font-semibold">
                          {lang === 'ar' ? 'التراكمي' : 'Cumulative'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-num">
                      {parsed.schedule.map((row) => (
                        <tr key={row.year} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-semibold text-[#0B192C]">
                            {row.year}
                          </td>
                          <td className="py-2.5 px-3 text-end text-slate-700">
                            {row.revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </td>
                          <td className="py-2.5 px-3 text-end text-slate-700">
                            {row.opex.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </td>
                          <td className="py-2.5 px-3 text-end text-slate-600">
                            {row.tax.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                            {row.taxSaved > 0 && (
                              <span className="block text-[10px] text-emerald-700">
                                (-{row.taxSaved.toLocaleString('en-US', { maximumFractionDigits: 0 })})
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-end font-semibold text-[#0B192C]">
                            {row.netCashFlow.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-end font-semibold ${
                              row.cumulativeCashFlow >= 0 ? 'text-emerald-700' : 'text-slate-700'
                            }`}
                          >
                            {row.cumulativeCashFlow.toLocaleString('en-US', {
                              maximumFractionDigits: 0,
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
