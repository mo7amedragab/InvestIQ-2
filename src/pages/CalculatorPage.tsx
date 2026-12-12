import React, { useEffect, useMemo, useState } from 'react';
import { useExplainSnapshot } from '../context/ExplainContext';
import { useInvestorProfile } from '../context/InvestorProfileContext';
import MicroInvestorCalculator from '../components/MicroInvestorCalculator';
import { EGYPT_JOINT_STOCK_REQUIREMENT, evaluateCapitalGate } from '../data/capitalRequirements';
import { FX_FROM_USD, formatMoney, toUsd } from '../utils/money';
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
  formatFirestoreUiError,
  saveUserProject,
  updateUserProject,
  type SavedProjectRecord,
} from '../firebase';
import { CalculatorSeedConfig, Language, PageId, ZoneId } from '../types';
import { ELIGIBLE_ACTIVITIES_DATA } from '../data/researchData';
import { t } from '../i18n/translations';
import {
  AnimatedIconBadge,
  AnimatedNumber,
  MotionButton,
  SmoothCollapse,
  StaggerCard,
  StaggerSection,
} from '../components/MotionPrimitives';

/** Published-floor notice: shown in both the simple and the advanced results. */
const PublishedFloorNotice: React.FC<{ lang: Language; enteredEgp: number; currency: CurrencyCode }> = ({
  lang,
  enteredEgp,
  currency,
}) => {
  const floorEgp = EGYPT_JOINT_STOCK_REQUIREMENT.amountLocal ?? 0;
  if (!Number.isFinite(enteredEgp) || enteredEgp <= 0 || enteredEgp >= floorEgp) return null;
  return (
    <div className="bg-warn-soft border border-warn-line rounded-2xl p-4 space-y-1.5 text-xs text-warn-ink">
      <p className="font-bold">
        {lang === 'ar'
          ? `تنبيه: المبلغ اللي كتبته (${formatMoney(enteredEgp / FX_FROM_USD.EGP, currency, lang)}) أقل من الحد المنشور لتأسيس شركة مساهمة (${formatMoney(floorEgp / FX_FROM_USD.EGP, currency, lang)})`
          : `Note: the amount you entered (${formatMoney(enteredEgp / FX_FROM_USD.EGP, currency, lang)}) is below the published joint-stock company minimum (${formatMoney(floorEgp / FX_FROM_USD.EGP, currency, lang)})`}
      </p>
      <p className="leading-relaxed">
        {lang === 'ar'
          ? 'الحساب ده نموذج رياضي على أرقامك، مش دليل إن المشروع قابل للتأسيس أو الترخيص. المنطقتان مش بينشروا حد أدنى للنشاط، لكن الترخيص بيحتاج إثبات تمويل وخطة عمل.'
          : 'This calculation is a mathematical model on your numbers, not proof the project can be incorporated or licensed. Neither zone publishes an activity minimum, but a licence needs evidence of funding and a business plan.'}
      </p>
      <a
        href={EGYPT_JOINT_STOCK_REQUIREMENT.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="underline"
      >
        {lang === 'ar' ? 'المصدر: ' : 'Source: '}
        {EGYPT_JOINT_STOCK_REQUIREMENT.sourceName[lang]}
      </a>
    </div>
  );
};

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
  const [nameDirty, setNameDirty] = useState(false);
  const [sectorDirty, setSectorDirty] = useState(false);

  const { profile: activeProfile, microProfile, setMicroProfile } = useInvestorProfile();
  const activeActivityLabel = (() => {
    const found = ELIGIBLE_ACTIVITIES_DATA.find((a) => a.id === activeProfile.activityId);
    return found ? t(found.label, lang) : lang === 'ar' ? 'غير محدد' : 'Not set';
  })();
  const [projectName, setProjectName] = useState(activeProfile.projectName.trim());
  const [zoneId, setZoneId] = useState<ZoneId>('sczone');
  const [sector, setSector] = useState(activeActivityLabel);
  const [currency, setCurrency] = useState<CurrencyCode>(activeProfile.currency ?? 'EGP');
  const [initialInvestment, setInitialInvestment] = useState<string>('');
  const [annualRevenue, setAnnualRevenue] = useState<string>('');
  const [annualOpex, setAnnualOpex] = useState<string>('');
  const [revenueGrowthPct, setRevenueGrowthPct] = useState<string>('5');
  const [opexGrowthPct, setOpexGrowthPct] = useState<string>('3');
  const [durationYears, setDurationYears] = useState<string>('7');
  const [discountRatePct, setDiscountRatePct] = useState<string>('12');
  const [taxRatePct, setTaxRatePct] = useState<string>('22.5');
  const [sectorAShieldEnabled, setSectorAShieldEnabled] = useState<boolean>(true);
  const [paidUpCapitalPct, setPaidUpCapitalPct] = useState<string>('100');
  const [depreciationYears, setDepreciationYears] = useState<string>('0');
  const [jafzaCompareRatePct, setJafzaCompareRatePct] = useState<'0' | '9'>('0');
  const [duelSczoneShield, setDuelSczoneShield] = useState<boolean>(true);
  const [duelSczoneWaccPct, setDuelSczoneWaccPct] = useState<string>('12');
  const [duelJafzaWaccPct, setDuelJafzaWaccPct] = useState<string>('12');
  const [duelJafzaOpexDeltaPct, setDuelJafzaOpexDeltaPct] = useState<string>('0');
  const [currencySwitchWarn, setCurrencySwitchWarn] = useState<CurrencyCode | null>(null);
  const [showEquations, setShowEquations] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!nameDirty && !loadedProject && !seedConfig) {
      setProjectName(activeProfile.projectName.trim());
    }
    if (!sectorDirty && !loadedProject && !seedConfig) {
      setSector(activeActivityLabel);
    }
  }, [
    lang,
    nameDirty,
    sectorDirty,
    loadedProject,
    seedConfig,
    activeProfile.projectName,
    activeActivityLabel,
  ]);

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
    // Sales and operating costs are the investor's own numbers: never derived
    // from the capital, never carried over from another project.
    setAnnualRevenue(
      typeof config.suggestedAnnualRevenue === 'number' ? String(config.suggestedAnnualRevenue) : ''
    );
    setAnnualOpex(
      typeof config.suggestedAnnualOpex === 'number' ? String(config.suggestedAnnualOpex) : ''
    );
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
    const hasAllRequired =
      initialInvestment.trim().length > 0 &&
      annualRevenue.trim().length > 0 &&
      annualOpex.trim().length > 0 &&
      revenueGrowthPct.trim().length > 0 &&
      opexGrowthPct.trim().length > 0 &&
      durationYears.trim().length > 0 &&
      discountRatePct.trim().length > 0 &&
      taxRatePct.trim().length > 0;

    const capex = Number(initialInvestment);
    const rev0 = Number(annualRevenue);
    const opex0 = Number(annualOpex);
    const gRevPct = Number(revenueGrowthPct);
    const gOpexPct = Number(opexGrowthPct);
    const rawYears = Number(durationYears);
    const years = Math.round(rawYears);
    const discountRate = Number(discountRatePct) / 100;
    const taxRate = Number(taxRatePct) / 100;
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

  useExplainSnapshot('calculator', {
    screen: 'Financial feasibility calculator',
    zone: zoneId,
    currency,
    initialInvestment,
    annualRevenue,
    annualOpex,
    durationYears,
    discountRatePct,
    taxRatePct,
    valid: parsed.isValid,
    ...(parsed.isValid
      ? {
          npv: parsed.npv,
          irrPct: parsed.irrPct,
          roiPct: parsed.roiPct,
          paybackYears: parsed.simplePayback,
          ebitdaMarginYr1Pct: parsed.ebitdaMarginYr1Pct,
          effectiveTaxRatePct: parsed.effectiveTaxRatePct,
        }
      : {}),
  });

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
    setPaidUpCapitalPct('100');
    setDepreciationYears('0');
    setDuelSczoneShield(true);
    setDuelSczoneWaccPct('12');
    setDuelJafzaWaccPct('12');
    setDuelJafzaOpexDeltaPct('0');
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
      annualRevenue: numericInputs.rev0,
      annualOpex: numericInputs.opex0,
      revenueGrowthPct: Number(revenueGrowthPct),
      opexGrowthPct: Number(opexGrowthPct),
      durationYears: numericInputs.years,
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

  const enteredEgpValue = toUsd(Number(initialInvestment), currency) * FX_FROM_USD.EGP;
  const publishedFloorEgp = EGYPT_JOINT_STOCK_REQUIREMENT.amountLocal ?? 0;
  const belowPublishedFloor =
    Number.isFinite(enteredEgpValue) && enteredEgpValue > 0 && enteredEgpValue < publishedFloorEgp;

  return (
    <div className="space-y-6">
      {/* Top Mode Toggle & Print Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-line rounded-2xl p-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-warn-soft border border-warn-line rounded-xl w-fit">
            <button
              type="button"
              onClick={() => {
                toggleSimpleCalc(true);
                setCalcMode('single');
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                simpleCalc && calcMode === 'single'
                  ? 'bg-brand text-amber-300 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {lang === 'ar' ? 'الوضع البسيط (للمبتدئين)' : 'Simple Calculator'}
            </button>
            <button
              type="button"
              onClick={() => toggleSimpleCalc(false)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                !simpleCalc
                  ? 'bg-brand text-amber-300 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {lang === 'ar' ? 'الحسابات المتقدمة (NPV · IRR)' : 'Advanced (NPV · IRR)'}
            </button>
          </div>

          {!simpleCalc && (
            <div className="inline-flex p-1 bg-surface-3 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setCalcMode('single')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  calcMode === 'single'
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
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
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'مقارنة SCZone vs JAFZA ماليًا' : 'SCZone vs JAFZA Financial Duel'}</span>
              </button>
            </div>
          )}
        </div>

        <MotionButton
          type="button"
          onClick={() => window.print()}
          className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-line hover:bg-surface-2 text-ink text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5 text-success" />
          <span>{lang === 'ar' ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
        </MotionButton>
      </div>

      {/* Small investor tier: enter a budget, see what the published products reach */}
      <MicroInvestorCalculator
        lang={lang}
        budgetAmount={microProfile.budgetAmount}
        currency={microProfile.currency}
        onBudgetChange={(value) =>
          setMicroProfile((prev) => ({
            ...prev,
            budgetAmount: typeof value === 'number' && value > 0 ? value : null,
          }))
        }
        onCurrencyChange={(value) => setMicroProfile((prev) => ({ ...prev, currency: value }))}
      />

      {/* Mandatory Estimate & Single-Currency Disclaimer */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-warn-soft/80 border border-warn-line rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-warn-ink"
      >
        <AlertTriangle className="w-4 h-4 text-warn shrink-0 mt-0.5" />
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
          className="bg-success-soft border border-success-line rounded-xl p-3.5 flex items-center gap-2.5 text-xs sm:text-sm text-success-ink no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          <span>{saveNotice}</span>
        </motion.div>
      )}

      {saveError && (
        <div className="bg-danger-soft border border-danger-line rounded-xl p-3.5 text-xs sm:text-sm text-danger-ink no-print">
          {saveError}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Inputs Panel */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="lg:col-span-5 bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-line-soft pb-3">
            <div className="flex items-center gap-2">
              <AnimatedIconBadge className="w-8 h-8 rounded-lg bg-success-soft text-success">
                <Calculator className="w-4 h-4" />
              </AnimatedIconBadge>
              <h2 className="text-base font-bold text-ink">
                {lang === 'ar' ? 'مدخلات المشروع والافتراضات' : 'Project Inputs & Assumptions'}
              </h2>
            </div>
            <MotionButton
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-subtle hover:text-ink cursor-pointer no-print"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'افتراضي' : 'Reset'}</span>
            </MotionButton>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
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
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  {lang === 'ar' ? 'المنطقة المستهدفة' : 'Target Zone'}
                </label>
                <select
                  value={zoneId}
                  onChange={(e) => handleZoneChange(e.target.value as ZoneId)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
                >
                  <option value="sczone">SCZone (Egypt)</option>
                  <option value="jafza">JAFZA (Dubai, UAE)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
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
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  {lang === 'ar' ? 'العملة الموحدة للحساب' : 'Unified Currency'}
                </label>
                <select
                  value={currency}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-line rounded-lg bg-surface-2 focus:bg-surface focus:outline-none focus:border-brand"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EGP">EGP (ج.م)</option>
                  <option value="AED">AED (د.إ)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  {lang === 'ar' ? 'مدة المشروع (1–25 سنة)' : 'Duration (1–25 yrs)'}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={25}
                  value={durationYears}
                  onChange={(e) => setDurationYears(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <p className="text-[11px] text-ink-subtle bg-surface-2 border border-line rounded-lg p-2.5 leading-relaxed">
              {lang === 'ar'
                ? 'الحاسبة مش بتفترض مبيعاتك ولا مصاريفك. الأرقام اللي هتكتبها هنا هي اللي بتتحسب، والنتيجة بتتغيّر معاها.'
                : 'The calculator does not assume your sales or costs. Only the numbers you type here are used, and the result moves with them.'}
            </p>



            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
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
                placeholder={lang === 'ar' ? 'اكتب المبلغ' : 'Enter amount'}
                onChange={(e) => setInitialInvestment(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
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
                  placeholder={lang === 'ar' ? 'مبيعاتك المتوقعة' : 'Your expected sales'}
                  onChange={(e) => setAnnualRevenue(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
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
                  placeholder={lang === 'ar' ? 'مصاريفك المتوقعة' : 'Your expected costs'}
                  onChange={(e) => setAnnualOpex(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {!simpleCalc && (
              <>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  {lang === 'ar' ? 'نمو الإيرادات السنوي (%)' : 'Revenue Growth (%)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={revenueGrowthPct}
                  onChange={(e) => setRevenueGrowthPct(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  {lang === 'ar' ? 'نمو التشغيل السنوي (%)' : 'OpEx Growth (%)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={opexGrowthPct}
                  onChange={(e) => setOpexGrowthPct(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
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
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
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
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {/* Optional Straight-Line D&A Tax Shield + Law 72/2017 Sector A */}
            <div className="pt-1 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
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
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono-num border border-line rounded-lg focus:outline-none focus:border-brand"
                />
                <p className="text-[11px] text-ink-subtle mt-1">
                  {lang === 'ar'
                    ? 'الإهلاك لا يُخصم من التدفق النقدي الحر بل يخفض الوعاء الضريبي مع ترحيل الخسائر تلقائيًا حتى 5 سنوات.'
                    : 'Depreciation reduces taxable income without deducting operating cash flow; losses auto-carry forward up to 5 years.'}
                </p>
              </div>

              {zoneId === 'sczone' && (
                <div className="p-3.5 rounded-xl bg-success-soft/70 border border-success-line space-y-3">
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
                      <span className="block text-[11px] text-success-ink leading-relaxed">
                        {lang === 'ar'
                          ? 'يخصم حتى 50% من التكلفة الاستثمارية من صافي الأرباح (22.5%) خلال السنوات 1–7 بحد أقصى 80% من رأس المال المدفوع.'
                          : 'Deducts up to 50% of CAPEX against taxable profits (22.5%) across Years 1–7, capped at 80% of paid-up capital.'}
                      </span>
                    </div>
                  </label>

                  {sectorAShieldEnabled && (
                    <div className="pt-2 border-t border-success-line/80 grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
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
                          className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-mono-num bg-surface border border-success-line rounded-lg focus:outline-none focus:border-emerald-700"
                        />
                      </div>
                      <div className="text-[11px] text-success-ink font-mono-num bg-surface/80 rounded-lg px-2.5 py-2 border border-success-line/80">
                        <span className="block text-[10px] text-success">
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
            <div className="pt-2 border-t border-line-soft space-y-2 no-print">
              <p className="text-[11px] font-semibold text-ink-subtle">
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
                        ? 'bg-brand text-white border-brand'
                        : 'bg-surface-2 text-ink-muted border-line'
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
            <div className="pt-2 border-t border-line-soft space-y-2.5 no-print">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {canUpdateInPlace && user ? (
                  <MotionButton
                    type="button"
                    disabled={saving || !parsed.isValid}
                    onClick={() => void handleSaveScenario('update')}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-brand hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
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
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-line hover:bg-surface-2 text-ink text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-success" />
                  <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
                </MotionButton>
              </div>

              {canUpdateInPlace && user && (
                <MotionButton
                  type="button"
                  disabled={saving || !parsed.isValid}
                  onClick={() => void handleSaveScenario('new')}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg border border-success-line bg-success-soft/70 hover:bg-success-soft text-success-ink text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-success" />
                  <span>{lang === 'ar' ? 'حفظ كنسخة جديدة منفصلة' : 'Save as New Copy'}</span>
                </MotionButton>
              )}
            </div>

            <MotionButton
              type="button"
              onClick={() => setShowEquations((v) => !v)}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-line hover:bg-surface-2 text-xs font-semibold text-ink cursor-pointer no-print"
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
          {belowPublishedFloor ? (
            <div className="space-y-4">
              <PublishedFloorNotice lang={lang} enteredEgp={enteredEgpValue} currency={currency} />
              <div className="bg-surface border border-line rounded-2xl p-6 text-center space-y-2">
                <p className="text-sm font-bold text-ink">
                  {lang === 'ar'
                    ? 'مفيش نتائج معروضة تحت الحد المنشور'
                    : 'No results are shown below the published requirement'}
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {lang === 'ar'
                    ? 'المنصة مش هتحسب أرباح أو فترة استرداد لمبلغ أقل من الحد المنشور الوحيد المتاح، لأن أي رقم تحتيه هيكون تخمينًا مش نموذجًا. زوّد المبلغ أو راجع المتطلبات المنشورة قبل أي قرار.'
                    : 'The platform will not compute profit or payback below the only published requirement, because any figure under it would be a guess rather than a model. Raise the amount or review the published requirements first.'}
                </p>
              </div>
            </div>
          ) : !parsed.isValid ? (
            <div className="bg-surface border border-danger-line rounded-2xl p-8 text-center space-y-2">
              <AlertTriangle className="w-6 h-6 text-danger mx-auto" />
              <p className="text-sm font-bold text-danger-ink">
                {lang === 'ar'
                  ? 'البيانات غير كافية أو غير صالحة للحساب'
                  : 'Insufficient or Invalid Data for Calculation'}
              </p>
              <p className="text-xs text-ink-muted">
                {lang === 'ar'
                  ? 'تأكد من أن رأس المال الاستثماري أكبر من الصفر وأن مدة المشروع بين 1 و25 سنة.'
                  : 'Ensure Initial CAPEX > 0 and project duration is between 1 and 25 years.'}
              </p>
            </div>
          ) : calcMode === 'compare_hubs' && dualHubComparison ? (
            <>
              {/* Dual-Hub Side-by-Side Comparison */}
              <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line-soft pb-4">
                  <div>
                    <h3 className="text-base font-bold text-ink">
                      {lang === 'ar'
                        ? 'المقارنة المالية المؤسسية: SCZone مقابل JAFZA'
                        : 'Institutional Dual-Hub Financial Modeling: SCZone vs JAFZA'}
                    </h3>
                    <p className="text-xs text-ink-subtle mt-0.5">
                      {lang === 'ar'
                        ? 'قارن المنطقتين مع التحكم المستقل في معدل الخصم (WACC) لكل دولة وفارق التكلفة التشغيلية.'
                        : 'Compare both corridors with independent country WACC discount rates, Sector A cap, and optional OpEx differential.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 bg-surface-3 p-1 rounded-lg text-[11px] font-semibold shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => setJafzaCompareRatePct('0')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        jafzaCompareRatePct === '0'
                          ? 'bg-brand text-white'
                          : 'text-ink-muted'
                      }`}
                    >
                      {lang === 'ar' ? 'جافزا 0% مؤهل' : 'JAFZA 0%'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setJafzaCompareRatePct('9')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        jafzaCompareRatePct === '9'
                          ? 'bg-brand text-white'
                          : 'text-ink-muted'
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
                          : 'text-ink-muted'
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
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-2 border border-line rounded-xl p-3.5 text-xs no-print">
                  <div>
                    <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                      {lang === 'ar' ? 'معدل خصم WACC — SCZone (%)' : 'SCZone WACC Discount (%)'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      value={duelSczoneWaccPct}
                      onChange={(e) => setDuelSczoneWaccPct(e.target.value)}
                      className="w-full min-h-[38px] px-2.5 py-1.5 font-mono-num bg-surface border border-line rounded-lg focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                      {lang === 'ar' ? 'معدل خصم WACC — JAFZA (%)' : 'JAFZA WACC Discount (%)'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      value={duelJafzaWaccPct}
                      onChange={(e) => setDuelJafzaWaccPct(e.target.value)}
                      className="w-full min-h-[38px] px-2.5 py-1.5 font-mono-num bg-surface border border-line rounded-lg focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                      {lang === 'ar' ? 'فارق تشغيل JAFZA عن SCZone (%)' : 'JAFZA vs SCZone OpEx Delta (%)'}
                    </label>
                    <input
                      type="number"
                      step="5"
                      min={-80}
                      max={300}
                      value={duelJafzaOpexDeltaPct}
                      onChange={(e) => setDuelJafzaOpexDeltaPct(e.target.value)}
                      className="w-full min-h-[38px] px-2.5 py-1.5 font-mono-num bg-surface border border-line rounded-lg focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {/* SCZone Card */}
                  <div className="rounded-xl border border-success-line bg-success-soft/40 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-ink">SCZone (Egypt)</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-success-ink">
                        {duelSczoneShield
                          ? lang === 'ar'
                            ? '22.5% + درع أ'
                            : '22.5% + Shield A'
                          : '22.5%'}
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'صافي القيمة الحالية (NPV)' : 'NPV'}</span>
                        <span className={`font-bold font-mono-num ${dualHubComparison.scz.npv >= 0 ? 'text-success' : 'text-danger'}`}>
                          {fmtMoney(dualHubComparison.scz.npv)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'مؤشر الربحية (PI)' : 'Profitability Index (PI)'}</span>
                        <span className="font-bold font-mono-num text-ink">
                          {dualHubComparison.scz.profitabilityIndex.toFixed(2)}x
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'معدل العائد الداخلي (IRR)' : 'IRR'}</span>
                        <span className="font-bold font-mono-num text-ink">
                          {dualHubComparison.scz.irrPct !== null ? `${dualHubComparison.scz.irrPct.toFixed(2)}%` : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'العائد الإجمالي (ROI)' : 'Total ROI'}</span>
                        <span className="font-bold font-mono-num text-ink">
                          {dualHubComparison.scz.roiPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'فترة الاسترداد (البسيط / المخصوم)' : 'Payback (Simple / Disc.)'}</span>
                        <span className="font-mono-num font-semibold text-ink">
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
                      <div className="flex justify-between border-t border-success-line/80 pt-2">
                        <span className="text-ink-muted">{lang === 'ar' ? 'الضريبة الفعلية / الوفورات' : 'Eff. Tax / Shield Saved'}</span>
                        <span className="font-mono-num font-semibold text-success-ink">
                          {dualHubComparison.scz.effectiveTaxRatePct.toFixed(1)}% / +{fmtMoney(dualHubComparison.scz.totalTaxSaved)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* JAFZA Card */}
                  <div className="rounded-xl border border-line bg-surface-2/70 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-ink">JAFZA (Dubai, UAE)</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-surface-3 text-ink">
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
                        <span className="text-ink-muted">{lang === 'ar' ? 'صافي القيمة الحالية (NPV)' : 'NPV'}</span>
                        <span className={`font-bold font-mono-num ${dualHubComparison.jaf.npv >= 0 ? 'text-success' : 'text-danger'}`}>
                          {fmtMoney(dualHubComparison.jaf.npv)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'مؤشر الربحية (PI)' : 'Profitability Index (PI)'}</span>
                        <span className="font-bold font-mono-num text-ink">
                          {dualHubComparison.jaf.profitabilityIndex.toFixed(2)}x
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'معدل العائد الداخلي (IRR)' : 'IRR'}</span>
                        <span className="font-bold font-mono-num text-ink">
                          {dualHubComparison.jaf.irrPct !== null ? `${dualHubComparison.jaf.irrPct.toFixed(2)}%` : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'العائد الإجمالي (ROI)' : 'Total ROI'}</span>
                        <span className="font-bold font-mono-num text-ink">
                          {dualHubComparison.jaf.roiPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{lang === 'ar' ? 'فترة الاسترداد (البسيط / المخصوم)' : 'Payback (Simple / Disc.)'}</span>
                        <span className="font-mono-num font-semibold text-ink">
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
                      <div className="flex justify-between border-t border-line pt-2">
                        <span className="text-ink-muted">{lang === 'ar' ? 'الضريبة الفعلية / المسددة' : 'Eff. Tax / Tax Paid'}</span>
                        <span className="font-mono-num font-semibold text-ink">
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
              <PublishedFloorNotice
                lang={lang}
                enteredEgp={toUsd(Number(initialInvestment), currency) * FX_FROM_USD.EGP}
                currency={currency}
              />
              <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="space-y-1 border-b border-line-soft pb-3">
                  <p className="text-xs font-bold text-success">
                    {lang === 'ar' ? 'النتائج المالية بلغة بسيطة' : 'Your Profit & Payback in Plain Language'}
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-ink">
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
                  <div className="rounded-xl bg-surface-2 border border-line p-4 space-y-1">
                    <p className="text-xs text-ink-subtle">
                      {lang === 'ar' ? 'صافي الربح في السنة الأولى (بعد الضريبة)' : 'Year 1 Net Profit (After Tax)'}
                    </p>
                    <p
                      className={`text-2xl font-bold font-mono-num ${
                        (parsed.schedule[0]?.netCashFlow ?? 0) >= 0 ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {fmtMoney(parsed.schedule[0]?.netCashFlow ?? 0)}
                    </p>
                    <p className="text-[11px] text-ink-subtle">
                      {lang === 'ar'
                        ? 'المبيعات ناقص المصاريف والضرائب التقديرية'
                        : 'Sales minus operating expenses & estimated tax'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-surface-2 border border-line p-4 space-y-1">
                    <p className="text-xs text-ink-subtle">
                      {lang === 'ar' ? 'هترجع فلوسك بعد كام سنة؟' : 'When Do You Recover Your Budget?'}
                    </p>
                    <p className="text-2xl font-bold font-mono-num text-ink">
                      {parsed.simplePayback !== null
                        ? `${parsed.simplePayback.toFixed(1)} ${lang === 'ar' ? 'سنة' : 'yrs'}`
                        : lang === 'ar'
                          ? 'أكثر من مدة المشروع'
                          : 'Beyond project horizon'}
                    </p>
                    <p className="text-[11px] text-ink-subtle">
                      {lang === 'ar'
                        ? 'الوقت التقريبي لاسترداد رأس المال المدفوع'
                        : 'Approximate time to break even on initial capital'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-surface-2 border border-line p-4 space-y-1">
                    <p className="text-xs text-ink-subtle">
                      {lang === 'ar'
                        ? `إجمالي التدفقات الصافية خلال ${numericInputs.years} سنوات`
                        : `Total Net Cash Over ${numericInputs.years} Years`}
                    </p>
                    <p className="text-2xl font-bold font-mono-num text-ink">
                      {fmtMoney(parsed.totalNetCashInflows)}
                    </p>
                    <p className="text-[11px] text-ink-subtle">
                      {lang === 'ar'
                        ? `صافي المكسب بعد استرداد رأس المال: ${fmtMoney(parsed.totalNetCashInflows - parsed.capex)}`
                        : `Net gain above initial capital: ${fmtMoney(parsed.totalNetCashInflows - parsed.capex)}`}
                    </p>
                  </div>

                  <div className="rounded-xl bg-surface-2 border border-line p-4 space-y-1">
                    <p className="text-xs text-ink-subtle">
                      {lang === 'ar' ? 'نسبة الربح الإجمالي على رأس المال' : 'Total Return on Budget'}
                    </p>
                    <p
                      className={`text-2xl font-bold font-mono-num ${
                        parsed.roiPct >= 0 ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {parsed.roiPct.toFixed(1)}%
                    </p>
                    <p className="text-[11px] text-ink-subtle">
                      {lang === 'ar'
                        ? `معدل الضريبة الفعلي: ${parsed.effectiveTaxRatePct.toFixed(1)}%`
                        : `Effective tax rate: ${parsed.effectiveTaxRatePct.toFixed(1)}%`}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-brand text-white p-4 space-y-2">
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

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line-soft">
                  <button
                    type="button"
                    onClick={() => toggleSimpleCalc(false)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-surface-2 hover:bg-surface-3 text-xs font-bold text-ink cursor-pointer"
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
              <PublishedFloorNotice
                lang={lang}
                enteredEgp={toUsd(Number(initialInvestment), currency) * FX_FROM_USD.EGP}
                currency={currency}
              />
              {/* 4 Financial KPI Result Cards */}
              <StaggerSection className="grid sm:grid-cols-2 gap-4">
                <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-ink-subtle">
                    {lang === 'ar' ? 'صافي القيمة الحالية (NPV)' : 'Net Present Value (NPV)'}
                  </p>
                  <p className="text-[10px] text-ink-subtle leading-snug">
                    {lang === 'ar'
                      ? 'قيمة المشروع بعملة النهارده بعد خصم الفايدة'
                      : 'What the project is worth today, after discounting'}
                  </p>
                  <p
                    className={`text-2xl font-bold font-mono-num ${
                      parsed.npv >= 0 ? 'text-success' : 'text-danger'
                    }`}
                  >
                    <AnimatedNumber value={parsed.npv} format={(v) => fmtMoney(v)} durationMs={440} />
                  </p>
                  <p className="text-[11px] text-ink-subtle">
                    {parsed.npv >= 0
                      ? lang === 'ar'
                        ? 'موجب وفق معدل الخصم المفترض'
                        : 'Positive at assumed discount rate'
                      : lang === 'ar'
                        ? 'سالب وفق معدل الخصم المفترض'
                        : 'Negative at assumed discount rate'}
                  </p>
                </StaggerCard>

                <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-ink-subtle">
                    {lang === 'ar' ? 'معدل العائد الداخلي (IRR)' : 'Internal Rate of Return (IRR)'}
                  </p>
                  <p className="text-[10px] text-ink-subtle leading-snug">
                    {lang === 'ar'
                      ? 'العائد السنوي اللي المشروع بيحققه فعليًا'
                      : 'The yearly return the project actually earns'}
                  </p>
                  <p className="text-2xl font-bold text-ink font-mono-num">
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
                  <p className="text-[11px] text-ink-subtle">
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

                <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-ink-subtle">
                    {lang === 'ar'
                      ? 'العائد الإجمالي على الاستثمار (ROI)'
                      : 'Total Return on Investment (ROI)'}
                  </p>
                  <p className="text-[10px] text-ink-subtle leading-snug">
                    {lang === 'ar'
                      ? 'كل ١٠٠ جنيه تحطها، ترجع كام جنيه مكسب'
                      : 'For every 100 you put in, how much comes back as profit'}
                  </p>
                  <p
                    className={`text-2xl font-bold font-mono-num ${
                      parsed.roiPct >= 0 ? 'text-success' : 'text-danger'
                    }`}
                  >
                    <AnimatedNumber
                      value={parsed.roiPct}
                      format={(v) => `${v.toFixed(1)}%`}
                      durationMs={440}
                    />
                  </p>
                  <p className="text-[11px] text-ink-subtle">
                    {lang === 'ar'
                      ? `إجمالي التدفقات الصافية: ${fmtMoney(parsed.totalNetCashInflows)}`
                      : `Total Net Inflows: ${fmtMoney(parsed.totalNetCashInflows)}`}
                  </p>
                </StaggerCard>

                <StaggerCard className="bg-surface border border-line rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-ink-subtle">
                    {lang === 'ar' ? 'فترة استرداد رأس المال' : 'Payback Period'}
                  </p>
                  <p className="text-[10px] text-ink-subtle leading-snug">
                    {lang === 'ar'
                      ? 'بعد كام سنة ترجع فلوسك اللي حطيتها'
                      : 'How many years until your money comes back'}
                  </p>
                  <p className="text-2xl font-bold text-ink font-mono-num">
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
                  <p className="text-[11px] text-ink-subtle">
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
              <div className="bg-surface-2 border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <ShieldCheck className="w-4 h-4 text-success shrink-0" />
                    {lang === 'ar' ? 'المعدل الضريبي الفعلي:' : 'Effective Tax:'}{' '}
                    <span className="font-mono-num text-success">
                      {parsed.effectiveTaxRatePct.toFixed(2)}%
                    </span>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="font-semibold text-ink">
                    {lang === 'ar' ? 'مؤشر الربحية (PI):' : 'Profitability Index (PI):'}{' '}
                    <span className="font-mono-num text-ink">
                      {parsed.profitabilityIndex.toFixed(2)}x
                    </span>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="font-semibold text-ink">
                    {lang === 'ar' ? 'هامش EBITDA (سنة 1):' : 'Yr-1 EBITDA Margin:'}{' '}
                    <span className="font-mono-num text-ink">
                      {parsed.ebitdaMarginYr1Pct.toFixed(1)}%
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono-num">
                  <span className="text-ink-muted">
                    {lang === 'ar' ? 'الضرائب المسددة:' : 'Tax Paid:'}{' '}
                    <strong className="text-ink">{fmtMoney(parsed.totalTaxPaid)}</strong>
                  </span>
                  {parsed.totalTaxSaved > 0 && (
                    <span className="text-success font-bold">
                      {lang === 'ar' ? 'وفورات درع القطاع (أ):' : 'Sector A Shield Saved:'}{' '}
                      +{fmtMoney(parsed.totalTaxSaved)}
                    </span>
                  )}
                </div>
              </div>

              {/* 3-Scenario Stress Test Sensitivity Table */}
              {sensitivityMatrix && (
                <div className="bg-surface border border-line rounded-2xl overflow-hidden">
                  <div className="px-5 py-3 border-b border-line flex items-center justify-between">
                    <h3 className="text-sm font-bold text-ink">
                      {lang === 'ar'
                        ? 'اختبار الحساسية الاستثمارية (سيناريوهات الضغط والنمو)'
                        : 'Institutional Sensitivity Stress Matrix (Bear / Base / Bull)'}
                    </h3>
                    <span className="text-[11px] font-mono-num text-ink-subtle">{currency}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-surface-2 border-b border-line text-ink-muted">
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
                      <tbody className="divide-y divide-line-soft font-mono-num">
                        {sensitivityMatrix.map((row) => (
                          <tr
                            key={row.id}
                            className={row.id === 'base' ? 'bg-success-soft/40 font-semibold' : ''}
                          >
                            <td className="py-2.5 px-3.5 font-sans text-ink">
                              {row.label[lang]}
                            </td>
                            <td
                              className={`py-2.5 px-3.5 text-end font-bold ${
                                row.res.npv >= 0 ? 'text-success' : 'text-danger'
                              }`}
                            >
                              {fmtMoney(row.res.npv)}
                            </td>
                            <td className="py-2.5 px-3.5 text-end text-ink">
                              {row.res.profitabilityIndex.toFixed(2)}x
                            </td>
                            <td className="py-2.5 px-3.5 text-end text-ink">
                              {row.res.irrPct !== null ? `${row.res.irrPct.toFixed(1)}%` : '—'}
                            </td>
                            <td className="py-2.5 px-3.5 text-end text-ink-muted">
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
                  <p className="text-ink-subtle">
                    {lang === 'ar'
                      ? 'الافتراضات: يبدأ التشغيل من السنة 1، وتُرحَّل الخسائر الضريبية تلقائيًا حتى 5 سنوات، ويُحتسب درع القطاع (أ) بحد أقصى 50% من التكلفة الاستثمارية وبما لا يجاوز 80% من رأس المال المدفوع خلال السنوات 1–7.'
                      : 'Assumptions: Operating cash flows start at t=1; operating losses auto-carry forward up to 5 years; Sector A deducts up to 50% of CAPEX capped at 80% of Paid-Up Capital over Years 1–7.'}
                  </p>
                </div>
              </SmoothCollapse>

              {/* Cash Flow Charts */}
              <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-4">
                <h3 className="text-sm font-bold text-ink">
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
              <div className="bg-surface border border-line rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
                  <h3 className="text-sm font-bold text-ink">
                    {lang === 'ar' ? 'جدول التدفقات النقدية السنوية' : 'Annual Cash Flow Schedule'}
                  </h3>
                  <span className="text-xs font-mono-num text-ink-subtle">{currency}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-surface-2 border-b border-line text-xs text-ink-muted">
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
                    <tbody className="divide-y divide-line-soft font-mono-num">
                      {parsed.schedule.map((row) => (
                        <tr key={row.year} className="hover:bg-surface-2/70">
                          <td className="py-2.5 px-3 font-semibold text-ink">
                            {row.year}
                          </td>
                          <td className="py-2.5 px-3 text-end text-ink-muted">
                            {row.revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </td>
                          <td className="py-2.5 px-3 text-end text-ink-muted">
                            {row.opex.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </td>
                          <td className="py-2.5 px-3 text-end text-ink-muted">
                            {row.tax.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                            {row.taxSaved > 0 && (
                              <span className="block text-[10px] text-success">
                                (-{row.taxSaved.toLocaleString('en-US', { maximumFractionDigits: 0 })})
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-end font-semibold text-ink">
                            {row.netCashFlow.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-end font-semibold ${
                              row.cumulativeCashFlow >= 0 ? 'text-success' : 'text-ink-muted'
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
