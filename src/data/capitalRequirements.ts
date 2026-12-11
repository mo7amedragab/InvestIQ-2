import type { InvestorProjectInput, LocalizedText } from '../types';
import { FX_FROM_USD, formatMoney } from '../utils/money';

/**
 * Published capital requirements only.
 *
 * Every entry below is quoted from a published source with its URL and the date
 * it was checked. There is no per-sector minimum capital published by either
 * zone, so this file contains none: it carries what the zones and Egyptian
 * company law actually publish.
 */
export interface PublishedRequirement {
  id: 'sczone' | 'jafza' | 'egypt_joint_stock' | 'egypt_llc';
  hasNumericMinimum: boolean;
  amountLocal?: number;
  localCurrency?: 'EGP' | 'AED';
  statement: LocalizedText;
  sourceName: LocalizedText;
  sourceUrl: string;
  checkedOn: string;
}

const CHECKED_ON = '2026-12-12';

export const SCZONE_REQUIREMENT: PublishedRequirement = {
  id: 'sczone',
  hasNumericMinimum: false,
  statement: {
    ar: 'المنطقة الاقتصادية لقناة السويس: «لا يوجد حد أدنى من متطلبات رأس المال، ولكن يجب على المستثمرين إظهار أدلة على التمويل وخطة عمل سليمة للحصول على ترخيص للعمل».',
    en: 'SCZone: "There is no minimum capital requirement, but investors must show evidence of funding and a sound business plan to obtain a license for operation."',
  },
  sourceName: { ar: 'الأسئلة المتداولة — المنطقة الاقتصادية لقناة السويس', en: 'SCZone FAQ' },
  sourceUrl: 'https://sczone.eg/faq/',
  checkedOn: CHECKED_ON,
};

export const JAFZA_REQUIREMENT: PublishedRequirement = {
  id: 'jafza',
  hasNumericMinimum: false,
  statement: {
    ar: 'جافزا: «جافزا لا تفرض حدًا أدنى لرأس المال على الشركة ذات المساهم الواحد أو متعددة المساهمين، لكن يجب أن يكون رأس المال كافيًا للأنشطة المرخص لها» (قبل 2017 كان الحد مليون درهم للفرد و500 ألف درهم لكل مساهم).',
    en: 'JAFZA: "Jafza does not prescribe a minimum share capital for an FZE or FZCO, but require that a company must have a share capital that is sufficient for the activities for which it is licensed." (Before 2017 the minimums were AED 1,000,000 for an FZE and AED 500,000 per shareholder for an FZCO.)',
  },
  sourceName: { ar: 'مركز المصادر — جافزا', en: 'JAFZA Resource Centre' },
  sourceUrl: 'https://www.jafza.ae/resource-centre/',
  checkedOn: CHECKED_ON,
};

export const EGYPT_JOINT_STOCK_REQUIREMENT: PublishedRequirement = {
  id: 'egypt_joint_stock',
  hasNumericMinimum: true,
  amountLocal: 250000,
  localCurrency: 'EGP',
  statement: {
    ar: 'تأسيس شركة مساهمة في مصر: «ألا يقل رأس المال المصدر عن 250 ألف جنيه»، ويُسدد 10% من رأس المال المصدر عند التأسيس (بحد أدنى 1,000 جنيه وأقصى 25,000 جنيه رسم تصديق).',
    en: 'Egyptian joint-stock company formation: "issued capital shall not be less than EGP 250,000", with 10% of the issued capital paid at incorporation.',
  },
  sourceName: {
    ar: 'دليل مركز خدمات المستثمرين 2026 — الهيئة العامة للاستثمار والمناطق الحرة',
    en: 'Investor Service Centre Guide 2026 — General Authority for Investment and Free Zones (GAFI)',
  },
  sourceUrl: 'https://gafiadmin.gafi.gov.eg/media/22wj3otb/isc-guide-gafi-2026-10mb.pdf',
  checkedOn: CHECKED_ON,
};

export const EGYPT_LLC_REQUIREMENT: PublishedRequirement = {
  id: 'egypt_llc',
  hasNumericMinimum: false,
  statement: {
    ar: 'الشركة ذات المسؤولية المحدودة: أُلغي الحد الأدنى لرأس المال ولقيمة الحصة بتعديل المادة 116 من قانون 159 لسنة 1981 بقرار وزير الاستثمار رقم 69 لسنة 2009، وأصبح رأس المال يُحدَّد باتفاق الشركاء.',
    en: 'Limited liability company: the minimum capital and minimum share value were abolished by the amendment to Article 116 of Law 159/1981 under Minister of Investment Decree 69/2009; capital is set by agreement of the partners.',
  },
  sourceName: {
    ar: 'قانون شركات المساهمة رقم 159 لسنة 1981 (المادة 116) — نص القانون',
    en: 'Joint Stock Companies Law 159/1981 (Article 116) — law text',
  },
  sourceUrl:
    'https://www.investinegypt.gov.eg/Documents/Law%20No.%20159%20of%201981%20promulgating%20the%20Law%20of%20Joint%20Stock%20Companies%2C%20Limited%20Liability%20Companies%20and%20Limited%20Liability%20Companies.pdf',
  checkedOn: CHECKED_ON,
};

export const PUBLISHED_CAPITAL_REQUIREMENTS: PublishedRequirement[] = [
  SCZONE_REQUIREMENT,
  JAFZA_REQUIREMENT,
  EGYPT_JOINT_STOCK_REQUIREMENT,
  EGYPT_LLC_REQUIREMENT,
];

/**
 * The catalog loads the approved value from Firestore (if any) and registers it
 * here, so every gate in the app reads the same approved threshold.
 */
let activeJointStockMinimumEgp: number | null = null;

export function setActiveJointStockMinimumEgp(value: number | null): void {
  activeJointStockMinimumEgp =
    typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

export function getActiveJointStockMinimumEgp(): number {
  return activeJointStockMinimumEgp ?? EGYPT_JOINT_STOCK_REQUIREMENT.amountLocal ?? 0;
}

export interface CapitalGateResult {
  ok: boolean;
  /** The only published numeric floor: the Egyptian joint-stock company minimum. */
  thresholdEgp: number;
  enteredEgp: number;
  thresholdText: string;
  enteredText: string;
}

/**
 * The platform will not score a project whose capital is below the only
 * published numeric requirement that exists (the Egyptian joint-stock company
 * minimum). Neither zone publishes a capital minimum for the activity itself.
 */
export function evaluateCapitalGate(
  input: Pick<InvestorProjectInput, 'capexUsd' | 'currency'>,
  lang: 'ar' | 'en' = 'ar'
): CapitalGateResult {
  const thresholdEgp = getActiveJointStockMinimumEgp();
  const enteredEgp = Math.max(0, input.capexUsd || 0) * FX_FROM_USD.EGP;
  return {
    ok: enteredEgp >= thresholdEgp,
    thresholdEgp,
    enteredEgp,
    thresholdText: formatMoney(thresholdEgp / FX_FROM_USD.EGP, input.currency, lang),
    enteredText: formatMoney(input.capexUsd, input.currency, lang),
  };
}

export const SMALL_BUDGET_ADVICE: LocalizedText = {
  ar: 'المنصة مش هتطلع لك درجة ولا تقرير تحت الحد المنشور الوحيد المتاح، لأن أي نتيجة تحته هتكون تخمينًا. اللي تقدر تعمله فعلاً بالمبلغ ده: تبدأ بشركة ذات مسؤولية محدودة (مفيش لها حد أدنى منشور) أو شركة خدمات صغيرة خارج المناطق، أو تدخل حاضنة أعمال، أو تشارك مستثمرًا يكمل رأس المال — وأي ترخيص في المنطقة بيحتاج إثبات تمويل وخطة عمل.',
  en: 'The platform will not produce a score or a report below the only published numeric requirement, because any result under it would be a guess. What you can actually do at this amount: register a limited liability company (no published minimum), run a small services company outside the zones, join a business incubator, or bring in an investor to complete the capital — and any zone licence needs evidence of funding and a business plan.',
};
