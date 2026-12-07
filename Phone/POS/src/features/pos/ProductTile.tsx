import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Badge, Icon, type PressState } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Product } from '@/types';
import { formatMoney } from '@/utils/money';

import { ProductImage } from '../products/ProductImage';

interface TileProps {
  product: Product;
  remaining: number;
  inCart: number;
  onPress: () => void;
}

function StockLabel({ product, remaining }: { product: Product; remaining: number }) {
  if (product.stock <= 0) return <Badge label="Out of stock" tone="danger" />;
  if (remaining <= 0) return <Badge label="All in order" tone="neutral" />;
  if (product.stock <= product.lowStockThreshold) return <Badge label={`Low · ${remaining} left`} tone="warning" />;
  return (
    <AppText variant="caption" tone="secondary" tabular>
      {remaining} in stock
    </AppText>
  );
}

export function ProductTile({ product, remaining, inCart, onPress }: TileProps) {
  const unavailable = product.stock <= 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatMoney(product.price)}${unavailable ? ', out of stock' : ''}`}
      onPress={onPress}
      style={(state: PressState) => [styles.tile, (state.hovered || state.pressed) && !unavailable && styles.tileHover, state.pressed && !unavailable && styles.tilePressed, inCart > 0 && styles.tileSelected]}
    >
      <View style={[unavailable && styles.dim]}>
        <ProductImage product={product} height={84} />
      </View>
      {inCart > 0 && (
        <View style={styles.qtyBadge}>
          <AppText variant="caption" weight="bold" tone="inverse">
            {inCart}
          </AppText>
        </View>
      )}
      <View style={styles.body}>
        <AppText variant="body" weight="semibold" numberOfLines={2} style={[styles.name, unavailable && styles.dimText]}>
          {product.name}
        </AppText>
        <AppText variant="subheading" tone={unavailable ? 'muted' : 'default'} tabular>
          {formatMoney(product.price)}
        </AppText>
        <StockLabel product={product} remaining={remaining} />
      </View>
    </Pressable>
  );
}

export function ProductRow({ product, remaining, inCart, onPress }: TileProps) {
  const unavailable = product.stock <= 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatMoney(product.price)}${unavailable ? ', out of stock' : ''}`}
      onPress={onPress}
      style={(state: PressState) => [styles.row, (state.hovered || state.pressed) && !unavailable && styles.tileHover, inCart > 0 && styles.tileSelected]}
    >
      <View style={unavailable && styles.dim}>
        <ProductImage product={product} size={44} />
      </View>
      <View style={styles.rowText}>
        <AppText variant="body" weight="semibold" numberOfLines={1} style={unavailable && styles.dimText}>
          {product.name}
        </AppText>
        <View style={styles.rowMeta}>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {product.sku}
          </AppText>
          <StockLabel product={product} remaining={remaining} />
        </View>
      </View>
      {inCart > 0 && (
        <View style={styles.rowQty}>
          <AppText variant="caption" weight="bold" tone="primary">
            ×{inCart}
          </AppText>
        </View>
      )}
      <AppText variant="subheading" tabular tone={unavailable ? 'muted' : 'default'}>
        {formatMoney(product.price)}
      </AppText>
      <Icon name={unavailable ? 'ban-outline' : 'add-circle'} size={24} color={unavailable ? Colors.textMuted : Colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  tileHover: { borderColor: Colors.primaryBorder, ...Shadow.md },
  tilePressed: { transform: [{ scale: 0.98 }] },
  tileSelected: { borderColor: Colors.primary },
  dim: { opacity: 0.4 },
  dimText: { color: Colors.textMuted },
  body: { gap: 4, paddingHorizontal: Spacing.xs, paddingBottom: Spacing.xs },
  name: { minHeight: 40 },
  qtyBadge: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 6,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 64,
  },
  rowText: { flex: 1, minWidth: 0, gap: 4 },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  rowQty: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.pill, backgroundColor: Colors.primarySoft },
});
