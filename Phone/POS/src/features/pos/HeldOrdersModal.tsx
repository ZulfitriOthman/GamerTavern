import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppModal, AppText, Button, ConfirmDialog, EmptyState, Notice } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useActions, useAppState, useDispatch, useLookups } from '@/store';
import type { HeldOrder } from '@/types';
import { relativeDay } from '@/utils/date';
import { formatMoney } from '@/utils/money';
import { computeTotals } from '@/utils/order';

export function HeldOrdersModal({ visible, onClose, onResumed }: { visible: boolean; onClose: () => void; onResumed?: () => void }) {
  const { heldOrders, currentOrder, settings } = useAppState();
  const { resumeOrder } = useActions();
  const dispatch = useDispatch();
  const { customer } = useLookups();
  const [toDelete, setToDelete] = useState<HeldOrder | null>(null);
  const tax = { enabled: settings.taxEnabled, rateBp: settings.taxRateBp };

  return (
    <>
      <AppModal visible={visible && !toDelete} onClose={onClose} title="Held orders" subtitle="Parked orders reserve their stock until resumed or deleted." size="md">
        {currentOrder.lines.length > 0 && heldOrders.length > 0 && (
          <Notice tone="primary">{`Resuming will hold the current order #${currentOrder.number} so nothing is lost.`}</Notice>
        )}
        {heldOrders.length === 0 ? (
          <EmptyState icon="pause-circle-outline" title="No held orders" message="Use Hold on an order to park it and serve the next customer." />
        ) : (
          <View style={styles.list}>
            {heldOrders.map((o) => {
              const t = computeTotals(o.lines, o.discount, tax);
              const name = customer(o.customerId)?.name ?? 'Walk-in customer';
              return (
                <View key={o.id} style={styles.item}>
                  <View style={styles.info}>
                    <View style={styles.titleRow}>
                      <AppText variant="subheading">Order #{o.number}</AppText>
                      <AppText variant="subheading" tabular>
                        {formatMoney(t.total)}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="secondary" numberOfLines={1}>
                      {name} · {t.itemCount} item{t.itemCount === 1 ? '' : 's'} · Held {relativeDay(o.heldAt)}
                    </AppText>
                    <AppText variant="caption" tone="muted" numberOfLines={1}>
                      {o.lines.map((l) => `${l.quantity}× ${l.name}`).join(', ')}
                    </AppText>
                  </View>
                  <View style={styles.actions}>
                    <Button label="Delete" size="sm" variant="ghost" onPress={() => setToDelete(o)} />
                    <Button
                      label="Resume"
                      size="sm"
                      icon="play"
                      onPress={() => {
                        resumeOrder(o.id);
                        onClose();
                        onResumed?.();
                      }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </AppModal>
      <ConfirmDialog
        visible={!!toDelete}
        title={`Delete order #${toDelete?.number ?? ''}?`}
        message="The held order will be discarded and its reserved stock released. This cannot be undone."
        confirmLabel="Delete order"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) dispatch({ type: 'order/deleteHeld', orderId: toDelete.id });
          setToDelete(null);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.sm },
  item: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.md },
  info: { gap: 2 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm },
});
