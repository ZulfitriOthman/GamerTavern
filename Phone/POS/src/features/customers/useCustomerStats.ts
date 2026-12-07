import { useMemo } from 'react';

import { useAppState } from '@/store';
import type { Cents, ID } from '@/types';

export interface CustomerStats {
  totalSpent: Cents;
  visits: number;
  lastPurchase: string | null;
}

const EMPTY: CustomerStats = { totalSpent: 0, visits: 0, lastPurchase: null };

/** Purchase totals derived from completed transactions, so they never drift from the sales record. */
export function useCustomerStats() {
  const { transactions } = useAppState();
  return useMemo(() => {
    const map = new Map<ID, CustomerStats>();
    for (const t of transactions) {
      if (!t.customerId || t.status !== 'completed') continue;
      const s = map.get(t.customerId) ?? { ...EMPTY };
      s.totalSpent += t.total;
      s.visits += 1;
      if (!s.lastPurchase || t.createdAt > s.lastPurchase) s.lastPurchase = t.createdAt;
      map.set(t.customerId, s);
    }
    return (id: ID) => map.get(id) ?? EMPTY;
  }, [transactions]);
}
