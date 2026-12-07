import { useMemo } from 'react';

import { useAppState } from '@/store';
import { getDateRange, type DateRangePreset } from '@/utils/date';
import {
  categoryPerformance,
  changeBp,
  completedIn,
  defaultGranularity,
  paymentBreakdown,
  previousPeriod,
  salesByCashier,
  salesSeries,
  summarize,
  topProducts,
  type Granularity,
} from '@/utils/reports';

/** Memoised sales analytics for a date range preset. Shared by Dashboard and Reports. */
export function useSalesData(preset: DateRangePreset, granularity?: Granularity) {
  const { transactions, categories, employees } = useAppState();
  return useMemo(() => {
    const range = getDateRange(preset);
    const current = completedIn(transactions, range);
    const previous = completedIn(transactions, previousPeriod(range));
    const summary = summarize(current);
    const prevSummary = summarize(previous);
    const g = granularity ?? defaultGranularity(range);
    return {
      range,
      granularity: g,
      transactions: current,
      summary,
      previousSummary: prevSummary,
      change: {
        sales: changeBp(summary.netRevenue + summary.tax, prevSummary.netRevenue + prevSummary.tax),
        transactions: changeBp(summary.transactions, prevSummary.transactions),
        average: changeBp(summary.averageValue, prevSummary.averageValue),
        profit: changeBp(summary.grossProfit, prevSummary.grossProfit),
      },
      series: salesSeries(current, range, g),
      profitSeries: salesSeries(current, range, g, (t) => t.subtotal - t.discount - t.lines.reduce((s, l) => s + l.unitCost * l.quantity, 0)),
      topProducts: topProducts(current, 5),
      categories: categoryPerformance(current, categories),
      payments: paymentBreakdown(current),
      cashiers: salesByCashier(current, employees),
    };
  }, [transactions, categories, employees, preset, granularity]);
}
