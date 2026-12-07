import type { Cents } from '@/types';

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Formats integer sen as "BND 1,234.50". Uses string maths, never floating point. */
export function formatMoney(cents: Cents, options: { currency?: boolean } = {}): string {
  const { currency = true } = options;
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const major = Math.floor(abs / 100);
  const minor = abs % 100;
  const body = `${groupThousands(String(major))}.${String(minor).padStart(2, '0')}`;
  const signed = negative ? `-${body}` : body;
  return currency ? `BND ${signed}` : signed;
}

/** Compact form for chart labels: 1,250.00 -> "1.3k". */
export function formatMoneyCompact(cents: Cents): string {
  const major = cents / 100;
  if (Math.abs(major) >= 1000) {
    return `${(major / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(Math.round(major));
}

/**
 * Parses user input such as "12", "12.5" or "1,234.50" into integer sen.
 * Returns null for anything that is not a valid non-negative amount with at most 2 decimals.
 */
export function parseMoneyInput(input: string): Cents | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned) && !/^\.\d{1,2}$/.test(cleaned)) return null;
  const [majorPart, minorPart = ''] = cleaned.split('.');
  const major = majorPart === '' ? 0 : parseInt(majorPart, 10);
  const minor = parseInt(minorPart.padEnd(2, '0') || '0', 10);
  if (!Number.isSafeInteger(major * 100 + minor)) return null;
  return major * 100 + minor;
}

/** Inverse of parseMoneyInput for prefilling inputs: 1250 -> "12.50". */
export function centsToInput(cents: Cents): string {
  return formatMoney(cents, { currency: false }).replace(/,/g, '');
}

/** Applies a percentage in basis points (1000 = 10%) and rounds half away from zero to whole sen. */
export function applyBasisPoints(amount: Cents, basisPoints: number): Cents {
  const raw = amount * basisPoints;
  const sign = raw < 0 ? -1 : 1;
  return sign * Math.floor((Math.abs(raw) + 5000) / 10000);
}

/** "8.5" -> 850 basis points. Null when invalid or outside 0-100. */
export function parsePercentInput(input: string): number | null {
  const cleaned = input.trim();
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const bp = parseInt(whole, 10) * 100 + parseInt(frac.padEnd(2, '0') || '0', 10);
  return bp <= 10000 ? bp : null;
}

export function formatPercent(basisPoints: number): string {
  const whole = Math.floor(basisPoints / 100);
  const frac = basisPoints % 100;
  return frac === 0 ? `${whole}%` : `${whole}.${String(frac).padStart(2, '0').replace(/0$/, '')}%`;
}

/** Integer with thousands separators, without relying on Intl (not guaranteed on every JS engine). */
export function formatNumber(n: number): string {
  const sign = n < 0 ? '-' : '';
  return sign + groupThousands(String(Math.abs(Math.round(n))));
}
