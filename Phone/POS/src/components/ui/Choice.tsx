import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

import { AppText } from './AppText';
import type { PressState } from './Button';
import { Icon, type IconName } from './Icon';

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  count?: number;
  disabled?: boolean;
}

interface SegmentedProps<T extends string> {
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
  size?: 'sm' | 'md';
}

/** Mutually exclusive buttons that share a track, e.g. Grid | List. */
export function SegmentedControl<T extends string>({ options, value, onChange, style, size = 'md' }: SegmentedProps<T>) {
  return (
    <View style={[styles.track, style]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active, disabled: o.disabled }}
            accessibilityLabel={o.label}
            disabled={o.disabled}
            onPress={() => onChange(o.value)}
            style={[styles.segment, size === 'sm' && styles.segmentSm, active && styles.segmentActive, o.disabled && styles.disabled]}
          >
            {o.icon && <Icon name={o.icon} size={16} color={active ? Colors.text : Colors.textSecondary} />}
            {!!o.label && (
              <AppText variant="label" tone={active ? 'default' : 'secondary'} numberOfLines={1}>
                {o.label}
              </AppText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

interface ChipsProps<T extends string> {
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Horizontal scroll (default) or wrap onto multiple lines. */
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function ChipGroup<T extends string>({ options, value, onChange, wrap, style }: ChipsProps<T>) {
  const chips = options.map((o) => {
    const active = o.value === value;
    return (
      <Pressable
        key={o.value}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={() => onChange(o.value)}
        style={(state: PressState) => [styles.chip, active ? styles.chipActive : (state.hovered || state.pressed) && styles.chipHover]}
      >
        {o.icon && <Icon name={o.icon} size={15} color={active ? Colors.textInverse : Colors.textSecondary} />}
        <AppText variant="label" style={{ color: active ? Colors.textInverse : Colors.text }} numberOfLines={1}>
          {o.label}
        </AppText>
        {o.count !== undefined && (
          <AppText variant="caption" style={{ color: active ? '#BFDBFE' : Colors.textMuted }}>
            {o.count}
          </AppText>
        )}
      </Pressable>
    );
  });

  if (wrap) return <View style={[styles.wrap, style]}>{chips}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.scroll, style]} contentContainerStyle={styles.scrollContent}>
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    padding: 3,
    gap: 2,
    alignSelf: 'flex-start',
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
    flexGrow: 1,
  },
  segmentSm: { minHeight: 30, paddingHorizontal: Spacing.sm },
  segmentActive: { backgroundColor: Colors.card, boxShadow: '0px 1px 2px rgba(15, 23, 42, 0.12)' },
  disabled: { opacity: 0.4 },
  scroll: { flexGrow: 0 },
  scrollContent: { gap: Spacing.sm, paddingRight: Spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  chipHover: { backgroundColor: Colors.surfaceMuted },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
});
