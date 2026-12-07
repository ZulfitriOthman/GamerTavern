import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Card, Icon, type PressState } from '@/components/ui';
import { NAV_MODULES } from '@/constants/navigation';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { goToModule } from '@/components/layout/goToModule';

/** Phone-only menu for modules that do not fit in the bottom bar. */
export default function MoreScreen() {
  const modules = NAV_MODULES.filter((m) => !m.phonePrimary);
  return (
    <Screen title="More" subtitle="All other modules">
      <Card padded={false}>
        {modules.map((m, i) => (
          <Pressable
            key={m.key}
            accessibilityRole="link"
            accessibilityLabel={m.label}
            onPress={() => goToModule(m.href)}
            style={(state: PressState) => [styles.row, i > 0 && styles.border, (state.hovered || state.pressed) && styles.rowPressed]}
          >
            <View style={styles.icon}>
              <Icon name={m.icon} size={20} color={Colors.primary} />
            </View>
            <View style={styles.text}>
              <AppText variant="body" weight="semibold">
                {m.label}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {m.description}
              </AppText>
            </View>
            <Icon name="chevron-forward" size={18} color={Colors.textMuted} />
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, minHeight: 64 },
  border: { borderTopWidth: 1, borderTopColor: Colors.border },
  rowPressed: { backgroundColor: Colors.background },
  icon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
});
