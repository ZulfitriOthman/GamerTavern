import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppModal, AppText, Button, Input, KeyValue, SegmentedControl, Select, useToast, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useActions, useAppState } from '@/store';
import type { StockAdjustmentType } from '@/store';
import type { Product } from '@/types';

import { ProductImage } from '../products/ProductImage';

const REASONS: Record<StockAdjustmentType, string[]> = {
  stock_in: ['Supplier delivery', 'Weekly restock', 'Customer return', 'Transfer in'],
  stock_out: ['Damaged / spoiled', 'Expired', 'Staff consumption', 'Transfer out'],
  adjustment: ['Stock count correction', 'Monthly stocktake'],
};

interface Props {
  visible: boolean;
  product: Product | null;
  initialType?: StockAdjustmentType;
  onClose: () => void;
}

/** Mounted only while open so each opening starts fresh for the chosen product and action. */
export function StockAdjustModal(props: Props) {
  return props.visible ? <StockAdjustForm {...props} /> : null;
}

function StockAdjustForm({ product, initialType = 'stock_in', onClose }: Props) {
  const { products } = useAppState();
  const { adjustStock } = useActions();
  const toast = useToast();
  const [type, setType] = useState<StockAdjustmentType>(initialType);
  const [productId, setProductId] = useState(product?.id ?? products[0]?.id ?? '');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState(REASONS[initialType][0]);
  const [note, setNote] = useState('');

  const selected = products.find((p) => p.id === productId);
  const n = /^\d+$/.test(qty) ? parseInt(qty, 10) : null;
  const current = selected?.stock ?? 0;
  const after = n === null ? current : type === 'stock_in' ? current + n : type === 'stock_out' ? Math.max(current - n, 0) : n;
  const error =
    qty === ''
      ? null
      : n === null
        ? 'Enter a whole number'
        : type !== 'adjustment' && n === 0
          ? 'Quantity must be at least 1'
          : type === 'stock_out' && n > current
            ? `Only ${current} in stock`
            : type === 'adjustment' && n === current
              ? 'Counted quantity matches current stock'
              : null;
  const canSave = !!selected && n !== null && !error;

  const save = () => {
    if (!canSave || !selected || n === null) return;
    adjustStock(selected.id, type, n, note.trim() ? `${reason} — ${note.trim()}` : reason);
    toast(`${selected.name}: stock ${current} → ${after}`, 'success');
    onClose();
  };

  return (
    <AppModal
      visible
      onClose={onClose}
      title="Adjust stock"
      subtitle="Every change is logged in stock movement history."
      size="sm"
      footer={
        <>
          <Button label="Cancel" variant="outline" onPress={onClose} />
          <Button label="Save adjustment" onPress={save} disabled={!canSave} />
        </>
      }
    >
      <SegmentedControl<StockAdjustmentType>
        value={type}
        onChange={(t) => {
          setType(t);
          setReason(REASONS[t][0]);
          setQty('');
        }}
        options={[
          { value: 'stock_in', label: 'Stock in', icon: 'arrow-down' },
          { value: 'stock_out', label: 'Stock out', icon: 'arrow-up' },
          { value: 'adjustment', label: 'Count', icon: 'clipboard-outline' },
        ]}
        style={styles.full}
      />
      {product ? (
        <View style={styles.productRow}>
          <ProductImage product={product} size={40} />
          <View style={styles.flex}>
            <AppText variant="body" weight="semibold">
              {product.name}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {product.sku}
            </AppText>
          </View>
        </View>
      ) : (
        <Select label="Product" value={productId} onChange={setProductId} options={products.map((p) => ({ value: p.id, label: `${p.name} (${p.stock})`, icon: 'cube-outline' as IconName }))} />
      )}
      <Input
        label={type === 'adjustment' ? 'Counted quantity' : 'Quantity'}
        value={qty}
        onChangeText={(v) => setQty(v.replace(/\D/g, ''))}
        keyboardType="number-pad"
        placeholder="0"
        error={error}
        autoFocus
      />
      <Select label="Reason" value={reason} onChange={setReason} options={REASONS[type].map((r) => ({ value: r, label: r }))} />
      <Input label="Note (optional)" value={note} onChangeText={setNote} placeholder="e.g. Invoice #INV-2041" />
      <View style={styles.summary}>
        <KeyValue label="Current stock" value={String(current)} />
        <KeyValue label="After adjustment" value={String(after)} strong tone={after > current ? 'success' : after < current ? 'danger' : undefined} />
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  full: { alignSelf: 'stretch' },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.background },
  summary: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.background },
});
