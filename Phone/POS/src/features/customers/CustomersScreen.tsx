import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Avatar, Button, Card, DataTable, EmptyState, IconButton, SearchInput, Select, type Column } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useAppState } from '@/store';
import type { Customer } from '@/types';
import { formatDate } from '@/utils/date';
import { formatMoney } from '@/utils/money';

import { CustomerFormModal } from './CustomerFormModal';
import { useCustomerStats } from './useCustomerStats';

type Sort = 'name' | 'spent' | 'recent';

export default function CustomersScreen() {
  const { customers } = useAppState();
  const stats = useCustomerStats();
  const { contentWidth, isPhone } = useContentLayout();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('spent');
  const [editing, setEditing] = useState<Customer | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.replace(/\s/g, '').includes(q.replace(/\s/g, '')));
    return [...list].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'spent') return stats(b.id).totalSpent - stats(a.id).totalSpent;
      return (stats(b.id).lastPurchase ?? '').localeCompare(stats(a.id).lastPurchase ?? '');
    });
  }, [customers, query, sort, stats]);

  const tableWidth = contentWidth - (isPhone ? 32 : 48);
  const open = (c: Customer | null) => {
    setEditing(c);
    setFormOpen(true);
  };

  const columns: Column<Customer>[] = [
    {
      key: 'name',
      title: 'Customer',
      flex: 2.2,
      render: (c) => (
        <View style={styles.nameCell}>
          <Avatar name={c.name} />
          <View style={styles.flex}>
            <AppText variant="body" weight="semibold" numberOfLines={1}>
              {c.name}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {tableWidth < 760 ? c.phone || c.email || '—' : `Since ${formatDate(c.createdAt)}`}
            </AppText>
          </View>
        </View>
      ),
    },
    { key: 'phone', title: 'Contact number', flex: 1.4, minTableWidth: 760, render: (c) => <AppText variant="body" numberOfLines={1}>{c.phone || '—'}</AppText> },
    { key: 'email', title: 'Email', flex: 1.8, minTableWidth: 1000, render: (c) => <AppText variant="body" tone="secondary" numberOfLines={1}>{c.email || '—'}</AppText> },
    {
      key: 'spent',
      title: 'Total purchases',
      flex: 1.3,
      align: 'right',
      render: (c) => (
        <View style={styles.right}>
          <AppText variant="body" weight="semibold" tabular>
            {formatMoney(stats(c.id).totalSpent)}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {stats(c.id).visits} visit{stats(c.id).visits === 1 ? '' : 's'}
          </AppText>
        </View>
      ),
    },
    {
      key: 'last',
      title: 'Last purchase',
      flex: 1.2,
      align: 'right',
      minTableWidth: 560,
      render: (c) => {
        const last = stats(c.id).lastPurchase;
        return <AppText variant="body" tone={last ? 'default' : 'muted'}>{last ? formatDate(last) : 'Never'}</AppText>;
      },
    },
    { key: 'edit', title: '', width: 48, align: 'right', minTableWidth: 640, render: (c) => <IconButton icon="create-outline" accessibilityLabel={`Edit ${c.name}`} size={34} onPress={() => open(c)} /> },
  ];

  return (
    <Screen title="Customers" subtitle={`${customers.length} customers`} actions={<Button label="Add customer" icon="person-add-outline" onPress={() => open(null)} />}>
      <View style={[styles.filters, isPhone && styles.filtersPhone]}>
        <SearchInput value={query} onChangeText={setQuery} placeholder="Search name, phone or email" containerStyle={isPhone ? undefined : styles.search} />
        <Select<Sort>
          compact
          icon="swap-vertical"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'spent', label: 'Top spenders' },
            { value: 'recent', label: 'Most recent' },
            { value: 'name', label: 'Name A–Z' },
          ]}
          style={styles.sort}
        />
      </View>
      <Card padded={false} style={styles.tableCard}>
        <DataTable
          rows={rows}
          columns={columns}
          width={tableWidth}
          keyExtractor={(c) => c.id}
          onRowPress={(c) => router.push({ pathname: '/customers/[id]', params: { id: c.id } })}
          rowAccessibilityLabel={(c) => `Open ${c.name}`}
          empty={<EmptyState icon="people-outline" title="No customers found" action={<Button label="Add customer" variant="outline" onPress={() => open(null)} />} />}
        />
      </Card>
      <CustomerFormModal visible={formOpen} customer={editing} onClose={() => setFormOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  filters: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center', flexWrap: 'wrap' },
  filtersPhone: { flexDirection: 'column', alignItems: 'stretch', flexWrap: 'nowrap' },
  search: { flexGrow: 1, flexBasis: 280 },
  sort: { minWidth: 170 },
  tableCard: { overflow: 'hidden' },
  nameCell: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  right: { alignItems: 'flex-end' },
});
