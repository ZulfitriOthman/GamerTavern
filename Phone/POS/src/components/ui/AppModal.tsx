import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Breakpoints, Colors, Radius, Shadow, Spacing } from '@/constants/theme';

import { AppText } from './AppText';
import { IconButton } from './Button';

export interface AppModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** On phones, use the full screen instead of a bottom sheet. */
  fullScreenOnPhone?: boolean;
  scroll?: boolean;
  dismissable?: boolean;
  bodyStyle?: StyleProp<ViewStyle>;
}

const widths = { sm: 420, md: 560, lg: 760, xl: 980 } as const;

export function AppModal({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  fullScreenOnPhone,
  scroll = true,
  dismissable = true,
  bodyStyle,
}: AppModalProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isPhone = width < Breakpoints.tablet;
  const fullScreen = isPhone && fullScreenOnPhone;

  const body = scroll ? (
    <ScrollView style={styles.flexShrink} contentContainerStyle={[styles.body, bodyStyle]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flexShrink, styles.body, fullScreen && styles.flex, bodyStyle]}>{children}</View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismissable ? onClose : () => undefined} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={[styles.overlay, isPhone ? styles.overlayPhone : styles.overlayCentered]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={dismissable ? onClose : undefined} accessibilityLabel="Close dialog" />
          <View
            accessibilityViewIsModal
            style={[
              styles.panel,
              fullScreen
                ? [styles.panelFull, { paddingTop: insets.top, paddingBottom: insets.bottom }]
                : isPhone
                  ? [styles.panelSheet, { maxHeight: height * 0.92, paddingBottom: insets.bottom }]
                  : { width: Math.min(widths[size], width - Spacing.xxxl * 2), maxHeight: height - Spacing.xxxl * 2 },
            ]}
          >
            {title && (
              <View style={styles.header}>
                <View style={styles.headerText}>
                  {title && (
                    <AppText variant="heading" numberOfLines={1}>
                      {title}
                    </AppText>
                  )}
                  {subtitle && (
                    <AppText variant="caption" tone="secondary" numberOfLines={2}>
                      {subtitle}
                    </AppText>
                  )}
                </View>
                {dismissable && <IconButton icon="close" accessibilityLabel="Close" onPress={onClose} />}
              </View>
            )}
            {body}
            {footer && <View style={styles.footer}>{footer}</View>}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  overlay: { flex: 1, backgroundColor: Colors.overlay },
  overlayCentered: { alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  overlayPhone: { justifyContent: 'flex-end' },
  panel: { backgroundColor: Colors.card, overflow: 'hidden', ...Shadow.lg },
  panelSheet: { width: '100%', borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl },
  panelFull: { flex: 1, width: '100%' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingLeft: Spacing.xl,
    paddingRight: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerText: { flex: 1, minWidth: 0 },
  body: { padding: Spacing.xl, gap: Spacing.lg },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
});
