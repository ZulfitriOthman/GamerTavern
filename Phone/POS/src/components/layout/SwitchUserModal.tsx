import { Pressable, StyleSheet, View } from 'react-native';

import { AppModal, AppText, Avatar, Badge, Icon, Notice, type PressState } from '@/components/ui';
import { ROLE_LABELS } from '@/constants/app';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAppState, useDispatch } from '@/store';

/** Prototype user switcher. Real sign-in and PIN verification will be added with authentication. */
export function SwitchUserModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { employees, currentEmployeeId } = useAppState();
  const dispatch = useDispatch();
  return (
    <AppModal visible={visible} onClose={onClose} title="Switch user" subtitle="Choose who is operating this register." size="sm">
      <Notice tone="warning" title="Prototype">
        No PIN or password is checked yet. Authentication will be added in a later phase.
      </Notice>
      <View style={styles.list}>
        {employees
          .filter((e) => e.status === 'active')
          .map((e) => {
            const active = e.id === currentEmployeeId;
            return (
              <Pressable
                key={e.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  dispatch({ type: 'session/setEmployee', employeeId: e.id });
                  onClose();
                }}
                style={(state: PressState) => [styles.row, active && styles.rowActive, !active && (state.hovered || state.pressed) && styles.rowHover]}
              >
                <Avatar name={e.name} />
                <View style={styles.text}>
                  <AppText variant="body" weight="semibold">
                    {e.name}
                  </AppText>
                  <Badge label={ROLE_LABELS[e.role]} tone={e.role === 'cashier' ? 'neutral' : 'primary'} />
                </View>
                {active && <Icon name="checkmark-circle" size={22} color={Colors.primary} />}
              </Pressable>
            );
          })}
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },
  rowActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  rowHover: { backgroundColor: Colors.background },
  text: { flex: 1, gap: 4 },
});
