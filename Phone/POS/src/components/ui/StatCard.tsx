import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { formatPercent } from '@/utils/money';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export interface StatCardProps {
  label: string;
  value: string;
  icon?: IconName;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  /** Change versus the previous period, in basis points. */
  changeBp?: number | null;
  hint?: string;
  style?: StyleProp<ViewStyle>;
}

const toneColors = {
  primary: { fg: Colors.primary, bg: Colors.primarySoft },
  success: { fg: Colors.success, bg: Colors.successSoft },
  warning: { fg: Colors.warningText, bg: Colors.warningSoft },
  danger: { fg: Colors.danger, bg: Colors.dangerSoft },
  neutral: { fg: Colors.textSecondary, bg: Colors.surfaceMuted },
};

export function StatCard({ label, value, icon, tone = 'primary', changeBp, hint, style }: StatCardProps) {
  const t = toneColors[tone];
  const up = (changeBp ?? 0) >= 0;
  const { isPhone } = useContentLayout();
  // Auto-shrinking text is not supported on web, so long amounts get a smaller size explicitly.
  const valueSize = value.length > 11 ? (isPhone ? 16 : 19) : 22;
  return (
    <View style={[styles.card, style]}>
      <View style={styles.top}>
        <AppText variant="label" tone="secondary" numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
        {icon && (
          <View style={[styles.icon, { backgroundColor: t.bg }]}>
            <Icon name={icon} size={16} color={t.fg} />
          </View>
        )}
      </View>
      <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit tabular style={[styles.value, { fontSize: valueSize }]}>
        {value}
      </AppText>
      <View style={styles.bottom}>
        {changeBp !== undefined && changeBp !== null && (
          <View style={[styles.delta, { backgroundColor: up ? Colors.successSoft : Colors.dangerSoft }]}>
            <Icon name={up ? 'trending-up' : 'trending-down'} size={12} color={up ? Colors.success : Colors.danger} />
            <AppText variant="caption" weight="semibold" style={{ color: up ? '#15803D' : '#B91C1C' }}>
              {formatPercent(Math.abs(changeBp))}
            </AppText>
          </View>
        )}
        {hint && (
          <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.hint}>
            {hint}
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.xs,
    minWidth: 0,
    ...Shadow.sm,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  label: { flex: 1 },
  icon: { width: 30, height: 30, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 22 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 20 },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.pill },
  hint: { flexShrink: 1 },
});
