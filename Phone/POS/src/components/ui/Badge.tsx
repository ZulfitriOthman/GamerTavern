import { StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

import { AppText } from './AppText';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'dark';

const tones: Record<BadgeTone, { bg: string; fg: string; dot: string }> = {
  neutral: { bg: Colors.surfaceMuted, fg: Colors.textSecondary, dot: Colors.textMuted },
  primary: { bg: Colors.primarySoft, fg: Colors.primary, dot: Colors.primary },
  success: { bg: Colors.successSoft, fg: '#15803D', dot: Colors.success },
  warning: { bg: Colors.warningSoft, fg: Colors.warningText, dot: Colors.warning },
  danger: { bg: Colors.dangerSoft, fg: '#B91C1C', dot: Colors.danger },
  dark: { bg: Colors.sidebar, fg: Colors.textInverse, dot: Colors.textInverse },
};

export function Badge({ label, tone = 'neutral', dot }: { label: string; tone?: BadgeTone; dot?: boolean }) {
  const t = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {dot && <View style={[styles.dot, { backgroundColor: t.dot }]} />}
      <AppText variant="label" style={{ color: t.fg, fontSize: 11 }} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
