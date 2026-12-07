import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Badge, Button, Card, ChipGroup, DataTable, EmptyState, IconButton, SearchInput, Select, type Column, type IconName } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useLookups } from '@/store';
import type { Product } from '@/types';
import { formatMoney } from '@/utils/money';
import { stockLevel } from '@/utils/reports';

import { matchesProductQuery } from '../pos/usePos';
import { ProductImage } from './ProductImage';
import { useProductDialogs } from './useProductDialogs';

type StatusFilter = 'all' | 'active' | 'inactive';

export function StockBadge({ product }: { product: Product }) {
  const level = stockLevel(product);
  if (level === 'out') return <Badge label="Out of stock" tone="danger" dot />;
  if (level === 'low') return <Badge label={`${product.stock} · Low`} tone="warning" dot />;
  return (
    <AppText variant="body" tabular>
      {product.stock}
    </AppText>
  );
}

export default function ProductsScreen() {
  const { products, categories } = useAppState();
  const { category } = useLookups();
  const { contentWidth, isPhone } = useContentLayout();
  const params = useLocalSearchParams<{ new?: string }>();
  const dialogs = useProductDialogs();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [status, setStatus] = useState<StatusFilter>('all');

  useEffect(() => {
    if (params.new === '1') {
      dialogs.openCreate();
      router.setParams({ new: undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.new]);

  const filtered = useMemo(
    () =>
      products
        .filter((p) => categoryId === 'all' || p.categoryId === categoryId)
        .filter((p) => status === 'all' || p.status === status)
        .filter((p) => matchesProductQuery(p, query))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [products, categoryId, status, query],
  );

  const tableWidth = contentWidth - (isPhone ? 32 : 48);
  const columns: Column<Product>[] = [
    {
      key: 'product',
      title: 'Product',
      flex: 3,
      render: (p) => (
        <View style={styles.productCell}>
          <ProductImage product={p} size={40} />
          <View style={styles.flex}>
            <AppText variant="body" weight="semibold" numberOfLines={1}>
              {p.name}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {p.sku}
              {tableWidth < 700 ? ` · ${category(p.categoryId)?.name ?? ''}` : ''}
            </AppText>
          </View>
        </View>
      ),
    },
    { key: 'category', title: 'Category', flex: 1.4, minTableWidth: 700, render: (p) => <AppText variant="body" numberOfLines={1}>{category(p.categoryId)?.name ?? '—'}</AppText> },
    { key: 'barcode', title: 'Barcode', flex: 1.6, minTableWidth: 1100, render: (p) => <AppText variant="bodySmall" tone="secondary" tabular numberOfLines={1}>{p.barcode || '—'}</AppText> },
    { key: 'price', title: 'Price', flex: 1.1, align: 'right', render: (p) => <AppText variant="body" weight="semibold" tabular>{formatMoney(p.price)}</AppText> },
    { key: 'cost', title: 'Cost', flex: 1.1, align: 'right', minTableWidth: 900, render: (p) => <AppText variant="body" tone="secondary" tabular>{formatMoney(p.cost)}</AppText> },
    { key: 'stock', title: 'Stock', flex: 1, align: 'right', minTableWidth: 480, render: (p) => <StockBadge product={p} /> },
    { key: 'status', title: 'Status', flex: 1, minTableWidth: 600, render: (p) => <Badge label={p.status === 'active' ? 'Active' : 'Inactive'} tone={p.status === 'active' ? 'success' : 'neutral'} /> },
    {
      key: 'actions',
      title: '',
      width: 116,
      align: 'right',
      minTableWidth: 800,
      render: (p) => (
        <View style={styles.actions}>
          <IconButton icon="create-outline" accessibilityLabel={`Edit ${p.name}`} size={34} onPress={() => dialogs.openEdit(p)} />
          <IconButton icon={p.status === 'active' ? 'eye-off-outline' : 'eye-outline'} accessibilityLabel={p.status === 'active' ? `Deactivate ${p.name}` : `Activate ${p.name}`} size={34} onPress={() => dialogs.toggleStatus(p)} />
          <IconButton icon="trash-outline" variant="dangerGhost" accessibilityLabel={`Delete ${p.name}`} size={34} onPress={() => dialogs.confirmDelete(p)} />
        </View>
      ),
    },
  ];

  return (
    <Screen
      title="Products"
      subtitle={`${products.length} products · ${products.filter((p) => p.status === 'active').length} active`}
      actions={<Button label="Add product" icon="add" onPress={dialogs.openCreate} />}
    >
      <View style={[styles.filters, isPhone && styles.filtersPhone]}>
        <SearchInput value={query} onChangeText={setQuery} placeholder="Search name, SKU or barcode" containerStyle={isPhone ? undefined : styles.search} />
        <View style={styles.filterRow}>
          <Select
            compact
            icon="pricetags-outline"
            value={categoryId}
            onChange={setCategoryId}
            options={[{ value: 'all', label: 'All categories' }, ...categories.map((c) => ({ value: c.id, label: c.name, icon: c.icon as IconName }))]}
            style={styles.categorySelect}
          />
          <ChipGroup<StatusFilter>
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </View>
      </View>
      <Card padded={false} style={styles.tableCard}>
        <DataTable
          rows={filtered}
          columns={columns}
          width={tableWidth}
          keyExtractor={(p) => p.id}
          onRowPress={(p) => router.push({ pathname: '/products/[id]', params: { id: p.id } })}
          rowAccessibilityLabel={(p) => `Open ${p.name}`}
          empty={<EmptyState icon="cube-outline" title="No products match" message="Adjust the filters or add a new product." action={<Button label="Add product" icon="add" variant="outline" onPress={dialogs.openCreate} />} />}
        />
      </Card>
      {dialogs.elements}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  filters: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center', flexWrap: 'wrap' },
  filtersPhone: { flexDirection: 'column', alignItems: 'stretch', flexWrap: 'nowrap' },
  search: { flexGrow: 1, flexBasis: 260 },
  filterRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', flexShrink: 1, minWidth: 0 },
  categorySelect: { minWidth: 150, flexShrink: 0 },
  tableCard: { overflow: 'hidden' },
  productCell: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  actions: { flexDirection: 'row', gap: 2 },
});
