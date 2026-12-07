import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Badge, Card, ChipGroup, DataTable, DateRangeFilter, EmptyState, Icon, SearchInput, Select, type Column, type IconName } from '@/components/ui';
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS, TRANSACTION_STATUS_LABELS } from '@/constants/app';
import { Colors, Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useLookups } from '@/store';
import type { PaymentMethod, Transaction, TransactionStatus } from '@/types';
import { formatDate, formatTime, getDateRange, isWithin, type DateRangePreset } from '@/utils/date';
import { formatMoney } from '@/utils/money';

import { openTransaction, STATUS_TONE } from './TransactionListItem';

type StatusFilter = 'all' | TransactionStatus;
type MethodFilter = 'all' | PaymentMethod | 'split';

export default function TransactionsScreen() {
  const { transactions } = useAppState();
  const { customer, employee } = useLookups();
  const { contentWidth, isPhone } = useContentLayout();
  const [preset, setPreset] = useState<DateRangePreset>('last7');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [method, setMethod] = useState<MethodFilter>('all');

  const inRange = useMemo(() => {
    const range = getDateRange(preset);
    return transactions.filter((t) => isWithin(t.createdAt, range));
  }, [transactions, preset]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inRange
      .filter((t) => status === 'all' || t.status === status)
      .filter((t) => method === 'all' || t.paymentMethod === method)
      .filter((t) => {
        if (!q) return true;
        return (
          t.reference.toLowerCase().includes(q) ||
          String(t.orderNumber).includes(q) ||
          (customer(t.customerId)?.name.toLowerCase().includes(q) ?? false) ||
          (employee(t.cashierId)?.name.toLowerCase().includes(q) ?? false)
        );
      });
  }, [inRange, status, method, query, customer, employee]);

  const completedTotal = rows.filter((t) => t.status === 'completed').reduce((s, t) => s + t.total, 0);
  const tableWidth = contentWidth - (isPhone ? 32 : 48);
  const counts = (s: TransactionStatus) => inRange.filter((t) => t.status === s).length;

  const columns: Column<Transaction>[] = [
    {
      key: 'ref',
      title: 'Reference',
      flex: 2,
      render: (t) => (
        <View>
          <AppText variant="body" weight="semibold" numberOfLines={1}>
            {t.reference}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {tableWidth < 760 ? `${formatDate(t.createdAt)}, ${formatTime(t.createdAt)}` : `Order #${t.orderNumber}`}
          </AppText>
        </View>
      ),
    },
    {
      key: 'date',
      title: 'Date & time',
      flex: 1.6,
      minTableWidth: 760,
      render: (t) => (
        <View>
          <AppText variant="body">{formatDate(t.createdAt)}</AppText>
          <AppText variant="caption" tone="secondary">
            {formatTime(t.createdAt)}
          </AppText>
        </View>
      ),
    },
    { key: 'customer', title: 'Customer', flex: 1.6, minTableWidth: 900, render: (t) => <AppText variant="body" numberOfLines={1} tone={t.customerId ? 'default' : 'muted'}>{customer(t.customerId)?.name ?? 'Walk-in'}</AppText> },
    { key: 'cashier', title: 'Cashier', flex: 1.4, minTableWidth: 1080, render: (t) => <AppText variant="body" numberOfLines={1}>{employee(t.cashierId)?.name ?? '—'}</AppText> },
    {
      key: 'method',
      title: 'Payment',
      flex: 1.4,
      minTableWidth: 600,
      render: (t) => (
        <View style={styles.method}>
          <Icon name={PAYMENT_METHOD_ICONS[t.paymentMethod] as IconName} size={16} color={Colors.textSecondary} />
          <AppText variant="body" numberOfLines={1}>
            {PAYMENT_METHOD_LABELS[t.paymentMethod]}
          </AppText>
        </View>
      ),
    },
    { key: 'status', title: 'Status', flex: 1.1, minTableWidth: 480, render: (t) => <Badge label={TRANSACTION_STATUS_LABELS[t.status]} tone={STATUS_TONE[t.status]} dot /> },
    {
      key: 'total',
      title: 'Total',
      flex: 1.2,
      align: 'right',
      render: (t) => (
        <AppText variant="body" weight="semibold" tabular tone={t.status === 'completed' ? 'default' : 'muted'} style={t.status !== 'completed' && styles.strike}>
          {formatMoney(t.total)}
        </AppText>
      ),
    },
  ];

  return (
    <Screen title="Transactions" subtitle={`${rows.length} transactions · ${formatMoney(completedTotal)} completed`} actions={<DateRangeFilter value={preset} onChange={setPreset} style={isPhone ? styles.flex : undefined} />}>
      <View style={[styles.filters, isPhone && styles.filtersPhone]}>
        <SearchInput value={query} onChangeText={setQuery} placeholder="Search reference, order, customer or cashier" containerStyle={isPhone ? undefined : styles.search} />
        <Select<MethodFilter>
          compact
          icon="wallet-outline"
          value={method}
          onChange={setMethod}
          options={[{ value: 'all', label: 'All payment methods' }, ...(['cash', 'card', 'qr', 'bank', 'split'] as const).map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))]}
          style={styles.methodSelect}
        />
      </View>
      <ChipGroup<StatusFilter>
        value={status}
        onChange={setStatus}
        options={[
          { value: 'all', label: 'All', count: inRange.length },
          { value: 'completed', label: 'Completed', count: counts('completed') },
          { value: 'refunded', label: 'Refunded', count: counts('refunded') },
          { value: 'voided', label: 'Voided', count: counts('voided') },
        ]}
      />
      <Card padded={false} style={styles.tableCard}>
        <DataTable
          rows={rows}
          columns={columns}
          width={tableWidth}
          keyExtractor={(t) => t.id}
          onRowPress={(t) => openTransaction(t.id)}
          rowAccessibilityLabel={(t) => `Open transaction ${t.reference}`}
          empty={<EmptyState icon="receipt-outline" title="No transactions found" message="Try a wider date range or clear the filters." />}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  filters: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center', flexWrap: 'wrap' },
  filtersPhone: { flexDirection: 'column', alignItems: 'stretch', flexWrap: 'nowrap' },
  search: { flexGrow: 1, flexBasis: 280 },
  methodSelect: { minWidth: 200 },
  tableCard: { overflow: 'hidden' },
  method: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  strike: { textDecorationLine: 'line-through' },
});
