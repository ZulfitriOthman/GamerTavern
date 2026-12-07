import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Grid, Screen } from '@/components/layout/Screen';
import { AppText, Badge, Button, Card, ChipGroup, DataTable, EmptyState, IconButton, SearchInput, SegmentedControl, StatCard, type BadgeTone, type Column } from '@/components/ui';
import { MOVEMENT_LABELS } from '@/constants/app';
import { Spacing } from '@/constants/theme';
import { columnsFor, useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useLookups, type StockAdjustmentType } from '@/store';
import type { MovementType, Product, StockMovement } from '@/types';
import { relativeDay } from '@/utils/date';
import { formatMoney, formatNumber } from '@/utils/money';
import { inventoryStats, stockLevel } from '@/utils/reports';

import { matchesProductQuery } from '../pos/usePos';
import { ProductImage } from '../products/ProductImage';
import { StockBadge } from '../products/ProductsScreen';
import { StockAdjustModal } from './StockAdjustModal';

type Tab = 'levels' | 'history';
type LevelFilter = 'all' | 'low' | 'out' | 'ok';
type MovementFilter = 'all' | MovementType;

const MOVEMENT_TONE: Record<MovementType, BadgeTone> = { sale: 'primary', refund: 'warning', stock_in: 'success', stock_out: 'danger', adjustment: 'neutral' };

export default function InventoryScreen() {
  const { products, movements } = useAppState();
  const { product: productById, employee } = useLookups();
  const { contentWidth, isPhone } = useContentLayout();
  const [tab, setTab] = useState<Tab>('levels');
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<LevelFilter>('all');
  const [movementType, setMovementType] = useState<MovementFilter>('all');
  const [adjust, setAdjust] = useState<{ product: Product | null; type: StockAdjustmentType } | null>(null);

  const stats = useMemo(() => inventoryStats(products), [products]);
  const tableWidth = contentWidth - (isPhone ? 32 : 48);
  const cols = columnsFor(tableWidth, 190, 16, 4, 2);

  const levelRows = useMemo(
    () =>
      products
        .filter((p) => matchesProductQuery(p, query))
        .filter((p) => level === 'all' || stockLevel(p) === level)
        .sort((a, b) => a.stock - a.lowStockThreshold - (b.stock - b.lowStockThreshold)),
    [products, query, level],
  );

  const historyRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return movements
      .filter((m) => movementType === 'all' || m.type === movementType)
      .filter((m) => {
        if (!q) return true;
        const p = productById(m.productId);
        return (p?.name.toLowerCase().includes(q) ?? false) || m.reason.toLowerCase().includes(q);
      });
  }, [movements, movementType, query, productById]);

  const levelColumns: Column<Product>[] = [
    {
      key: 'product',
      title: 'Product',
      flex: 3,
      render: (p) => (
        <View style={styles.productCell}>
          <ProductImage product={p} size={36} />
          <View style={styles.flex}>
            <AppText variant="body" weight="semibold" numberOfLines={1}>
              {p.name}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {p.sku}
            </AppText>
          </View>
        </View>
      ),
    },
    { key: 'stock', title: 'On hand', flex: 1.2, align: 'right', render: (p) => <StockBadge product={p} /> },
    { key: 'alert', title: 'Alert at', flex: 1, align: 'right', minTableWidth: 760, render: (p) => <AppText variant="body" tone="secondary" tabular>{p.lowStockThreshold}</AppText> },
    { key: 'value', title: 'Value at cost', flex: 1.3, align: 'right', minTableWidth: 640, render: (p) => <AppText variant="body" tabular>{formatMoney(p.stock * p.cost)}</AppText> },
    {
      key: 'actions',
      title: '',
      width: isPhone ? 84 : 220,
      align: 'right',
      render: (p) =>
        isPhone ? (
          <View style={styles.actions}>
            <IconButton icon="arrow-down" accessibilityLabel={`Stock in ${p.name}`} size={36} onPress={() => setAdjust({ product: p, type: 'stock_in' })} color="#15803D" />
            <IconButton icon="arrow-up" accessibilityLabel={`Stock out ${p.name}`} size={36} onPress={() => setAdjust({ product: p, type: 'stock_out' })} color="#B91C1C" />
          </View>
        ) : (
          <View style={styles.actions}>
            <Button label="In" icon="arrow-down" size="sm" variant="outline" onPress={() => setAdjust({ product: p, type: 'stock_in' })} accessibilityLabel={`Stock in ${p.name}`} />
            <Button label="Out" icon="arrow-up" size="sm" variant="outline" onPress={() => setAdjust({ product: p, type: 'stock_out' })} accessibilityLabel={`Stock out ${p.name}`} />
            <IconButton icon="clipboard-outline" accessibilityLabel={`Count ${p.name}`} size={36} onPress={() => setAdjust({ product: p, type: 'adjustment' })} />
          </View>
        ),
    },
  ];

  const historyColumns: Column<StockMovement>[] = [
    {
      key: 'product',
      title: 'Product',
      flex: 2.4,
      render: (m) => (
        <View>
          <AppText variant="body" weight="semibold" numberOfLines={1}>
            {productById(m.productId)?.name ?? 'Deleted product'}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {relativeDay(m.createdAt)}
            {tableWidth < 700 ? ` · ${m.reason}` : ''}
          </AppText>
        </View>
      ),
    },
    { key: 'type', title: 'Type', flex: 1.3, minTableWidth: 480, render: (m) => <Badge label={MOVEMENT_LABELS[m.type]} tone={MOVEMENT_TONE[m.type]} /> },
    { key: 'reason', title: 'Reason', flex: 2, minTableWidth: 700, render: (m) => <AppText variant="bodySmall" tone="secondary" numberOfLines={2}>{m.reason}</AppText> },
    { key: 'by', title: 'By', flex: 1.3, minTableWidth: 960, render: (m) => <AppText variant="bodySmall" numberOfLines={1}>{employee(m.employeeId)?.name ?? '—'}</AppText> },
    { key: 'qty', title: 'Change', flex: 0.9, align: 'right', render: (m) => <AppText variant="body" weight="semibold" tone={m.quantity >= 0 ? 'success' : 'danger'} tabular>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</AppText> },
    { key: 'bal', title: 'Balance', flex: 0.9, align: 'right', minTableWidth: 560, render: (m) => <AppText variant="body" tabular>{m.balanceAfter}</AppText> },
  ];

  return (
    <Screen
      title="Inventory"
      subtitle="Track stock levels, receive deliveries and record write-offs."
      actions={
        <>
          <Button label="Stock out" icon="arrow-up" variant="outline" onPress={() => setAdjust({ product: null, type: 'stock_out' })} />
          <Button label="Stock in" icon="arrow-down" onPress={() => setAdjust({ product: null, type: 'stock_in' })} />
        </>
      }
    >
      <Grid columns={cols} gap={isPhone ? Spacing.md : Spacing.lg}>
        {[
          <StatCard key="items" label="Inventory items" value={String(stats.skus)} icon="cube-outline" hint={`${formatNumber(stats.units)} units`} />,
          <StatCard key="low" label="Low stock" value={String(stats.low)} icon="alert-circle-outline" tone="warning" hint="at or below alert level" />,
          <StatCard key="out" label="Out of stock" value={String(stats.out)} icon="close-circle-outline" tone="danger" hint="cannot be sold" />,
          <StatCard key="value" label="Inventory value" value={formatMoney(stats.value)} icon="wallet-outline" tone="success" hint="at cost price" />,
        ]}
      </Grid>

      <View style={[styles.toolbar, isPhone && styles.toolbarPhone]}>
        <SegmentedControl<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'levels', label: 'Stock levels', icon: 'layers-outline' },
            { value: 'history', label: 'Movement history', icon: 'time-outline' },
          ]}
        />
        <SearchInput value={query} onChangeText={setQuery} placeholder={tab === 'levels' ? 'Search products' : 'Search product or reason'} containerStyle={isPhone ? undefined : styles.search} />
      </View>

      {tab === 'levels' ? (
        <ChipGroup<LevelFilter>
          value={level}
          onChange={setLevel}
          options={[
            { value: 'all', label: 'All', count: products.length },
            { value: 'low', label: 'Low stock', count: stats.low },
            { value: 'out', label: 'Out of stock', count: stats.out },
            { value: 'ok', label: 'In stock', count: stats.skus - stats.low - stats.out },
          ]}
        />
      ) : (
        <ChipGroup<MovementFilter>
          value={movementType}
          onChange={setMovementType}
          options={[{ value: 'all', label: 'All' }, ...(Object.keys(MOVEMENT_LABELS) as MovementType[]).map((t) => ({ value: t, label: MOVEMENT_LABELS[t] }))]}
        />
      )}

      <Card padded={false} style={styles.tableCard}>
        {tab === 'levels' ? (
          <DataTable rows={levelRows} columns={levelColumns} width={tableWidth} keyExtractor={(p) => p.id} empty={<EmptyState icon="layers-outline" title="No products match" />} />
        ) : (
          <DataTable rows={historyRows} columns={historyColumns} width={tableWidth} keyExtractor={(m) => m.id} empty={<EmptyState icon="time-outline" title="No stock movements" />} />
        )}
      </Card>

      <StockAdjustModal visible={!!adjust} product={adjust?.product ?? null} initialType={adjust?.type} onClose={() => setAdjust(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  toolbar: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center', flexWrap: 'wrap' },
  toolbarPhone: { flexDirection: 'column', alignItems: 'stretch', flexWrap: 'nowrap' },
  search: { flexGrow: 1, flexBasis: 240, maxWidth: 420 },
  tableCard: { overflow: 'hidden' },
  productCell: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  actions: { flexDirection: 'row', gap: Spacing.xs, alignItems: 'center' },
});
