import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';

import { AppText } from './AppText';

export interface CardProps {
  children?: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function Card({ children, title, subtitle, action, padded = true, style, contentStyle }: CardProps) {
  return (
    <View style={[styles.card, style]}>
      {(title || action) && (
        <View style={styles.header}>
          <View style={styles.headerText}>
            {title && <AppText variant="subheading">{title}</AppText>}
            {subtitle && (
              <AppText variant="caption" tone="secondary">
                {subtitle}
              </AppText>
            )}
          </View>
          {action}
        </View>
      )}
      <View style={[padded && styles.body, title && padded && styles.bodyAfterHeader, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
    minWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    flexWrap: 'wrap',
  },
  headerText: { flexShrink: 1, gap: 2 },
  body: { padding: Spacing.lg },
  bodyAfterHeader: { paddingTop: Spacing.md },
});
