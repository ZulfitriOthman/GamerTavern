import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { PAYMENT_METHOD_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/app';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAppState, useLookups } from '@/store';
import type { Settings, Transaction } from '@/types';
import { formatDateTime } from '@/utils/date';
import { initials } from '@/utils/id';
import { formatMoney, formatPercent } from '@/utils/money';

function Line({ left, right, bold, muted }: { left: string; right?: string; bold?: boolean; muted?: boolean }) {
  return (
    <View style={styles.line}>
      <AppText variant="bodySmall" weight={bold ? 'bold' : 'regular'} tone={muted ? 'secondary' : 'default'} style={styles.left}>
        {left}
      </AppText>
      {right !== undefined && (
        <AppText variant="bodySmall" weight={bold ? 'bold' : 'regular'} tone={muted ? 'secondary' : 'default'} tabular>
          {right}
        </AppText>
      )}
    </View>
  );
}

const Rule = () => <View style={styles.rule} />;

/** Printable-style receipt. Optional settings override lets the settings screen preview unsaved changes. */
export function ReceiptPreview({ transaction, settingsOverride }: { transaction: Transaction; settingsOverride?: Settings }) {
  const state = useAppState();
  const settings = settingsOverride ?? state.settings;
  const { customer, employee } = useLookups();
  const cust = customer(transaction.customerId);
  const cashier = employee(transaction.cashierId);

  return (
    <View style={styles.paper} accessibilityLabel="Receipt preview">
      <View style={styles.center}>
        {settings.receiptShowLogo && (
          <View style={styles.logo}>
            <AppText weight="bold" tone="inverse">
              {initials(settings.businessName)}
            </AppText>
          </View>
        )}
        <AppText variant="subheading" align="center">
          {settings.businessName}
        </AppText>
        <AppText variant="caption" tone="secondary" align="center">
          {settings.businessAddress}
        </AppText>
        <AppText variant="caption" tone="secondary" align="center">
          {settings.businessPhone} · Reg. {settings.registrationNo}
        </AppText>
        {!!settings.receiptHeader && (
          <AppText variant="bodySmall" align="center" style={styles.headerText}>
            {settings.receiptHeader}
          </AppText>
        )}
      </View>
      <Rule />
      <Line left="Receipt" right={transaction.reference} muted />
      <Line left="Date" right={formatDateTime(transaction.createdAt)} muted />
      <Line left="Order" right={`#${transaction.orderNumber}`} muted />
      {settings.receiptShowCashier && cashier && <Line left="Cashier" right={cashier.name} muted />}
      {settings.receiptShowCustomer && cust && <Line left="Customer" right={cust.name} muted />}
      {transaction.status !== 'completed' && <Line left="Status" right={TRANSACTION_STATUS_LABELS[transaction.status].toUpperCase()} bold />}
      <Rule />
      {transaction.lines.map((l) => (
        <View key={l.productId} style={styles.item}>
          <Line left={l.name} right={formatMoney(l.unitPrice * l.quantity, { currency: false })} />
          <AppText variant="caption" tone="secondary" tabular>
            {l.quantity} × {formatMoney(l.unitPrice, { currency: false })}
          </AppText>
        </View>
      ))}
      <Rule />
      <Line left="Subtotal" right={formatMoney(transaction.subtotal)} />
      {transaction.discount > 0 && <Line left="Discount" right={`-${formatMoney(transaction.discount)}`} />}
      {transaction.tax > 0 && <Line left={`${settings.taxName} (${formatPercent(settings.taxRateBp)})`} right={formatMoney(transaction.tax)} />}
      <Line left="TOTAL" right={formatMoney(transaction.total)} bold />
      <Rule />
      {transaction.tenders.map((t, i) => (
        <Line key={i} left={PAYMENT_METHOD_LABELS[t.method]} right={formatMoney(t.amount)} muted />
      ))}
      {transaction.change > 0 && <Line left="Change" right={formatMoney(transaction.change)} muted />}
      {!!settings.receiptFooter && (
        <>
          <Rule />
          <AppText variant="caption" tone="secondary" align="center">
            {settings.receiptFooter}
          </AppText>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    gap: 6,
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
  },
  center: { alignItems: 'center', gap: 2 },
  logo: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.sidebar, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
  headerText: { marginTop: Spacing.xs },
  rule: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.xs },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  left: { flexShrink: 1 },
  item: { gap: 0 },
});
