import { usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Icon, type PressState } from '@/components/ui';
import { APP_NAME, ROLE_LABELS } from '@/constants/app';
import { isModuleActive, NAV_MODULES, type NavModule } from '@/constants/navigation';
import { Colors, Layout, Radius, Spacing } from '@/constants/theme';
import { useAppState, useLookups } from '@/store';

import { SwitchUserModal } from './SwitchUserModal';
import { goToModule } from './goToModule';

const SECTIONS: NavModule['section'][] = ['Sell', 'Catalogue', 'People', 'Business'];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const { currentEmployeeId, settings, heldOrders } = useAppState();
  const { employee } = useLookups();
  const me = employee(currentEmployeeId);
  const [switching, setSwitching] = useState(false);

  return (
    <View style={[styles.sidebar, { width: collapsed ? Layout.sidebarCollapsed : Layout.sidebarExpanded }]}>
      <View style={[styles.brand, collapsed && styles.brandCollapsed]}>
        <View style={styles.logo}>
          <Icon name="storefront" size={18} color={Colors.textInverse} />
        </View>
        {!collapsed && (
          <View style={styles.brandText}>
            <AppText variant="subheading" tone="inverse" numberOfLines={1}>
              {APP_NAME}
            </AppText>
            <AppText variant="caption" style={styles.dim} numberOfLines={1}>
              {settings.businessName}
            </AppText>
          </View>
        )}
      </View>

      <ScrollView style={styles.nav} contentContainerStyle={styles.navContent} showsVerticalScrollIndicator={false}>
        {SECTIONS.map((section) => (
          <View key={section} style={styles.section}>
            {!collapsed ? (
              <AppText variant="overline" style={styles.sectionLabel}>
                {section}
              </AppText>
            ) : (
              <View style={styles.sectionRule} />
            )}
            {NAV_MODULES.filter((m) => m.section === section).map((m) => {
              const active = isModuleActive(m, pathname);
              const badge = m.key === 'pos' && heldOrders.length > 0 ? heldOrders.length : null;
              return (
                <Pressable
                  key={m.key}
                  accessibilityRole="link"
                  accessibilityLabel={m.label}
                  accessibilityState={{ selected: active }}
                  onPress={() => goToModule(m.href)}
                  style={(state: PressState) => [
                    styles.item,
                    collapsed && styles.itemCollapsed,
                    active ? styles.itemActive : (state.hovered || state.pressed) && styles.itemHover,
                  ]}
                >
                  {active && <View style={styles.activeBar} />}
                  <Icon name={active ? m.activeIcon : m.icon} size={20} color={active ? Colors.sidebarTextActive : Colors.sidebarText} />
                  {!collapsed && (
                    <AppText variant="body" weight={active ? 'semibold' : 'medium'} style={{ color: active ? Colors.sidebarTextActive : Colors.sidebarText, flex: 1 }} numberOfLines={1}>
                      {m.label}
                    </AppText>
                  )}
                  {badge !== null && (
                    <View style={[styles.badge, collapsed && styles.badgeCollapsed]}>
                      <AppText variant="caption" weight="bold" tone="inverse" style={styles.badgeText}>
                        {badge}
                      </AppText>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        {me && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Signed in as ${me.name}. Switch user`}
            onPress={() => setSwitching(true)}
            style={(state: PressState) => [styles.user, collapsed && styles.itemCollapsed, (state.hovered || state.pressed) && styles.itemHover]}
          >
            <Avatar name={me.name} size={32} color="#93C5FD" />
            {!collapsed && (
              <View style={styles.brandText}>
                <AppText variant="label" tone="inverse" numberOfLines={1}>
                  {me.name}
                </AppText>
                <AppText variant="caption" style={styles.dim} numberOfLines={1}>
                  {ROLE_LABELS[me.role]}
                </AppText>
              </View>
            )}
            {!collapsed && <Icon name="swap-horizontal" size={16} color={Colors.sidebarText} />}
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onPress={onToggle}
          style={(state: PressState) => [styles.item, collapsed && styles.itemCollapsed, (state.hovered || state.pressed) && styles.itemHover]}
        >
          <Icon name={collapsed ? 'chevron-forward' : 'chevron-back'} size={18} color={Colors.sidebarText} />
          {!collapsed && (
            <AppText variant="bodySmall" style={styles.dim}>
              Collapse
            </AppText>
          )}
        </Pressable>
      </View>
      <SwitchUserModal visible={switching} onClose={() => setSwitching(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: { backgroundColor: Colors.sidebar, height: '100%', borderRightWidth: 1, borderRightColor: Colors.sidebarBorder },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, height: 64 },
  brandCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  logo: { width: 34, height: 34, borderRadius: Radius.md, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  brandText: { flex: 1, minWidth: 0 },
  dim: { color: Colors.sidebarText },
  nav: { flex: 1 },
  navContent: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.lg, gap: Spacing.md },
  section: { gap: 2 },
  sectionLabel: { color: '#6B7280', paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: Spacing.xs },
  sectionRule: { height: 1, backgroundColor: Colors.sidebarBorder, marginVertical: Spacing.sm, marginHorizontal: Spacing.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    height: 42,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
  itemCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  itemHover: { backgroundColor: Colors.sidebarHover },
  itemActive: { backgroundColor: Colors.sidebarActive },
  activeBar: { position: 'absolute', left: -Spacing.md, top: 10, bottom: 10, width: 3, borderRadius: 2, backgroundColor: Colors.primary },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: Colors.warning, alignItems: 'center', justifyContent: 'center' },
  badgeCollapsed: { position: 'absolute', top: 4, right: 8, minWidth: 16, height: 16 },
  badgeText: { fontSize: 10, lineHeight: 12, color: Colors.sidebar },
  footer: { borderTopWidth: 1, borderTopColor: Colors.sidebarBorder, padding: Spacing.md, gap: 2 },
  user: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 48, paddingHorizontal: Spacing.sm, borderRadius: Radius.md },
});
