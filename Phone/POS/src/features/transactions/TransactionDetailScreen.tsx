import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Badge, Button, Card, ConfirmDialog, EmptyState, KeyValue, Notice, useToast } from '@/components/ui';
import { PAYMENT_METHOD_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/app';
import { Colors, Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useActions, useAppState, useLookups } from '@/store';
import { formatDateTime } from '@/utils/date';
import { formatMoney } from '@/utils/money';

import { ReceiptPreview } from '../receipt/ReceiptPreview';
import { STATUS_TONE } from './TransactionListItem';

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions } = useAppState();
  const { customer, employee } = useLookups();
  const { setTransactionStatus } = useActions();
  const { contentWidth, isPhone } = useContentLayout();
  const toast = useToast();
  const [confirm, setConfirm] = useState<'refunded' | 'voided' | null>(null);
  const txn = transactions.find((t) => t.id === id);

  if (!txn) {
    return (
      <Screen title="Transaction" back="/transactions">
        <Card>
          <EmptyState icon="receipt-outline" title="Transaction not found" action={<Button label="Back to transactions" onPress={() => router.replace('/transactions')} />} />
        </Card>
      </Screen>
    );
  }

  const cust = customer(txn.customerId);
  const wide = contentWidth >= 900;
  const completed = txn.status === 'completed';

  return (
    <Screen
      back="/transactions"
      title={txn.reference}
      subtitle={`Order #${txn.orderNumber} · ${formatDateTime(txn.createdAt)}`}
      actions={
        completed ? (
          <>
            <Button label="Void" icon="close-circle-outline" variant="outline" onPress={() => setConfirm('voided')} />
            <Button label="Refund" icon="return-down-back-outline" variant="dangerOutline" onPress={() => setConfirm('refunded')} />
          </>
        ) : undefined
      }
    >
      <View style={[styles.layout, wide && styles.layoutWide]}>
        <View style={[styles.main, wide && styles.flex]}>
          {!completed && (
            <Notice tone={txn.status === 'refunded' ? 'warning' : 'danger'} title={`This transaction was ${TRANSACTION_STATUS_LABELS[txn.status].toLowerCase()}`}>
              Stock for its items has been returned to inventory.
            </Notice>
          )}
          <Card title="Summary" action={<Badge label={TRANSACTION_STATUS_LABELS[txn.status]} tone={STATUS_TONE[txn.status]} dot />}>
            <View style={styles.kvs}>
              <KeyValue label="Customer" value={cust?.name ?? 'Walk-in customer'} />
              <KeyValue label="Cashier" value={employee(txn.cashierId)?.name ?? '—'} />
              <KeyValue label="Payment method" value={PAYMENT_METHOD_LABELS[txn.paymentMethod]} />
              <KeyValue label="Amount paid" value={formatMoney(txn.amountPaid)} />
              <KeyValue label="Change returned" value={formatMoney(txn.change)} />
            </View>
          </Card>
          <Card title={`Items (${txn.lines.reduce((s, l) => s + l.quantity, 0)})`}>
            <View style={styles.lines}>
              {txn.lines.map((l) => (
                <View key={l.productId} style={styles.line}>
                  <View style={styles.flex}>
                    <AppText variant="body" weight="medium">
                      {l.name}
                    </AppText>
                    <AppText variant="caption" tone="secondary" tabular>
                      {l.quantity} × {formatMoney(l.unitPrice)}
                    </AppText>
                  </View>
                  <AppText variant="body" weight="semibold" tabular>
                    {formatMoney(l.quantity * l.unitPrice)}
                  </AppText>
                </View>
              ))}
              <View style={styles.totals}>
                <KeyValue label="Subtotal" value={formatMoney(txn.subtotal)} />
                {txn.discount > 0 && <KeyValue label="Discount" value={`-${formatMoney(txn.discount)}`} tone="danger" />}
                {txn.tax > 0 && <KeyValue label="Tax" value={formatMoney(txn.tax)} />}
                <KeyValue label="Total" value={formatMoney(txn.total)} strong />
              </View>
            </View>
          </Card>
          <Card title="Payments">
            <View style={styles.kvs}>
              {txn.tenders.map((t, i) => (
                <KeyValue key={i} label={PAYMENT_METHOD_LABELS[t.method]} value={formatMoney(t.amount)} />
              ))}
            </View>
          </Card>
        </View>
        <View style={[wide ? styles.receiptCol : undefined]}>
          <Card title="Receipt preview" action={<Button label="Print" icon="print-outline" size="sm" variant="outline" onPress={() => toast('No printer configured. Set one up in Settings.', 'info')} />}>
            <ReceiptPreview transaction={txn} />
          </Card>
        </View>
      </View>

      <ConfirmDialog
        visible={!!confirm}
        title={confirm === 'refunded' ? `Refund ${formatMoney(txn.total)}?` : 'Void this transaction?'}
        message={`Prototype action: the transaction will be marked as ${confirm === 'refunded' ? 'refunded' : 'voided'} and its items returned to stock. No money is moved and no payment provider is contacted.`}
        confirmLabel={confirm === 'refunded' ? 'Mark as refunded' : 'Void transaction'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) {
            setTransactionStatus(txn.id, confirm);
            toast(`Transaction ${confirm === 'refunded' ? 'refunded' : 'voided'}`, 'success');
          }
          setConfirm(null);
        }}
      />
      {isPhone && <View style={styles.spacer} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  layout: { gap: Spacing.lg },
  layoutWide: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { gap: Spacing.lg },
  receiptCol: { width: 400 },
  kvs: { gap: Spacing.sm },
  lines: { gap: Spacing.md },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  totals: { gap: Spacing.sm, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border },
  spacer: { height: Spacing.lg },
});
