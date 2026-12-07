import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, type PressState } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Cents } from '@/types';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'] as const;
const MAX_CENTS = 99_999_999;

/**
 * Cash-register style keypad: digits shift in from the right as sen,
 * so typing 1-2-5-0 gives BND 12.50. No floating point is involved.
 */
export function applyKey(value: Cents, key: (typeof KEYS)[number]): Cents {
  if (key === 'back') return Math.floor(value / 10);
  const next = key === '00' ? value * 100 : value * 10 + Number(key);
  return next > MAX_CENTS ? value : next;
}

export function Keypad({ value, onChange, compact }: { value: Cents; onChange: (v: Cents) => void; compact?: boolean }) {
  return (
    <View style={styles.grid}>
      {KEYS.map((k) => (
        <Pressable
          key={k}
          accessibilityRole="button"
          accessibilityLabel={k === 'back' ? 'Delete digit' : k}
          onPress={() => onChange(applyKey(value, k))}
          onLongPress={k === 'back' ? () => onChange(0) : undefined}
          style={(state: PressState) => [styles.key, compact && styles.keyCompact, (state.hovered || state.pressed) && styles.keyActive]}
        >
          {k === 'back' ? (
            <Icon name="backspace-outline" size={22} color={Colors.text} />
          ) : (
            <AppText variant="heading" style={styles.keyText}>
              {k}
            </AppText>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  key: {
    flexBasis: '30%',
    flexGrow: 1,
    height: 52,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyCompact: { height: 46 },
  keyActive: { backgroundColor: Colors.surfaceMuted },
  keyText: { fontSize: 20 },
});
