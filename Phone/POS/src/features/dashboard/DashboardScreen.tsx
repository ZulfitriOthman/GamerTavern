import { type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BarChart, RankedBars, SegmentBar } from '@/components/charts/Charts';
import { Grid, Screen } from '@/components/layout/Screen';
import { AppText, Button, Card, DateRangeFilter, EmptyState, Icon, StatCard, type IconName, type PressState } from '@/components/ui';
import { PAYMENT_METHOD_LABELS } from '@/constants/app';
import { ChartColors, Colors, Radius, Spacing } from '@/constants/theme';
import { columnsFor, useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useLookups } from '@/store';
import type { PaymentMethod } from '@/types';
import { formatDate, type DateRangePreset } from '@/utils/date';
import { formatMoney, formatMoneyCompact, formatNumber } from '@/utils/money';
import { inventoryStats } from '@/utils/reports';

import { useSalesData } from '../reports/useSalesData';
import { TransactionListItem } from '../transactions/TransactionListItem';
import { goToModule } from '@/components/layout/goToModule';

const METHOD_COLORS: Record<PaymentMethod, string> = { cash: ChartColors[1], card: ChartColors[0], qr: ChartColors[4], bank: ChartColors[5] };

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

const QUICK_ACTIONS: { label: string; icon: IconName; href: Href; color: string }[] = [
  { label: 'New sale', icon: 'cart-outline', href: '/pos', color: Colors.primary },
  { label: 'Add product', icon: 'add-circle-outline', href: { pathname: '/products', params: { new: '1' } }, color: Colors.success },
  { label: 'Receive stock', icon: 'download-outline', href: '/inventory', color: Colors.warningText },
  { label: 'View reports', icon: 'bar-chart-outline', href: '/reports', color: '#7C3AED' },
];

export default function DashboardScreen() {
  const [preset, setPreset] = useState<DateRangePreset>('today');
  const { products, transactions, currentEmployeeId } = useAppState();
  const { employee } = useLookups();
  const { contentWidth, isPhone } = useContentLayout();
  const data = useSalesData(preset);
  const stock = useMemo(() => inventoryStats(products.filter((p) => p.status === 'active')), [products]);
  const recent = transactions.slice(0, 6);
  const wide = contentWidth >= 1000;
  const kpiCols = columnsFor(contentWidth - (isPhone ? 32 : 48), 168, 16, 5, 2);
  const rangeLabel = data.range.label.toLowerCase();
  const firstName = employee(currentEmployeeId)?.name.split(' ')[0] ?? '';

  const kpis = [
    <StatCard key="sales" label={`Sales · ${data.range.label}`} value={formatMoney(data.summary.netRevenue + data.summary.tax)} icon="cash-outline" changeBp={data.change.sales} hint="vs previous period" />,
    <StatCard key="txn" label="Transactions" value={String(data.summary.transactions)} icon="receipt-outline" tone="success" changeBp={data.change.transactions} hint={`${data.summary.itemsSold} items sold`} />,
    <StatCard key="avg" label="Average sale" value={formatMoney(data.summary.averageValue)} icon="analytics-outline" tone="neutral" changeBp={data.change.average} hint="per transaction" />,
    <StatCard key="products" label="Active products" value={String(stock.skus)} icon="cube-outline" tone="neutral" hint={`${formatNumber(stock.units)} units on hand`} />,
    <StatCard key="low" label="Low / out of stock" value={`${stock.low} / ${stock.out}`} icon="alert-circle-outline" tone={stock.low + stock.out > 0 ? 'warning' : 'success'} hint="needs restocking" />,
  ];

  const salesCard = (
    <Card title="Sales overview" subtitle={`${data.granularity === 'hourly' ? 'By hour' : data.granularity === 'daily' ? 'By day' : 'By week'} · ${rangeLabel}`}>
      {data.summary.transactions === 0 ? (
        <EmptyState icon="bar-chart-outline" title="No sales in this period" />
      ) : (
        <BarChart
          data={data.series.map((p) => ({ key: p.key, label: p.label, value: p.value, detail: `${p.count} sale${p.count === 1 ? '' : 's'}` }))}
          formatValue={(v) => formatMoney(v)}
          formatAxis={(v) => formatMoneyCompact(v)}
          height={isPhone ? 160 : 200}
        />
      )}
    </Card>
  );

  const paymentsCard = (
    <Card title="Payment methods" subtitle={`Share of takings · ${rangeLabel}`}>
      {data.payments.length === 0 ? (
        <EmptyState icon="wallet-outline" title="No payments yet" />
      ) : (
        <SegmentBar
          segments={data.payments.map((p) => ({ key: p.id, label: PAYMENT_METHOD_LABELS[p.id as PaymentMethod], value: p.value, color: METHOD_COLORS[p.id as PaymentMethod] }))}
          formatValue={(v) => formatMoney(v)}
        />
      )}
    </Card>
  );

  const bestCard = (
    <Card title="Best sellers" subtitle={`By units sold · ${rangeLabel}`}>
      {data.topProducts.length === 0 ? (
        <EmptyState icon="trophy-outline" title="No sales yet" />
      ) : (
        <RankedBars items={data.topProducts.map((p) => ({ key: p.id, label: p.label, value: p.quantity, sublabel: formatMoney(p.value) }))} formatValue={(v) => `${v} sold`} />
      )}
    </Card>
  );

  const recentCard = (
    <Card title="Recent transactions" action={<Button label="View all" size="sm" variant="ghost" iconRight="chevron-forward" onPress={() => goToModule('/transactions')} />}>
      <View>
        {recent.map((t) => (
          <TransactionListItem key={t.id} transaction={t} />
        ))}
      </View>
    </Card>
  );

  const quickCard = (
    <Card title="Quick actions">
      <View style={styles.quickGrid}>
        {QUICK_ACTIONS.map((a) => (
          <Pressable
            key={a.label}
            accessibilityRole="button"
            onPress={() => goToModule(a.href)}
            style={(state: PressState) => [styles.quick, (state.hovered || state.pressed) && styles.quickHover]}
          >
            <View style={[styles.quickIcon, { backgroundColor: `${a.color}14` }]}>
              <Icon name={a.icon} size={20} color={a.color} />
            </View>
            <AppText variant="label" numberOfLines={1}>
              {a.label}
            </AppText>
          </Pressable>
        ))}
      </View>
    </Card>
  );

  return (
    <Screen
      title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
      subtitle={`Here is how the business is doing · ${formatDate(new Date())}`}
      actions={
        <>
          <DateRangeFilter value={preset} onChange={setPreset} style={isPhone ? styles.flex : undefined} />
          <Button label="New sale" icon="add" onPress={() => goToModule('/pos')} />
        </>
      }
    >
      <Grid columns={kpiCols} gap={isPhone ? Spacing.md : Spacing.lg}>
        {kpis}
      </Grid>

      {wide ? (
        <View style={styles.row}>
          <View style={styles.col2}>{salesCard}</View>
          <View style={styles.col1}>{paymentsCard}</View>
        </View>
      ) : (
        <>
          {salesCard}
          {paymentsCard}
        </>
      )}

      {wide ? (
        <View style={styles.row}>
          <View style={styles.col1}>{bestCard}</View>
          <View style={styles.col1}>{recentCard}</View>
          <View style={styles.col1}>{quickCard}</View>
        </View>
      ) : (
        <>
          {quickCard}
          {bestCard}
          {recentCard}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: Spacing.lg, alignItems: 'flex-start' },
  col1: { flex: 1, minWidth: 0 },
  col2: { flex: 2, minWidth: 0 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  quick: {
    flexBasis: '45%',
    flexGrow: 1,
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickHover: { backgroundColor: Colors.background, borderColor: Colors.primaryBorder },
  quickIcon: { width: 36, height: 36, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});
