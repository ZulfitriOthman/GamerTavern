import { usePathname } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Breakpoints, Colors, Layout } from '@/constants/theme';
import { ContentLayoutContext, useResponsive } from '@/hooks/use-responsive';

import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';

/** Routes that provide their own bottom action bar on phones. */
const HIDE_BOTTOM_NAV = ['/pos/cart'];

export function AppShell({ children }: { children: ReactNode }) {
  const { width, isPhone } = useResponsive();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [collapsedOverride, setCollapsedOverride] = useState<boolean | null>(null);
  const collapsed = collapsedOverride ?? width < Breakpoints.desktop;
  const sidebarWidth = isPhone ? 0 : collapsed ? Layout.sidebarCollapsed : Layout.sidebarExpanded;
  const showBottomNav = isPhone && !HIDE_BOTTOM_NAV.includes(pathname);

  const layout = useMemo(() => ({ contentWidth: width - sidebarWidth, isPhone }), [width, sidebarWidth, isPhone]);

  return (
    <ContentLayoutContext.Provider value={layout}>
      <View style={[styles.root, { paddingTop: isPhone ? insets.top : 0 }]}>
        <View style={styles.row}>
          {!isPhone && (
            <View style={{ paddingTop: insets.top, backgroundColor: Colors.sidebar }}>
              <Sidebar collapsed={collapsed} onToggle={() => setCollapsedOverride(!collapsed)} />
            </View>
          )}
          <View style={[styles.content, !isPhone && { paddingTop: insets.top }]}>{children}</View>
        </View>
        {showBottomNav && <BottomNav />}
      </View>
    </ContentLayoutContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, overflow: 'hidden' },
  row: { flex: 1, flexDirection: 'row' },
  content: { flex: 1, minWidth: 0, backgroundColor: Colors.background },
});
