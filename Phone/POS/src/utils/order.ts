import type { CartLine, Cents, Discount, OrderTotals, PaymentMethod, Tender } from '@/types';

import { applyBasisPoints } from './money';

export interface TaxConfig {
  enabled: boolean;
  rateBp: number;
}

export function lineTotal(line: Pick<CartLine, 'unitPrice' | 'quantity'>): Cents {
  return line.unitPrice * line.quantity;
}

export function discountAmount(subtotal: Cents, discount: Discount | null): Cents {
  if (!discount || subtotal <= 0) return 0;
  const raw = discount.type === 'percent' ? applyBasisPoints(subtotal, discount.value) : discount.value;
  return Math.min(Math.max(raw, 0), subtotal);
}

/** Order totals. Discount applies before tax; tax is exclusive and only charged when enabled. */
export function computeTotals(lines: CartLine[], discount: Discount | null, tax: TaxConfig): OrderTotals {
  const subtotal = lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const disc = discountAmount(subtotal, discount);
  const taxable = subtotal - disc;
  const taxAmount = tax.enabled && tax.rateBp > 0 ? applyBasisPoints(taxable, tax.rateBp) : 0;
  return { itemCount, subtotal, discount: disc, taxable, tax: taxAmount, total: taxable + taxAmount };
}

export function computeChange(received: Cents, total: Cents): Cents {
  return Math.max(received - total, 0);
}

/** Quick cash buttons: exact amount plus the next sensible note combinations. */
export function suggestCashAmounts(total: Cents, max = 4): Cents[] {
  if (total <= 0) return [];
  const steps = [100, 500, 1000, 2000, 5000, 10000];
  const out = new Set<Cents>([total]);
  for (const step of steps) {
    const rounded = Math.ceil(total / step) * step;
    if (rounded > total) out.add(rounded);
    if (out.size >= max) break;
  }
  return [...out].sort((a, b) => a - b).slice(0, max);
}

export interface TenderSummary {
  paid: Cents;
  remaining: Cents;
  change: Cents;
  isSettled: boolean;
}

/** Only cash may over-tender; the overpayment is returned as change. */
export function summarizeTenders(tenders: Tender[], total: Cents): TenderSummary {
  const paid = tenders.reduce((sum, t) => sum + t.amount, 0);
  const remaining = Math.max(total - paid, 0);
  const cashPaid = tenders.filter((t) => t.method === 'cash').reduce((s, t) => s + t.amount, 0);
  const change = Math.min(Math.max(paid - total, 0), cashPaid);
  return { paid, remaining, change, isSettled: paid >= total && total > 0 };
}

/** Largest amount a tender of this method may add. Non-cash methods cannot exceed what is owed. */
export function maxTenderAmount(method: PaymentMethod, remaining: Cents): Cents {
  return method === 'cash' ? Number.MAX_SAFE_INTEGER : remaining;
}
