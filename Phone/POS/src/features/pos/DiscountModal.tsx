import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppModal, AppText, Button, ChipGroup, Input, KeyValue, SegmentedControl } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAppState, useDispatch, useOrderTotals } from '@/store';
import type { Discount } from '@/types';
import { centsToInput, formatMoney, parseMoneyInput, parsePercentInput } from '@/utils/money';
import { discountAmount } from '@/utils/order';

type Mode = 'percent' | 'amount';

/** Mounted only while open so the form starts from the order's current discount each time. */
export function DiscountModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return visible ? <DiscountForm onClose={onClose} /> : null;
}

function DiscountForm({ onClose }: { onClose: () => void }) {
  const { currentOrder } = useAppState();
  const totals = useOrderTotals();
  const dispatch = useDispatch();
  const initial = currentOrder.discount;
  const [mode, setMode] = useState<Mode>(initial?.type ?? 'percent');
  const [value, setValue] = useState(initial ? (initial.type === 'percent' ? String(initial.value / 100) : centsToInput(initial.value)) : '');

  const parsed = mode === 'percent' ? parsePercentInput(value) : parseMoneyInput(value);
  const discount: Discount | null = parsed === null || parsed === 0 ? null : { type: mode, value: parsed };
  const preview = discountAmount(totals.subtotal, discount);
  const exceeds = mode === 'amount' && parsed !== null && parsed > totals.subtotal;
  const error = value && parsed === null ? (mode === 'percent' ? 'Enter a percentage between 0 and 100' : 'Enter a valid amount, e.g. 2.50') : exceeds ? 'Discount cannot exceed the subtotal' : null;

  const apply = () => {
    dispatch({ type: 'cart/setDiscount', discount });
    onClose();
  };

  return (
    <AppModal
      visible
      onClose={onClose}
      title="Order discount"
      subtitle={`Subtotal ${formatMoney(totals.subtotal)}`}
      size="sm"
      footer={
        <>
          {currentOrder.discount && (
            <Button
              label="Remove discount"
              variant="dangerOutline"
              onPress={() => {
                dispatch({ type: 'cart/setDiscount', discount: null });
                onClose();
              }}
            />
          )}
          <Button label="Apply discount" onPress={apply} disabled={!!error || !discount} />
        </>
      }
    >
      <SegmentedControl<Mode>
        value={mode}
        onChange={(m) => {
          setMode(m);
          setValue('');
        }}
        options={[
          { value: 'percent', label: 'Percentage (%)' },
          { value: 'amount', label: 'Amount (BND)' },
        ]}
        style={styles.full}
      />
      <Input
        label={mode === 'percent' ? 'Discount percentage' : 'Discount amount'}
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        placeholder={mode === 'percent' ? '10' : '0.00'}
        prefix={mode === 'amount' ? 'BND' : undefined}
        right={mode === 'percent' ? <AppText variant="body" tone="secondary" weight="medium">%</AppText> : undefined}
        error={error}
        autoFocus
        onSubmitEditing={() => !error && discount && apply()}
      />
      {mode === 'percent' && (
        <ChipGroup
          wrap
          value={value}
          onChange={setValue}
          options={['5', '10', '15', '20', '50'].map((v) => ({ value: v, label: `${v}%` }))}
        />
      )}
      <View style={styles.preview}>
        <KeyValue label="Discount" value={`-${formatMoney(preview)}`} tone="danger" />
        <KeyValue label="New subtotal" value={formatMoney(totals.subtotal - preview)} strong />
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  full: { alignSelf: 'stretch' },
  preview: { gap: Spacing.sm },
});
