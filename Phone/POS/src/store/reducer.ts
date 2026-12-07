import type {
  Category,
  Customer,
  Discount,
  Employee,
  HeldOrder,
  ID,
  MovementType,
  Order,
  PaymentMethod,
  Product,
  Settings,
  StockMovement,
  Tender,
  Transaction,
} from '@/types';
import { computeTotals, summarizeTenders } from '@/utils/order';

export interface AppState {
  products: Product[];
  categories: Category[];
  customers: Customer[];
  employees: Employee[];
  transactions: Transaction[];
  movements: StockMovement[];
  settings: Settings;
  currentOrder: Order;
  heldOrders: HeldOrder[];
  nextOrderNumber: number;
  currentEmployeeId: ID;
}

export type StockAdjustmentType = Extract<MovementType, 'stock_in' | 'stock_out' | 'adjustment'>;

export type Action =
  | { type: 'cart/add'; productId: ID }
  | { type: 'cart/setQuantity'; productId: ID; quantity: number }
  | { type: 'cart/remove'; productId: ID }
  | { type: 'cart/clear' }
  | { type: 'cart/setCustomer'; customerId: ID | null }
  | { type: 'cart/setDiscount'; discount: Discount | null }
  | { type: 'order/hold'; now: string; newOrderId: ID }
  | { type: 'order/resume'; orderId: ID; now: string }
  | { type: 'order/deleteHeld'; orderId: ID }
  | {
      type: 'sale/complete';
      tenders: Tender[];
      transactionId: ID;
      reference: string;
      now: string;
      newOrderId: ID;
    }
  | { type: 'transaction/setStatus'; transactionId: ID; status: 'refunded' | 'voided'; now: string }
  | { type: 'product/upsert'; product: Product }
  | { type: 'product/delete'; productId: ID }
  | { type: 'product/setStatus'; productId: ID; status: Product['status'] }
  | { type: 'category/upsert'; category: Category }
  | { type: 'category/delete'; categoryId: ID }
  | {
      type: 'inventory/adjust';
      productId: ID;
      adjustment: StockAdjustmentType;
      /** Units moved for stock_in / stock_out; the counted quantity for adjustment. */
      quantity: number;
      reason: string;
      movementId: ID;
      now: string;
    }
  | { type: 'customer/upsert'; customer: Customer }
  | { type: 'employee/upsert'; employee: Employee }
  | { type: 'settings/update'; patch: Partial<Settings> }
  | { type: 'session/setEmployee'; employeeId: ID };

export function newOrder(id: ID, number: number, now: string): Order {
  return { id, number, lines: [], customerId: null, discount: null, createdAt: now };
}

/** Quantity of a product already reserved by held orders, so they cannot oversell stock. */
function heldQuantity(state: AppState, productId: ID): number {
  return state.heldOrders.reduce(
    (sum, o) => sum + o.lines.filter((l) => l.productId === productId).reduce((s, l) => s + l.quantity, 0),
    0,
  );
}

export function availableStock(state: AppState, productId: ID): number {
  const product = state.products.find((p) => p.id === productId);
  if (!product) return 0;
  return Math.max(product.stock - heldQuantity(state, productId), 0);
}

function withOrder(state: AppState, order: Partial<Order>): AppState {
  return { ...state, currentOrder: { ...state.currentOrder, ...order } };
}

function setLineQuantity(state: AppState, productId: ID, quantity: number): AppState {
  const lines = state.currentOrder.lines;
  const limit = availableStock(state, productId);
  const qty = Math.min(Math.floor(quantity), limit);
  if (qty <= 0) return withOrder(state, { lines: lines.filter((l) => l.productId !== productId) });
  return withOrder(state, { lines: lines.map((l) => (l.productId === productId ? { ...l, quantity: qty } : l)) });
}

function applyStockChange(
  state: AppState,
  productId: ID,
  delta: number,
  movement: Omit<StockMovement, 'productId' | 'quantity' | 'balanceAfter'>,
): Pick<AppState, 'products' | 'movements'> {
  let balance = 0;
  const products = state.products.map((p) => {
    if (p.id !== productId) return p;
    balance = Math.max(p.stock + delta, 0);
    return { ...p, stock: balance };
  });
  return { products, movements: [{ ...movement, productId, quantity: delta, balanceAfter: balance }, ...state.movements] };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'cart/add': {
      const product = state.products.find((p) => p.id === action.productId);
      if (!product || product.status !== 'active') return state;
      const existing = state.currentOrder.lines.find((l) => l.productId === action.productId);
      if (existing) return setLineQuantity(state, action.productId, existing.quantity + 1);
      if (availableStock(state, action.productId) < 1) return state;
      return withOrder(state, {
        lines: [...state.currentOrder.lines, { productId: product.id, name: product.name, unitPrice: product.price, quantity: 1 }],
      });
    }
    case 'cart/setQuantity':
      return setLineQuantity(state, action.productId, action.quantity);
    case 'cart/remove':
      return withOrder(state, { lines: state.currentOrder.lines.filter((l) => l.productId !== action.productId) });
    case 'cart/clear':
      return withOrder(state, { lines: [], discount: null, customerId: null });
    case 'cart/setCustomer':
      return withOrder(state, { customerId: action.customerId });
    case 'cart/setDiscount':
      return withOrder(state, { discount: action.discount });

    case 'order/hold': {
      if (state.currentOrder.lines.length === 0) return state;
      return {
        ...state,
        heldOrders: [{ ...state.currentOrder, heldAt: action.now }, ...state.heldOrders],
        currentOrder: newOrder(action.newOrderId, state.nextOrderNumber, action.now),
        nextOrderNumber: state.nextOrderNumber + 1,
      };
    }
    case 'order/resume': {
      const held = state.heldOrders.find((o) => o.id === action.orderId);
      if (!held) return state;
      const remaining = state.heldOrders.filter((o) => o.id !== action.orderId);
      const { heldAt: _heldAt, ...order } = held;
      // A non-empty current order is parked rather than lost; an empty one is discarded.
      const heldOrders =
        state.currentOrder.lines.length > 0 ? [{ ...state.currentOrder, heldAt: action.now }, ...remaining] : remaining;
      return { ...state, heldOrders, currentOrder: order };
    }
    case 'order/deleteHeld':
      return { ...state, heldOrders: state.heldOrders.filter((o) => o.id !== action.orderId) };

    case 'sale/complete': {
      const order = state.currentOrder;
      if (order.lines.length === 0) return state;
      const totals = computeTotals(order.lines, order.discount, {
        enabled: state.settings.taxEnabled,
        rateBp: state.settings.taxRateBp,
      });
      const summary = summarizeTenders(action.tenders, totals.total);
      if (!summary.isSettled) return state;

      const lines = order.lines.map((l) => {
        const product = state.products.find((p) => p.id === l.productId);
        return { ...l, unitCost: product?.cost ?? 0, categoryId: product?.categoryId ?? '' };
      });
      const transaction: Transaction = {
        id: action.transactionId,
        reference: action.reference,
        orderNumber: order.number,
        createdAt: action.now,
        cashierId: state.currentEmployeeId,
        customerId: order.customerId,
        lines,
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        total: totals.total,
        tenders: action.tenders,
        paymentMethod: action.tenders.length > 1 ? 'split' : (action.tenders[0].method as PaymentMethod),
        amountPaid: summary.paid,
        change: summary.change,
        status: 'completed',
      };

      let next: AppState = state;
      lines.forEach((l, i) => {
        next = {
          ...next,
          ...applyStockChange(next, l.productId, -l.quantity, {
            id: `${action.transactionId}_m${i}`,
            type: 'sale',
            reason: `Sale ${action.reference}`,
            createdAt: action.now,
            employeeId: state.currentEmployeeId,
          }),
        };
      });

      return {
        ...next,
        transactions: [transaction, ...state.transactions],
        currentOrder: newOrder(action.newOrderId, state.nextOrderNumber, action.now),
        nextOrderNumber: state.nextOrderNumber + 1,
      };
    }

    case 'transaction/setStatus': {
      const txn = state.transactions.find((t) => t.id === action.transactionId);
      if (!txn || txn.status !== 'completed') return state;
      let next: AppState = {
        ...state,
        transactions: state.transactions.map((t) => (t.id === txn.id ? { ...t, status: action.status } : t)),
      };
      txn.lines.forEach((l, i) => {
        if (!next.products.some((p) => p.id === l.productId)) return;
        next = {
          ...next,
          ...applyStockChange(next, l.productId, l.quantity, {
            id: `${txn.id}_r${i}_${action.now}`,
            type: 'refund',
            reason: `${action.status === 'refunded' ? 'Refund' : 'Void'} ${txn.reference}`,
            createdAt: action.now,
            employeeId: state.currentEmployeeId,
          }),
        };
      });
      return next;
    }

    case 'product/upsert': {
      const exists = state.products.some((p) => p.id === action.product.id);
      const products = exists
        ? state.products.map((p) => (p.id === action.product.id ? action.product : p))
        : [action.product, ...state.products];
      // Keep the cart's display name and price in sync with edits.
      const lines = state.currentOrder.lines.map((l) =>
        l.productId === action.product.id ? { ...l, name: action.product.name, unitPrice: action.product.price } : l,
      );
      return { ...state, products, currentOrder: { ...state.currentOrder, lines } };
    }
    case 'product/delete':
      return {
        ...state,
        products: state.products.filter((p) => p.id !== action.productId),
        currentOrder: {
          ...state.currentOrder,
          lines: state.currentOrder.lines.filter((l) => l.productId !== action.productId),
        },
      };
    case 'product/setStatus': {
      const products = state.products.map((p) => (p.id === action.productId ? { ...p, status: action.status } : p));
      const lines =
        action.status === 'inactive'
          ? state.currentOrder.lines.filter((l) => l.productId !== action.productId)
          : state.currentOrder.lines;
      return { ...state, products, currentOrder: { ...state.currentOrder, lines } };
    }

    case 'category/upsert': {
      const exists = state.categories.some((c) => c.id === action.category.id);
      return {
        ...state,
        categories: exists
          ? state.categories.map((c) => (c.id === action.category.id ? action.category : c))
          : [...state.categories, action.category],
      };
    }
    case 'category/delete':
      // Categories that still have products cannot be deleted; the UI explains this.
      if (state.products.some((p) => p.categoryId === action.categoryId)) return state;
      return { ...state, categories: state.categories.filter((c) => c.id !== action.categoryId) };

    case 'inventory/adjust': {
      const product = state.products.find((p) => p.id === action.productId);
      if (!product || action.quantity < 0 || !Number.isInteger(action.quantity)) return state;
      let delta: number;
      if (action.adjustment === 'stock_in') delta = action.quantity;
      else if (action.adjustment === 'stock_out') delta = -Math.min(action.quantity, product.stock);
      else delta = action.quantity - product.stock;
      if (delta === 0) return state;
      return {
        ...state,
        ...applyStockChange(state, action.productId, delta, {
          id: action.movementId,
          type: action.adjustment,
          reason: action.reason,
          createdAt: action.now,
          employeeId: state.currentEmployeeId,
        }),
      };
    }

    case 'customer/upsert': {
      const exists = state.customers.some((c) => c.id === action.customer.id);
      return {
        ...state,
        customers: exists
          ? state.customers.map((c) => (c.id === action.customer.id ? action.customer : c))
          : [action.customer, ...state.customers],
      };
    }
    case 'employee/upsert': {
      const exists = state.employees.some((e) => e.id === action.employee.id);
      return {
        ...state,
        employees: exists
          ? state.employees.map((e) => (e.id === action.employee.id ? action.employee : e))
          : [...state.employees, action.employee],
      };
    }
    case 'settings/update':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'session/setEmployee':
      return { ...state, currentEmployeeId: action.employeeId };
  }
}
