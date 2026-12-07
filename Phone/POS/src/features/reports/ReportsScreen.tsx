import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BarChart, RankedBars, SegmentBar } from '@/components/charts/Charts';
import { Grid, Screen } from '@/components/layout/Screen';
import { AppText, Card, DateRangeFilter, EmptyState, KeyValue, SegmentedControl, StatCard } from '@/components/ui';
import { PAYMENT_METHOD_LABELS } from '@/constants/app';
import { ChartColors, Colors, Spacing } from '@/constants/theme';
import { columnsFor, useContentLayout } from '@/hooks/use-responsive';
import type { PaymentMethod } from '@/types';
import type { DateRangePreset } from '@/utils/date';
import { formatMoney, formatMoneyCompact, formatNumber, formatPercent } from '@/utils/money';
import type { Granularity } from '@/utils/reports';

import { useSalesData } from './useSalesData';

type Period = 'daily' | 'weekly' | 'monthly';
const METHOD_COLORS: Record<PaymentMethod, string> = { cash: ChartColors[1], card: ChartColors[0], qr: ChartColors[4], bank: ChartColors[5] };

export default function ReportsScreen() {
  const [preset, setPreset] = useState<DateRangePreset>('last30');
  const [period, setPeriod] = useState<Period>('daily');
  const granularity: Granularity = preset === 'today' || preset === 'yesterday' ? 'hourly' : period;
  const data = useSalesData(preset, granularity);
  const { contentWidth, isPhone } = useContentLayout();
  const s = data.summary;
  const kpiCols = columnsFor(contentWidth - (isPhone ? 32 : 48), 168, 16, 5, 2);
  const wide = contentWidth >= 1000;
  const label = data.range.label.toLowerCase();
  const empty = s.transactions === 0;

  const sales = (
    <Card
      title="Revenue overview"
      subtitle={`Sales including tax, ${granularity === 'hourly' ? 'by hour' : `${period} totals`} · ${label}`}
      action={
        granularity !== 'hourly' ? (
          <SegmentedControl<Period>
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
          />
        ) : undefined
      }
    >
      {empty ? (
        <EmptyState icon="bar-chart-outline" title="No sales in this period" />
      ) : (
        <BarChart data={data.series.map((p) => ({ key: p.key, label: p.label, value: p.value, detail: `${p.count} sales` }))} formatValue={(v) => formatMoney(v)} formatAxis={formatMoneyCompact} height={isPhone ? 170 : 220} />
      )}
    </Card>
  );

  const profit = (
    <Card title="Gross profit" subtitle={`Net revenue minus product cost · ${label}`}>
      <View style={styles.profitKvs}>
        <KeyValue label="Gross sales" value={formatMoney(s.grossSales)} />
        <KeyValue label="Discounts" value={`-${formatMoney(s.discounts)}`} tone="danger" />
        <KeyValue label="Net revenue (excl. tax)" value={formatMoney(s.netRevenue)} />
        <KeyValue label="Cost of goods sold" value={`-${formatMoney(s.cost)}`} tone="danger" />
        <View style={styles.rule} />
        <KeyValue label="Gross profit" value={formatMoney(s.grossProfit)} strong tone="success" />
        <KeyValue label="Gross margin" value={formatPercent(Math.max(s.marginBp, 0))} />
      </View>
      {!empty && (
        <View style={styles.profitChart}>
          <BarChart data={data.profitSeries.map((p) => ({ key: p.key, label: p.label, value: p.value }))} formatValue={(v) => formatMoney(v)} formatAxis={formatMoneyCompact} color={Colors.success} height={120} />
        </View>
      )}
    </Card>
  );

  const best = (
    <Card title="Best-selling products" subtitle={`By units · ${label}`}>
      {data.topProducts.length === 0 ? <EmptyState title="No sales yet" /> : <RankedBars items={data.topProducts.map((p) => ({ key: p.id, label: p.label, value: p.quantity, sublabel: formatMoney(p.value) }))} formatValue={(v) => `${v} sold`} />}
    </Card>
  );

  const categories = (
    <Card title="Category performance" subtitle={`Revenue and profit · ${label}`}>
      {data.categories.length === 0 ? (
        <EmptyState title="No sales yet" />
      ) : (
        <RankedBars
          items={data.categories.map((c) => ({ key: c.id, label: c.label, value: c.value, color: c.color, sublabel: `${formatMoney(c.profit)} profit` }))}
          formatValue={(v) => formatMoney(v)}
        />
      )}
    </Card>
  );

  const payments = (
    <Card title="Payment methods" subtitle={`Takings by method · ${label}`}>
      {data.payments.length === 0 ? (
        <EmptyState title="No payments yet" />
      ) : (
        <SegmentBar segments={data.payments.map((p) => ({ key: p.id, label: PAYMENT_METHOD_LABELS[p.id as PaymentMethod], value: p.value, color: METHOD_COLORS[p.id as PaymentMethod] }))} formatValue={(v) => formatMoney(v)} />
      )}
    </Card>
  );

  const cashiers = (
    <Card title="Sales by cashier" subtitle={`Transactions handled · ${label}`}>
      {data.cashiers.length === 0 ? (
        <EmptyState title="No sales yet" />
      ) : (
        <RankedBars items={data.cashiers.map((c) => ({ key: c.id, label: c.label, value: c.value, sublabel: `${c.quantity} sales` }))} formatValue={(v) => formatMoney(v)} color="#7C3AED" />
      )}
    </Card>
  );

  const pair = (a: ReactNode, b: ReactNode) =>
    wide ? (
      <View style={styles.row}>
        <View style={styles.col}>{a}</View>
        <View style={styles.col}>{b}</View>
      </View>
    ) : (
      <>
        {a}
        {b}
      </>
    );

  return (
    <Screen title="Reports" subtitle="Sales performance, profit and trends" actions={<DateRangeFilter value={preset} onChange={setPreset} style={isPhone ? styles.flex : undefined} />}>
      <Grid columns={kpiCols} gap={isPhone ? Spacing.md : Spacing.lg}>
        {[
          <StatCard key="rev" label="Revenue" value={formatMoney(s.netRevenue + s.tax)} icon="cash-outline" changeBp={data.change.sales} hint="vs previous period" />,
          <StatCard key="gp" label="Gross profit" value={formatMoney(s.grossProfit)} icon="pie-chart-outline" tone="success" changeBp={data.change.profit} hint={`${formatPercent(Math.max(s.marginBp, 0))} margin`} />,
          <StatCard key="txn" label="Transactions" value={String(s.transactions)} icon="receipt-outline" tone="neutral" changeBp={data.change.transactions} />,
          <StatCard key="avg" label="Average sale" value={formatMoney(s.averageValue)} icon="analytics-outline" tone="neutral" changeBp={data.change.average} />,
          <StatCard key="items" label="Items sold" value={formatNumber(s.itemsSold)} icon="cube-outline" tone="neutral" hint={`${formatMoney(s.discounts)} discounts`} />,
        ]}
      </Grid>
      {wide ? (
        <View style={styles.row}>
          <View style={styles.col2}>{sales}</View>
          <View style={styles.col}>{profit}</View>
        </View>
      ) : (
        <>
          {sales}
          {profit}
        </>
      )}
      {pair(best, categories)}
      {pair(payments, cashiers)}
      <AppText variant="caption" tone="muted" align="center">
        Figures are calculated from mock transactions in this prototype. Refunded and voided sales are excluded.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: Spacing.lg, alignItems: 'flex-start' },
  col: { flex: 1, minWidth: 0 },
  col2: { flex: 2, minWidth: 0 },
  profitKvs: { gap: Spacing.sm },
  rule: { height: 1, backgroundColor: Colors.border },
  profitChart: { marginTop: Spacing.lg },
});
