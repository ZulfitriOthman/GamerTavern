import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText, IconButton } from '@/components/ui';
import { Colors, Layout, Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Shows a back button. Pass a path to go there when there is no history (e.g. after a web refresh). */
  back?: boolean | string;
}

export function ScreenHeader({ title, subtitle, actions, back }: ScreenHeaderProps) {
  const { isPhone } = useContentLayout();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else if (typeof back === 'string') router.replace(back as never);
    else router.replace('/');
  };
  return (
    <View style={[styles.header, isPhone && styles.headerPhone]}>
      <View style={styles.titleRow}>
        {back && <IconButton icon="arrow-back" accessibilityLabel="Back" onPress={goBack} variant="outline" size={38} />}
        <View style={styles.titleText}>
          <AppText variant="title" numberOfLines={1} style={isPhone && styles.titlePhone}>
            {title}
          </AppText>
          {subtitle && (
            <AppText variant="bodySmall" tone="secondary" numberOfLines={2}>
              {subtitle}
            </AppText>
          )}
        </View>
      </View>
      {actions && <View style={[styles.actions, isPhone && styles.actionsPhone]}>{actions}</View>}
    </View>
  );
}

export interface ScreenProps extends ScreenHeaderProps {
  children: ReactNode;
  /** Wrap content in a ScrollView (default). Disable for screens that manage their own scrolling. */
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  hideHeader?: boolean;
}

export function Screen({ children, scroll = true, contentStyle, hideHeader, ...header }: ScreenProps) {
  const { isPhone } = useContentLayout();
  const padding = isPhone ? Spacing.lg : Spacing.xxl;
  const inner = (
    <View style={[styles.inner, { padding, gap: isPhone ? Spacing.lg : Spacing.xl }, contentStyle]}>
      {!hideHeader && <ScreenHeader {...header} />}
      {children}
    </View>
  );
  if (!scroll) return <View style={styles.fill}>{inner}</View>;
  return (
    <ScrollView style={styles.fill} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      {inner}
    </ScrollView>
  );
}

/** Responsive grid: items wrap to the number of columns that fit. */
export function Grid({ children, columns, gap = Spacing.lg }: { children: ReactNode[]; columns: number; gap?: number }) {
  const rows: ReactNode[][] = [];
  children.forEach((child, i) => {
    if (i % columns === 0) rows.push([]);
    rows[rows.length - 1].push(child);
  });
  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap }}>
          {row.map((child, c) => (
            <View key={c} style={styles.gridCell}>
              {child}
            </View>
          ))}
          {Array.from({ length: columns - row.length }).map((_, i) => (
            <View key={`pad${i}`} style={styles.gridCell} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { flexGrow: 1 },
  inner: { flex: 1, width: '100%', maxWidth: Layout.contentMaxWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.lg, flexWrap: 'wrap' },
  headerPhone: { flexDirection: 'column', alignItems: 'stretch', flexWrap: 'nowrap', gap: Spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, flexShrink: 1, minWidth: 0 },
  titleText: { flexShrink: 1, minWidth: 0 },
  titlePhone: { fontSize: 22 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  actionsPhone: { justifyContent: 'flex-start' },
  gridCell: { flex: 1, minWidth: 0 },
});
