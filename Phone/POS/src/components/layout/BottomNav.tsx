import { usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Icon } from '@/components/ui';
import { isModuleActive, NAV_MODULES } from '@/constants/navigation';
import { Colors, Layout } from '@/constants/theme';
import { goToModule } from './goToModule';

const primary = NAV_MODULES.filter((m) => m.phonePrimary);
const secondary = NAV_MODULES.filter((m) => !m.phonePrimary);

export function BottomNav() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const moreActive = pathname === '/more' || secondary.some((m) => isModuleActive(m, pathname));

  const items = [
    ...primary.map((m) => ({ key: m.key, label: m.shortLabel, icon: m.icon, activeIcon: m.activeIcon, active: isModuleActive(m, pathname), go: () => goToModule(m.href) })),
    { key: 'more', label: 'More', icon: 'menu-outline' as const, activeIcon: 'menu' as const, active: moreActive, go: () => goToModule('/more') },
  ];

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom, height: Layout.bottomNavHeight + insets.bottom }]} accessibilityRole="tablist">
      {items.map((item) => (
        <Pressable
          key={item.key}
          accessibilityRole="tab"
          accessibilityLabel={item.label}
          accessibilityState={{ selected: item.active }}
          onPress={item.go}
          style={styles.item}
        >
          <View style={[styles.pill, item.active && styles.pillActive]}>
            <Icon name={item.active ? item.activeIcon : item.icon} size={21} color={item.active ? Colors.primary : Colors.textSecondary} />
          </View>
          <AppText variant="caption" weight={item.active ? 'semibold' : 'medium'} tone={item.active ? 'primary' : 'secondary'} style={styles.label} numberOfLines={1}>
            {item.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minWidth: 0 },
  pill: { width: 52, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: Colors.primarySoft },
  label: { fontSize: 11 },
});
