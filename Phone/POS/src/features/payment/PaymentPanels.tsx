import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, ChipGroup, Icon, IconButton, Notice, type IconName, type PressState } from '@/components/ui';
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS } from '@/constants/app';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAppState } from '@/store';
import type { Cents, PaymentMethod, Tender } from '@/types';
import { formatMoney } from '@/utils/money';
import { suggestCashAmounts, summarizeTenders } from '@/utils/order';

import { Keypad } from './Keypad';

interface PanelProps {
  total: Cents;
  compact: boolean;
  onComplete: (tenders: Tender[]) => void;
}

function AmountDisplay({ label, value, tone }: { label: string; value: Cents; tone?: 'primary' | 'default' }) {
  return (
    <View style={[styles.display, tone === 'primary' && styles.displayPrimary]}>
      <AppText variant="label" tone="secondary">
        {label}
      </AppText>
      <AppText variant="title" tabular tone={tone === 'primary' ? 'primary' : 'default'} accessibilityLiveRegion="polite">
        {formatMoney(value)}
      </AppText>
    </View>
  );
}

export function CashPanel({ total, compact, onComplete }: PanelProps) {
  const [received, setReceived] = useState<Cents>(0);
  const change = received - total;
  const sufficient = received >= total;
  const quick = suggestCashAmounts(total);

  return (
    <View style={styles.panel}>
      <AmountDisplay label="Amount received" value={received} tone="primary" />
      <View style={styles.quickRow}>
        {quick.map((amt, i) => (
          <Pressable
            key={amt}
            accessibilityRole="button"
            accessibilityLabel={i === 0 ? `Exact amount ${formatMoney(amt)}` : formatMoney(amt)}
            onPress={() => setReceived(amt)}
            style={(state: PressState) => [styles.quick, received === amt && styles.quickActive, (state.hovered || state.pressed) && received !== amt && styles.quickHover]}
          >
            <AppText variant="caption" tone={received === amt ? 'inverse' : 'secondary'}>
              {i === 0 ? 'Exact' : 'Cash'}
            </AppText>
            <AppText variant="body" weight="semibold" tone={received === amt ? 'inverse' : 'default'} tabular numberOfLines={1}>
              {formatMoney(amt, { currency: false })}
            </AppText>
          </Pressable>
        ))}
      </View>
      <Keypad value={received} onChange={setReceived} compact={compact} />
      <View style={[styles.changeBox, sufficient ? styles.changeOk : received > 0 ? styles.changeShort : styles.changeIdle]}>
        <AppText variant="label" style={{ color: sufficient ? '#15803D' : received > 0 ? '#B91C1C' : Colors.textSecondary }}>
          {sufficient ? 'Change due' : received > 0 ? 'Amount short' : 'Amount due'}
        </AppText>
        <AppText variant="heading" tabular style={{ color: sufficient ? '#15803D' : received > 0 ? '#B91C1C' : Colors.textSecondary }}>
          {formatMoney(Math.abs(change))}
        </AppText>
      </View>
      <Button
        label={sufficient ? `Complete cash sale` : 'Insufficient amount'}
        icon="checkmark-circle"
        size="lg"
        variant="success"
        disabled={!sufficient}
        onPress={() => onComplete([{ method: 'cash', amount: received }])}
        fullWidth
      />
    </View>
  );
}

const simulatedCopy: Record<Exclude<PaymentMethod, 'cash'>, { icon: IconName; title: string; steps: string[] }> = {
  card: {
    icon: 'card-outline',
    title: 'Card payment',
    steps: ['Ask the customer to tap, insert or swipe their card on the terminal.', 'Wait for the terminal to show "Approved".', 'Confirm below to record the sale.'],
  },
  qr: {
    icon: 'qr-code-outline',
    title: 'QR payment',
    steps: ['Show the QR code to the customer.', 'Check their banking app shows a successful transfer.', 'Confirm below to record the sale.'],
  },
  bank: {
    icon: 'business-outline',
    title: 'Bank transfer',
    steps: ['Give the customer the account details below.', 'Verify the transfer has arrived.', 'Confirm below to record the sale.'],
  },
};

function MockQr() {
  // Decorative placeholder only; it does not encode anything.
  const cells = Array.from({ length: 121 }, (_, i) => {
    const r = Math.floor(i / 11);
    const c = i % 11;
    const finder = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
    return finder || (r * 7 + c * 3 + r * c) % 5 < 2;
  });
  return (
    <View style={styles.qr} accessibilityLabel="Sample QR code (placeholder)">
      {cells.map((on, i) => (
        <View key={i} style={[styles.qrCell, on && styles.qrOn]} />
      ))}
    </View>
  );
}

export function SimulatedPanel({ method, total, onComplete }: PanelProps & { method: Exclude<PaymentMethod, 'cash'> }) {
  const copy = simulatedCopy[method];
  const { settings } = useAppState();
  return (
    <View style={styles.panel}>
      <AmountDisplay label="Amount to charge" value={total} tone="primary" />
      <Notice tone="warning" title="Simulated payment">
        This prototype is not connected to a payment gateway. No money is charged; confirming only records a mock transaction.
      </Notice>
      <View style={styles.simBox}>
        {method === 'qr' ? (
          <MockQr />
        ) : (
          <View style={styles.simIcon}>
            <Icon name={copy.icon} size={32} color={Colors.primary} />
          </View>
        )}
        {method === 'bank' && (
          <View style={styles.bankDetails}>
            <AppText variant="caption" tone="secondary">
              Account name
            </AppText>
            <AppText variant="body" weight="semibold">
              {settings.businessName}
            </AppText>
            <AppText variant="caption" tone="secondary">
              Bank / account no. (sample)
            </AppText>
            <AppText variant="body" weight="semibold">
              Sample Bank · 000-000000-0
            </AppText>
          </View>
        )}
        <View style={styles.steps}>
          {copy.steps.map((s, i) => (
            <View key={i} style={styles.step}>
              <View style={styles.stepNum}>
                <AppText variant="caption" weight="bold" tone="primary">
                  {i + 1}
                </AppText>
              </View>
              <AppText variant="bodySmall" tone="secondary" style={styles.flex}>
                {s}
              </AppText>
            </View>
          ))}
        </View>
      </View>
      <Button
        label="Confirm payment received (simulated)"
        icon="checkmark-circle"
        size="lg"
        variant="success"
        onPress={() => onComplete([{ method, amount: total }])}
        fullWidth
      />
    </View>
  );
}

export function SplitPanel({ total, compact, onComplete, methods }: PanelProps & { methods: PaymentMethod[] }) {
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [method, setMethod] = useState<PaymentMethod>(methods[0] ?? 'cash');
  const summary = summarizeTenders(tenders, total);
  const [amount, setAmount] = useState<Cents>(total);
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    if (amount <= 0) return setError('Enter an amount greater than zero.');
    if (method !== 'cash' && amount > summary.remaining) return setError(`${PAYMENT_METHOD_LABELS[method]} cannot exceed the remaining ${formatMoney(summary.remaining)}. Only cash can be over-tendered.`);
    const next = [...tenders, { method, amount }];
    setTenders(next);
    setError(null);
    setAmount(summarizeTenders(next, total).remaining);
  };

  return (
    <View style={styles.panel}>
      <View style={styles.splitSummary}>
        <AmountDisplay label="Remaining" value={summary.remaining} tone="primary" />
        <AmountDisplay label="Paid so far" value={summary.paid} />
      </View>

      {tenders.length > 0 && (
        <View style={styles.tenderList}>
          {tenders.map((t, i) => (
            <View key={i} style={styles.tender}>
              <Icon name={PAYMENT_METHOD_ICONS[t.method]} size={18} color={Colors.textSecondary} />
              <AppText variant="body" style={styles.flex}>
                {PAYMENT_METHOD_LABELS[t.method]}
              </AppText>
              <AppText variant="body" weight="semibold" tabular>
                {formatMoney(t.amount)}
              </AppText>
              <IconButton
                icon="close"
                size={30}
                accessibilityLabel={`Remove ${PAYMENT_METHOD_LABELS[t.method]} payment`}
                onPress={() => {
                  const next = tenders.filter((_, j) => j !== i);
                  setTenders(next);
                  setAmount(summarizeTenders(next, total).remaining);
                }}
              />
            </View>
          ))}
          {summary.change > 0 && (
            <View style={styles.tender}>
              <Icon name="return-down-back" size={18} color={Colors.success} />
              <AppText variant="body" tone="success" style={styles.flex}>
                Change due
              </AppText>
              <AppText variant="body" weight="semibold" tone="success" tabular>
                {formatMoney(summary.change)}
              </AppText>
            </View>
          )}
        </View>
      )}

      {!summary.isSettled ? (
        <>
          <ChipGroup
            wrap
            value={method}
            onChange={(m) => {
              setMethod(m);
              setError(null);
            }}
            options={methods.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m], icon: PAYMENT_METHOD_ICONS[m] as IconName }))}
          />
          <AmountDisplay label={`${PAYMENT_METHOD_LABELS[method]} amount`} value={amount} />
          <Keypad value={amount} onChange={setAmount} compact={compact} />
          {error && <Notice tone="danger">{error}</Notice>}
          {method !== 'cash' && (
            <AppText variant="caption" tone="muted">
              Card, QR and bank transfer parts are simulated in this prototype.
            </AppText>
          )}
          <Button label={`Add ${PAYMENT_METHOD_LABELS[method]} payment`} icon="add" size="lg" variant="outline" onPress={add} fullWidth />
        </>
      ) : (
        <Notice tone="success" title="Fully paid">
          All of the total is covered. Complete the sale to finish.
        </Notice>
      )}

      <Button
        label="Complete split payment"
        icon="checkmark-circle"
        size="lg"
        variant="success"
        disabled={!summary.isSettled}
        onPress={() => onComplete(tenders)}
        fullWidth
      />
    </View>
  );
}


const styles = StyleSheet.create({
  panel: { gap: Spacing.md },
  flex: { flex: 1 },
  display: { padding: Spacing.md, borderRadius: Radius.lg, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, gap: 2, flex: 1 },
  displayPrimary: { backgroundColor: Colors.primarySoft, borderColor: Colors.primaryBorder },
  quickRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  quick: {
    flexGrow: 1,
    flexBasis: 70,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  quickActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  quickHover: { backgroundColor: Colors.surfaceMuted },
  changeBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1 },
  changeOk: { backgroundColor: Colors.successSoft, borderColor: '#BBF7D0' },
  changeShort: { backgroundColor: Colors.dangerSoft, borderColor: '#FECACA' },
  changeIdle: { backgroundColor: Colors.background, borderColor: Colors.border },
  simBox: { alignItems: 'center', gap: Spacing.lg, padding: Spacing.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border },
  simIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  bankDetails: { alignSelf: 'stretch', padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.background, gap: 2 },
  steps: { alignSelf: 'stretch', gap: Spacing.sm },
  step: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: Colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  qr: { width: 132, height: 132, flexDirection: 'row', flexWrap: 'wrap', padding: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md },
  qrCell: { width: 10, height: 10 },
  qrOn: { backgroundColor: Colors.text },
  splitSummary: { flexDirection: 'row', gap: Spacing.sm },
  tenderList: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, paddingHorizontal: Spacing.md },
  tender: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 44 },
});
