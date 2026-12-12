import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  BookmarkPlus,
  Building2,
  Calculator,
  CheckCircle2,
  Download,
  GitCompareArrows,
  LogIn,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Wallet,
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
import { useInvestorProfile } from '../context/InvestorProfileContext';
import {
  formatFirestoreUiError,
  saveUserProject,
  updateUserProject,
  type SavedProjectRecord,
} from '../firebase';
import { CalculatorSeedConfig, Language, PageId, ZoneId } from '../types';
import { SmartAICopilotCard, type OfficialLookupResult } from '../components/SmartAICopilotCard';
import { AiInPlatformPanel } from '../components/AiInPlatformPanel';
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
  depreciation: number;
  lossCarriedUsed: number;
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
  profitabilityIndex: number;
  irrPct: number | null;
  simplePayback: number | null;
  discountedPayback: number | null;
  totalNetCashInflows: number;
  totalTaxPaid: number;
  totalTaxSaved: number;
  effectiveTaxRatePct: number;
  ebitdaMarginYr1Pct: number;
  activeShieldCap: number;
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
  paidUpCapitalPct?: number;
  depreciationYears?: number;
}): SimulationResult {
  const {
    capex,
    rev0,
    opex0,
    gRev,
    gOpex,
    years,
    discountRate,
    taxRate,
    useSectorAShield,
    paidUpCapitalPct = 100,
    depreciationYears = 0,
  } = params;
  const schedule: YearlyCashFlow[] = [];
  let cumCF = -capex;
  let cumDiscCF = -capex;
  let simplePayback: number | null = null;
  let discountedPayback: number | null = null;

  // Law 72/2017 Sector A: 50% of investment cost deductible from taxable net profit over Years 1-7,
  // capped at 80% of Paid-Up Capital.
  const paidUpCapital = capex * (Math.min(100, Math.max(10, paidUpCapitalPct)) / 100);
  const activeShieldCap = useSectorAShield ? Math.min(capex * 0.5, paidUpCapital * 0.8) : 0;
  let remainingShield = activeShieldCap;

  // Statutory 5-year operating loss carryforward queue
  const lossCarryQueue: { expiresAfterYear: number; remaining: number }[] = [];
  let totalPositiveEbt = 0;

  for (let y = 1; y <= years; y++) {
    const revenue = rev0 * Math.pow(1 + gRev, y - 1);
    const opex = opex0 * Math.pow(1 + gOpex, y - 1);
    const ebitda = revenue - opex;
    const depreciation =
      depreciationYears > 0 && y <= depreciationYears ? capex / depreciationYears : 0;
    const ebt = ebitda - depreciation;

    // Expire losses older than 5 years
    while (lossCarryQueue.length > 0 && lossCarryQueue[0].expiresAfterYear < y) {
      lossCarryQueue.shift();
    }

    let lossCarriedUsed = 0;
    let incomeAfterLoss = ebt;

    if (ebt < 0) {
      lossCarryQueue.push({ expiresAfterYear: y + 5, remaining: Math.abs(ebt) });
      incomeAfterLoss = 0;
    } else if (ebt > 0) {
      totalPositiveEbt += ebt;
      let needed = ebt;
      for (let i = 0; i < lossCarryQueue.length && needed > 0; i++) {
        const take = Math.min(needed, lossCarryQueue[i].remaining);
        lossCarryQueue[i].remaining -= take;
        lossCarriedUsed += take;
        needed -= take;
      }
      incomeAfterLoss = needed;
    }

    const shieldUsed =
      useSectorAShield && y <= 7 && incomeAfterLoss > 0 && remainingShield > 0
        ? Math.min(incomeAfterLoss, remainingShield)
        : 0;
    remainingShield -= shieldUsed;

    const taxableProfit = Math.max(0, incomeAfterLoss - shieldUsed);
    const tax = taxableProfit * taxRate;
    const taxSaved = shieldUsed * taxRate;
    // Operating Free Cash Flow: non-cash depreciation is NOT deducted from cash flow, only lowers taxable profit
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
      depreciation,
      lossCarriedUsed,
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
  const effectiveTaxRatePct = totalPositiveEbt > 0 ? (totalTaxPaid / totalPositiveEbt) * 100 : 0;
  const npv = totalDiscountedInflows - capex;
  const profitabilityIndex = capex > 0 ? totalDiscountedInflows / capex : 0;
  const roiPct = ((totalNetCashInflows - capex) / capex) * 100;
  const irrPct = calculateIRR([-capex, ...schedule.map((row) => row.netCashFlow)]);
  const ebitdaMarginYr1Pct = rev0 > 0 ? ((rev0 - opex0) / rev0) * 100 : 0;

  return {
    isValid: true,
    capex,
    npv,
    roiPct,
    profitabilityIndex,
    irrPct,
    simplePayback,
    discountedPayback,
    totalNetCashInflows,
    totalTaxPaid,
    totalTaxSaved,
    effectiveTaxRatePct,
    ebitdaMarginYr1Pct,
    activeShieldCap,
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
  const { investorTier, setInvestorTier, microProfile } = useInvestorProfile();

  // Micro-Retail Yield & Inflation Calculator state (zero saved assumptions)
  const [microBudget, setMicroBudget] = useState<string>(() =>
    microProfile.budgetAmount > 0 ? String(microProfile.budgetAmount) : ''
  );
  const [microCurrency, setMicroCurrency] = useState<CurrencyCode>(
    microProfile.currency ?? 'EGP'
  );
  const [microAnnualRatePct, setMicroAnnualRatePct] = useState<string>('');
  const [microTaxPct, setMicroTaxPct] = useState<string>('');
  const [microInflationPct, setMicroInflationPct] = useState<string>('');
  const [microMonths, setMicroMonths] = useState<string>('12');
  const [microLastLookupSource, setMicroLastLookupSource] = useState<string | null>(null);

  useEffect(() => {
    if (microProfile.budgetAmount > 0 && !microBudget) {
      setMicroBudget(String(microProfile.budgetAmount));
    }
    if (microProfile.currency) {
      setMicroCurrency(microProfile.currency);
    }
  }, [microProfile.budgetAmount, microProfile.currency]);

  const microComputation = useMemo(() => {
    const budget = Number(microBudget);
    const ratePct = Number(microAnnualRatePct);
    const taxPct = microTaxPct.trim() === '' ? 0 : Number(microTaxPct);
    const inflPct = microInflationPct.trim() === '' ? null : Number(microInflationPct);
    const months = Number(microMonths);

    const hasBudget = microBudget.trim() !== '';
    const hasRate = microAnnualRatePct.trim() !== '';
    const isValid =
      hasBudget &&
      hasRate &&
      Number.isFinite(budget) &&
      budget > 0 &&
      Number.isFinite(ratePct) &&
      ratePct >= 0 &&
      ratePct <= 200 &&
      Number.isFinite(taxPct) &&
      taxPct >= 0 &&
      taxPct <= 60 &&
      (inflPct === null || (Number.isFinite(inflPct) && inflPct >= -50 && inflPct <= 200)) &&
      Number.isFinite(months) &&
      months >= 1 &&
      months <= 120;

    if (!isValid) {
      return {
        isValid: false as const,
        hasAnyInput: hasBudget || hasRate || microTaxPct.trim() !== '' || microInflationPct.trim() !== '',
      };
    }

    const yearsFraction = months / 12;
    const grossReturn = budget * (ratePct / 100) * yearsFraction;
    const taxAmount = grossReturn * (taxPct / 100);
    const netReturn = grossReturn - taxAmount;
    const endingBalance = budget + netReturn;
    const monthlyEquivalent = netReturn / months;
    const effectiveNetAnnualPct = ratePct * (1 - taxPct / 100);

    let realEndingBalance: number | null = null;
    let realNetGain: number | null = null;
    let realAnnualYieldPct: number | null = null;
    if (inflPct !== null) {
      const inflationFactor = Math.pow(1 + inflPct / 100, yearsFraction);
      realEndingBalance = endingBalance / inflationFactor;
      realNetGain = realEndingBalance - budget;
      realAnnualYieldPct =
        ((1 + effectiveNetAnnualPct / 100) / (1 + inflPct / 100) - 1) * 100;
    }

    return {
      isValid: true as const,
      budget,
      ratePct,
      taxPct,
      inflPct,
      months,
      grossReturn,
      taxAmount,
      netReturn,
      endingBalance,
      monthlyEquivalent,
      effectiveNetAnnualPct,
      realEndingBalance,
      realNetGain,
      realAnnualYieldPct,
    };
  }, [microBudget, microAnnualRatePct, microTaxPct, microInflationPct, microMonths]);

  const handleApplyOfficialLookup = (res: OfficialLookupResult) => {
    if (res.officialRatePct !== null) {
      setMicroAnnualRatePct(String(res.officialRatePct));
    }
    if (res.taxRatePct !== null) {
      setMicroTaxPct(String(res.taxRatePct));
    }
    setMicroLastLookupSource(res.headline || null);
  };

  const handleExportMicroCsv = () => {
    if (!microComputation.isValid) return;
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows: (string | number)[][] = [
      ['Metric', 'Value', 'Currency / Unit'],
      ['Principal Budget', microComputation.budget, microCurrency],
      ['Official Annual Rate (%)', microComputation.ratePct, '%'],
      ['Statutory Tax Rate (%)', microComputation.taxPct, '%'],
      ['Holding Period', microComputation.months, 'Months'],
      ['Gross Return', microComputation.grossReturn.toFixed(2), microCurrency],
      ['Tax Deducted', microComputation.taxAmount.toFixed(2), microCurrency],
      ['Net Nominal Return', microComputation.netReturn.toFixed(2), microCurrency],
      ['Monthly Equivalent Income', microComputation.monthlyEquivalent.toFixed(2), microCurrency],
      ['Ending Balance (Nominal)', microComputation.endingBalance.toFixed(2), microCurrency],
      [
        'Real Purchasing Power (After Inflation)',
        microComputation.realEndingBalance !== null ? microComputation.realEndingBalance.toFixed(2) : 'Inflation not entered',
        microCurrency,
      ],
    ];
    const csv = rows.map((r) => r.map(escape).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `zerronm_small_investor_yield_${microCurrency}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const [calcMode, setCalcMode] = useState<CalcMode>('single');
  const [simpleCalc, setSimpleCalc] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('zerronm_calc_simple');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const toggleSimpleCalc = (next: boolean) => {
    setSimpleCalc(next);
    try {
      window.localStorage.setItem('zerronm_calc_simple', String(next));
    } catch {
      // ignore
    }
  };
  const [, setNameDirty] = useState(false);
  const [, setSectorDirty] = useState(false);

  const [projectName, setProjectName] = useState('');
  const [zoneId, setZoneId] = useState<ZoneId>('sczone');
  const [sector, setSector] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [initialInvestment, setInitialInvestment] = useState<string>('');
  const [annualRevenue, setAnnualRevenue] = useState<string>('');
  const [annualOpex, setAnnualOpex] = useState<string>('');
  const [revenueGrowthPct, setRevenueGrowthPct] = useState<string>('');
  const [opexGrowthPct, setOpexGrowthPct] = useState<string>('');
  const [durationYears, setDurationYears] = useState<string>('');
  const [discountRatePct, setDiscountRatePct] = useState<string>('');
  const [taxRatePct, setTaxRatePct] = useState<string>('');
  const [sectorAShieldEnabled, setSectorAShieldEnabled] = useState<boolean>(true);
  const [paidUpCapitalPct, setPaidUpCapitalPct] = useState<string>('100');
  const [depreciationYears, setDepreciationYears] = useState<string>('0');
  const [jafzaCompareRatePct, setJafzaCompareRatePct] = useState<'0' | '9'>('0');
  const [duelSczoneShield, setDuelSczoneShield] = useState<boolean>(true);
  const [duelSczoneWaccPct, setDuelSczoneWaccPct] = useState<string>('');
  const [duelJafzaWaccPct, setDuelJafzaWaccPct] = useState<string>('');
  const [duelJafzaOpexDeltaPct, setDuelJafzaOpexDeltaPct] = useState<string>('0');
  const [currencySwitchWarn, setCurrencySwitchWarn] = useState<CurrencyCode | null>(null);
  const [showEquations, setShowEquations] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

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
    setInitialInvestment(config.initialInvestment > 0 ? String(config.initialInvestment) : '');
    if (typeof config.suggestedAnnualRevenue === 'number' && config.suggestedAnnualRevenue > 0) {
      setAnnualRevenue(String(config.suggestedAnnualRevenue));
    }
    if (typeof config.suggestedAnnualOpex === 'number' && config.suggestedAnnualOpex > 0) {
      setAnnualOpex(String(config.suggestedAnnualOpex));
    }
    if (typeof config.suggestedDurationYears === 'number' && config.suggestedDurationYears > 0) {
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
        ? `تم نقل معطيات «${config.name}» والهيكل الضريبي (${config.zoneId === 'sczone' ? 'SCZone' : 'JAFZA'}). أكمل أي أرقام تشغيلية خاصة بمشروعك أدناه.`
        : `Loaded "${config.name}" (${config.zoneId.toUpperCase()} tax structure). Enter your exact operational figures below.`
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
    const hasCoreRequired =
      initialInvestment.trim().length > 0 &&
      annualRevenue.trim().length > 0 &&
      annualOpex.trim().length > 0 &&
      durationYears.trim().length > 0;

    const hasAdvancedRequired =
      simpleCalc ||
      (revenueGrowthPct.trim().length > 0 &&
        opexGrowthPct.trim().length > 0 &&
        discountRatePct.trim().length > 0 &&
        taxRatePct.trim().length > 0);

    const hasAllRequired = hasCoreRequired && hasAdvancedRequired;
    const hasAnyInput =
      initialInvestment.trim().length > 0 ||
      annualRevenue.trim().length > 0 ||
      annualOpex.trim().length > 0 ||
      durationYears.trim().length > 0;

    const capex = Number(initialInvestment);
    const rev0 = Number(annualRevenue);
    const opex0 = Number(annualOpex);
    const gRevPct = revenueGrowthPct.trim() === '' ? 0 : Number(revenueGrowthPct);
    const gOpexPct = opexGrowthPct.trim() === '' ? 0 : Number(opexGrowthPct);
    const rawYears = Number(durationYears);
    const years = Math.round(rawYears);
    const discountRate = (discountRatePct.trim() === '' ? 0 : Number(discountRatePct)) / 100;
    const defaultZoneTax = zoneId === 'jafza' ? 0 : 22.5;
    const taxRate = (taxRatePct.trim() === '' ? defaultZoneTax : Number(taxRatePct)) / 100;
    const paidUpRaw = paidUpCapitalPct.trim().length > 0 ? Number(paidUpCapitalPct) : 100;
    const paidUpPct = Number.isFinite(paidUpRaw) ? Math.min(100, Math.max(10, paidUpRaw)) : 100;
    const depRaw = depreciationYears.trim().length > 0 ? Math.round(Number(depreciationYears)) : 0;
    const depYears = Number.isFinite(depRaw) && depRaw >= 0 && depRaw <= 30 ? depRaw : 0;

    const isValid =
      hasAllRequired &&
      Number.isFinite(capex) &&
      capex > 0 &&
      Number.isFinite(rev0) &&
      rev0 >= 0 &&
      Number.isFinite(opex0) &&
      opex0 >= 0 &&
      Number.isFinite(gRevPct) &&
      gRevPct >= -50 &&
      gRevPct <= 200 &&
      Number.isFinite(gOpexPct) &&
      gOpexPct >= -50 &&
      gOpexPct <= 200 &&
      Number.isFinite(rawYears) &&
      Number.isInteger(rawYears) &&
      years >= 1 &&
      years <= 25 &&
      Number.isFinite(discountRate) &&
      discountRate >= 0 &&
      discountRate <= 1 &&
      Number.isFinite(taxRate) &&
      taxRate >= 0 &&
      taxRate <= 0.6;

    return {
      isValid,
      hasAnyInput,
      capex,
      rev0,
      opex0,
      gRev: gRevPct / 100,
      gOpex: gOpexPct / 100,
      years,
      discountRate,
      taxRate,
      paidUpPct,
      depYears,
    };
  }, [
    initialInvestment,
    annualRevenue,
    annualOpex,
    revenueGrowthPct,
    opexGrowthPct,
    durationYears,
    discountRatePct,
    taxRatePct,
    paidUpCapitalPct,
    depreciationYears,
    simpleCalc,
    zoneId,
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
      paidUpCapitalPct: numericInputs.paidUpPct,
      depreciationYears: numericInputs.depYears,
    });
  }, [numericInputs, zoneId, sectorAShieldEnabled]);

  const sensitivityMatrix = useMemo(() => {
    if (!numericInputs.isValid) return null;
    const commonShield = zoneId === 'sczone' && sectorAShieldEnabled;
    const bear = simulateCashFlows({
      capex: numericInputs.capex,
      rev0: numericInputs.rev0 * 0.85,
      opex0: numericInputs.opex0 * 1.15,
      gRev: numericInputs.gRev,
      gOpex: numericInputs.gOpex,
      years: numericInputs.years,
      discountRate: Math.min(1, numericInputs.discountRate + 0.02),
      taxRate: numericInputs.taxRate,
      useSectorAShield: commonShield,
      paidUpCapitalPct: numericInputs.paidUpPct,
      depreciationYears: numericInputs.depYears,
    });
    const base = parsed.isValid ? parsed : null;
    const bull = simulateCashFlows({
      capex: numericInputs.capex,
      rev0: numericInputs.rev0 * 1.15,
      opex0: numericInputs.opex0 * 0.9,
      gRev: numericInputs.gRev,
      gOpex: numericInputs.gOpex,
      years: numericInputs.years,
      discountRate: numericInputs.discountRate,
      taxRate: numericInputs.taxRate,
      useSectorAShield: commonShield,
      paidUpCapitalPct: numericInputs.paidUpPct,
      depreciationYears: numericInputs.depYears,
    });
    if (!base) return null;
    return [
      { id: 'bear' as const, label: { ar: 'تشاؤمي (إيراد 15%- · تشغيل 15%+ · خصم 2%+)', en: 'Bear (Rev -15% · OpEx +15% · WACC +2%)' }, res: bear },
      { id: 'base' as const, label: { ar: 'الأساس (الافتراضات المدخلة)', en: 'Base (Entered Assumptions)' }, res: base },
      { id: 'bull' as const, label: { ar: 'تفاؤلي (إيراد 15%+ · تشغيل 10%-)', en: 'Bull (Rev +15% · OpEx -10%)' }, res: bull },
    ];
  }, [numericInputs, parsed, zoneId, sectorAShieldEnabled]);

  const dualHubComparison = useMemo(() => {
    if (!numericInputs.isValid) return null;
    const sczWaccRaw = duelSczoneWaccPct.trim().length > 0 ? Number(duelSczoneWaccPct) : Number(discountRatePct);
    const jafWaccRaw = duelJafzaWaccPct.trim().length > 0 ? Number(duelJafzaWaccPct) : Number(discountRatePct);
    const opexDeltaRaw = duelJafzaOpexDeltaPct.trim().length > 0 ? Number(duelJafzaOpexDeltaPct) : 0;

    const sczDiscountRate =
      Number.isFinite(sczWaccRaw) && sczWaccRaw >= 0 && sczWaccRaw <= 100
        ? sczWaccRaw / 100
        : numericInputs.discountRate;
    const jafDiscountRate =
      Number.isFinite(jafWaccRaw) && jafWaccRaw >= 0 && jafWaccRaw <= 100
        ? jafWaccRaw / 100
        : numericInputs.discountRate;
    const jafOpexMultiplier =
      Number.isFinite(opexDeltaRaw) && opexDeltaRaw >= -80 && opexDeltaRaw <= 300
        ? 1 + opexDeltaRaw / 100
        : 1;

    const scz = simulateCashFlows({
      capex: numericInputs.capex,
      rev0: numericInputs.rev0,
      opex0: numericInputs.opex0,
      gRev: numericInputs.gRev,
      gOpex: numericInputs.gOpex,
      years: numericInputs.years,
      discountRate: sczDiscountRate,
      taxRate: 0.225,
      useSectorAShield: duelSczoneShield,
      paidUpCapitalPct: numericInputs.paidUpPct,
      depreciationYears: numericInputs.depYears,
    });
    const jaf = simulateCashFlows({
      capex: numericInputs.capex,
      rev0: numericInputs.rev0,
      opex0: numericInputs.opex0 * jafOpexMultiplier,
      gRev: numericInputs.gRev,
      gOpex: numericInputs.gOpex,
      years: numericInputs.years,
      discountRate: jafDiscountRate,
      taxRate: jafzaCompareRatePct === '9' ? 0.09 : 0,
      useSectorAShield: false,
      paidUpCapitalPct: numericInputs.paidUpPct,
      depreciationYears: numericInputs.depYears,
    });

    const chartData = scz.schedule.map((row, idx) => ({
      year: row.year,
      sczoneCum: Math.round(row.cumulativeCashFlow),
      jafzaCum: Math.round(jaf.schedule[idx]?.cumulativeCashFlow ?? 0),
    }));

    return { scz, jaf, chartData, sczDiscountRate, jafDiscountRate, jafOpexMultiplier };
  }, [
    numericInputs,
    jafzaCompareRatePct,
    duelSczoneShield,
    duelSczoneWaccPct,
    duelJafzaWaccPct,
    duelJafzaOpexDeltaPct,
    discountRatePct,
  ]);

  const fmtMoney = (val: number) =>
    `${currency} ${val.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

  const clearInputs = () => {
    setNameDirty(false);
    setSectorDirty(false);
    setProjectName('');
    setZoneId('sczone');
    setSector('');
    setCurrency('USD');
    setInitialInvestment('');
    setAnnualRevenue('');
    setAnnualOpex('');
    setRevenueGrowthPct('');
    setOpexGrowthPct('');
    setDurationYears('');
    setDiscountRatePct('');
    setTaxRatePct('');
    setSectorAShieldEnabled(true);
    setPaidUpCapitalPct('100');
    setDepreciationYears('0');
    setDuelSczoneShield(true);
    setDuelSczoneWaccPct('');
    setDuelJafzaWaccPct('');
    setDuelJafzaOpexDeltaPct('0');
    setCurrencySwitchWarn(null);
    setSaveNotice(null);
    setSaveError(null);
  };

  const buildProjectPayload = () => {
    if (!parsed.isValid) return null;
    const cleanName =
      projectName.trim() ||
      (lang === 'ar'
        ? `نموذج ${zoneId === 'sczone' ? 'SCZone' : 'JAFZA'}`
        : `${zoneId.toUpperCase()} Project`);
    const cleanSector = sector.trim() || (lang === 'ar' ? 'عام' : 'General');
    return {
      name: cleanName,
      zoneId,
      sector: cleanSector,
      currency,
      initialInvestment: parsed.capex,
      annualRevenue: numericInputs.rev0,
      annualOpex: numericInputs.opex0,
      revenueGrowthPct: revenueGrowthPct.trim() === '' ? 0 : Number(revenueGrowthPct),
      opexGrowthPct: opexGrowthPct.trim() === '' ? 0 : Number(opexGrowthPct),
      durationYears: numericInputs.years,
      discountRatePct: discountRatePct.trim() === '' ? 0 : Number(discountRatePct),
      taxRatePct:
        taxRatePct.trim() === '' ? (zoneId === 'jafza' ? 0 : 22.5) : Number(taxRatePct),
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
      setSaveError(formatFirestoreUiError(err, lang));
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
    link.setAttribute('download', `zerronm_invest_feasibility_${zoneId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Dual-Tier Calculator Track Selector */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-emerald-700">
            {lang === 'ar' ? 'اختر نوع الحاسبة المالية' : 'Choose Financial Calculator Track'}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            {investorTier === 'micro_retail'
              ? lang === 'ar'
                ? 'حاسبة العائد والتضخم والضريبة للمبالغ الصغيرة (تبدأ من 10,000 ج.م+) مع جلب العوائد الرسمية حياً.'
                : 'Yield, tax & inflation purchasing-power calculator for retail capital (10,000 EGP+) with live official rate lookups.'
              : lang === 'ar'
                ? 'حاسبة الجدوى والتدفقات النقدية (NPV · IRR · Payback) للمشاريع والشركات — فارغة تمامًا حتى تُدخل أرقامك الفعلية.'
                : 'Enterprise DCF, NPV & IRR feasibility engine — blank by default until you enter your project figures.'}
          </p>
        </div>
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => setInvestorTier('micro_retail')}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              investorTier === 'micro_retail'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-700 hover:text-[#0B192C]'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'عوائد 10,000 ج.م+' : 'Small Capital Yield'}</span>
          </button>
          <button
            type="button"
            onClick={() => setInvestorTier('enterprise_zone')}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              investorTier === 'enterprise_zone'
                ? 'bg-[#0B192C] text-amber-300'
                : 'text-slate-700 hover:text-[#0B192C]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'جدوى الشركات (NPV/IRR)' : 'Enterprise DCF'}</span>
          </button>
        </div>
      </div>

      {investorTier === 'micro_retail' ? (
        <div className="space-y-6">
          {/* Micro-Retail Yield, Tax & Purchasing Power Calculator */}
          <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {lang === 'ar'
                ? 'لا توجد أسعار فائدة محفوظة أو مخترعة في الحاسبة: أدخل معدل العائد المعلن من البنك أو اضغط على أزرار «الاستعلام الحي» لجلب أحدث سعر رسمي من البنك المركزي أو البنوك الوطنية.'
                : 'Zero hardcoded yields: enter your bank/instrument rate directly or use the Live Official Lookup buttons below to fetch latest CBE/bank benchmarks.'}
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700">
                    <Wallet className="w-4 h-4" />
                  </AnimatedIconBadge>
                  <h2 className="text-base font-bold text-[#0B192C]">
                    {lang === 'ar' ? 'مدخلات حاسبة المستثمر الصغير' : 'Small Capital Yield Inputs'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMicroBudget('');
                    setMicroAnnualRatePct('');
                    setMicroTaxPct('');
                    setMicroInflationPct('');
                    setMicroMonths('12');
                    setMicroLastLookupSource(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0B192C] cursor-pointer no-print"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'مسح' : 'Clear'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? `رأس المال (${microCurrency})` : `Capital Amount (${microCurrency})`}
                  </label>
                  <input
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={microBudget}
                    onChange={(e) => setMicroBudget(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثلاً 10000' : 'e.g., 10000'}
                    className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'العملة' : 'Currency'}
                  </label>
                  <select
                    value={microCurrency}
                    onChange={(e) => setMicroCurrency(e.target.value as CurrencyCode)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B192C]"
                  >
                    <option value="EGP">EGP (ج.م)</option>
                    <option value="AED">AED (د.إ)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>

              {(!microBudget || Number(microBudget) <= 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setMicroBudget('10000');
                    setMicroCurrency('EGP');
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  {lang === 'ar'
                    ? '+ تجربة بمبلغ 10,000 جنيه مصري الآن'
                    : '+ Test with 10,000 EGP example'}
                </button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'العائد السنوي الرسمي (%)' : 'Official Annual Yield (%)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    step="0.1"
                    inputMode="decimal"
                    value={microAnnualRatePct}
                    onChange={(e) => setMicroAnnualRatePct(e.target.value)}
                    placeholder={lang === 'ar' ? 'استعلم حياً أو أدخل النسبة' : 'Fetch live or enter %'}
                    className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'مدة الاستثمار (بالأشهر)' : 'Period (Months)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    inputMode="numeric"
                    value={microMonths}
                    onChange={(e) => setMicroMonths(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'ضريبة العائد القانونية (%)' : 'Statutory Tax on Yield (%)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    step="0.5"
                    inputMode="decimal"
                    value={microTaxPct}
                    onChange={(e) => setMicroTaxPct(e.target.value)}
                    placeholder="0 / 20"
                    className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {lang === 'ar' ? 'التضخم السنوي المتوقع (% - اختياري)' : 'Inflation Rate (% - optional)'}
                  </label>
                  <input
                    type="number"
                    min={-50}
                    max={200}
                    step="0.5"
                    inputMode="decimal"
                    value={microInflationPct}
                    onChange={(e) => setMicroInflationPct(e.target.value)}
                    placeholder={lang === 'ar' ? 'لحساب القوة الشرائية' : 'For real purchasing power'}
                    className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </div>
              </div>

              {/* Statutory Tax Presets (Official Rules Only) */}
              <div className="pt-2 border-t border-slate-100 space-y-2 no-print">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'ضرائب قانونية موثقة:' : 'Verified Statutory Tax Presets:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { val: '0', label: lang === 'ar' ? '0% (شهادات/صناديق نقد)' : '0% (Bank CDs / MM Funds)' },
                    { val: '20', label: lang === 'ar' ? '20% (أذون الخزانة)' : '20% (Egypt T-Bills)' },
                    { val: '10', label: lang === 'ar' ? '10% (توزيعات/أسهم مقيدة)' : '10% (EGX Dividends)' },
                  ].map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setMicroTaxPct(p.val)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                        microTaxPct === p.val
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {microLastLookupSource && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                  {lang === 'ar'
                    ? `تم تطبيق السعر الرسمي المستعلم عنه من: ${microLastLookupSource}`
                    : `Applied official rate from live lookup: ${microLastLookupSource}`}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 no-print">
                <MotionButton
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}</span>
                </MotionButton>
                <MotionButton
                  type="button"
                  disabled={!microComputation.isValid}
                  onClick={handleExportMicroCsv}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B192C] cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
                </MotionButton>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              {!microComputation.isValid ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2.5">
                  <Calculator className="w-7 h-7 text-emerald-700 mx-auto" />
                  <h3 className="text-base font-bold text-[#0B192C]">
                    {lang === 'ar'
                      ? 'أدخل رأس مالك وسعر العائد الرسمي (أو استعلم عنه حياً أدناه)'
                      : 'Enter Your Capital & Official Rate (or Run Live Official Lookup Below)'}
                  </h3>
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                    {lang === 'ar'
                      ? 'بمجرد إدخال المبلغ ونسبة العائد السنوي المعلنة، تحسب المنصة صافي الربح بعد الضريبة والعائد الشهري والقوة الشرائية بعد التضخم.'
                      : 'Once you enter capital and an official annual yield rate, the calculator outputs exact net profit after tax, monthly income, and inflation-adjusted value.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <StaggerSection className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                      <p className="text-xs text-slate-500">
                        {lang === 'ar' ? 'صافي الربح بعد الضريبة' : 'Net Return After Tax'}
                      </p>
                      <p className="text-lg font-bold font-mono-num text-emerald-700">
                        {microCurrency}{' '}
                        {microComputation.netReturn.toLocaleString('en-US', {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono-num">
                        {lang === 'ar' ? 'الإجمالي قبل الضريبة:' : 'Gross:'}{' '}
                        {microComputation.grossReturn.toLocaleString('en-US', {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </StaggerCard>

                    <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                      <p className="text-xs text-slate-500">
                        {lang === 'ar' ? 'المكافئ الشهري التقريبي' : 'Monthly Equivalent'}
                      </p>
                      <p className="text-lg font-bold font-mono-num text-[#0B192C]">
                        {microCurrency}{' '}
                        {microComputation.monthlyEquivalent.toLocaleString('en-US', {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {lang === 'ar' ? `على ${microComputation.months} شهرًا` : `Over ${microComputation.months} mos`}
                      </p>
                    </StaggerCard>

                    <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                      <p className="text-xs text-slate-500">
                        {lang === 'ar' ? 'الرصيد الكلي بنهاية المدة' : 'Ending Balance'}
                      </p>
                      <p className="text-lg font-bold font-mono-num text-[#0B192C]">
                        {microCurrency}{' '}
                        {microComputation.endingBalance.toLocaleString('en-US', {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <p className="text-[11px] text-amber-700 font-mono-num">
                        {lang === 'ar' ? 'الضريبة المخصومة:' : 'Tax:'}{' '}
                        {microComputation.taxAmount.toLocaleString('en-US', {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </StaggerCard>

                    <StaggerCard className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                      <p className="text-xs text-slate-500">
                        {lang === 'ar' ? 'القيمة الحقيقية بعد التضخم' : 'Real Value (After Inflation)'}
                      </p>
                      <p
                        className={`text-lg font-bold font-mono-num ${
                          microComputation.realNetGain === null
                            ? 'text-slate-600'
                            : microComputation.realNetGain >= 0
                              ? 'text-emerald-700'
                              : 'text-red-700'
                        }`}
                      >
                        {microComputation.realEndingBalance !== null
                          ? `${microCurrency} ${microComputation.realEndingBalance.toLocaleString('en-US', {
                              maximumFractionDigits: 2,
                            })}`
                          : lang === 'ar'
                            ? 'أدخل التضخم'
                            : 'Enter Inflation'}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono-num">
                        {microComputation.realAnnualYieldPct !== null
                          ? `${lang === 'ar' ? 'العائد الحقيقي:' : 'Real Rate:'} ${microComputation.realAnnualYieldPct.toFixed(2)}%`
                          : lang === 'ar'
                            ? 'معدل صافي اسمي: ' + microComputation.effectiveNetAnnualPct.toFixed(2) + '%'
                            : 'Net Nominal: ' + microComputation.effectiveNetAnnualPct.toFixed(2) + '%'}
                      </p>
                    </StaggerCard>
                  </StaggerSection>

                  {microCurrency === 'EGP' && microComputation.budget < 25000 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 leading-relaxed">
                      <strong>{lang === 'ar' ? 'تنبيه قانوني لمبلغك:' : 'Statutory Threshold Note:'}</strong>{' '}
                      {lang === 'ar'
                        ? `رأس مالك (${microComputation.budget.toLocaleString('en-US')} ج.م) مؤهل للشهادات البنكية وصناديق الاستثمار والذهب، لكنه أقل من الحد الأدنى الرسمي لأذون الخزانة المصرية (25,000 ج.م).`
                        : `Your budget (${microComputation.budget.toLocaleString('en-US')} EGP) qualifies for Bank CDs, FRA Money Market Funds, and Gold, while Egypt T-Bills require 25,000 EGP minimum.`}
                    </div>
                  )}
                </div>
              )}

              <AiInPlatformPanel
                lang={lang}
                mode="projection"
                currentPage="calculator"
                figures={{
                  track: 'micro_retail',
                  capital: microBudget,
                  currency: microCurrency,
                  horizonMonths: microMonths,
                  enteredAnnualRatePct: microAnnualRatePct,
                  withholdingTaxPct: microTaxPct,
                  inflationPct: microInflationPct,
                  computed: microComputation.isValid
                    ? {
                        grossReturn: Math.round(microComputation.grossReturn),
                        netReturn: Math.round(microComputation.netReturn),
                        endingBalance: Math.round(microComputation.endingBalance),
                        monthlyEquivalent: Math.round(microComputation.monthlyEquivalent),
                        effectiveNetAnnualPct: Number(
                          microComputation.effectiveNetAnnualPct.toFixed(2)
                        ),
                        realEndingBalance:
                          microComputation.realEndingBalance === null
                            ? null
                            : Math.round(microComputation.realEndingBalance),
                      }
                    : 'not computed yet (inputs incomplete)',
                }}
                titleAr="توقعات الذكاء الاصطناعي على ميزانيتك"
                titleEn="AI projection on your budget"
                subtitleAr="يبني توقعات من المبلغ والمدة اللي كتبتهم فوق ويعرضها كتقديرات، مع الافتراضات اللي بيعتمد عليها."
                subtitleEn="Builds forward projections from the amount and horizon you entered above, shown as estimates with their assumptions."
                actionAr="احسب التوقعات"
                actionEn="Project the numbers"
                requestAr="ابنِ لي توقعات على الأرقام اللي فوق: قيمة المبلغ في نهاية المدة في ٣ سيناريوهات (متحفظ / أساسي / متفائل) بمعدلات سنوية تفترضها أنت، واذكر الافتراضات."
                requestEn="Project the figures above: the value of the amount at the end of the horizon under 3 scenarios (conservative / base / optimistic) with annual rates you assume, and state the assumptions."
              />

              <SmartAICopilotCard
                lang={lang}
                moduleContext="calculator_micro"
                titleAr="استعلام حي من المصادر الرسمية وتطبيق النسبة في الحاسبة"
                titleEn="Live Official Yield Lookup & Calculator Sync"
                subtitleAr="اضغط على أي وعاء استثماري أدناه ليجلب الذكاء الاصطناعي أحدث عائد منشور وضريبته ويطبقه مباشرة في حقول الحاسبة."
                subtitleEn="Click an official benchmark below to fetch live central-bank/market yields via Search Grounding and populate the calculator."
                userInputsSummary={`Budget: ${microBudget || 'Not entered'} ${microCurrency}, Entered Rate: ${microAnnualRatePct || 'None'}%, Tax: ${microTaxPct || '0'}%, Inflation: ${microInflationPct || 'Not entered'}%, Months: ${microMonths}`}
                onOfficialLookupApplied={handleApplyOfficialLookup}
                officialLookupTopics={[
                  {
                    labelAr: 'تطبيق أحدث شهادة بنكية مصرية',
                    labelEn: 'Apply Latest Egypt Bank CD Rate',
                    topic: 'أحدث سعر فائدة شهادات الادخار الثلاثية في البنك الأهلي المصري وبنك مصر 2025 2026',
                  },
                  {
                    labelAr: 'تطبيق عائد أذون الخزانة (ضريبة 20%)',
                    labelEn: 'Apply Egypt T-Bills (20% Tax)',
                    topic: 'متوسط عائد أذون الخزانة المصرية لمدة عام البنك المركزي المصري ضريبة 20%',
                  },
                  {
                    labelAr: 'أحدث عائد لصناديق النقد اليومية (مصر)',
                    labelEn: 'Latest Egypt Money Market Fund Yield',
                    topic: 'متوسط عائد صناديق الاستثمار النقدية اليومية في مصر 2025 2026',
                  },
                  {
                    labelAr: 'التضخم الرسمي الحالي في مصر (المركزي/CAPMAS)',
                    labelEn: 'Latest Official Egypt Inflation',
                    topic: 'معدل التضخم السنوي الأساسي والعام البنك المركزي المصري والجهاز المركزي للتعبئة العامة والإحصاء 2025 2026',
                  },
                ]}
                quickPrompts={[
                  {
                    ar: 'ما هي أفضل طريقة لتوظيف المبلغ المدخل بالحاسبة مع الحفاظ على السيولة؟',
                    en: 'How should I allocate this calculator budget while preserving liquidity?',
                    verifyWithSearch: true,
                  },
                ]}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
      {/* Top Mode Toggle & Print Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-amber-50 border border-amber-200 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => {
                toggleSimpleCalc(true);
                setCalcMode('single');
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                simpleCalc && calcMode === 'single'
                  ? 'bg-[#0B192C] text-amber-300 shadow-sm'
                  : 'text-slate-700 hover:text-[#0B192C]'
              }`}
            >
              {lang === 'ar' ? 'الوضع البسيط (للمبتدئين)' : 'Simple Calculator'}
            </button>
            <button
              type="button"
              onClick={() => toggleSimpleCalc(false)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                !simpleCalc
                  ? 'bg-[#0B192C] text-amber-300 shadow-sm'
                  : 'text-slate-700 hover:text-[#0B192C]'
              }`}
            >
              {lang === 'ar' ? 'الحسابات المتقدمة (NPV · IRR)' : 'Advanced (NPV · IRR)'}
            </button>
          </div>

          {!simpleCalc && (
            <div className="inline-flex p-1 bg-slate-100 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setCalcMode('single')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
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
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  calcMode === 'compare_hubs'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#0B192C]'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'مقارنة SCZone vs JAFZA ماليًا' : 'SCZone vs JAFZA Financial Duel'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('glossary')}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-[#0B192C] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-700" />
              <span>{lang === 'ar' ? 'مش فاهم المصطلحات؟ (دليل المبتدئ)' : 'Beginner Terms Guide'}</span>
            </button>
          )}
          <MotionButton
            type="button"
            onClick={() => window.print()}
            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#0B192C] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-700" />
            <span>{lang === 'ar' ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
          </MotionButton>
        </div>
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
              onClick={clearInputs}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0B192C] cursor-pointer no-print"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'مسح الكل' : 'Clear All'}</span>
            </MotionButton>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'ar' ? 'اسم المشروع' : 'Project Name'}
              </label>
              <input
                type="text"
                maxLength={140}
                value={projectName}
                placeholder={lang === 'ar' ? 'أدخل اسم مشروعك الفعلي' : 'Enter your project name'}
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
                {simpleCalc
                  ? lang === 'ar'
                    ? `رأس المال اللي هتبدأ بيه (${currency})`
                    : `Starting Budget (${currency})`
                  : lang === 'ar'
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
                  {simpleCalc
                    ? lang === 'ar'
                      ? `المبيعات المتوقعة في السنة (${currency})`
                      : `Expected Yearly Sales (${currency})`
                    : lang === 'ar'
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
                  {simpleCalc
                    ? lang === 'ar'
                      ? `المصاريف السنوية المتوقعة (${currency})`
                      : `Expected Yearly Expenses (${currency})`
                    : lang === 'ar'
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

            {!simpleCalc && (
              <>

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

            {/* Optional Straight-Line D&A Tax Shield + Law 72/2017 Sector A */}
            <div className="pt-1 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'ar'
                    ? 'فترة الإهلاك المحاسبي D&A (سنوات — 0 لتعطيل الإهلاك)'
                    : 'Straight-Line D&A Horizon (yrs — 0 to omit D&A)'}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={30}
                  value={depreciationYears}
                  onChange={(e) => setDepreciationYears(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  {lang === 'ar'
                    ? 'الإهلاك لا يُخصم من التدفق النقدي الحر بل يخفض الوعاء الضريبي مع ترحيل الخسائر تلقائيًا حتى 5 سنوات.'
                    : 'Depreciation reduces taxable income without deducting operating cash flow; losses auto-carry forward up to 5 years.'}
                </p>
              </div>

              {zoneId === 'sczone' && (
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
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
                          ? 'يخصم حتى 50% من التكلفة الاستثمارية من صافي الأرباح (22.5%) خلال السنوات 1–7 بحد أقصى 80% من رأس المال المدفوع.'
                          : 'Deducts up to 50% of CAPEX against taxable profits (22.5%) across Years 1–7, capped at 80% of paid-up capital.'}
                      </span>
                    </div>
                  </label>

                  {sectorAShieldEnabled && (
                    <div className="pt-2 border-t border-emerald-200/80 grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                      <div>
                        <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                          {lang === 'ar'
                            ? 'نسبة رأس المال المدفوع من CAPEX (%)'
                            : 'Paid-Up Capital Share (% of CAPEX)'}
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={10}
                          max={100}
                          step={5}
                          value={paidUpCapitalPct}
                          onChange={(e) => setPaidUpCapitalPct(e.target.value)}
                          className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-mono-num bg-white border border-emerald-300 rounded-lg focus:outline-none focus:border-emerald-700"
                        />
                      </div>
                      <div className="text-[11px] text-emerald-900 font-mono-num bg-white/80 rounded-lg px-2.5 py-2 border border-emerald-200/80">
                        <span className="block text-[10px] text-emerald-700">
                          {lang === 'ar' ? 'السقف الفعلي للدرع الضريبي:' : 'Effective Shield Ceiling:'}
                        </span>
                        <strong>
                          {parsed.isValid ? fmtMoney(parsed.activeShieldCap) : '—'}
                        </strong>{' '}
                        <span className="text-[10px]">
                          ({Math.min(50, (numericInputs.paidUpPct * 0.8)).toFixed(0)}% CAPEX)
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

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
            </>
            )}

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
            !numericInputs.hasAnyInput ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2.5">
                <Calculator className="w-7 h-7 text-emerald-700 mx-auto" />
                <p className="text-sm font-bold text-[#0B192C]">
                  {lang === 'ar'
                    ? 'أدخل أرقام مشروعك الحقيقية لحساب صافي القيمة والعائد وفترة الاسترداد'
                    : 'Enter Your Real Project Figures to Compute NPV, IRR & Payback'}
                </p>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  {lang === 'ar'
                    ? 'تم إزالة جميع الأرقام الافتراضية المحفوظة. أدخل رأس المال والمبيعات والمصاريف ومدة المشروع (1–25 سنة) في الحقول المقابلة.'
                    : 'All pre-filled assumptions have been removed. Enter your initial CAPEX, annual revenue, annual OpEx, and horizon (1–25 yrs) on the left.'}
                </p>
              </div>
            ) : (
              <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-2">
                <AlertTriangle className="w-6 h-6 text-red-600 mx-auto" />
                <p className="text-sm font-bold text-red-800">
                  {lang === 'ar'
                    ? 'البيانات غير مكتملة أو غير صالحة للحساب'
                    : 'Incomplete or Invalid Data for Calculation'}
                </p>
                <p className="text-xs text-slate-600">
                  {lang === 'ar'
                    ? 'تأكد من استكمال جميع الحقول المطلوبة وأن رأس المال الاستثماري أكبر من الصفر والمدة بين 1 و25 سنة.'
                    : 'Ensure all required fields are filled, Initial CAPEX > 0, and duration is between 1 and 25 years.'}
                </p>
              </div>
            )
          ) : calcMode === 'compare_hubs' && dualHubComparison ? (
            <>
              {/* Dual-Hub Side-by-Side Comparison */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-[#0B192C]">
                      {lang === 'ar'
                        ? 'المقارنة المالية المؤسسية: SCZone مقابل JAFZA'
                        : 'Institutional Dual-Hub Financial Modeling: SCZone vs JAFZA'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lang === 'ar'
                        ? 'قارن المنطقتين مع التحكم المستقل في معدل الخصم (WACC) لكل دولة وفارق التكلفة التشغيلية.'
                        : 'Compare both corridors with independent country WACC discount rates, Sector A cap, and optional OpEx differential.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-[11px] font-semibold shrink-0 no-print">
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
                    <button
                      type="button"
                      onClick={() => setDuelSczoneShield((v) => !v)}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        duelSczoneShield
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      {duelSczoneShield
                        ? lang === 'ar'
                          ? 'درع أ: مفعّل'
                          : 'Shield A: ON'
                        : lang === 'ar'
                          ? 'درع أ: معطّل'
                          : 'Shield A: OFF'}
                    </button>
                  </div>
                </div>

                {/* Institutional Differential Risk & Cost Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs no-print">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'معدل خصم WACC — SCZone (%)' : 'SCZone WACC Discount (%)'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      value={duelSczoneWaccPct}
                      onChange={(e) => setDuelSczoneWaccPct(e.target.value)}
                      className="w-full min-h-[38px] px-2.5 py-1.5 font-mono-num bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'معدل خصم WACC — JAFZA (%)' : 'JAFZA WACC Discount (%)'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      value={duelJafzaWaccPct}
                      onChange={(e) => setDuelJafzaWaccPct(e.target.value)}
                      className="w-full min-h-[38px] px-2.5 py-1.5 font-mono-num bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {lang === 'ar' ? 'فارق تشغيل JAFZA عن SCZone (%)' : 'JAFZA vs SCZone OpEx Delta (%)'}
                    </label>
                    <input
                      type="number"
                      step="5"
                      min={-80}
                      max={300}
                      value={duelJafzaOpexDeltaPct}
                      onChange={(e) => setDuelJafzaOpexDeltaPct(e.target.value)}
                      className="w-full min-h-[38px] px-2.5 py-1.5 font-mono-num bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {/* SCZone Card */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0B192C]">SCZone (Egypt)</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                        {duelSczoneShield
                          ? lang === 'ar'
                            ? '22.5% + درع أ'
                            : '22.5% + Shield A'
                          : '22.5%'}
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
                        <span className="text-slate-600">{lang === 'ar' ? 'مؤشر الربحية (PI)' : 'Profitability Index (PI)'}</span>
                        <span className="font-bold font-mono-num text-[#0B192C]">
                          {dualHubComparison.scz.profitabilityIndex.toFixed(2)}x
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
                        <span className="text-slate-600">{lang === 'ar' ? 'فترة الاسترداد (البسيط / المخصوم)' : 'Payback (Simple / Disc.)'}</span>
                        <span className="font-mono-num font-semibold text-[#0B192C]">
                          {dualHubComparison.scz.simplePayback !== null
                            ? `${dualHubComparison.scz.simplePayback.toFixed(1)}`
                            : '—'}
                          {' / '}
                          {dualHubComparison.scz.discountedPayback !== null
                            ? `${dualHubComparison.scz.discountedPayback.toFixed(1)} ${lang === 'ar' ? 'سنة' : 'yrs'}`
                            : lang === 'ar'
                              ? 'يتجاوز المدة'
                              : 'Beyond'}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-emerald-200/80 pt-2">
                        <span className="text-slate-600">{lang === 'ar' ? 'الضريبة الفعلية / الوفورات' : 'Eff. Tax / Shield Saved'}</span>
                        <span className="font-mono-num font-semibold text-emerald-800">
                          {dualHubComparison.scz.effectiveTaxRatePct.toFixed(1)}% / +{fmtMoney(dualHubComparison.scz.totalTaxSaved)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* JAFZA Card */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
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
                        <span className="text-slate-600">{lang === 'ar' ? 'مؤشر الربحية (PI)' : 'Profitability Index (PI)'}</span>
                        <span className="font-bold font-mono-num text-[#0B192C]">
                          {dualHubComparison.jaf.profitabilityIndex.toFixed(2)}x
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
                        <span className="text-slate-600">{lang === 'ar' ? 'فترة الاسترداد (البسيط / المخصوم)' : 'Payback (Simple / Disc.)'}</span>
                        <span className="font-mono-num font-semibold text-[#0B192C]">
                          {dualHubComparison.jaf.simplePayback !== null
                            ? `${dualHubComparison.jaf.simplePayback.toFixed(1)}`
                            : '—'}
                          {' / '}
                          {dualHubComparison.jaf.discountedPayback !== null
                            ? `${dualHubComparison.jaf.discountedPayback.toFixed(1)} ${lang === 'ar' ? 'سنة' : 'yrs'}`
                            : lang === 'ar'
                              ? 'يتجاوز المدة'
                              : 'Beyond'}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-2">
                        <span className="text-slate-600">{lang === 'ar' ? 'الضريبة الفعلية / المسددة' : 'Eff. Tax / Tax Paid'}</span>
                        <span className="font-mono-num font-semibold text-[#0B192C]">
                          {dualHubComparison.jaf.effectiveTaxRatePct.toFixed(1)}% / {fmtMoney(dualHubComparison.jaf.totalTaxPaid)}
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
                        }`
                      : `Risk-Adjusted NPV Spread: ${fmtMoney(Math.abs(dualHubComparison.jaf.npv - dualHubComparison.scz.npv))} in favor of ${
                          dualHubComparison.jaf.npv >= dualHubComparison.scz.npv ? 'JAFZA' : 'SCZone'
                        }`}
                  </span>
                  <span className="text-slate-300 text-[11px] font-mono-num">
                    WACC: SCZone {(dualHubComparison.sczDiscountRate * 100).toFixed(1)}% · JAFZA {(dualHubComparison.jafDiscountRate * 100).toFixed(1)}%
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
          ) : simpleCalc ? (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="space-y-1 border-b border-slate-100 pb-3">
                  <p className="text-xs font-bold text-emerald-700">
                    {lang === 'ar' ? 'النتائج المالية بلغة بسيطة' : 'Your Profit & Payback in Plain Language'}
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                    {zoneId === 'sczone'
                      ? lang === 'ar'
                        ? 'تقدير الأرباح لو فتحت في قناة السويس — مصر'
                        : 'Estimated Outcome in SCZone — Egypt'
                      : lang === 'ar'
                        ? 'تقدير الأرباح لو فتحت في جبل علي — دبي'
                        : 'Estimated Outcome in JAFZA — Dubai'}
                  </h3>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <p className="text-xs text-slate-500">
                      {lang === 'ar' ? 'صافي الربح في السنة الأولى (بعد الضريبة)' : 'Year 1 Net Profit (After Tax)'}
                    </p>
                    <p
                      className={`text-2xl font-bold font-mono-num ${
                        (parsed.schedule[0]?.netCashFlow ?? 0) >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {fmtMoney(parsed.schedule[0]?.netCashFlow ?? 0)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'ar'
                        ? 'المبيعات ناقص المصاريف والضرائب التقديرية'
                        : 'Sales minus operating expenses & estimated tax'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <p className="text-xs text-slate-500">
                      {lang === 'ar' ? 'هترجع فلوسك بعد كام سنة؟' : 'When Do You Recover Your Budget?'}
                    </p>
                    <p className="text-2xl font-bold font-mono-num text-[#0B192C]">
                      {parsed.simplePayback !== null
                        ? `${parsed.simplePayback.toFixed(1)} ${lang === 'ar' ? 'سنة' : 'yrs'}`
                        : lang === 'ar'
                          ? 'أكثر من مدة المشروع'
                          : 'Beyond project horizon'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'ar'
                        ? 'الوقت التقريبي لاسترداد رأس المال المدفوع'
                        : 'Approximate time to break even on initial capital'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <p className="text-xs text-slate-500">
                      {lang === 'ar'
                        ? `إجمالي التدفقات الصافية خلال ${numericInputs.years} سنوات`
                        : `Total Net Cash Over ${numericInputs.years} Years`}
                    </p>
                    <p className="text-2xl font-bold font-mono-num text-[#0B192C]">
                      {fmtMoney(parsed.totalNetCashInflows)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'ar'
                        ? `صافي المكسب بعد استرداد رأس المال: ${fmtMoney(parsed.totalNetCashInflows - parsed.capex)}`
                        : `Net gain above initial capital: ${fmtMoney(parsed.totalNetCashInflows - parsed.capex)}`}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <p className="text-xs text-slate-500">
                      {lang === 'ar' ? 'نسبة الربح الإجمالي على رأس المال' : 'Total Return on Budget'}
                    </p>
                    <p
                      className={`text-2xl font-bold font-mono-num ${
                        parsed.roiPct >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {parsed.roiPct.toFixed(1)}%
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'ar'
                        ? `معدل الضريبة الفعلي: ${parsed.effectiveTaxRatePct.toFixed(1)}%`
                        : `Effective tax rate: ${parsed.effectiveTaxRatePct.toFixed(1)}%`}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#0B192C] text-white p-4 space-y-2">
                  <p className="text-xs font-bold text-amber-300">
                    {lang === 'ar' ? 'خلاصة بسيطة للأرقام:' : 'What This Means in Plain Terms:'}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {(parsed.schedule[0]?.netCashFlow ?? 0) > 0 && parsed.simplePayback !== null
                      ? lang === 'ar'
                        ? `بناءً على الأرقام اللي أدخلتها، المشروع بيحقق ربح سنوي موجب وبيقدر يرجّع رأس ماله بالكامل في حوالي ${parsed.simplePayback.toFixed(1)} سنة.`
                        : `Based on your numbers, the business generates positive annual profit and recovers its initial budget in roughly ${parsed.simplePayback.toFixed(1)} years.`
                      : (parsed.schedule[0]?.netCashFlow ?? 0) > 0
                        ? lang === 'ar'
                          ? `المشروع بيحقق أرباحاً سنوية، لكن المدة المختارة (${numericInputs.years} سنوات) أقصر من مدة استرداد كامل رأس المال.`
                          : `The project turns an annual profit, though ${numericInputs.years} years is shorter than the full payback window.`
                        : lang === 'ar'
                          ? 'المصاريف السنوية أكبر من المبيعات المتوقعة؛ جرّب زيادة المبيعات أو تقليل المصاريف التشغيلية.'
                          : 'Yearly expenses exceed expected sales; try adjusting revenue upward or lowering operating costs.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => toggleSimpleCalc(false)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0B192C] cursor-pointer"
                  >
                    {lang === 'ar'
                      ? 'عرض التفاصيل المتقدمة (NPV · IRR · جدول السنوات)'
                      : 'Show Advanced Financials (NPV · IRR · Yearly Table)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleSimpleCalc(false);
                      setCalcMode('compare_hubs');
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    <GitCompareArrows className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'قارن أرباح مصر بدبي مباشرة' : 'Compare Egypt vs Dubai Returns'}</span>
                  </button>
                </div>
              </div>
            </div>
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

              {/* Tax Shield, Profitability Index & Effective Tax Strip */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B192C]">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    {lang === 'ar' ? 'المعدل الضريبي الفعلي:' : 'Effective Tax:'}{' '}
                    <span className="font-mono-num text-emerald-700">
                      {parsed.effectiveTaxRatePct.toFixed(2)}%
                    </span>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="font-semibold text-[#0B192C]">
                    {lang === 'ar' ? 'مؤشر الربحية (PI):' : 'Profitability Index (PI):'}{' '}
                    <span className="font-mono-num text-[#0B192C]">
                      {parsed.profitabilityIndex.toFixed(2)}x
                    </span>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="font-semibold text-[#0B192C]">
                    {lang === 'ar' ? 'هامش EBITDA (سنة 1):' : 'Yr-1 EBITDA Margin:'}{' '}
                    <span className="font-mono-num text-[#0B192C]">
                      {parsed.ebitdaMarginYr1Pct.toFixed(1)}%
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

              <AiInPlatformPanel
                lang={lang}
                mode="projection"
                currentPage="calculator"
                figures={{
                  track: 'enterprise_zone',
                  projectName: projectName || null,
                  zone: zoneId,
                  currency,
                  initialInvestment: initialInvestment || null,
                  annualRevenue: annualRevenue || null,
                  annualOpex: annualOpex || null,
                  revenueGrowthPct: revenueGrowthPct || null,
                  durationYears: durationYears || null,
                  discountRatePct: discountRatePct || null,
                  computed: {
                    npv: Math.round(parsed.npv),
                    roiPct: Number(parsed.roiPct.toFixed(1)),
                    irrPct: parsed.irrPct === null ? null : Number(parsed.irrPct.toFixed(2)),
                    profitabilityIndex: Number(parsed.profitabilityIndex.toFixed(2)),
                    simplePayback:
                      parsed.simplePayback === null
                        ? null
                        : Number(parsed.simplePayback.toFixed(2)),
                    effectiveTaxRatePct: Number(parsed.effectiveTaxRatePct.toFixed(2)),
                    ebitdaMarginYr1Pct: Number(parsed.ebitdaMarginYr1Pct.toFixed(1)),
                  },
                }}
                titleAr="توقعات الذكاء الاصطناعي على أرقام المشروع"
                titleEn="AI projection on the project figures"
                subtitleAr="يبني توقعات من رأس المال والإيراد والمدة اللي فوق، ويعرضها كتقديرات مع افتراضاتها."
                subtitleEn="Builds forward projections from the capital, revenue and horizon above, shown as estimates with their assumptions."
                actionAr="احسب التوقعات"
                actionEn="Project the numbers"
                requestAr="ابنِ لي توقعات على أرقام المشروع اللي فوق: التدفق النقدي والقيمة في نهاية المدة في ٣ سيناريوهات (متحفظ / أساسي / متفائل) بمعدلات تفترضها أنت، واذكر الافتراضات وحدودها."
                requestEn="Project the project figures above: cash flow and end-of-horizon value under 3 scenarios (conservative / base / optimistic) with rates you assume, and state the assumptions and their limits."
              />

              {/* 3-Scenario Stress Test Sensitivity Table */}
              {sensitivityMatrix && (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0B192C]">
                      {lang === 'ar'
                        ? 'اختبار الحساسية الاستثمارية (سيناريوهات الضغط والنمو)'
                        : 'Institutional Sensitivity Stress Matrix (Bear / Base / Bull)'}
                    </h3>
                    <span className="text-[11px] font-mono-num text-slate-500">{currency}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="py-2 px-3.5 text-start font-semibold">
                            {lang === 'ar' ? 'السيناريو' : 'Scenario'}
                          </th>
                          <th className="py-2 px-3.5 text-end font-semibold">NPV</th>
                          <th className="py-2 px-3.5 text-end font-semibold">PI</th>
                          <th className="py-2 px-3.5 text-end font-semibold">IRR</th>
                          <th className="py-2 px-3.5 text-end font-semibold">
                            {lang === 'ar' ? 'الاسترداد' : 'Payback'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono-num">
                        {sensitivityMatrix.map((row) => (
                          <tr
                            key={row.id}
                            className={row.id === 'base' ? 'bg-emerald-50/40 font-semibold' : ''}
                          >
                            <td className="py-2.5 px-3.5 font-sans text-slate-800">
                              {row.label[lang]}
                            </td>
                            <td
                              className={`py-2.5 px-3.5 text-end font-bold ${
                                row.res.npv >= 0 ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {fmtMoney(row.res.npv)}
                            </td>
                            <td className="py-2.5 px-3.5 text-end text-[#0B192C]">
                              {row.res.profitabilityIndex.toFixed(2)}x
                            </td>
                            <td className="py-2.5 px-3.5 text-end text-[#0B192C]">
                              {row.res.irrPct !== null ? `${row.res.irrPct.toFixed(1)}%` : '—'}
                            </td>
                            <td className="py-2.5 px-3.5 text-end text-slate-600">
                              {row.res.simplePayback !== null
                                ? `${row.res.simplePayback.toFixed(1)} ${lang === 'ar' ? 'س' : 'y'}`
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <SmoothCollapse open={showEquations}>
                <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 space-y-3 text-xs leading-relaxed">
                  <h3 className="font-bold text-white text-sm">
                    {lang === 'ar'
                      ? 'المعادلات والافتراضات المستخدمة'
                      : 'Equations & Modeling Assumptions'}
                  </h3>
                  <ul className="space-y-1.5 font-mono-num text-slate-300" dir="ltr">
                    <li>• EBT_t = EBITDA_t − StraightLineDA_t (DA = CAPEX / D&A_Years if &gt; 0)</li>
                    <li>• Taxable Profit_t = max(0, EBT_t − LossCarryforward_5yr − SectorAShield_t)</li>
                    <li>• Sector A Cap = min(0.50 × CAPEX, 0.80 × PaidUpCapital) [Yrs 1–7]</li>
                    <li>• Net CF_t = EBITDA_t − (Taxable Profit_t × TaxRate)</li>
                    <li>• NPV = Σ [Net CF_t / (1 + r)^t] − CAPEX · PI = (NPV + CAPEX) / CAPEX</li>
                    <li>• IRR: Rate r* where NPV(r*) = 0 · ROI (%) = [(Σ Net CF_t − CAPEX) / CAPEX] × 100</li>
                  </ul>
                  <p className="text-slate-400">
                    {lang === 'ar'
                      ? 'الافتراضات: يبدأ التشغيل من السنة 1، وتُرحَّل الخسائر الضريبية تلقائيًا حتى 5 سنوات، ويُحتسب درع القطاع (أ) بحد أقصى 50% من التكلفة الاستثمارية وبما لا يجاوز 80% من رأس المال المدفوع خلال السنوات 1–7.'
                      : 'Assumptions: Operating cash flows start at t=1; operating losses auto-carry forward up to 5 years; Sector A deducts up to 50% of CAPEX capped at 80% of Paid-Up Capital over Years 1–7.'}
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

          <SmartAICopilotCard
            lang={lang}
            moduleContext="calculator_enterprise"
            titleAr="المحلل المالي الذكي — تدقيق الافتراضات الضريبية والتشغيلية"
            titleEn="AI Financial Analyst — Verify Tax & Cost Assumptions"
            subtitleAr="تحقق من معدلات الضرائب والخصم في SCZone وجافزا أو اطلب مراجعة ذكية لنسب التدفقات النقدية المدخلة."
            subtitleEn="Audit SCZone Law 72/2017 deductions, UAE QFZP 0%/9% CIT rules, or your entered financial ratios live."
            userInputsSummary={
              parsed.isValid
                ? `Zone: ${zoneId}, Currency: ${currency}, CAPEX: ${parsed.capex}, NPV: ${parsed.npv.toFixed(0)}, IRR: ${parsed.irrPct?.toFixed(1) ?? 'N/A'}%, Payback: ${parsed.simplePayback?.toFixed(1) ?? 'N/A'} yrs`
                : `Zone: ${zoneId}, Currency: ${currency}, Inputs pending.`
            }
            onOfficialLookupApplied={(res) => {
              if (res.taxRatePct !== null) setTaxRatePct(String(res.taxRatePct));
            }}
            officialLookupTopics={[
              {
                labelAr: 'ضريبة الشركات في مصر وحافز القطاع أ',
                labelEn: 'Egypt CIT & Sector A 50% Relief',
                topic: 'ضريبة أرباح الشركات في مصر 22.5% وحافز القطاع أ 50% قانون 72 لسنة 2017',
              },
              {
                labelAr: 'ضريبة الشركات الإماراتية (0% QFZP / 9%)',
                labelEn: 'UAE CIT (0% QFZP / 9%)',
                topic: 'UAE Corporate Tax 0% Qualifying Free Zone Person 9% statutory rate FTA',
              },
            ]}
            quickPrompts={[
              {
                ar: 'هل تنطبق ضريبة 22.5% أم درع القطاع أ (50%) على هذا المشروع في SCZone؟',
                en: 'Does the 50% Sector A tax shield apply to this project under Egypt Law 72/2017?',
                verifyWithSearch: true,
              },
            ]}
          />
        </div>
      </div>
        </div>
      )}
    </div>
  );
};
