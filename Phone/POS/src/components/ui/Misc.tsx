import type { ReactNode } from 'react';
import { Image, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { initials } from '@/utils/id';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export function Divider({ style, vertical }: { style?: StyleProp<ViewStyle>; vertical?: boolean }) {
  return <View style={[vertical ? styles.dividerV : styles.divider, style]} />;
}

export function Avatar({ name, size = 36, color = Colors.primary }: { name: string; size?: number; color?: string }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: `${color}1A` }]}>
      <AppText style={{ color, fontSize: size * 0.38, fontWeight: '600' }}>{initials(name)}</AppText>
    </View>
  );
}

export function IconTile({ icon, color, size = 40, imageUri }: { icon: IconName | string; color: string; size?: number; imageUri?: string }) {
  if (imageUri) {
    return <Image source={{ uri: imageUri }} style={{ width: size, height: size, borderRadius: Radius.md }} accessibilityIgnoresInvertColors />;
  }
  return (
    <View style={[styles.tile, { width: size, height: size, backgroundColor: `${color}1A` }]}>
      <Icon name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

export function EmptyState({ icon = 'file-tray-outline', title, message, action }: { icon?: IconName; title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={26} color={Colors.textMuted} />
      </View>
      <AppText variant="subheading" align="center">
        {title}
      </AppText>
      {message && (
        <AppText variant="bodySmall" tone="secondary" align="center" style={styles.emptyMessage}>
          {message}
        </AppText>
      )}
      {action}
    </View>
  );
}

export function SwitchRow({
  label,
  description,
  value,
  onValueChange,
  disabled,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchText}>
        <AppText variant="body" weight="medium">
          {label}
        </AppText>
        {description && (
          <AppText variant="caption" tone="secondary">
            {description}
          </AppText>
        )}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ true: Colors.primary, false: Colors.borderStrong }}
        thumbColor={Colors.card}
        {...({ activeThumbColor: Colors.card } as object)}
      />
    </View>
  );
}

/** Two-column label / value line used in summaries and receipts. */
export function KeyValue({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'success' | 'danger' | 'secondary' }) {
  return (
    <View style={styles.kv}>
      <AppText variant={strong ? 'subheading' : 'body'} tone={strong ? 'default' : 'secondary'} style={styles.kvLabel}>
        {label}
      </AppText>
      <AppText variant={strong ? 'subheading' : 'body'} weight={strong ? 'bold' : 'medium'} tone={tone ?? 'default'} tabular>
        {value}
      </AppText>
    </View>
  );
}

export function Notice({ tone = 'primary', icon, title, children }: { tone?: 'primary' | 'warning' | 'success' | 'danger'; icon?: IconName; title?: string; children?: ReactNode }) {
  const map = {
    primary: { bg: Colors.primarySoft, border: Colors.primaryBorder, fg: Colors.primary, icon: 'information-circle-outline' as IconName },
    warning: { bg: Colors.warningSoft, border: '#FDE68A', fg: Colors.warningText, icon: 'alert-circle-outline' as IconName },
    success: { bg: Colors.successSoft, border: '#BBF7D0', fg: '#15803D', icon: 'checkmark-circle-outline' as IconName },
    danger: { bg: Colors.dangerSoft, border: '#FECACA', fg: '#B91C1C', icon: 'close-circle-outline' as IconName },
  }[tone];
  return (
    <View style={[styles.notice, { backgroundColor: map.bg, borderColor: map.border }]}>
      <Icon name={icon ?? map.icon} size={18} color={map.fg} />
      <View style={styles.noticeText}>
        {title && (
          <AppText variant="label" style={{ color: map.fg }}>
            {title}
          </AppText>
        )}
        {typeof children === 'string' ? (
          <AppText variant="bodySmall" style={{ color: map.fg }}>
            {children}
          </AppText>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, backgroundColor: Colors.border, alignSelf: 'stretch' },
  dividerV: { width: 1, backgroundColor: Colors.border, alignSelf: 'stretch' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center', borderRadius: Radius.md },
  empty: { alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxxl, paddingHorizontal: Spacing.lg },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  emptyMessage: { maxWidth: 320 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, minHeight: 48 },
  switchText: { flex: 1, gap: 2 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.md },
  kvLabel: { flexShrink: 1 },
  notice: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, alignItems: 'flex-start' },
  noticeText: { flex: 1, gap: 2 },
});
