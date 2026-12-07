import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Avatar, Button, ConfirmDialog, EmptyState, Icon, IconButton, KeyValue, useToast, type PressState } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useActions, useAppState, useLookups, useOrderTotals } from '@/store';
import { availableStock } from '@/store/reducer';
import { formatMoney, formatPercent } from '@/utils/money';

import { PaymentModal } from '../payment/PaymentModal';
import { CartLineItem } from './CartLineItem';
import { CustomerPickerModal } from './CustomerPickerModal';
import { DiscountModal } from './DiscountModal';
import { HeldOrdersModal } from './HeldOrdersModal';

interface Props {
  /** Phone cart screen: shows a back button and docks the checkout bar above the safe area. */
  variant?: 'panel' | 'screen';
  onBack?: () => void;
  onSaleFinished?: () => void;
}

export function OrderPanel({ variant = 'panel', onBack, onSaleFinished }: Props) {
  const state = useAppState();
  const { currentOrder, heldOrders, settings } = state;
  const totals = useOrderTotals();
  const { holdOrder, dispatch } = useActions();
  const { customer } = useLookups();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [modal, setModal] = useState<'customer' | 'discount' | 'held' | 'clear' | 'pay' | null>(null);

  const cust = customer(currentOrder.customerId);
  const empty = currentOrder.lines.length === 0;
  const close = () => setModal(null);

  return (
    <View style={[styles.panel, variant === 'panel' && styles.panelDocked]}>
      <View style={styles.header}>
        {onBack && <IconButton icon="arrow-back" accessibilityLabel="Back to products" onPress={onBack} variant="outline" size={38} />}
        <View style={styles.flex}>
          <AppText variant="overline" tone="secondary">
            Current order
          </AppText>
          <AppText variant="heading">Order #{currentOrder.number}</AppText>
        </View>
        <Button
          label={heldOrders.length > 0 ? `Held (${heldOrders.length})` : 'Held'}
          icon="pause-circle-outline"
          size="sm"
          variant={heldOrders.length > 0 ? 'secondary' : 'ghost'}
          onPress={() => setModal('held')}
          accessibilityLabel={`Held orders, ${heldOrders.length}`}
        />
        <IconButton icon="trash-outline" accessibilityLabel="Clear order" variant="dangerGhost" disabled={empty} onPress={() => setModal('clear')} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cust ? `Customer: ${cust.name}. Change customer` : 'Add customer'}
        onPress={() => setModal('customer')}
        style={(state: PressState) => [styles.customer, (state.hovered || state.pressed) && styles.customerHover]}
      >
        {cust ? (
          <Avatar name={cust.name} size={32} />
        ) : (
          <View style={styles.customerIcon}>
            <Icon name="person-add-outline" size={16} color={Colors.primary} />
          </View>
        )}
        <View style={styles.flex}>
          <AppText variant="body" weight="semibold" numberOfLines={1} tone={cust ? 'default' : 'primary'}>
            {cust ? cust.name : 'Add customer'}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {cust ? cust.phone : 'Walk-in customer'}
          </AppText>
        </View>
        <Icon name="chevron-forward" size={16} color={Colors.textMuted} />
      </Pressable>

      <ScrollView style={styles.lines} contentContainerStyle={styles.linesContent}>
        {empty ? (
          <EmptyState icon="cart-outline" title="No items yet" message="Tap a product or scan a barcode to add it to this order." />
        ) : (
          currentOrder.lines.map((l) => <CartLineItem key={l.productId} line={l} max={availableStock(state, l.productId)} />)
        )}
      </ScrollView>

      <View style={[styles.footer, variant === 'screen' && { paddingBottom: Spacing.lg + insets.bottom }]}>
        <View style={styles.summary}>
          <KeyValue label={`Subtotal (${totals.itemCount} item${totals.itemCount === 1 ? '' : 's'})`} value={formatMoney(totals.subtotal)} />
          <View style={styles.discountRow}>
            <Pressable accessibilityRole="button" onPress={() => setModal('discount')} disabled={empty} hitSlop={6}>
              <AppText variant="body" tone={empty ? 'muted' : 'primary'} weight="medium">
                {currentOrder.discount
                  ? `Discount${currentOrder.discount.type === 'percent' ? ` (${formatPercent(currentOrder.discount.value)})` : ''}`
                  : '+ Add discount'}
              </AppText>
            </Pressable>
            <AppText variant="body" weight="medium" tone={totals.discount > 0 ? 'danger' : 'secondary'} tabular>
              {totals.discount > 0 ? `-${formatMoney(totals.discount)}` : formatMoney(0)}
            </AppText>
          </View>
          {settings.taxEnabled && <KeyValue label={`${settings.taxName} (${formatPercent(settings.taxRateBp)})`} value={formatMoney(totals.tax)} />}
          <View style={styles.totalRow}>
            <AppText variant="heading">Total</AppText>
            <AppText variant="title" tabular>
              {formatMoney(totals.total)}
            </AppText>
          </View>
        </View>
        <View style={styles.actionRow}>
          <Button
            label="Hold"
            icon="pause-outline"
            variant="outline"
            disabled={empty}
            style={styles.flex}
            onPress={() => {
              const n = currentOrder.number;
              holdOrder();
              toast(`Order #${n} held`, 'info');
            }}
          />
          <Button label="Discount" icon="pricetag-outline" variant="outline" disabled={empty} style={styles.flex} onPress={() => setModal('discount')} />
        </View>
        <Button
          label={empty ? 'Add items to charge' : `Charge ${formatMoney(totals.total)}`}
          icon="card"
          size="lg"
          disabled={empty || totals.total <= 0}
          onPress={() => setModal('pay')}
          fullWidth
        />
      </View>

      <CustomerPickerModal visible={modal === 'customer'} onClose={close} />
      <DiscountModal visible={modal === 'discount'} onClose={close} />
      <HeldOrdersModal visible={modal === 'held'} onClose={close} />
      <ConfirmDialog
        visible={modal === 'clear'}
        title="Clear this order?"
        message={`All ${totals.itemCount} item${totals.itemCount === 1 ? '' : 's'}, the discount and the customer will be removed from order #${currentOrder.number}.`}
        confirmLabel="Clear order"
        onCancel={close}
        onConfirm={() => {
          dispatch({ type: 'cart/clear' });
          close();
          toast('Order cleared', 'info');
        }}
      />
      <PaymentModal visible={modal === 'pay'} onClose={close} onNewSale={onSaleFinished} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  panel: { flex: 1, backgroundColor: Colors.card },
  panelDocked: { borderLeftWidth: 1, borderLeftColor: Colors.border },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.md },
  customer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginHorizontal: Spacing.lg,
    padding: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  customerHover: { borderColor: Colors.primaryBorder },
  customerIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  lines: { flex: 1 },
  linesContent: { paddingHorizontal: Spacing.lg, flexGrow: 1 },
  footer: { borderTopWidth: 1, borderTopColor: Colors.border, padding: Spacing.lg, gap: Spacing.md, backgroundColor: Colors.card },
  summary: { gap: Spacing.sm },
  discountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  actionRow: { flexDirection: 'row', gap: Spacing.sm },
});
