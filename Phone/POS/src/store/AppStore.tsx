import { createContext, useContext, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';

import type { ID, OrderTotals, Tender } from '@/types';
import { makeId, makeTransactionReference } from '@/utils/id';
import { computeTotals } from '@/utils/order';

import { createInitialState } from './initialState';
import { availableStock, reducer, type Action, type AppState, type StockAdjustmentType } from './reducer';

const StateContext = createContext<AppState | null>(null);
const DispatchContext = createContext<Dispatch<Action> | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => createInitialState());
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>{children}</DispatchContext.Provider>
    </StateContext.Provider>
  );
}

export function useAppState(): AppState {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStoreProvider');
  return ctx;
}

export function useDispatch(): Dispatch<Action> {
  const ctx = useContext(DispatchContext);
  if (!ctx) throw new Error('useDispatch must be used inside AppStoreProvider');
  return ctx;
}

/** Action creators that supply ids and timestamps so the reducer stays pure. */
export function useActions() {
  const dispatch = useDispatch();
  return useMemo(() => {
    const now = () => new Date().toISOString();
    return {
      dispatch,
      holdOrder: () => dispatch({ type: 'order/hold', now: now(), newOrderId: makeId('ord') }),
      resumeOrder: (orderId: ID) => dispatch({ type: 'order/resume', orderId, now: now() }),
      completeSale: (tenders: Tender[]): ID => {
        const transactionId = makeId('txn');
        dispatch({
          type: 'sale/complete',
          tenders,
          transactionId,
          reference: makeTransactionReference(),
          now: now(),
          newOrderId: makeId('ord'),
        });
        return transactionId;
      },
      setTransactionStatus: (transactionId: ID, status: 'refunded' | 'voided') =>
        dispatch({ type: 'transaction/setStatus', transactionId, status, now: now() }),
      adjustStock: (productId: ID, adjustment: StockAdjustmentType, quantity: number, reason: string) =>
        dispatch({ type: 'inventory/adjust', productId, adjustment, quantity, reason, movementId: makeId('mov'), now: now() }),
    };
  }, [dispatch]);
}

export function useOrderTotals(): OrderTotals {
  const { currentOrder, settings } = useAppState();
  return useMemo(
    () => computeTotals(currentOrder.lines, currentOrder.discount, { enabled: settings.taxEnabled, rateBp: settings.taxRateBp }),
    [currentOrder.lines, currentOrder.discount, settings.taxEnabled, settings.taxRateBp],
  );
}

export function useAvailableStock() {
  const state = useAppState();
  return (productId: ID) => availableStock(state, productId);
}

export function useLookups() {
  const { products, categories, customers, employees } = useAppState();
  return useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const customerMap = new Map(customers.map((c) => [c.id, c]));
    const employeeMap = new Map(employees.map((e) => [e.id, e]));
    return {
      product: (id: ID | null | undefined) => (id ? productMap.get(id) : undefined),
      category: (id: ID | null | undefined) => (id ? categoryMap.get(id) : undefined),
      customer: (id: ID | null | undefined) => (id ? customerMap.get(id) : undefined),
      employee: (id: ID | null | undefined) => (id ? employeeMap.get(id) : undefined),
    };
  }, [products, categories, customers, employees]);
}
