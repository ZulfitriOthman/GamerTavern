/**
 * Logic tests for money maths and store behaviour. No test framework needed:
 *   npm run test:logic
 */
import assert from 'node:assert/strict';

import { reducer, type AppState } from '@/store/reducer';
import { createInitialState } from '@/store/initialState';
import {
  applyBasisPoints,
  formatMoney,
  formatPercent,
  parseMoneyInput,
  parsePercentInput,
} from '@/utils/money';
import { computeChange, computeTotals, suggestCashAmounts, summarizeTenders } from '@/utils/order';
import { completedIn, paymentBreakdown, summarize } from '@/utils/reports';
import { getDateRange } from '@/utils/date';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (err) {
    console.error(`  FAIL ${name}`);
    throw err;
  }
}

console.log('money');
test('formatMoney', () => {
  assert.equal(formatMoney(0), 'BND 0.00');
  assert.equal(formatMoney(5), 'BND 0.05');
  assert.equal(formatMoney(123456789), 'BND 1,234,567.89');
  assert.equal(formatMoney(-1250), 'BND -12.50');
  assert.equal(formatMoney(1250, { currency: false }), '12.50');
});
test('parseMoneyInput', () => {
  assert.equal(parseMoneyInput('12'), 1200);
  assert.equal(parseMoneyInput('12.5'), 1250);
  assert.equal(parseMoneyInput('12.05'), 1205);
  assert.equal(parseMoneyInput('1,234.50'), 123450);
  assert.equal(parseMoneyInput('.5'), 50);
  assert.equal(parseMoneyInput('0.1'), 10);
  assert.equal(parseMoneyInput('12.345'), null);
  assert.equal(parseMoneyInput('-1'), null);
  assert.equal(parseMoneyInput('abc'), null);
  assert.equal(parseMoneyInput(''), null);
});
test('no floating point drift (0.1 + 0.2 style)', () => {
  const lines = [
    { productId: 'a', name: 'a', unitPrice: parseMoneyInput('0.10')!, quantity: 1 },
    { productId: 'b', name: 'b', unitPrice: parseMoneyInput('0.20')!, quantity: 1 },
  ];
  assert.equal(computeTotals(lines, null, { enabled: false, rateBp: 0 }).total, 30);
});
test('percent parsing and rounding', () => {
  assert.equal(parsePercentInput('10'), 1000);
  assert.equal(parsePercentInput('8.5'), 850);
  assert.equal(parsePercentInput('101'), null);
  assert.equal(formatPercent(850), '8.5%');
  assert.equal(formatPercent(1000), '10%');
  assert.equal(applyBasisPoints(1005, 1000), 101); // 100.5 rounds half up
  assert.equal(applyBasisPoints(1004, 1000), 100);
});

console.log('order totals');
const lines = [
  { productId: 'a', name: 'Latte', unitPrice: 550, quantity: 2 },
  { productId: 'b', name: 'Croissant', unitPrice: 400, quantity: 1 },
];
test('subtotal and item count', () => {
  const t = computeTotals(lines, null, { enabled: false, rateBp: 500 });
  assert.deepEqual(t, { itemCount: 3, subtotal: 1500, discount: 0, taxable: 1500, tax: 0, total: 1500 });
});
test('percent discount', () => {
  const t = computeTotals(lines, { type: 'percent', value: 1000 }, { enabled: false, rateBp: 0 });
  assert.equal(t.discount, 150);
  assert.equal(t.total, 1350);
});
test('fixed discount is capped at subtotal', () => {
  const t = computeTotals(lines, { type: 'amount', value: 99999 }, { enabled: false, rateBp: 0 });
  assert.equal(t.discount, 1500);
  assert.equal(t.total, 0);
});
test('tax applies after discount, only when enabled', () => {
  const t = computeTotals(lines, { type: 'amount', value: 500 }, { enabled: true, rateBp: 500 });
  assert.equal(t.taxable, 1000);
  assert.equal(t.tax, 50);
  assert.equal(t.total, 1050);
});
test('change and quick cash amounts', () => {
  assert.equal(computeChange(2000, 1350), 650);
  assert.equal(computeChange(1000, 1350), 0);
  assert.deepEqual(suggestCashAmounts(1350), [1350, 1400, 1500, 2000]);
  assert.deepEqual(suggestCashAmounts(2000), [2000, 5000, 10000]);
});
test('split tenders and change only from cash', () => {
  const s = summarizeTenders([{ method: 'card', amount: 1000 }, { method: 'cash', amount: 500 }], 1350);
  assert.equal(s.paid, 1500);
  assert.equal(s.change, 150);
  assert.equal(s.isSettled, true);
  const short = summarizeTenders([{ method: 'cash', amount: 1000 }], 1350);
  assert.equal(short.remaining, 350);
  assert.equal(short.isSettled, false);
});

console.log('store');
let state: AppState = createInitialState();
const run = (...actions: Parameters<typeof reducer>[1][]) => {
  for (const a of actions) state = reducer(state, a);
};
const line = (id: string) => state.currentOrder.lines.find((l) => l.productId === id);
const stock = (id: string) => state.products.find((p) => p.id === id)!.stock;

test('initial state has mock history', () => {
  assert.ok(state.transactions.length > 1000);
  assert.ok(state.products.length >= 25);
  assert.equal(state.currentOrder.lines.length, 0);
  assert.equal(state.settings.currency, 'BND');
  assert.equal(state.settings.taxEnabled, false);
});
test('adding the same product increases quantity', () => {
  run({ type: 'cart/add', productId: 'p_latte' }, { type: 'cart/add', productId: 'p_latte' }, { type: 'cart/add', productId: 'p_croissant' });
  assert.equal(line('p_latte')?.quantity, 2);
  assert.equal(line('p_croissant')?.quantity, 1);
  assert.equal(state.currentOrder.lines.length, 2);
});
test('out-of-stock and inactive products cannot be added', () => {
  run({ type: 'cart/add', productId: 'p_smoothie' }, { type: 'cart/add', productId: 'p_dripbag' });
  assert.equal(line('p_smoothie'), undefined);
  assert.equal(line('p_dripbag'), undefined);
});
test('quantity is clamped to available stock', () => {
  run({ type: 'cart/add', productId: 'p_chips' }, { type: 'cart/setQuantity', productId: 'p_chips', quantity: 99 });
  assert.equal(line('p_chips')?.quantity, stock('p_chips'));
  run({ type: 'cart/setQuantity', productId: 'p_chips', quantity: 0 });
  assert.equal(line('p_chips'), undefined);
});
test('remove line', () => {
  run({ type: 'cart/remove', productId: 'p_croissant' });
  assert.equal(line('p_croissant'), undefined);
});
test('hold and resume order', () => {
  const heldNumber = state.currentOrder.number;
  run({ type: 'cart/setDiscount', discount: { type: 'percent', value: 1000 } });
  run({ type: 'order/hold', now: new Date().toISOString(), newOrderId: 'o2' });
  assert.equal(state.heldOrders.length, 1);
  assert.equal(state.currentOrder.lines.length, 0);
  assert.notEqual(state.currentOrder.number, heldNumber);
  run({ type: 'cart/add', productId: 'p_water' });
  run({ type: 'order/resume', orderId: state.heldOrders[0].id, now: new Date().toISOString() });
  assert.equal(state.currentOrder.number, heldNumber);
  assert.equal(line('p_latte')?.quantity, 2);
  assert.deepEqual(state.currentOrder.discount, { type: 'percent', value: 1000 });
  // The in-progress order with water was parked rather than lost.
  assert.equal(state.heldOrders.length, 1);
  assert.equal(state.heldOrders[0].lines[0].productId, 'p_water');
});
test('held orders reserve stock', () => {
  const p = state.products.find((x) => x.id === 'p_flatwhite')!;
  run({ type: 'cart/clear' }, { type: 'cart/setQuantity', productId: 'p_flatwhite', quantity: 1 });
  run({ type: 'cart/add', productId: 'p_flatwhite' }, { type: 'cart/setQuantity', productId: 'p_flatwhite', quantity: p.stock });
  run({ type: 'order/hold', now: new Date().toISOString(), newOrderId: 'o3' });
  run({ type: 'cart/add', productId: 'p_flatwhite' });
  assert.equal(line('p_flatwhite'), undefined);
  run({ type: 'order/deleteHeld', orderId: state.heldOrders[0].id });
});
test('insufficient payment does not complete the sale', () => {
  run({ type: 'cart/clear' }, { type: 'cart/add', productId: 'p_latte' }, { type: 'cart/add', productId: 'p_latte' });
  const before = state.transactions.length;
  run({ type: 'sale/complete', tenders: [{ method: 'cash', amount: 500 }], transactionId: 't_x', reference: 'R', now: new Date().toISOString(), newOrderId: 'o4' });
  assert.equal(state.transactions.length, before);
  assert.equal(state.currentOrder.lines.length, 1);
});
test('cash sale completes, records change and decrements stock', () => {
  const before = stock('p_latte');
  const number = state.currentOrder.number;
  run({ type: 'sale/complete', tenders: [{ method: 'cash', amount: 2000 }], transactionId: 't_1', reference: 'TXN-TEST', now: new Date().toISOString(), newOrderId: 'o5' });
  const txn = state.transactions[0];
  assert.equal(txn.id, 't_1');
  assert.equal(txn.total, 1100);
  assert.equal(txn.change, 900);
  assert.equal(txn.orderNumber, number);
  assert.equal(txn.paymentMethod, 'cash');
  assert.equal(stock('p_latte'), before - 2);
  assert.equal(state.movements[0].type, 'sale');
  assert.equal(state.currentOrder.lines.length, 0);
  assert.ok(state.currentOrder.number > number);
});
test('refund restores stock once', () => {
  const before = stock('p_latte');
  run({ type: 'transaction/setStatus', transactionId: 't_1', status: 'refunded', now: 'n1' });
  run({ type: 'transaction/setStatus', transactionId: 't_1', status: 'voided', now: 'n2' });
  assert.equal(state.transactions[0].status, 'refunded');
  assert.equal(stock('p_latte'), before + 2);
});
test('inventory stock in / out / adjustment', () => {
  const s0 = stock('p_muffin');
  run({ type: 'inventory/adjust', productId: 'p_muffin', adjustment: 'stock_in', quantity: 20, reason: 'Delivery', movementId: 'm1', now: 'n' });
  assert.equal(stock('p_muffin'), s0 + 20);
  run({ type: 'inventory/adjust', productId: 'p_muffin', adjustment: 'stock_out', quantity: 5, reason: 'Damaged', movementId: 'm2', now: 'n' });
  assert.equal(stock('p_muffin'), s0 + 15);
  run({ type: 'inventory/adjust', productId: 'p_muffin', adjustment: 'adjustment', quantity: 7, reason: 'Count', movementId: 'm3', now: 'n' });
  assert.equal(stock('p_muffin'), 7);
  assert.equal(state.movements[0].quantity, 7 - (s0 + 15));
  assert.equal(state.movements[0].balanceAfter, 7);
  run({ type: 'inventory/adjust', productId: 'p_muffin', adjustment: 'stock_out', quantity: 50, reason: 'x', movementId: 'm4', now: 'n' });
  assert.equal(stock('p_muffin'), 0);
});
test('category with products cannot be deleted', () => {
  run({ type: 'category/delete', categoryId: 'cat_coffee' });
  assert.ok(state.categories.some((c) => c.id === 'cat_coffee'));
});
test('deactivating a product removes it from the cart', () => {
  run({ type: 'cart/add', productId: 'p_cookie' }, { type: 'product/setStatus', productId: 'p_cookie', status: 'inactive' });
  assert.equal(line('p_cookie'), undefined);
});
test('reports summarise completed transactions only', () => {
  const range = getDateRange('last30');
  const txns = completedIn(state.transactions, range);
  assert.ok(txns.every((t) => t.status === 'completed'));
  const s = summarize(txns);
  assert.equal(s.netRevenue, s.grossSales - s.discounts);
  assert.equal(s.grossProfit, s.netRevenue - s.cost);
  const breakdown = paymentBreakdown(txns).reduce((sum, b) => sum + b.value, 0);
  assert.equal(breakdown, txns.reduce((sum, t) => sum + t.total, 0));
});

console.log(`\n${passed} tests passed`);
