import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { Colors, FontSize, FontWeight } from '@/constants/theme';

type Variant = 'title' | 'heading' | 'subheading' | 'body' | 'bodySmall' | 'caption' | 'label' | 'overline';
type Tone = 'default' | 'secondary' | 'muted' | 'primary' | 'success' | 'warning' | 'danger' | 'inverse';

export interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
  weight?: keyof typeof FontWeight;
  align?: TextStyle['textAlign'];
  tabular?: boolean;
}

const toneColor: Record<Tone, string> = {
  default: Colors.text,
  secondary: Colors.textSecondary,
  muted: Colors.textMuted,
  primary: Colors.primary,
  success: Colors.success,
  warning: Colors.warningText,
  danger: Colors.danger,
  inverse: Colors.textInverse,
};

export function AppText({ variant = 'body', tone = 'default', weight, align, tabular, style, ...rest }: AppTextProps) {
  return (
    <Text
      style={[
        styles[variant],
        { color: toneColor[tone] },
        weight && { fontWeight: FontWeight[weight] },
        align && { textAlign: align },
        tabular && styles.tabular,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontSize: FontSize.xxl, lineHeight: 30, fontWeight: FontWeight.bold, letterSpacing: -0.3 },
  heading: { fontSize: FontSize.lg, lineHeight: 24, fontWeight: FontWeight.semibold },
  subheading: { fontSize: FontSize.base, lineHeight: 22, fontWeight: FontWeight.semibold },
  body: { fontSize: FontSize.md, lineHeight: 20 },
  bodySmall: { fontSize: FontSize.sm, lineHeight: 18 },
  caption: { fontSize: FontSize.sm, lineHeight: 16 },
  label: { fontSize: FontSize.sm, lineHeight: 16, fontWeight: FontWeight.medium },
  overline: { fontSize: FontSize.xs, lineHeight: 14, fontWeight: FontWeight.semibold, letterSpacing: 0.6, textTransform: 'uppercase' },
  tabular: { fontVariant: ['tabular-nums'] },
});
