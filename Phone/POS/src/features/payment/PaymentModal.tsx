import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppModal, AppText, Button, Icon, KeyValue, useToast, type IconName, type PressState } from '@/components/ui';
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS } from '@/constants/app';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useActions, useAppState, useOrderTotals } from '@/store';
import type { ID, PaymentMethod, Tender } from '@/types';
import { formatMoney } from '@/utils/money';

import { ReceiptPreview } from '../receipt/ReceiptPreview';
import { CashPanel, SimulatedPanel, SplitPanel } from './PaymentPanels';

type MethodChoice = PaymentMethod | 'split';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Called after the cashier taps New sale on the success screen. */
  onNewSale?: () => void;
}

/** Mounted only while open, so every checkout starts on the first enabled method with no prior result. */
export function PaymentModal(props: Props) {
  return props.visible ? <PaymentFlow {...props} /> : null;
}

function PaymentFlow({ onClose, onNewSale }: Props) {
  const { settings, transactions, currentOrder } = useAppState();
  const totals = useOrderTotals();
  const { completeSale } = useActions();
  const { isPhone } = useContentLayout();
  const { height: windowHeight } = useWindowDimensions();
  // Fill the dialog without exceeding the window, so the panel scrolls instead of clipping the Complete button.
  const bodyHeight = Math.max(Math.min(560, windowHeight - 160), 280);
  const toast = useToast();

  const enabled = (['cash', 'card', 'qr', 'bank'] as PaymentMethod[]).filter((m) => settings.paymentMethods[m]);
  const choices: MethodChoice[] = [...enabled, ...(settings.splitPaymentEnabled && enabled.length > 0 ? (['split'] as const) : [])];
  const [method, setMethod] = useState<MethodChoice>(choices[0] ?? 'cash');
  const [completedId, setCompletedId] = useState<ID | null>(null);

  const completed = completedId ? transactions.find((t) => t.id === completedId) : undefined;

  const complete = (tenders: Tender[]) => {
    const id = completeSale(tenders);
    setCompletedId(id);
  };

  const finish = () => {
    onClose();
    onNewSale?.();
  };

  if (completed) {
    return (
      <AppModal visible onClose={finish} size="lg" fullScreenOnPhone dismissable={false}>
        <View style={[styles.success, !isPhone && styles.successWide]}>
          <View style={[styles.successInfo, !isPhone && styles.flex]}>
            <View style={styles.successIcon}>
              <Icon name="checkmark" size={36} color={Colors.textInverse} />
            </View>
            <AppText variant="title" align="center">
              Payment successful
            </AppText>
            <AppText variant="body" tone="secondary" align="center">
              Order #{completed.orderNumber} has been recorded.
            </AppText>
            <View style={styles.successCard}>
              <KeyValue label="Reference" value={completed.reference} />
              <KeyValue label="Payment method" value={PAYMENT_METHOD_LABELS[completed.paymentMethod]} />
              <KeyValue label="Total" value={formatMoney(completed.total)} />
              <KeyValue label="Amount paid" value={formatMoney(completed.amountPaid)} />
              <KeyValue label="Change returned" value={formatMoney(completed.change)} strong tone="success" />
            </View>
            <View style={styles.successActions}>
              <Button
                label="Print receipt"
                icon="print-outline"
                variant="outline"
                style={styles.flex}
                onPress={() => toast(settings.printerEnabled ? 'Sent to printer (simulated)' : 'No printer configured. Set one up in Settings.', settings.printerEnabled ? 'success' : 'info')}
              />
              <Button label="New sale" icon="add-circle-outline" style={styles.flex} onPress={finish} />
            </View>
          </View>
          <View style={[!isPhone && styles.flex]}>
            <AppText variant="overline" tone="secondary" style={styles.receiptLabel}>
              Receipt preview
            </AppText>
            <ReceiptPreview transaction={completed} />
          </View>
        </View>
      </AppModal>
    );
  }

  const methodList = (
    <View style={[styles.methods, isPhone && styles.methodsPhone]}>
      {choices.map((m) => {
        const active = m === method;
        return (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={PAYMENT_METHOD_LABELS[m]}
            onPress={() => setMethod(m)}
            style={(state: PressState) => [styles.method, isPhone && styles.methodPhone, active ? styles.methodActive : (state.hovered || state.pressed) && styles.methodHover]}
          >
            <Icon name={PAYMENT_METHOD_ICONS[m] as IconName} size={20} color={active ? Colors.primary : Colors.textSecondary} />
            <AppText variant={isPhone ? 'caption' : 'body'} weight={active ? 'semibold' : 'medium'} tone={active ? 'primary' : 'default'} numberOfLines={1}>
              {PAYMENT_METHOD_LABELS[m]}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );

  const panelProps = { total: totals.total, compact: isPhone, onComplete: complete };
  const panel =
    choices.length === 0 ? (
      <AppText tone="danger">No payment methods are enabled. Enable at least one in Settings.</AppText>
    ) : method === 'cash' ? (
      <CashPanel key={`cash-${currentOrder.id}`} {...panelProps} />
    ) : method === 'split' ? (
      <SplitPanel key={`split-${currentOrder.id}`} {...panelProps} methods={enabled} />
    ) : (
      <SimulatedPanel key={method} method={method} {...panelProps} />
    );

  return (
    <AppModal
      visible
      onClose={onClose}
      title={`Payment · Order #${currentOrder.number}`}
      subtitle={`Total payable ${formatMoney(totals.total)} · ${totals.itemCount} item${totals.itemCount === 1 ? '' : 's'}`}
      size="lg"
      fullScreenOnPhone
      scroll={false}
      bodyStyle={styles.noPad}
    >
      <View style={[styles.layout, isPhone ? styles.layoutPhone : { height: bodyHeight }]}>
        <View style={[styles.side, isPhone && styles.sidePhone]}>
          <View style={styles.totalBox}>
            <AppText variant="label" tone="secondary">
              Total payable
            </AppText>
            <AppText variant="title" tabular style={styles.totalValue}>
              {formatMoney(totals.total)}
            </AppText>
          </View>
          {isPhone ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.methodsScroll}>
              {methodList}
            </ScrollView>
          ) : (
            methodList
          )}
        </View>
        <ScrollView style={styles.flex} contentContainerStyle={styles.panelScroll} keyboardShouldPersistTaps="handled">
          {panel}
        </ScrollView>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  noPad: { padding: 0, flex: 1 },
  layout: { flexDirection: 'row' },
  layoutPhone: { flexDirection: 'column', flex: 1 },
  side: { width: 220, padding: Spacing.lg, gap: Spacing.lg, borderRightWidth: 1, borderRightColor: Colors.border, backgroundColor: Colors.background },
  sidePhone: { width: '100%', borderRightWidth: 0, borderBottomWidth: 1, borderBottomColor: Colors.border, padding: Spacing.md, gap: Spacing.md },
  totalBox: { gap: 2 },
  totalValue: { fontSize: 26 },
  methods: { gap: Spacing.xs },
  methodsPhone: { flexDirection: 'row' },
  methodsScroll: { paddingRight: Spacing.md },
  method: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, height: 48, paddingHorizontal: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderColor: 'transparent' },
  methodPhone: { height: 40, gap: 6, borderColor: Colors.border, backgroundColor: Colors.card },
  methodActive: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryBorder },
  methodHover: { backgroundColor: Colors.surfaceMuted },
  panelScroll: { padding: Spacing.lg },
  success: { gap: Spacing.xl },
  successWide: { flexDirection: 'row', alignItems: 'flex-start' },
  successInfo: { alignItems: 'center', gap: Spacing.sm },
  successIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm },
  successCard: { alignSelf: 'stretch', gap: Spacing.sm, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, marginTop: Spacing.md },
  successActions: { flexDirection: 'row', gap: Spacing.sm, alignSelf: 'stretch', marginTop: Spacing.sm },
  receiptLabel: { marginBottom: Spacing.sm, textAlign: 'center' },
});
