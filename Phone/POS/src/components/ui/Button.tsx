import { ActivityIndicator, Pressable, StyleSheet, View, type PressableStateCallbackType, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, FontSize, FontWeight, Radius, Spacing } from '@/constants/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success' | 'dangerOutline';
export type ButtonSize = 'sm' | 'md' | 'lg';

/** Pressable state on web also reports hover. */
export type PressState = PressableStateCallbackType & { hovered?: boolean };

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

const palette: Record<ButtonVariant, { bg: string; bgActive: string; fg: string; border: string }> = {
  primary: { bg: Colors.primary, bgActive: Colors.primaryHover, fg: Colors.textInverse, border: Colors.primary },
  secondary: { bg: Colors.surfaceMuted, bgActive: Colors.border, fg: Colors.text, border: Colors.surfaceMuted },
  outline: { bg: Colors.card, bgActive: Colors.surfaceMuted, fg: Colors.text, border: Colors.border },
  ghost: { bg: 'transparent', bgActive: Colors.surfaceMuted, fg: Colors.text, border: 'transparent' },
  danger: { bg: Colors.danger, bgActive: '#B91C1C', fg: Colors.textInverse, border: Colors.danger },
  dangerOutline: { bg: Colors.card, bgActive: Colors.dangerSoft, fg: Colors.danger, border: '#FCA5A5' },
  success: { bg: Colors.success, bgActive: '#15803D', fg: Colors.textInverse, border: Colors.success },
};

const sizes: Record<ButtonSize, { height: number; px: number; font: number; icon: number }> = {
  sm: { height: 36, px: Spacing.md, font: FontSize.sm, icon: 16 },
  md: { height: 44, px: Spacing.lg, font: FontSize.md, icon: 18 },
  lg: { height: 52, px: Spacing.xl, font: FontSize.base, icon: 20 },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  disabled,
  loading,
  fullWidth,
  style,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const p = palette[variant];
  const s = sizes[size];
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!inactive }}
      disabled={inactive}
      onPress={onPress}
      style={(state: PressState) => [
        styles.base,
        {
          height: s.height,
          paddingHorizontal: s.px,
          backgroundColor: state.pressed || state.hovered ? p.bgActive : p.bg,
          borderColor: p.border,
        },
        fullWidth && styles.fullWidth,
        inactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} size="small" />
      ) : (
        <View style={styles.content}>
          {icon && <Icon name={icon} size={s.icon} color={p.fg} />}
          <AppText numberOfLines={1} style={{ color: p.fg, fontSize: s.font, fontWeight: FontWeight.semibold }}>
            {label}
          </AppText>
          {iconRight && <Icon name={iconRight} size={s.icon} color={p.fg} />}
        </View>
      )}
    </Pressable>
  );
}

export interface IconButtonProps {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  variant?: 'ghost' | 'outline' | 'secondary' | 'primary' | 'dangerGhost';
  size?: number;
  disabled?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ icon, onPress, accessibilityLabel, variant = 'ghost', size = 40, disabled, color, style }: IconButtonProps) {
  const fg =
    color ??
    (variant === 'primary' ? Colors.textInverse : variant === 'dangerGhost' ? Colors.danger : Colors.textSecondary);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={(state: PressState) => [
        styles.iconBase,
        { width: size, height: size },
        variant === 'outline' && styles.iconOutline,
        variant === 'secondary' && { backgroundColor: Colors.surfaceMuted },
        variant === 'primary' && { backgroundColor: Colors.primary },
        (state.pressed || state.hovered) &&
          (variant === 'primary' ? { backgroundColor: Colors.primaryHover } : variant === 'dangerGhost' ? { backgroundColor: Colors.dangerSoft } : { backgroundColor: Colors.surfaceMuted }),
        disabled && styles.disabled,
        style,
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} color={fg} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.45 },
  iconBase: { borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  iconOutline: { borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card },
});
