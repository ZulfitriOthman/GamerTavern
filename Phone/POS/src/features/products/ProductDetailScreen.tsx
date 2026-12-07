import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Grid, Screen } from '@/components/layout/Screen';
import { AppText, Badge, Button, Card, EmptyState, KeyValue, StatCard } from '@/components/ui';
import { MOVEMENT_LABELS } from '@/constants/app';
import { Spacing } from '@/constants/theme';
import { columnsFor, useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useLookups } from '@/store';
import { getDateRange, relativeDay } from '@/utils/date';
import { formatMoney, formatPercent } from '@/utils/money';
import { completedIn } from '@/utils/reports';

import { StockBadge } from './ProductsScreen';
import { ProductImage } from './ProductImage';
import { useProductDialogs } from './useProductDialogs';
import { goToModule } from '@/components/layout/goToModule';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { products, transactions, movements } = useAppState();
  const { category } = useLookups();
  const { contentWidth, isPhone } = useContentLayout();
  const dialogs = useProductDialogs({ onDeleted: () => router.replace('/products') });
  const product = products.find((p) => p.id === id);

  const stats = useMemo(() => {
    const txns = completedIn(transactions, getDateRange('last30'));
    let units = 0;
    let revenue = 0;
    for (const t of txns) for (const l of t.lines) if (l.productId === id) {
      units += l.quantity;
      revenue += l.quantity * l.unitPrice;
    }
    return { units, revenue };
  }, [transactions, id]);

  const history = useMemo(() => movements.filter((m) => m.productId === id).slice(0, 10), [movements, id]);

  if (!product) {
    return (
      <Screen title="Product" back="/products">
        <Card>
          <EmptyState icon="cube-outline" title="Product not found" message="It may have been deleted." action={<Button label="Back to products" onPress={() => router.replace('/products')} />} />
        </Card>
      </Screen>
    );
  }

  const marginBp = product.price > 0 ? Math.round(((product.price - product.cost) * 10000) / product.price) : 0;
  const cols = columnsFor(contentWidth - 48, 180, 16, 4, 2);
  const active = product.status === 'active';

  return (
    <Screen
      back="/products"
      title={product.name}
      subtitle={`${category(product.categoryId)?.name ?? 'Uncategorised'} · ${product.sku}`}
      actions={
        <>
          <Button label="Edit" icon="create-outline" variant="outline" onPress={() => dialogs.openEdit(product)} />
          <Button label={active ? 'Deactivate' : 'Activate'} icon={active ? 'eye-off-outline' : 'eye-outline'} variant="outline" onPress={() => dialogs.toggleStatus(product)} />
          <Button label="Delete" icon="trash-outline" variant="dangerOutline" onPress={() => dialogs.confirmDelete(product)} />
        </>
      }
    >
      <View style={[styles.top, isPhone && styles.topPhone]}>
        <Card style={isPhone ? undefined : styles.imageCard}>
          <ProductImage product={product} height={180} />
          <View style={styles.badges}>
            <Badge label={active ? 'Active' : 'Inactive'} tone={active ? 'success' : 'neutral'} dot />
            <StockBadge product={product} />
          </View>
          {product.description && (
            <AppText variant="bodySmall" tone="secondary">
              {product.description}
            </AppText>
          )}
        </Card>
        <Card title="Details" style={styles.flex}>
          <View style={styles.kvs}>
            <KeyValue label="Selling price" value={formatMoney(product.price)} />
            <KeyValue label="Cost price" value={formatMoney(product.cost)} />
            <KeyValue label="Gross margin" value={`${formatMoney(product.price - product.cost)} (${formatPercent(Math.max(marginBp, 0))})`} />
            <KeyValue label="Stock on hand" value={`${product.stock} units`} />
            <KeyValue label="Low-stock alert at" value={`${product.lowStockThreshold} units`} />
            <KeyValue label="SKU" value={product.sku} />
            <KeyValue label="Barcode" value={product.barcode || '—'} />
            <KeyValue label="Stock value at cost" value={formatMoney(product.stock * product.cost)} />
          </View>
        </Card>
      </View>

      <Grid columns={cols}>
        {[
          <StatCard key="u" label="Units sold · 30 days" value={String(stats.units)} icon="trending-up-outline" />,
          <StatCard key="r" label="Revenue · 30 days" value={formatMoney(stats.revenue)} icon="cash-outline" tone="success" />,
          <StatCard key="p" label="Gross profit · 30 days" value={formatMoney(stats.units * (product.price - product.cost))} icon="pie-chart-outline" tone="neutral" />,
        ]}
      </Grid>

      <Card title="Recent stock movements" action={<Button label="Adjust stock" size="sm" variant="outline" icon="swap-vertical" onPress={() => goToModule('/inventory')} />}>
        {history.length === 0 ? (
          <EmptyState icon="swap-vertical-outline" title="No stock movements yet" />
        ) : (
          <View style={styles.movements}>
            {history.map((m) => (
              <View key={m.id} style={styles.movement}>
                <View style={styles.flex}>
                  <AppText variant="body" weight="medium">
                    {MOVEMENT_LABELS[m.type]}
                  </AppText>
                  <AppText variant="caption" tone="secondary" numberOfLines={1}>
                    {m.reason} · {relativeDay(m.createdAt)}
                  </AppText>
                </View>
                <AppText variant="body" weight="semibold" tone={m.quantity >= 0 ? 'success' : 'danger'} tabular>
                  {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                </AppText>
              </View>
            ))}
          </View>
        )}
      </Card>
      {dialogs.elements}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  top: { flexDirection: 'row', gap: Spacing.lg, alignItems: 'flex-start' },
  topPhone: { flexDirection: 'column', alignItems: 'stretch' },
  imageCard: { width: 280 },
  badges: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', marginTop: Spacing.md, marginBottom: Spacing.sm },
  kvs: { gap: Spacing.md },
  movements: { gap: Spacing.md },
  movement: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
