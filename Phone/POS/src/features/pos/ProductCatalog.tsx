import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Grid } from '@/components/layout/Screen';
import { Button, ChipGroup, EmptyState, SearchInput, SegmentedControl, type IconName } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { columnsFor } from '@/hooks/use-responsive';
import { useAppState } from '@/store';

import { ProductRow, ProductTile } from './ProductTile';
import { useAddToOrder, useBarcodeLookup, useCatalogFilters, useRemainingStock, type CatalogView } from './usePos';

interface Props {
  width: number;
  isPhone: boolean;
  /** Extra space at the bottom (e.g. for the phone cart bar). */
  bottomInset?: number;
  header?: ReactNode;
}

export function ProductCatalog({ width, isPhone, bottomInset = 0, header }: Props) {
  const filters = useCatalogFilters();
  const { currentOrder, settings } = useAppState();
  const add = useAddToOrder();
  const lookup = useBarcodeLookup();
  const remaining = useRemainingStock();
  const [barcode, setBarcode] = useState('');

  const padding = isPhone ? Spacing.lg : Spacing.xl;
  const gap = isPhone ? Spacing.sm : Spacing.md;
  const columns = columnsFor(width - padding * 2, isPhone ? 140 : 160, gap, 6, 2);
  const qtyInCart = (id: string) => currentOrder.lines.find((l) => l.productId === id)?.quantity ?? 0;
  const showToolbarRow = !isPhone || width >= 520;

  const categoryOptions = [
    { value: 'all', label: 'All', count: filters.total },
    ...filters.categories.map((c) => ({ value: c.id, label: c.name, icon: c.icon as IconName, count: filters.counts.get(c.id) ?? 0 })),
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.toolbar, { paddingHorizontal: padding, paddingTop: isPhone ? Spacing.md : Spacing.xl }]}>
        {header}
        <View style={[styles.searchRow, !showToolbarRow && styles.searchColumn]}>
          <SearchInput
            value={filters.query}
            onChangeText={filters.setQuery}
            placeholder="Search products, SKU or barcode"
            containerStyle={styles.search}
          />
          <View style={styles.searchRowRight}>
            {settings.scannerEnabled && (
              <SearchInput
                value={barcode}
                onChangeText={setBarcode}
                icon="barcode-outline"
                placeholder="Scan barcode"
                keyboardType="number-pad"
                onSubmitEditing={() => {
                  lookup(barcode);
                  setBarcode('');
                }}
                blurOnSubmit={false}
                containerStyle={styles.barcode}
                accessibilityLabel="Barcode"
              />
            )}
            {isPhone && settings.scannerEnabled && barcode.length > 0 && (
              <Button
                label="Add"
                size="md"
                onPress={() => {
                  lookup(barcode);
                  setBarcode('');
                }}
              />
            )}
            <SegmentedControl<CatalogView>
              value={filters.view}
              onChange={filters.setView}
              options={[
                { value: 'grid', label: '', icon: 'grid-outline' },
                { value: 'list', label: '', icon: 'list-outline' },
              ]}
            />
          </View>
        </View>
        <ChipGroup value={filters.categoryId} onChange={filters.setCategoryId} options={categoryOptions} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={{ padding, paddingTop: Spacing.md, paddingBottom: padding + bottomInset }} keyboardShouldPersistTaps="handled">
        {filters.filtered.length === 0 ? (
          <EmptyState icon="search-outline" title="No products found" message="Try a different search term or category." />
        ) : filters.view === 'grid' ? (
          <Grid columns={columns} gap={gap}>
            {filters.filtered.map((p) => (
              <ProductTile key={p.id} product={p} remaining={remaining(p.id)} inCart={qtyInCart(p.id)} onPress={() => add(p)} />
            ))}
          </Grid>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {filters.filtered.map((p) => (
              <ProductRow key={p.id} product={p} remaining={remaining(p.id)} inCart={qtyInCart(p.id)} onPress={() => add(p)} />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minWidth: 0 },
  toolbar: { gap: Spacing.md },
  searchRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  searchColumn: { flexDirection: 'column', alignItems: 'stretch' },
  search: { flex: 1, minWidth: 0 },
  searchRowRight: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', minWidth: 0 },
  barcode: { flex: 1, minWidth: 140, maxWidth: 220 },
  scroll: { flex: 1 },
});
