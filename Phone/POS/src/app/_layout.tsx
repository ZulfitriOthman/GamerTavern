import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShell } from '@/components/layout/AppShell';
import { ToastProvider } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { AppStoreProvider } from '@/store';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <ToastProvider>
          <StatusBar style="dark" />
          <AppShell>
            <Stack
              screenOptions={{
                headerShown: false,
                animation: 'none',
                contentStyle: { backgroundColor: Colors.background },
              }}
            >
              <Stack.Screen name="pos/cart" options={{ animation: 'slide_from_bottom' }} />
              <Stack.Screen name="products/[id]" options={{ animation: 'slide_from_right' }} />
              <Stack.Screen name="transactions/[id]" options={{ animation: 'slide_from_right' }} />
              <Stack.Screen name="customers/[id]" options={{ animation: 'slide_from_right' }} />
            </Stack>
          </AppShell>
        </ToastProvider>
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
