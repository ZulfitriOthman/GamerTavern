import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Grid, Screen } from '@/components/layout/Screen';
import { AppText, Avatar, Button, Card, EmptyState, KeyValue, StatCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { columnsFor, useContentLayout } from '@/hooks/use-responsive';
import { useAppState } from '@/store';
import { formatDate } from '@/utils/date';
import { formatMoney } from '@/utils/money';

import { TransactionListItem } from '../transactions/TransactionListItem';
import { CustomerFormModal } from './CustomerFormModal';
import { useCustomerStats } from './useCustomerStats';

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customers, transactions } = useAppState();
  const stats = useCustomerStats();
  const { contentWidth, isPhone } = useContentLayout();
  const [editing, setEditing] = useState(false);
  const [limit, setLimit] = useState(15);
  const customer = customers.find((c) => c.id === id);
  const history = useMemo(() => transactions.filter((t) => t.customerId === id), [transactions, id]);

  if (!customer) {
    return (
      <Screen title="Customer" back="/customers">
        <Card>
          <EmptyState icon="person-outline" title="Customer not found" action={<Button label="Back to customers" onPress={() => router.replace('/customers')} />} />
        </Card>
      </Screen>
    );
  }

  const s = stats(customer.id);
  const cols = columnsFor(contentWidth - 48, 180, 16, 3, 1);
  const wide = contentWidth >= 900;

  return (
    <Screen back="/customers" title={customer.name} subtitle={`Customer since ${formatDate(customer.createdAt)}`} actions={<Button label="Edit" icon="create-outline" variant="outline" onPress={() => setEditing(true)} />}>
      <Grid columns={cols} gap={isPhone ? Spacing.md : Spacing.lg}>
        {[
          <StatCard key="t" label="Total purchases" value={formatMoney(s.totalSpent)} icon="wallet-outline" />,
          <StatCard key="v" label="Visits" value={String(s.visits)} icon="repeat-outline" tone="success" hint={s.visits ? `Avg ${formatMoney(Math.round(s.totalSpent / s.visits))}` : undefined} />,
          <StatCard key="l" label="Last purchase" value={s.lastPurchase ? formatDate(s.lastPurchase) : 'Never'} icon="calendar-outline" tone="neutral" />,
        ]}
      </Grid>
      <View style={[styles.layout, wide && styles.layoutWide]}>
        <Card title="Contact" style={wide ? styles.side : undefined}>
          <View style={styles.contact}>
            <Avatar name={customer.name} size={56} />
            <View style={styles.kvs}>
              <KeyValue label="Phone" value={customer.phone || '—'} />
              <KeyValue label="Email" value={customer.email || '—'} />
            </View>
            {customer.notes && (
              <AppText variant="bodySmall" tone="secondary">
                {customer.notes}
              </AppText>
            )}
          </View>
        </Card>
        <Card title="Purchase history" subtitle={`${history.length} transaction${history.length === 1 ? '' : 's'}`} style={styles.flex}>
          {history.length === 0 ? (
            <EmptyState icon="receipt-outline" title="No purchases yet" message="Attach this customer to an order on the POS to build their history." />
          ) : (
            <View>
              {history.slice(0, limit).map((t) => (
                <TransactionListItem key={t.id} transaction={t} />
              ))}
              {history.length > limit && <Button label="Show more" variant="ghost" onPress={() => setLimit((l) => l + 15)} />}
            </View>
          )}
        </Card>
      </View>
      <CustomerFormModal visible={editing} customer={customer} onClose={() => setEditing(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  layout: { gap: Spacing.lg },
  layoutWide: { flexDirection: 'row', alignItems: 'flex-start' },
  side: { width: 320 },
  contact: { gap: Spacing.lg },
  kvs: { gap: Spacing.sm, alignSelf: 'stretch' },
});
