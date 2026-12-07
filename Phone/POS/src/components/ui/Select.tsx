import { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

import { AppModal } from './AppModal';
import { AppText } from './AppText';
import type { PressState } from './Button';
import { Icon, type IconName } from './Icon';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: IconName;
  disabled?: boolean;
}

interface SelectProps<T extends string> {
  label?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  /** Compact trigger for toolbars. */
  compact?: boolean;
  error?: string | null;
}

export function Select<T extends string>({ label, value, options, onChange, placeholder = 'Select', icon, style, compact, error }: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <View style={[styles.container, style]}>
      {label && (
        <AppText variant="label" tone="secondary">
          {label}
        </AppText>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${selected?.label ?? placeholder}` : selected?.label ?? placeholder}
        onPress={() => setOpen(true)}
        style={(state: PressState) => [styles.trigger, compact && styles.triggerCompact, (state.hovered || state.pressed) && styles.triggerHover, !!error && styles.triggerError]}
      >
        {(icon ?? selected?.icon) && <Icon name={(icon ?? selected?.icon)!} size={17} color={Colors.textSecondary} />}
        <AppText variant={compact ? 'label' : 'body'} tone={selected ? 'default' : 'muted'} numberOfLines={1} style={styles.triggerText}>
          {selected?.label ?? placeholder}
        </AppText>
        <Icon name="chevron-down" size={16} color={Colors.textMuted} />
      </Pressable>
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}
      <AppModal visible={open} onClose={() => setOpen(false)} title={label ?? 'Select an option'} size="sm">
        <View style={styles.list}>
          {options.map((o) => {
            const active = o.value === value;
            return (
              <Pressable
                key={o.value}
                disabled={o.disabled}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled: o.disabled }}
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                style={(state: PressState) => [styles.option, active && styles.optionActive, !active && (state.hovered || state.pressed) && styles.optionHover, o.disabled && styles.disabled]}
              >
                {o.icon && <Icon name={o.icon} size={18} color={active ? Colors.primary : Colors.textSecondary} />}
                <View style={styles.optionText}>
                  <AppText variant="body" weight={active ? 'semibold' : 'regular'} tone={active ? 'primary' : 'default'}>
                    {o.label}
                  </AppText>
                  {o.description && (
                    <AppText variant="caption" tone="secondary">
                      {o.description}
                    </AppText>
                  )}
                </View>
                {active && <Icon name="checkmark" size={18} color={Colors.primary} />}
              </Pressable>
            );
          })}
        </View>
      </AppModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6, minWidth: 0 },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
  },
  triggerCompact: { minHeight: 36 },
  triggerHover: { backgroundColor: Colors.surfaceMuted },
  triggerError: { borderColor: Colors.danger },
  triggerText: { flex: 1 },
  list: { gap: 2, marginHorizontal: -Spacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radius.md },
  optionActive: { backgroundColor: Colors.primarySoft },
  optionHover: { backgroundColor: Colors.surfaceMuted },
  optionText: { flex: 1, gap: 2 },
  disabled: { opacity: 0.4 },
});
