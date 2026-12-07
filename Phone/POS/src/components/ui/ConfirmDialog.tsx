import { StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

import { AppModal } from './AppModal';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  icon?: IconName;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Cross-platform confirmation. React Native's Alert is a no-op on web, so this is used everywhere instead. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  icon,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const danger = tone === 'danger';
  return (
    <AppModal visible={visible} onClose={onCancel} size="sm" scroll={false}>
      <View style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: danger ? Colors.dangerSoft : Colors.primarySoft }]}>
          <Icon name={icon ?? (danger ? 'warning-outline' : 'help-circle-outline')} size={24} color={danger ? Colors.danger : Colors.primary} />
        </View>
        <AppText variant="heading" align="center">
          {title}
        </AppText>
        <AppText variant="body" tone="secondary" align="center">
          {message}
        </AppText>
      </View>
      <View style={styles.actions}>
        <Button label={cancelLabel} variant="outline" onPress={onCancel} style={styles.action} />
        <Button label={confirmLabel} variant={danger ? 'danger' : 'primary'} onPress={onConfirm} style={styles.action} />
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: Spacing.sm, paddingBottom: Spacing.lg },
  iconWrap: { width: 48, height: 48, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  action: { flex: 1 },
});
