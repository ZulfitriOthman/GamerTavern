import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, type PressState } from '@/components/ui';
import { Breakpoints, Colors, Layout, Radius, Shadow, Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useOrderTotals } from '@/store';
import { formatMoney } from '@/utils/money';

import { OrderPanel } from './OrderPanel';
import { ProductCatalog } from './ProductCatalog';

const CART_BAR_HEIGHT = 64;

export default function PosScreen() {
  const { contentWidth, isPhone } = useContentLayout();
  const split = !isPhone && contentWidth >= Breakpoints.posSplit;
  const panelWidth = contentWidth >= 1100 ? Layout.orderPanelWidth : 340;

  if (split) {
    return (
      <View style={styles.split}>
        <ProductCatalog width={contentWidth - panelWidth} isPhone={false} />
        <View style={{ width: panelWidth }}>
          <OrderPanel />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <ProductCatalog width={contentWidth} isPhone={isPhone} bottomInset={CART_BAR_HEIGHT + Spacing.lg} />
      <CartSummaryBar />
    </View>
  );
}

function CartSummaryBar() {
  const { currentOrder, heldOrders } = useAppState();
  const totals = useOrderTotals();
  const empty = totals.itemCount === 0;
  return (
    <View style={styles.barWrap} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View order #${currentOrder.number}, ${totals.itemCount} items, ${formatMoney(totals.total)}`}
        onPress={() => router.push('/pos/cart')}
        style={(state: PressState) => [styles.bar, empty && styles.barEmpty, state.pressed && styles.barPressed]}
      >
        <View style={[styles.count, empty && styles.countEmpty]}>
          <Icon name="cart" size={18} color={empty ? Colors.textSecondary : Colors.primary} />
          {!empty && (
            <View style={styles.countBadge}>
              <AppText variant="caption" weight="bold" style={styles.countText}>
                {totals.itemCount}
              </AppText>
            </View>
          )}
        </View>
        <View style={styles.barText}>
          <AppText variant="body" weight="semibold" style={{ color: empty ? Colors.text : Colors.textInverse }} numberOfLines={1}>
            {empty ? 'Order is empty' : 'View order'}
          </AppText>
          <AppText variant="caption" style={{ color: empty ? Colors.textSecondary : '#BFDBFE' }} numberOfLines={1}>
            Order #{currentOrder.number}
            {heldOrders.length > 0 ? ` · ${heldOrders.length} held` : ''}
          </AppText>
        </View>
        <AppText variant="heading" tabular style={{ color: empty ? Colors.textSecondary : Colors.textInverse }}>
          {formatMoney(totals.total)}
        </AppText>
        <Icon name="chevron-forward" size={18} color={empty ? Colors.textMuted : Colors.textInverse} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  split: { flex: 1, flexDirection: 'row' },
  barWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.md },
  bar: {
    height: CART_BAR_HEIGHT,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    ...Shadow.lg,
  },
  barEmpty: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  barPressed: { opacity: 0.9 },
  count: { width: 40, height: 40, borderRadius: Radius.lg, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  countEmpty: { backgroundColor: Colors.surfaceMuted },
  countBadge: { position: 'absolute', top: -6, right: -6, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 4, backgroundColor: Colors.warning, alignItems: 'center', justifyContent: 'center' },
  countText: { color: Colors.sidebar, fontSize: 11 },
  barText: { flex: 1, minWidth: 0 },
});
