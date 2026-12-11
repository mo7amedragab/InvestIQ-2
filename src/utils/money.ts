import type { CurrencyCode } from '../types';

/**
 * Single source of truth for money in the app.
 * The engine computes in USD; every screen formats through here so the
 * symbol, the unit and the language never disagree.
 */
export const FX_FROM_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EGP: 50,
  AED: 3.6725,
};

export const CURRENCY_NAMES: Record<CurrencyCode, { ar: string; en: string }> = {
  USD: { ar: 'دولار', en: 'USD' },
  EGP: { ar: 'جنيه', en: 'EGP' },
  AED: { ar: 'درهم', en: 'AED' },
};

export const toUsd = (amount: number, currency: CurrencyCode | undefined): number =>
  amount / (FX_FROM_USD[currency ?? 'USD'] ?? 1);

export const fromUsd = (usd: number, currency: CurrencyCode | undefined): number =>
  usd * (FX_FROM_USD[currency ?? 'USD'] ?? 1);

export const currencyUnit = (currency: CurrencyCode | undefined, lang: 'ar' | 'en'): string =>
  CURRENCY_NAMES[currency ?? 'USD'][lang];

/** Format a USD amount in the currency the investor chose. */
export function formatMoney(
  usd: number | null | undefined,
  currency: CurrencyCode | undefined,
  lang: 'ar' | 'en'
): string {
  if (usd === null || usd === undefined || !Number.isFinite(usd)) {
    return lang === 'ar' ? 'غير محددة' : 'Not specified';
  }
  const value = fromUsd(usd, currency);
  return formatAmount(value, currency, lang);
}

/** Format an amount that is already in `currency`. */
export function formatAmount(
  value: number | null | undefined,
  currency: CurrencyCode | undefined,
  lang: 'ar' | 'en'
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return lang === 'ar' ? 'غير محددة' : 'Not specified';
  }
  const unit = currencyUnit(currency, lang);
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    const v = (value / 1_000_000_000).toLocaleString('en-US', { maximumFractionDigits: 1 });
    return lang === 'ar' ? `${v} مليار ${unit}` : `${v}B ${unit}`;
  }
  if (abs >= 1_000_000) {
    const v = (value / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: 1 });
    return lang === 'ar' ? `${v} مليون ${unit}` : `${v}M ${unit}`;
  }
  const v = value.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return lang === 'ar' ? `${v} ${unit}` : `${v} ${unit}`;
}
