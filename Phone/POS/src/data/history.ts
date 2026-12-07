import type { PaymentMethod, Product, StockMovement, Tender, Transaction, TransactionLine } from '@/types';
import { addDays, startOfDay } from '@/utils/date';
import { suggestCashAmounts } from '@/utils/order';

import { mockProducts } from './catalog';
import { mockCustomers, mockEmployees } from './people';

/** Deterministic PRNG so mock history is identical on every launch. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(rand: () => number, items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

const HISTORY_DAYS = 90;
const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
const HOUR_WEIGHTS = [4, 8, 7, 5, 6, 10, 9, 5, 5, 6, 7, 6, 5, 3, 2];
const METHODS: (PaymentMethod | 'split')[] = ['cash', 'card', 'qr', 'bank', 'split'];
const METHOD_WEIGHTS = [44, 26, 22, 5, 3];
const CASHIERS = ['emp_c1', 'emp_c2', 'emp_mgr', 'emp_c3', 'emp_admin'];
const CASHIER_WEIGHTS = [38, 32, 15, 10, 5];

function popularity(p: Product): number {
  if (p.categoryId === 'cat_retail') return 1;
  if (p.categoryId === 'cat_coffee' || p.categoryId === 'cat_tea') return 9;
  if (p.categoryId === 'cat_meals') return 6;
  return 4;
}

export interface GeneratedHistory {
  transactions: Transaction[];
  movements: StockMovement[];
  nextOrderNumber: number;
}

export function generateHistory(now = new Date()): GeneratedHistory {
  const rand = mulberry32(20261203);
  const sellable = mockProducts.filter((p) => p.status === 'active');
  const weights = sellable.map(popularity);
  const today = startOfDay(now);
  const transactions: Transaction[] = [];
  let orderNumber = 1001;

  for (let dayOffset = HISTORY_DAYS - 1; dayOffset >= 0; dayOffset--) {
    const day = addDays(today, -dayOffset);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    const growth = 1 + (HISTORY_DAYS - dayOffset) / HISTORY_DAYS / 4;
    const count = Math.round((18 + rand() * 12) * (weekend ? 1.35 : 1) * growth);

    const stamps: Date[] = [];
    for (let i = 0; i < count; i++) {
      const hour = pickWeighted(rand, HOURS, HOUR_WEIGHTS);
      const stamp = new Date(day);
      stamp.setHours(hour, Math.floor(rand() * 60), Math.floor(rand() * 60), 0);
      if (stamp.getTime() <= now.getTime()) stamps.push(stamp);
    }
    stamps.sort((a, b) => a.getTime() - b.getTime());

    for (const stamp of stamps) {
      const lineCount = pickWeighted(rand, [1, 2, 3, 4], [40, 35, 18, 7]);
      const lines: TransactionLine[] = [];
      for (let i = 0; i < lineCount; i++) {
        const product = pickWeighted(rand, sellable, weights);
        const existing = lines.find((l) => l.productId === product.id);
        if (existing) existing.quantity += 1;
        else
          lines.push({
            productId: product.id,
            name: product.name,
            quantity: rand() < 0.15 ? 2 : 1,
            unitPrice: product.price,
            unitCost: product.cost,
            categoryId: product.categoryId,
          });
      }
      const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
      const discount = rand() < 0.08 ? Math.round(subtotal / 10) : 0;
      const total = subtotal - discount;

      const method = pickWeighted(rand, METHODS, METHOD_WEIGHTS);
      let tenders: Tender[];
      let change = 0;
      if (method === 'cash') {
        const options = suggestCashAmounts(total);
        const received = options[Math.floor(rand() * options.length)] ?? total;
        tenders = [{ method: 'cash', amount: received }];
        change = received - total;
      } else if (method === 'split') {
        const cardPart = Math.round(total / 2);
        tenders = [
          { method: 'card', amount: cardPart },
          { method: 'cash', amount: total - cardPart },
        ];
      } else {
        tenders = [{ method, amount: total }];
      }

      const statusRoll = rand();
      transactions.push({
        id: `txn_${orderNumber}`,
        reference: `TXN-${String(stamp.getFullYear()).slice(2)}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(stamp.getDate()).padStart(2, '0')}-${orderNumber.toString(36).toUpperCase().padStart(4, '0')}`,
        orderNumber,
        createdAt: stamp.toISOString(),
        cashierId: pickWeighted(rand, CASHIERS, CASHIER_WEIGHTS),
        customerId: rand() < 0.32 ? mockCustomers[Math.floor(rand() * mockCustomers.length)].id : null,
        lines,
        subtotal,
        discount,
        tax: 0,
        total,
        tenders,
        paymentMethod: method,
        amountPaid: tenders.reduce((s, t) => s + t.amount, 0),
        change,
        status: statusRoll < 0.015 ? 'refunded' : statusRoll < 0.02 ? 'voided' : 'completed',
      });
      orderNumber += 1;
    }
  }

  const movements = generateMovements(rand, today);
  return { transactions: transactions.reverse(), movements, nextOrderNumber: orderNumber };
}

function generateMovements(rand: () => number, today: Date): StockMovement[] {
  const movements: StockMovement[] = [];
  const staff = mockEmployees.filter((e) => e.role !== 'cashier').map((e) => e.id);
  const reasons: Record<'stock_in' | 'stock_out' | 'adjustment', string[]> = {
    stock_in: ['Supplier delivery', 'Weekly restock', 'Bakery morning batch'],
    stock_out: ['Damaged / spoiled', 'Staff consumption', 'Expired'],
    adjustment: ['Stock count correction', 'Monthly stocktake'],
  };
  for (let i = 0; i < 28; i++) {
    const product = mockProducts[Math.floor(rand() * mockProducts.length)];
    const type = pickWeighted(rand, ['stock_in', 'stock_out', 'adjustment'] as const, [60, 25, 15]);
    const qty = type === 'stock_in' ? 10 + Math.floor(rand() * 40) : 1 + Math.floor(rand() * 5);
    const stamp = addDays(today, -Math.floor(rand() * 21));
    stamp.setHours(7 + Math.floor(rand() * 10), Math.floor(rand() * 60));
    movements.push({
      id: `mov_seed_${i}`,
      productId: product.id,
      type,
      quantity: type === 'stock_in' ? qty : -qty,
      balanceAfter: product.stock,
      reason: reasons[type][Math.floor(rand() * reasons[type].length)],
      createdAt: stamp.toISOString(),
      employeeId: staff[Math.floor(rand() * staff.length)],
    });
  }
  return movements.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
