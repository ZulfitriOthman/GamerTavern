import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Grid, Screen } from '@/components/layout/Screen';
import {
  AppModal,
  AppText,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Icon,
  IconButton,
  IconTile,
  Input,
  SearchInput,
  SwitchRow,
  useToast,
  type IconName,
  type PressState,
} from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { columnsFor, useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useDispatch } from '@/store';
import type { Category } from '@/types';
import { makeId } from '@/utils/id';
import { goToModule } from '@/components/layout/goToModule';

const ICONS: IconName[] = [
  'cafe-outline', 'leaf-outline', 'snow-outline', 'pizza-outline', 'restaurant-outline', 'ice-cream-outline', 'bag-handle-outline', 'beer-outline',
  'wine-outline', 'fast-food-outline', 'nutrition-outline', 'fish-outline', 'gift-outline', 'shirt-outline', 'game-controller-outline', 'book-outline',
];
const COLORS = ['#92400E', '#15803D', '#0891B2', '#D97706', '#DC2626', '#DB2777', '#7C3AED', '#2563EB', '#475569', '#0D9488'];

interface FormProps {
  visible: boolean;
  category: Category | null;
  onClose: () => void;
}

/** Mounted only while open so each opening starts from the category being edited. */
function CategoryFormModal(props: FormProps) {
  return props.visible ? <CategoryForm {...props} /> : null;
}

function CategoryForm({ category, onClose }: FormProps) {
  const { categories } = useAppState();
  const dispatch = useDispatch();
  const toast = useToast();
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState<IconName>((category?.icon as IconName) ?? ICONS[0]);
  const [color, setColor] = useState(category?.color ?? COLORS[categories.length % COLORS.length]);
  const [active, setActive] = useState(category ? category.status === 'active' : true);
  const [submitted, setSubmitted] = useState(false);

  const duplicate = categories.some((c) => c.id !== category?.id && c.name.trim().toLowerCase() === name.trim().toLowerCase());
  const error = !name.trim() ? 'Category name is required' : duplicate ? 'A category with this name already exists' : null;

  const save = () => {
    setSubmitted(true);
    if (error) return;
    dispatch({ type: 'category/upsert', category: { id: category?.id ?? makeId('cat'), name: name.trim(), icon, color, status: active ? 'active' : 'inactive' } });
    toast(category ? 'Category updated' : 'Category added', 'success');
    onClose();
  };

  return (
    <AppModal
      visible
      onClose={onClose}
      title={category ? 'Edit category' : 'Add category'}
      size="sm"
      footer={
        <>
          <Button label="Cancel" variant="outline" onPress={onClose} />
          <Button label={category ? 'Save changes' : 'Add category'} onPress={save} />
        </>
      }
    >
      <View style={styles.preview}>
        <IconTile icon={icon} color={color} size={56} />
        <AppText variant="subheading">{name.trim() || 'Category name'}</AppText>
      </View>
      <Input label="Name" required value={name} onChangeText={setName} error={submitted || duplicate ? error : null} placeholder="e.g. Desserts" autoFocus />
      <View style={styles.pickerBlock}>
        <AppText variant="label" tone="secondary">
          Icon
        </AppText>
        <View style={styles.pickerGrid}>
          {ICONS.map((i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={i} accessibilityState={{ selected: icon === i }} onPress={() => setIcon(i)} style={[styles.iconOption, icon === i && { borderColor: color, backgroundColor: `${color}14` }]}>
              <Icon name={i} size={20} color={icon === i ? color : Colors.textSecondary} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.pickerBlock}>
        <AppText variant="label" tone="secondary">
          Colour
        </AppText>
        <View style={styles.pickerGrid}>
          {COLORS.map((c) => (
            <Pressable key={c} accessibilityRole="button" accessibilityLabel={`Colour ${c}`} accessibilityState={{ selected: color === c }} onPress={() => setColor(c)} style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchActive]}>
              {color === c && <Icon name="checkmark" size={16} color="#FFFFFF" />}
            </Pressable>
          ))}
        </View>
      </View>
      <SwitchRow label="Active" description="Inactive categories are hidden from the POS filters." value={active} onValueChange={setActive} />
    </AppModal>
  );
}

export default function CategoriesScreen() {
  const { categories, products } = useAppState();
  const dispatch = useDispatch();
  const toast = useToast();
  const { contentWidth, isPhone } = useContentLayout();
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    return map;
  }, [products]);
  const filtered = categories.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()));
  const cols = columnsFor(contentWidth - (isPhone ? 32 : 48), 240, 16, 4, 1);
  const deletingCount = deleting ? counts.get(deleting.id) ?? 0 : 0;

  const open = (c: Category | null) => {
    setEditing(c);
    setFormOpen(true);
  };

  return (
    <Screen
      title="Categories"
      subtitle={`${categories.length} categories · ${categories.filter((c) => c.status === 'active').length} active`}
      actions={<Button label="Add category" icon="add" onPress={() => open(null)} />}
    >
      <SearchInput value={query} onChangeText={setQuery} placeholder="Search categories" containerStyle={!isPhone ? styles.search : undefined} />
      <Grid columns={cols}>
        {filtered.map((c) => {
          const count = counts.get(c.id) ?? 0;
          return (
            <Card key={c.id}>
              <View style={styles.cardTop}>
                <IconTile icon={c.icon} color={c.color} size={48} />
                <View style={styles.flex}>
                  <AppText variant="subheading" numberOfLines={1}>
                    {c.name}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {count} product{count === 1 ? '' : 's'}
                  </AppText>
                </View>
                <Badge label={c.status === 'active' ? 'Active' : 'Inactive'} tone={c.status === 'active' ? 'success' : 'neutral'} />
              </View>
              <View style={styles.cardActions}>
                <Pressable accessibilityRole="link" onPress={() => goToModule('/products')} style={(s: PressState) => [styles.link, (s.hovered || s.pressed) && styles.linkHover]}>
                  <AppText variant="label" tone="primary">
                    View products
                  </AppText>
                </Pressable>
                <View style={styles.row}>
                  <IconButton icon="create-outline" accessibilityLabel={`Edit ${c.name}`} size={36} onPress={() => open(c)} />
                  <IconButton icon="trash-outline" variant="dangerGhost" accessibilityLabel={`Delete ${c.name}`} size={36} onPress={() => setDeleting(c)} />
                </View>
              </View>
            </Card>
          );
        })}
      </Grid>
      <CategoryFormModal visible={formOpen} category={editing} onClose={() => setFormOpen(false)} />
      <ConfirmDialog
        visible={!!deleting}
        tone={deletingCount > 0 ? 'primary' : 'danger'}
        icon={deletingCount > 0 ? 'information-circle-outline' : undefined}
        title={deletingCount > 0 ? `${deleting?.name} still has products` : `Delete ${deleting?.name}?`}
        message={
          deletingCount > 0
            ? `Move or delete its ${deletingCount} product${deletingCount === 1 ? '' : 's'} before deleting this category. You can also deactivate it instead.`
            : 'This category will be permanently removed.'
        }
        confirmLabel={deletingCount > 0 ? 'Deactivate instead' : 'Delete category'}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            if (deletingCount > 0) {
              dispatch({ type: 'category/upsert', category: { ...deleting, status: 'inactive' } });
              toast(`${deleting.name} deactivated`, 'success');
            } else {
              dispatch({ type: 'category/delete', categoryId: deleting.id });
              toast(`${deleting.name} deleted`, 'success');
            }
          }
          setDeleting(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row' },
  search: { maxWidth: 400 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  cardActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.md, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  link: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.xs, borderRadius: Radius.sm },
  linkHover: { backgroundColor: Colors.primarySoft },
  preview: { alignItems: 'center', gap: Spacing.sm },
  pickerBlock: { gap: Spacing.sm },
  pickerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  iconOption: { width: 44, height: 44, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  swatchActive: { boxShadow: '0px 0px 0px 3px rgba(17, 24, 39, 0.2)' },
});
