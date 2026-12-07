import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type DimensionValue } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

import { AppText } from './AppText';
import { Button, type PressState } from './Button';

export interface Column<T> {
  key: string;
  title: string;
  /** Flex weight (default 1). */
  flex?: number;
  width?: DimensionValue;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => ReactNode;
  /** Hide this column when the table is narrower than this width. */
  minTableWidth?: number;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  keyExtractor: (row: T) => string;
  /** Available width; used to drop low-priority columns on small screens. */
  width: number;
  onRowPress?: (row: T) => void;
  empty?: ReactNode;
  pageSize?: number;
  rowAccessibilityLabel?: (row: T) => string;
}

/** Responsive table: drops columns that do not fit instead of scrolling horizontally. */
export function DataTable<T>({ rows, columns, keyExtractor, width, onRowPress, empty, pageSize = 40, rowAccessibilityLabel }: DataTableProps<T>) {
  const [limit, setLimit] = useState(pageSize);
  const visible = columns.filter((c) => !c.minTableWidth || width >= c.minTableWidth);
  const cellStyle = (c: Column<T>) => [
    c.width !== undefined ? { width: c.width } : { flex: c.flex ?? 1 },
    styles.cell,
    c.align === 'right' && styles.right,
    c.align === 'center' && styles.center,
  ];

  if (rows.length === 0 && empty) return <>{empty}</>;

  return (
    <View>
      <View style={styles.headerRow}>
        {visible.map((c) => (
          <View key={c.key} style={cellStyle(c)}>
            <AppText variant="overline" tone="secondary" numberOfLines={1}>
              {c.title}
            </AppText>
          </View>
        ))}
      </View>
      {rows.slice(0, limit).map((row) => {
        const content = visible.map((c) => (
          <View key={c.key} style={cellStyle(c)}>
            {c.render(row)}
          </View>
        ));
        return onRowPress ? (
          <Pressable
            key={keyExtractor(row)}
            // On web a role=button row would render as <button>, which may not contain the row's own action buttons.
            accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
            accessibilityLabel={rowAccessibilityLabel?.(row)}
            onPress={() => onRowPress(row)}
            style={(state: PressState) => [styles.row, (state.hovered || state.pressed) && styles.rowHover]}
          >
            {content}
          </Pressable>
        ) : (
          <View key={keyExtractor(row)} style={styles.row}>
            {content}
          </View>
        );
      })}
      {rows.length > limit && (
        <View style={styles.more}>
          <AppText variant="caption" tone="secondary">
            Showing {limit} of {rows.length}
          </AppText>
          <Button label="Load more" size="sm" variant="outline" onPress={() => setLimit((l) => l + pageSize)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.md,
  },
  rowHover: { backgroundColor: Colors.background },
  cell: { minWidth: 0, justifyContent: 'center' },
  right: { alignItems: 'flex-end' },
  center: { alignItems: 'center' },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, gap: Spacing.md },
});
