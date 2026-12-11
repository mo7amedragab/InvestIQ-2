import type { LocalizedText } from '../types';

/**
 * The published sources the platform quotes, with the exact sentence it stores
 * for each one. A scheduled or manual check re-reads the source, asks only for
 * the verbatim sentence that answers the question, and compares that sentence
 * with the baseline below. Nothing here is ever written without approval.
 */
export interface MonitoredSource {
  id: string;
  sourceName: LocalizedText;
  sourceUrl: string;
  question: string;
  baselineQuote: LocalizedText;
  targetCollection: 'catalogRequirements';
  targetId: string;
  field: 'statementAr' | 'statementEn' | 'amountLocal';
  fieldLabel: LocalizedText;
  /** When the field is a number, the quote is parsed with a fixed regex. */
  numeric?: boolean;
  checkedOn: string;
}

export const MONITORED_SOURCES: MonitoredSource[] = [
  {
    id: 'sczone_minimum_capital',
    sourceName: { ar: 'الأسئلة المتداولة — المنطقة الاقتصادية لقناة السويس', en: 'SCZone FAQ' },
    sourceUrl: 'https://sczone.eg/faq/',
    question:
      'What is the minimum capital requirement for investment in the SCZone? Quote the exact answer sentence.',
    baselineQuote: {
      ar: 'There is no minimum capital requirement, but investors must show evidence of funding and a sound business plan to obtain a license for operation.',
      en: 'There is no minimum capital requirement, but investors must show evidence of funding and a sound business plan to obtain a license for operation.',
    },
    targetCollection: 'catalogRequirements',
    targetId: 'sczone_minimum',
    field: 'statementEn',
    fieldLabel: { ar: 'متطلب رأس المال — SCZone', en: 'Capital requirement — SCZone' },
    checkedOn: '2026-12-12',
  },
  {
    id: 'jafza_minimum_capital',
    sourceName: { ar: 'مركز المصادر — جافزا', en: 'JAFZA Resource Centre' },
    sourceUrl: 'https://www.jafza.ae/resource-centre/',
    question:
      'What are the financial / minimum share capital requirements for starting a company in Jebel Ali Free Zone? Quote the exact answer sentence.',
    baselineQuote: {
      ar: 'Jafza does not prescribe a minimum share capital for an FZE or FZCO, but require that a company must have a share capital that is sufficient for the activities for which it is licensed.',
      en: 'Jafza does not prescribe a minimum share capital for an FZE or FZCO, but require that a company must have a share capital that is sufficient for the activities for which it is licensed.',
    },
    targetCollection: 'catalogRequirements',
    targetId: 'jafza_minimum',
    field: 'statementEn',
    fieldLabel: { ar: 'متطلب رأس المال — جافزا', en: 'Capital requirement — JAFZA' },
    checkedOn: '2026-12-12',
  },
  {
    id: 'egypt_joint_stock_minimum',
    sourceName: {
      ar: 'دليل مركز خدمات المستثمرين 2026 — الهيئة العامة للاستثمار',
      en: 'Investor Service Centre Guide 2026 — GAFI',
    },
    sourceUrl: 'https://gafiadmin.gafi.gov.eg/media/22wj3otb/isc-guide-gafi-2026-10mb.pdf',
    question:
      'What is the minimum issued capital (رأس المال المصدر) required to incorporate a joint stock company in Egypt? Quote the exact sentence containing the amount.',
    baselineQuote: {
      ar: 'ألا يقل رأس المال المصدر عن 250 ألف جنيه',
      en: 'ألا يقل رأس المال المصدر عن 250 ألف جنيه',
    },
    targetCollection: 'catalogRequirements',
    targetId: 'egypt_joint_stock_minimum',
    field: 'amountLocal',
    fieldLabel: { ar: 'الحد الأدنى لرأس مال الشركة المساهمة (جنيه)', en: 'Joint-stock minimum capital (EGP)' },
    numeric: true,
    checkedOn: '2026-12-12',
  },
  {
    id: 'egypt_llc_minimum',
    sourceName: { ar: 'قانون 159 لسنة 1981 — المادة 116', en: 'Law 159/1981 — Article 116' },
    sourceUrl:
      'https://www.investinegypt.gov.eg/Documents/Law%20No.%20159%20of%201981%20promulgating%20the%20Law%20of%20Joint%20Stock%20Companies%2C%20Limited%20Liability%20Companies%20and%20Limited%20Liability%20Companies.pdf',
    question:
      'What does the law say about the capital of a limited liability company (الشركة ذات المسؤولية المحدودة)? Quote the exact sentence on how its capital is determined.',
    baselineQuote: {
      ar: 'يكون للشركة ذات المسئولية المحدودة رأس مال يحدد بمعرفة الشركة',
      en: 'يكون للشركة ذات المسئولية المحدودة رأس مال يحدد بمعرفة الشركة',
    },
    targetCollection: 'catalogRequirements',
    targetId: 'egypt_llc_minimum',
    field: 'statementAr',
    fieldLabel: { ar: 'متطلب رأس المال — ذات مسؤولية محدودة', en: 'Capital requirement — LLC' },
    checkedOn: '2026-12-12',
  },
];
