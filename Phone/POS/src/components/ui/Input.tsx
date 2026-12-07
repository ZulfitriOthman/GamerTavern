import { forwardRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string | null;
  helper?: string;
  leftIcon?: IconName;
  prefix?: string;
  right?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  required?: boolean;
}

export const Input = forwardRef<ComponentRef<typeof TextInput>, InputProps>(function Input(
  { label, error, helper, leftIcon, prefix, right, containerStyle, required, multiline, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <AppText variant="label" tone="secondary">
          {label}
          {required && <AppText tone="danger"> *</AppText>}
        </AppText>
      )}
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          focused && styles.fieldFocused,
          !!error && styles.fieldError,
          rest.editable === false && styles.fieldDisabled,
        ]}
      >
        {leftIcon && <Icon name={leftIcon} size={18} color={Colors.textMuted} />}
        {prefix && (
          <AppText variant="body" tone="secondary" weight="medium">
            {prefix}
          </AppText>
        )}
        <TextInput
          ref={ref}
          placeholderTextColor={Colors.textMuted}
          multiline={multiline}
          style={[styles.input, multiline && styles.inputMultiline]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {right}
      </View>
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" tone="muted">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: { gap: 6, minWidth: 0 },
  field: {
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
  fieldMultiline: { alignItems: 'flex-start', paddingVertical: Spacing.sm, minHeight: 88 },
  fieldFocused: { borderColor: Colors.primary, boxShadow: '0px 0px 0px 3px rgba(37, 99, 235, 0.15)' },
  fieldError: { borderColor: Colors.danger },
  fieldDisabled: { backgroundColor: Colors.surfaceMuted },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: FontSize.md,
    color: Colors.text,
    paddingVertical: Spacing.sm,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  inputMultiline: { textAlignVertical: 'top', minHeight: 70 },
});
