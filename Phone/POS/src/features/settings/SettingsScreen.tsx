import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText, Badge, Button, Card, Divider, Icon, Input, Notice, SegmentedControl, Select, SwitchRow, useToast, type IconName } from '@/components/ui';
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS } from '@/constants/app';
import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useDispatch } from '@/store';
import type { PaymentMethod, Settings } from '@/types';
import { initials } from '@/utils/id';
import { formatMoney, formatPercent, parsePercentInput } from '@/utils/money';

import { ReceiptPreview } from '../receipt/ReceiptPreview';

function Section({ title, description, icon, children, badge }: { title: string; description: string; icon: IconName; children: ReactNode; badge?: string }) {
  return (
    <Card>
      <View style={styles.sectionHead}>
        <View style={styles.sectionIcon}>
          <Icon name={icon} size={18} color={Colors.primary} />
        </View>
        <View style={styles.flex}>
          <View style={styles.titleRow}>
            <AppText variant="subheading">{title}</AppText>
            {badge && <Badge label={badge} tone="warning" />}
          </View>
          <AppText variant="caption" tone="secondary">
            {description}
          </AppText>
        </View>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </Card>
  );
}

export default function SettingsScreen() {
  const { settings, transactions } = useAppState();
  const dispatch = useDispatch();
  const toast = useToast();
  const { contentWidth, isPhone } = useContentLayout();
  // Settings only change from this screen, so the draft is seeded once and reset explicitly on discard.
  const [draft, setDraft] = useState<Settings>(settings);
  const [taxInput, setTaxInput] = useState(String(settings.taxRateBp / 100));

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const taxBp = parsePercentInput(taxInput);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(settings) || taxBp !== settings.taxRateBp, [draft, settings, taxBp]);
  const enabledMethods = (Object.keys(draft.paymentMethods) as PaymentMethod[]).filter((m) => draft.paymentMethods[m]);
  const errors = {
    businessName: !draft.businessName.trim() ? 'Business name is required' : null,
    tax: taxBp === null ? 'Enter a rate between 0 and 100' : null,
    methods: enabledMethods.length === 0 ? 'Enable at least one payment method' : null,
  };
  const valid = !errors.businessName && !errors.tax && !errors.methods;
  const sample = transactions.find((t) => t.status === 'completed');
  const wide = contentWidth >= 1100;
  const twoCol = [styles.row, isPhone && styles.column];

  const save = () => {
    if (!valid || taxBp === null) return;
    dispatch({ type: 'settings/update', patch: { ...draft, taxRateBp: taxBp } });
    toast('Settings saved', 'success');
  };
  const discard = () => {
    setDraft(settings);
    setTaxInput(String(settings.taxRateBp / 100));
  };

  const left = (
    <View style={styles.colGap}>
      <Section title="Business profile" description="Shown on receipts and reports." icon="storefront-outline">
        <View style={styles.logoRow}>
          <View style={styles.logo}>
            <AppText variant="heading" tone="inverse">
              {initials(draft.businessName || '?')}
            </AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="body" weight="semibold">
              Business logo
            </AppText>
            <AppText variant="caption" tone="secondary">
              Using your initials. Logo upload will be available when file storage is connected.
            </AppText>
          </View>
          <Button label="Upload" icon="cloud-upload-outline" size="sm" variant="outline" disabled />
        </View>
        <Input label="Business name" required value={draft.businessName} onChangeText={(v) => set('businessName', v)} error={errors.businessName} />
        <View style={twoCol}>
          <Input label="Phone" value={draft.businessPhone} onChangeText={(v) => set('businessPhone', v)} keyboardType="phone-pad" containerStyle={styles.flex} />
          <Input label="Email" value={draft.businessEmail} onChangeText={(v) => set('businessEmail', v)} keyboardType="email-address" autoCapitalize="none" containerStyle={styles.flex} />
        </View>
        <Input label="Address" value={draft.businessAddress} onChangeText={(v) => set('businessAddress', v)} multiline />
        <Input label="Business registration no." value={draft.registrationNo} onChangeText={(v) => set('registrationNo', v)} />
      </Section>

      <Section title="Currency" description="Amounts are stored in sen (1/100 BND) to avoid rounding errors." icon="cash-outline">
        <Select value="BND" onChange={() => undefined} options={[{ value: 'BND', label: 'BND — Brunei Dollar', description: 'Default currency' }]} />
        <AppText variant="caption" tone="secondary">
          Example: {formatMoney(123450)}
        </AppText>
      </Section>

      <Section title="Payment methods" description="Methods offered at checkout." icon="wallet-outline">
        {(['cash', 'card', 'qr', 'bank'] as PaymentMethod[]).map((m) => (
          <View key={m} style={styles.methodRow}>
            <Icon name={PAYMENT_METHOD_ICONS[m] as IconName} size={20} color={Colors.textSecondary} />
            <View style={styles.flex}>
              <SwitchRow
                label={PAYMENT_METHOD_LABELS[m]}
                description={m === 'cash' ? 'Change is calculated automatically' : 'Simulated in this prototype'}
                value={draft.paymentMethods[m]}
                onValueChange={(v) => set('paymentMethods', { ...draft.paymentMethods, [m]: v })}
              />
            </View>
          </View>
        ))}
        <Divider />
        <SwitchRow label="Allow split payments" description="Combine methods on one order, e.g. part card, part cash." value={draft.splitPaymentEnabled} onValueChange={(v) => set('splitPaymentEnabled', v)} />
        {errors.methods && <Notice tone="danger">{errors.methods}</Notice>}
      </Section>

      <Section title="Tax" description="Optional tax added on top of the discounted subtotal." icon="calculator-outline">
        <SwitchRow label="Charge tax" description="Disabled by default." value={draft.taxEnabled} onValueChange={(v) => set('taxEnabled', v)} />
        <View style={twoCol}>
          <Input label="Tax name" value={draft.taxName} onChangeText={(v) => set('taxName', v)} editable={draft.taxEnabled} containerStyle={styles.flex} />
          <Input
            label="Rate"
            value={taxInput}
            onChangeText={setTaxInput}
            keyboardType="decimal-pad"
            editable={draft.taxEnabled}
            right={<AppText tone="secondary">%</AppText>}
            error={errors.tax}
            helper={taxBp !== null ? `${formatPercent(taxBp)} on ${formatMoney(10000)} = ${formatMoney(Math.round((10000 * taxBp) / 10000))}` : undefined}
            containerStyle={styles.flex}
          />
        </View>
      </Section>
    </View>
  );

  const right = (
    <View style={styles.colGap}>
      <Section title="Receipt" description="What customers see on printed and digital receipts." icon="receipt-outline">
        <Input label="Header message" value={draft.receiptHeader} onChangeText={(v) => set('receiptHeader', v)} />
        <Input label="Footer message" value={draft.receiptFooter} onChangeText={(v) => set('receiptFooter', v)} multiline />
        <SwitchRow label="Show logo" value={draft.receiptShowLogo} onValueChange={(v) => set('receiptShowLogo', v)} />
        <SwitchRow label="Show customer name" value={draft.receiptShowCustomer} onValueChange={(v) => set('receiptShowCustomer', v)} />
        <SwitchRow label="Show cashier name" value={draft.receiptShowCashier} onValueChange={(v) => set('receiptShowCashier', v)} />
        {sample && (
          <View style={styles.preview}>
            <AppText variant="overline" tone="secondary" align="center">
              Live preview
            </AppText>
            <ReceiptPreview transaction={sample} settingsOverride={{ ...draft, taxRateBp: taxBp ?? draft.taxRateBp }} />
          </View>
        )}
      </Section>

      <Section title="Appearance & language" description="Display preferences for this register." icon="color-palette-outline">
        <AppText variant="label" tone="secondary">
          Theme
        </AppText>
        <SegmentedControl<Settings['appearance']>
          value={draft.appearance}
          onChange={(v) => set('appearance', v)}
          options={[
            { value: 'light', label: 'Light', icon: 'sunny-outline' },
            { value: 'dark', label: 'Dark', icon: 'moon-outline', disabled: true },
            { value: 'system', label: 'System', icon: 'phone-portrait-outline', disabled: true },
          ]}
        />
        <AppText variant="caption" tone="muted">
          Dark mode is planned for a later phase.
        </AppText>
        <Select<Settings['language']>
          label="Language"
          value={draft.language}
          onChange={(v) => set('language', v)}
          options={[
            { value: 'en', label: 'English' },
            { value: 'ms', label: 'Bahasa Melayu', description: 'Translations coming soon' },
          ]}
        />
        {draft.language === 'ms' && <Notice tone="warning">Bahasa Melayu translations are not available yet; the interface stays in English.</Notice>}
      </Section>

      <Section title="Receipt printer" description="Bluetooth / USB thermal printers." icon="print-outline" badge="Coming soon">
        <View style={styles.device}>
          <Icon name="print-outline" size={22} color={Colors.textSecondary} />
          <View style={styles.flex}>
            <AppText variant="body" weight="semibold">
              No printer connected
            </AppText>
            <AppText variant="caption" tone="secondary">
              Hardware integration is not part of this prototype.
            </AppText>
          </View>
          <Button label="Pair" size="sm" variant="outline" disabled />
        </View>
        <SwitchRow label="Enable printing" description="Placeholder until a printer driver is integrated." value={draft.printerEnabled} onValueChange={(v) => set('printerEnabled', v)} />
        <AppText variant="label" tone="secondary">
          Paper width
        </AppText>
        <SegmentedControl<Settings['printerPaperWidth']>
          value={draft.printerPaperWidth}
          onChange={(v) => set('printerPaperWidth', v)}
          options={[
            { value: '58mm', label: '58 mm' },
            { value: '80mm', label: '80 mm' },
          ]}
        />
        <SwitchRow label="Print receipt automatically" value={draft.printerAutoPrint} onValueChange={(v) => set('printerAutoPrint', v)} disabled={!draft.printerEnabled} />
      </Section>

      <Section title="Barcode scanner" description="USB / Bluetooth scanners act like a keyboard." icon="barcode-outline" badge="Coming soon">
        <SwitchRow label="Show barcode field on POS" description="Scanned codes are matched against product barcodes and SKUs." value={draft.scannerEnabled} onValueChange={(v) => set('scannerEnabled', v)} />
        <Select<Settings['scannerMode']>
          label="Input mode"
          value={draft.scannerMode}
          onChange={(v) => set('scannerMode', v)}
          options={[
            { value: 'keyboard', label: 'Keyboard wedge (USB / Bluetooth)', description: 'Works today with the barcode field' },
            { value: 'camera', label: 'Device camera', description: 'Planned; needs a camera module', disabled: true },
          ]}
        />
        <Select<Settings['scannerSuffix']>
          label="Scanner suffix"
          value={draft.scannerSuffix}
          onChange={(v) => set('scannerSuffix', v)}
          options={[
            { value: 'enter', label: 'Enter (recommended)' },
            { value: 'tab', label: 'Tab' },
            { value: 'none', label: 'None' },
          ]}
        />
      </Section>
    </View>
  );

  return (
    <View style={styles.fill}>
      <Screen
        title="Settings"
        subtitle="Business, receipts, payments and devices"
        actions={dirty ? <Badge label="Unsaved changes" tone="warning" dot /> : undefined}
        contentStyle={styles.screenPad}
      >
        {wide ? (
          <View style={styles.wideRow}>
            <View style={styles.flex}>{left}</View>
            <View style={styles.flex}>{right}</View>
          </View>
        ) : (
          <>
            {left}
            {right}
          </>
        )}
      </Screen>
      {dirty && (
        <View style={[styles.saveBar, isPhone && styles.saveBarPhone]}>
          <AppText variant="body" weight="medium" style={styles.flex} numberOfLines={1}>
            You have unsaved changes
          </AppText>
          <Button label="Discard" variant="outline" onPress={discard} />
          <Button label="Save changes" icon="checkmark" onPress={save} disabled={!valid} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  screenPad: { paddingBottom: 96 },
  wideRow: { flexDirection: 'row', gap: Spacing.lg, alignItems: 'flex-start' },
  colGap: { gap: Spacing.lg },
  row: { flexDirection: 'row', gap: Spacing.md },
  column: { flexDirection: 'column' },
  sectionHead: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  sectionIcon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  sectionBody: { gap: Spacing.md, marginTop: Spacing.lg },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  logo: { width: 56, height: 56, borderRadius: Radius.lg, backgroundColor: Colors.sidebar, alignItems: 'center', justifyContent: 'center' },
  methodRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  preview: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.lg, backgroundColor: Colors.background },
  device: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.borderStrong },
  saveBar: {
    position: 'absolute',
    left: Spacing.xxl,
    right: Spacing.xxl,
    bottom: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    paddingLeft: Spacing.lg,
    borderRadius: Radius.xl,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.lg,
  },
  saveBarPhone: { left: Spacing.md, right: Spacing.md, bottom: Spacing.md },
});
