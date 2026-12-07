import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppModal, AppText, Avatar, Button, Icon, Input, SearchInput, type PressState } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAppState, useDispatch } from '@/store';
import { makeId } from '@/utils/id';

export function CustomerPickerModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { customers, currentOrder } = useAppState();
  const dispatch = useDispatch();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.replace(/\s/g, '').includes(q.replace(/\s/g, '')) || c.email.toLowerCase().includes(q));
  }, [customers, query]);

  const select = (id: string | null) => {
    dispatch({ type: 'cart/setCustomer', customerId: id });
    setQuery('');
    setAdding(false);
    onClose();
  };

  const create = () => {
    const id = makeId('cus');
    dispatch({ type: 'customer/upsert', customer: { id, name: name.trim(), phone: phone.trim(), email: '', createdAt: new Date().toISOString() } });
    setName('');
    setPhone('');
    select(id);
  };

  return (
    <AppModal visible={visible} onClose={onClose} title={adding ? 'New customer' : 'Select customer'} size="sm">
      {adding ? (
        <View style={styles.form}>
          <Input label="Full name" value={name} onChangeText={setName} required autoFocus placeholder="e.g. Aisyah Kamal" />
          <Input label="Contact number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+673" />
          <View style={styles.formActions}>
            <Button label="Back" variant="outline" onPress={() => setAdding(false)} style={styles.flex} />
            <Button label="Add and select" onPress={create} disabled={!name.trim()} style={styles.flex} />
          </View>
        </View>
      ) : (
        <>
          <SearchInput value={query} onChangeText={setQuery} placeholder="Search name, phone or email" />
          <Button label="Add new customer" icon="person-add-outline" variant="outline" onPress={() => setAdding(true)} />
          <View style={styles.list}>
            <Row label="Walk-in customer" sub="No customer attached" active={currentOrder.customerId === null} onPress={() => select(null)} icon />
            {filtered.map((c) => (
              <Row key={c.id} label={c.name} sub={c.phone} active={currentOrder.customerId === c.id} onPress={() => select(c.id)} />
            ))}
            {filtered.length === 0 && (
              <AppText variant="bodySmall" tone="secondary" align="center" style={styles.none}>
                No customers match &quot;{query}&quot;.
              </AppText>
            )}
          </View>
        </>
      )}
    </AppModal>
  );
}

function Row({ label, sub, active, onPress, icon }: { label: string; sub: string; active: boolean; onPress: () => void; icon?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={(state: PressState) => [styles.row, active && styles.rowActive, !active && (state.hovered || state.pressed) && styles.rowHover]}
    >
      {icon ? (
        <View style={styles.walkIn}>
          <Icon name="walk-outline" size={18} color={Colors.textSecondary} />
        </View>
      ) : (
        <Avatar name={label} />
      )}
      <View style={styles.rowText}>
        <AppText variant="body" weight="semibold" numberOfLines={1}>
          {label}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {sub}
        </AppText>
      </View>
      {active && <Icon name="checkmark-circle" size={20} color={Colors.primary} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.lg },
  formActions: { flexDirection: 'row', gap: Spacing.sm },
  flex: { flex: 1 },
  list: { gap: 2, marginHorizontal: -Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.sm, borderRadius: Radius.md, minHeight: 52 },
  rowActive: { backgroundColor: Colors.primarySoft },
  rowHover: { backgroundColor: Colors.background },
  rowText: { flex: 1, minWidth: 0 },
  walkIn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  none: { padding: Spacing.lg },
});
