import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useState } from 'react';

import { AppText, IconButton } from '@/components/ui';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useDispatch } from '@/store';
import type { CartLine } from '@/types';
import { formatMoney } from '@/utils/money';
import { lineTotal } from '@/utils/order';

export function QuantityStepper({
  value,
  max,
  onChange,
  label,
}: {
  value: number;
  max: number;
  onChange: (qty: number) => void;
  label: string;
}) {
  // While typing we show the draft; otherwise always the store value, so +/- and stock clamps stay in sync.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? String(value);
  const commit = () => {
    const n = parseInt(text, 10);
    if (!Number.isNaN(n)) onChange(n);
    setDraft(null);
  };
  return (
    <View style={styles.stepper}>
      <IconButton icon={value <= 1 ? 'trash-outline' : 'remove'} accessibilityLabel={`Decrease ${label}`} size={32} onPress={() => onChange(value - 1)} color={value <= 1 ? Colors.danger : undefined} />
      <TextInput
        accessibilityLabel={`Quantity of ${label}`}
        value={text}
        onChangeText={(t) => setDraft(t.replace(/[^0-9]/g, ''))}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="number-pad"
        selectTextOnFocus
        style={styles.qtyInput}
      />
      <IconButton icon="add" accessibilityLabel={`Increase ${label}`} size={32} onPress={() => onChange(value + 1)} disabled={value >= max} />
    </View>
  );
}

export function CartLineItem({ line, max }: { line: CartLine; max: number }) {
  const dispatch = useDispatch();
  return (
    <View style={styles.row}>
      <View style={styles.top}>
        <View style={styles.info}>
          <AppText variant="body" weight="semibold" numberOfLines={2}>
            {line.name}
          </AppText>
          <AppText variant="caption" tone="secondary" tabular>
            {formatMoney(line.unitPrice)} each
          </AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${line.name}`} hitSlop={8} onPress={() => dispatch({ type: 'cart/remove', productId: line.productId })} style={styles.remove}>
          <AppText variant="caption" tone="danger" weight="medium">
            Remove
          </AppText>
        </Pressable>
      </View>
      <View style={styles.bottom}>
        <QuantityStepper
          value={line.quantity}
          max={max}
          label={line.name}
          onChange={(q) => dispatch({ type: 'cart/setQuantity', productId: line.productId, quantity: q })}
        />
        <AppText variant="subheading" tabular>
          {formatMoney(lineTotal(line))}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: Spacing.md, gap: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  info: { flex: 1, minWidth: 0, gap: 2 },
  remove: { paddingVertical: 2 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, backgroundColor: Colors.card },
  qtyInput: {
    width: 44,
    height: 32,
    textAlign: 'center',
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.border,
    padding: 0,
  },
});
