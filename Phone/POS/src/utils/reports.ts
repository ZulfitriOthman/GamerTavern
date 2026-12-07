import type { Category, Cents, Employee, PaymentMethod, Product, Transaction } from '@/types';

import {
  DAY_MS,
  daysInRange,
  formatHour,
  formatMonth,
  formatShortDate,
  formatWeekday,
  isWithin,
  startOfDay,
  startOfMonth,
  startOfWeek,
  type DateRange,
} from './date';

export interface SeriesPoint {
  key: string;
  label: string;
  value: Cents;
  count: number;
}

export interface RankedItem {
  id: string;
  label: string;
  value: Cents;
  quantity: number;
  color?: string;
}

export function completedIn(transactions: Transaction[], range: Pick<DateRange, 'start' | 'end'>): Transaction[] {
  return transactions.filter((t) => t.status === 'completed' && isWithin(t.createdAt, range));
}

/** Net revenue excludes tax (it is owed to the government) and is after discounts. */
export function netRevenue(t: Transaction): Cents {
  return t.subtotal - t.discount;
}

export function costOfGoods(t: Transaction): Cents {
  return t.lines.reduce((sum, l) => sum + l.unitCost * l.quantity, 0);
}

export interface SalesSummary {
  grossSales: Cents;
  netRevenue: Cents;
  discounts: Cents;
  tax: Cents;
  cost: Cents;
  grossProfit: Cents;
  /** basis points */
  marginBp: number;
  transactions: number;
  averageValue: Cents;
  itemsSold: number;
}

export function summarize(transactions: Transaction[]): SalesSummary {
  let grossSales = 0;
  let discounts = 0;
  let tax = 0;
  let cost = 0;
  let total = 0;
  let itemsSold = 0;
  for (const t of transactions) {
    grossSales += t.subtotal;
    discounts += t.discount;
    tax += t.tax;
    total += t.total;
    cost += costOfGoods(t);
    itemsSold += t.lines.reduce((s, l) => s + l.quantity, 0);
  }
  const revenue = grossSales - discounts;
  const grossProfit = revenue - cost;
  return {
    grossSales,
    netRevenue: revenue,
    discounts,
    tax,
    cost,
    grossProfit,
    marginBp: revenue > 0 ? Math.round((grossProfit * 10000) / revenue) : 0,
    transactions: transactions.length,
    averageValue: transactions.length ? Math.round(total / transactions.length) : 0,
    itemsSold,
  };
}

export type Granularity = 'hourly' | 'daily' | 'weekly' | 'monthly';

/** Buckets sales (transaction totals) by time. Empty buckets are kept so charts have a continuous axis. */
export function salesSeries(
  transactions: Transaction[],
  range: Pick<DateRange, 'start' | 'end'>,
  granularity: Granularity,
  valueOf: (t: Transaction) => Cents = (t) => t.total,
): SeriesPoint[] {
  const buckets = new Map<string, SeriesPoint>();
  const keyOf = (d: Date): string => {
    switch (granularity) {
      case 'hourly':
        return `h${d.getHours()}`;
      case 'daily':
        return `d${startOfDay(d).getTime()}`;
      case 'weekly':
        return `w${startOfWeek(d).getTime()}`;
      case 'monthly':
        return `m${startOfMonth(d).getTime()}`;
    }
  };

  if (granularity === 'hourly') {
    for (let h = 7; h <= 22; h++) buckets.set(`h${h}`, { key: `h${h}`, label: formatHour(h), value: 0, count: 0 });
  } else {
    const days = daysInRange(range);
    for (const day of days) {
      const k = keyOf(day);
      if (buckets.has(k)) continue;
      let label: string;
      if (granularity === 'daily') label = days.length <= 7 ? formatWeekday(day) : formatShortDate(day);
      else if (granularity === 'weekly') label = formatShortDate(startOfWeek(day));
      else label = formatMonth(day);
      buckets.set(k, { key: k, label, value: 0, count: 0 });
    }
  }

  for (const t of transactions) {
    const d = new Date(t.createdAt);
    const k = keyOf(d);
    let bucket = buckets.get(k);
    if (!bucket) {
      if (granularity !== 'hourly') continue;
      bucket = { key: k, label: formatHour(d.getHours()), value: 0, count: 0 };
      buckets.set(k, bucket);
    }
    bucket.value += valueOf(t);
    bucket.count += 1;
  }

  const points = [...buckets.values()];
  if (granularity === 'hourly') points.sort((a, b) => Number(a.key.slice(1)) - Number(b.key.slice(1)));
  return points;
}

export function defaultGranularity(range: Pick<DateRange, 'start' | 'end'>): Granularity {
  const days = Math.round((range.end.getTime() - range.start.getTime()) / DAY_MS);
  if (days <= 1) return 'hourly';
  if (days <= 31) return 'daily';
  return 'weekly';
}

export function topProducts(transactions: Transaction[], limit = 5): RankedItem[] {
  const map = new Map<string, RankedItem>();
  for (const t of transactions) {
    for (const l of t.lines) {
      const item = map.get(l.productId) ?? { id: l.productId, label: l.name, value: 0, quantity: 0 };
      item.value += l.unitPrice * l.quantity;
      item.quantity += l.quantity;
      map.set(l.productId, item);
    }
  }
  return [...map.values()].sort((a, b) => b.quantity - a.quantity || b.value - a.value).slice(0, limit);
}

export interface CategoryPerformance extends RankedItem {
  profit: Cents;
}

export function categoryPerformance(transactions: Transaction[], categories: Category[]): CategoryPerformance[] {
  const map = new Map<string, CategoryPerformance>();
  for (const c of categories) map.set(c.id, { id: c.id, label: c.name, value: 0, quantity: 0, profit: 0, color: c.color });
  for (const t of transactions) {
    for (const l of t.lines) {
      const item = map.get(l.categoryId) ?? { id: l.categoryId, label: 'Uncategorised', value: 0, quantity: 0, profit: 0 };
      item.value += l.unitPrice * l.quantity;
      item.profit += (l.unitPrice - l.unitCost) * l.quantity;
      item.quantity += l.quantity;
      map.set(l.categoryId, item);
    }
  }
  return [...map.values()].filter((c) => c.quantity > 0).sort((a, b) => b.value - a.value);
}

/** Split payments are attributed to each tender's method by amount actually kept (change removed from cash). */
export function paymentBreakdown(transactions: Transaction[]): RankedItem[] {
  const map = new Map<PaymentMethod, RankedItem>();
  for (const t of transactions) {
    for (const tender of t.tenders) {
      const kept = tender.method === 'cash' ? tender.amount - Math.min(t.change, tender.amount) : tender.amount;
      const item = map.get(tender.method) ?? { id: tender.method, label: tender.method, value: 0, quantity: 0 };
      item.value += kept;
      item.quantity += 1;
      map.set(tender.method, item);
    }
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}

export function salesByCashier(transactions: Transaction[], employees: Employee[]): RankedItem[] {
  const map = new Map<string, RankedItem>();
  for (const t of transactions) {
    const name = employees.find((e) => e.id === t.cashierId)?.name ?? 'Unknown';
    const item = map.get(t.cashierId) ?? { id: t.cashierId, label: name, value: 0, quantity: 0 };
    item.value += t.total;
    item.quantity += 1;
    map.set(t.cashierId, item);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}

/**
 * Comparable period immediately before the given range, for "vs previous period" figures.
 * Ranges that run into the future (e.g. "Today" at 11am) are compared on elapsed time only,
 * so a partial day is measured against the same hours of the previous day.
 */
export function previousPeriod(range: Pick<DateRange, 'start' | 'end'>, now = new Date()): { start: Date; end: Date } {
  const fullLength = range.end.getTime() - range.start.getTime() + 1;
  const elapsedEnd = Math.min(range.end.getTime(), now.getTime());
  const start = new Date(range.start.getTime() - fullLength);
  return { start, end: new Date(start.getTime() + (elapsedEnd - range.start.getTime())) };
}

/** Percentage change in basis points, or null when there is no baseline. */
export function changeBp(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) * 10000) / previous);
}

export function inventoryStats(products: Product[]) {
  let units = 0;
  let value = 0;
  let low = 0;
  let out = 0;
  for (const p of products) {
    units += p.stock;
    value += p.stock * p.cost;
    if (p.stock <= 0) out += 1;
    else if (p.stock <= p.lowStockThreshold) low += 1;
  }
  return { skus: products.length, units, value, low, out };
}

export function stockLevel(product: Pick<Product, 'stock' | 'lowStockThreshold'>): 'out' | 'low' | 'ok' {
  if (product.stock <= 0) return 'out';
  if (product.stock <= product.lowStockThreshold) return 'low';
  return 'ok';
}

