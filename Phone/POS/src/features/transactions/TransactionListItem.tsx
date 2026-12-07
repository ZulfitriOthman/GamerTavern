import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Badge, Icon, type BadgeTone, type IconName, type PressState } from '@/components/ui';
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/app';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useLookups } from '@/store';
import type { Transaction, TransactionStatus } from '@/types';
import { relativeDay } from '@/utils/date';
import { formatMoney } from '@/utils/money';

export const STATUS_TONE: Record<TransactionStatus, BadgeTone> = { completed: 'success', refunded: 'warning', voided: 'danger' };

export function openTransaction(id: string) {
  router.push({ pathname: '/transactions/[id]', params: { id } });
}

/** Compact transaction row for dashboards and customer history. */
export function TransactionListItem({ transaction }: { transaction: Transaction }) {
  const { customer } = useLookups();
  const name = customer(transaction.customerId)?.name ?? 'Walk-in customer';
  const voided = transaction.status !== 'completed';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${transaction.reference}, ${formatMoney(transaction.total)}`}
      onPress={() => openTransaction(transaction.id)}
      style={(state: PressState) => [styles.row, (state.hovered || state.pressed) && styles.rowHover]}
    >
      <View style={styles.icon}>
        <Icon name={PAYMENT_METHOD_ICONS[transaction.paymentMethod] as IconName} size={18} color={Colors.textSecondary} />
      </View>
      <View style={styles.text}>
        <AppText variant="body" weight="semibold" numberOfLines={1}>
          {name}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {relativeDay(transaction.createdAt)} · {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
        </AppText>
      </View>
      <View style={styles.right}>
        <AppText variant="body" weight="semibold" tabular tone={voided ? 'muted' : 'default'} style={voided && styles.strike}>
          {formatMoney(transaction.total)}
        </AppText>
        {voided ? <Badge label={TRANSACTION_STATUS_LABELS[transaction.status]} tone={STATUS_TONE[transaction.status]} /> : (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {transaction.reference}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.sm, marginHorizontal: -Spacing.sm, borderRadius: Radius.md },
  rowHover: { backgroundColor: Colors.background },
  icon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  right: { alignItems: 'flex-end', gap: 2 },
  strike: { textDecorationLine: 'line-through' },
});
