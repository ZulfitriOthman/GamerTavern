import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppModal, Button, Input, Notice, Select, SwitchRow, type IconName } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useDispatch } from '@/store';
import type { Product } from '@/types';
import { makeId } from '@/utils/id';
import { centsToInput, formatPercent, parseMoneyInput } from '@/utils/money';

interface Props {
  visible: boolean;
  product: Product | null;
  onClose: () => void;
  onSaved?: (product: Product) => void;
}

const emptyForm = { name: '', categoryId: '', sku: '', barcode: '', price: '', cost: '', stock: '0', low: '10', active: true, description: '' };

/** Mounted only while open so each opening starts from the product being edited. */
export function ProductFormModal(props: Props) {
  return props.visible ? <ProductForm {...props} /> : null;
}

function ProductForm({ product, onClose, onSaved }: Props) {
  const { products, categories } = useAppState();
  const dispatch = useDispatch();
  const { isPhone } = useContentLayout();
  const [submitted, setSubmitted] = useState(false);
  const editing = !!product;
  const [form, setForm] = useState(() =>
      product
        ? {
            name: product.name,
            categoryId: product.categoryId,
            sku: product.sku,
            barcode: product.barcode,
            price: centsToInput(product.price),
            cost: centsToInput(product.cost),
            stock: String(product.stock),
            low: String(product.lowStockThreshold),
            active: product.status === 'active',
            description: product.description ?? '',
          }
        : { ...emptyForm, categoryId: categories[0]?.id ?? '', sku: `SKU-${1001 + products.length}` },
  );

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const price = parseMoneyInput(form.price);
  const cost = parseMoneyInput(form.cost);
  const stock = /^\d+$/.test(form.stock) ? parseInt(form.stock, 10) : null;
  const low = /^\d+$/.test(form.low) ? parseInt(form.low, 10) : null;
  const others = products.filter((p) => p.id !== product?.id);

  const errors = {
    name: !form.name.trim() ? 'Product name is required' : null,
    categoryId: !form.categoryId ? 'Choose a category' : null,
    sku: !form.sku.trim() ? 'SKU is required' : others.some((p) => p.sku.toLowerCase() === form.sku.trim().toLowerCase()) ? 'This SKU is already used' : null,
    barcode: form.barcode && !/^\d{6,14}$/.test(form.barcode.trim()) ? 'Barcode should be 6–14 digits' : form.barcode && others.some((p) => p.barcode === form.barcode.trim()) ? 'This barcode is already used' : null,
    price: price === null ? 'Enter a valid price, e.g. 4.50' : price === 0 ? 'Price must be greater than zero' : null,
    cost: cost === null ? 'Enter a valid cost, e.g. 1.20' : null,
    stock: stock === null ? 'Enter a whole number' : null,
    low: low === null ? 'Enter a whole number' : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (k: keyof typeof errors) => (submitted || (form[k as keyof typeof form] !== '' && k !== 'name')) ? errors[k] : null;
  const marginBp = price && cost !== null && price > 0 ? Math.round(((price - cost) * 10000) / price) : null;

  const save = () => {
    setSubmitted(true);
    if (!valid || price === null || cost === null || stock === null || low === null) return;
    const next: Product = {
      id: product?.id ?? makeId('p'),
      name: form.name.trim(),
      categoryId: form.categoryId,
      sku: form.sku.trim(),
      barcode: form.barcode.trim(),
      price,
      cost,
      stock: editing ? product.stock : stock,
      lowStockThreshold: low,
      status: form.active ? 'active' : 'inactive',
      description: form.description.trim() || undefined,
      imageUri: product?.imageUri,
    };
    dispatch({ type: 'product/upsert', product: next });
    onSaved?.(next);
    onClose();
  };

  const row = [styles.row, isPhone && styles.column];
  return (
    <AppModal
      visible
      onClose={onClose}
      title={editing ? 'Edit product' : 'Add product'}
      size="md"
      fullScreenOnPhone
      footer={
        <>
          <Button label="Cancel" variant="outline" onPress={onClose} />
          <Button label={editing ? 'Save changes' : 'Add product'} onPress={save} />
        </>
      }
    >
      <Input label="Product name" required value={form.name} onChangeText={(v) => set('name', v)} error={submitted ? errors.name : null} placeholder="e.g. Iced Caramel Latte" />
      <View style={row}>
        <Select
          label="Category"
          value={form.categoryId}
          onChange={(v) => set('categoryId', v)}
          options={categories.map((c) => ({ value: c.id, label: c.name, icon: c.icon as IconName }))}
          error={submitted ? errors.categoryId : null}
          style={styles.flex}
        />
        <Input label="SKU" required value={form.sku} onChangeText={(v) => set('sku', v)} error={show('sku')} autoCapitalize="characters" containerStyle={styles.flex} />
      </View>
      <Input label="Barcode" value={form.barcode} onChangeText={(v) => set('barcode', v.replace(/\D/g, ''))} keyboardType="number-pad" leftIcon="barcode-outline" error={show('barcode')} helper="EAN / UPC digits. Used by the barcode scanner on the POS." />
      <View style={row}>
        <Input label="Selling price" required prefix="BND" value={form.price} onChangeText={(v) => set('price', v)} keyboardType="decimal-pad" placeholder="0.00" error={show('price')} containerStyle={styles.flex} />
        <Input
          label="Cost price"
          required
          prefix="BND"
          value={form.cost}
          onChangeText={(v) => set('cost', v)}
          keyboardType="decimal-pad"
          placeholder="0.00"
          error={show('cost')}
          helper={marginBp !== null ? `Margin ${formatPercent(Math.max(marginBp, 0))}` : undefined}
          containerStyle={styles.flex}
        />
      </View>
      {price !== null && cost !== null && cost > price && <Notice tone="warning">Cost is higher than the selling price, so each sale makes a loss.</Notice>}
      <View style={row}>
        <Input
          label={editing ? 'Stock on hand' : 'Opening stock'}
          value={form.stock}
          onChangeText={(v) => set('stock', v.replace(/\D/g, ''))}
          keyboardType="number-pad"
          editable={!editing}
          helper={editing ? 'Change stock from Inventory so it is tracked.' : undefined}
          error={show('stock')}
          containerStyle={styles.flex}
        />
        <Input label="Low-stock alert at" value={form.low} onChangeText={(v) => set('low', v.replace(/\D/g, ''))} keyboardType="number-pad" error={show('low')} containerStyle={styles.flex} />
      </View>
      <Input label="Description" value={form.description} onChangeText={(v) => set('description', v)} multiline placeholder="Optional notes shown on the product page" />
      <SwitchRow label="Active" description="Inactive products are hidden from the POS." value={form.active} onValueChange={(v) => set('active', v)} />
      <Notice tone="primary">Product photos will be supported once file storage is connected. A category icon is shown for now.</Notice>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.md },
  column: { flexDirection: 'column' },
  flex: { flex: 1 },
});
