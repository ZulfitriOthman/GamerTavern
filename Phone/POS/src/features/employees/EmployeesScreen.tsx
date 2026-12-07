import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import {
  AppModal,
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  DataTable,
  Icon,
  IconButton,
  Input,
  Notice,
  Select,
  SwitchRow,
  useToast,
  type Column,
} from '@/components/ui';
import { PERMISSIONS, ROLE_LABELS } from '@/constants/app';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';
import { useAppState, useDispatch } from '@/store';
import type { Employee, Role } from '@/types';
import { formatDate } from '@/utils/date';
import { makeId } from '@/utils/id';

const ROLES: Role[] = ['owner', 'admin', 'manager', 'cashier'];
const ROLE_DESCRIPTIONS: Record<Role, string> = {
  owner: 'Full access, including billing and ownership.',
  admin: 'Manages staff, settings and the whole catalogue.',
  manager: 'Runs the floor: discounts, refunds, stock and reports.',
  cashier: 'Processes sales and manages customers.',
};

function PermissionList({ role }: { role: Role }) {
  return (
    <View style={styles.permList}>
      {PERMISSIONS.map((p) => {
        const allowed = p.roles.includes(role);
        return (
          <View key={p.key} style={styles.permRow}>
            <Icon name={allowed ? 'checkmark-circle' : 'remove-circle-outline'} size={18} color={allowed ? Colors.success : Colors.textMuted} />
            <AppText variant="bodySmall" tone={allowed ? 'default' : 'muted'}>
              {p.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

interface FormProps {
  visible: boolean;
  employee: Employee | null;
  onClose: () => void;
}

/** Mounted only while open so each opening starts from the employee being edited. */
function EmployeeFormModal(props: FormProps) {
  return props.visible ? <EmployeeForm {...props} /> : null;
}

function EmployeeForm({ employee, onClose }: FormProps) {
  const { employees, currentEmployeeId } = useAppState();
  const dispatch = useDispatch();
  const toast = useToast();
  const [name, setName] = useState(employee?.name ?? '');
  const [email, setEmail] = useState(employee?.email ?? '');
  const [phone, setPhone] = useState(employee?.phone ?? '');
  const [role, setRole] = useState<Role>(employee?.role ?? 'cashier');
  const [active, setActive] = useState(employee ? employee.status === 'active' : true);
  const [submitted, setSubmitted] = useState(false);

  const isLastOwner = employee?.role === 'owner' && employees.filter((e) => e.role === 'owner' && e.status === 'active').length === 1;
  const isSelf = employee?.id === currentEmployeeId;
  const errors = {
    name: !name.trim() ? 'Name is required' : null,
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Enter a valid email address' : employees.some((e) => e.id !== employee?.id && e.email.toLowerCase() === email.trim().toLowerCase()) ? 'Email already in use' : null,
  };

  const save = () => {
    setSubmitted(true);
    if (errors.name || errors.email) return;
    dispatch({
      type: 'employee/upsert',
      employee: {
        id: employee?.id ?? makeId('emp'),
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        status: active ? 'active' : 'inactive',
        joinedAt: employee?.joinedAt ?? new Date().toISOString(),
      },
    });
    toast(employee ? 'Employee updated' : 'Employee added', 'success');
    onClose();
  };

  return (
    <AppModal
      visible
      onClose={onClose}
      title={employee ? 'Edit employee' : 'Add employee'}
      size="md"
      fullScreenOnPhone
      footer={
        <>
          <Button label="Cancel" variant="outline" onPress={onClose} />
          <Button label={employee ? 'Save changes' : 'Add employee'} onPress={save} />
        </>
      }
    >
      <Input label="Full name" required value={name} onChangeText={setName} error={submitted ? errors.name : null} autoFocus />
      <Input label="Email" required value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={submitted || email ? errors.email : null} />
      <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Select<Role>
        label="Role"
        value={role}
        onChange={setRole}
        options={ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r], description: ROLE_DESCRIPTIONS[r], disabled: isLastOwner && r !== 'owner' }))}
      />
      <SwitchRow
        label="Account active"
        description={isLastOwner ? 'The only owner cannot be deactivated.' : isSelf ? 'You cannot deactivate the user currently signed in.' : 'Inactive employees cannot be selected at the register.'}
        value={active}
        onValueChange={setActive}
        disabled={isLastOwner || isSelf}
      />
      <View style={styles.permBox}>
        <AppText variant="label" tone="secondary">
          Permissions preview · {ROLE_LABELS[role]}
        </AppText>
        <PermissionList role={role} />
      </View>
      <Notice tone="warning">Sign-in, PINs and server-side permission checks will be added with authentication. This screen only records the intended role.</Notice>
    </AppModal>
  );
}

export default function EmployeesScreen() {
  const { employees } = useAppState();
  const { contentWidth, isPhone } = useContentLayout();
  const [editing, setEditing] = useState<Employee | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [previewRole, setPreviewRole] = useState<Role>('cashier');
  const tableWidth = contentWidth - (isPhone ? 32 : 48);
  const wide = contentWidth >= 1000;

  const open = (e: Employee | null) => {
    setEditing(e);
    setFormOpen(true);
  };

  const columns: Column<Employee>[] = [
    {
      key: 'name',
      title: 'Employee',
      flex: 2.2,
      render: (e) => (
        <View style={styles.nameCell}>
          <Avatar name={e.name} />
          <View style={styles.flex}>
            <AppText variant="body" weight="semibold" numberOfLines={1}>
              {e.name}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {e.email}
            </AppText>
          </View>
        </View>
      ),
    },
    { key: 'role', title: 'Role', flex: 1.2, render: (e) => <Badge label={ROLE_LABELS[e.role]} tone={e.role === 'owner' ? 'dark' : e.role === 'cashier' ? 'neutral' : 'primary'} /> },
    { key: 'status', title: 'Status', flex: 1, minTableWidth: 520, render: (e) => <Badge label={e.status === 'active' ? 'Active' : 'Inactive'} tone={e.status === 'active' ? 'success' : 'neutral'} dot /> },
    { key: 'joined', title: 'Joined', flex: 1, minTableWidth: 760, render: (e) => <AppText variant="body" tone="secondary">{formatDate(e.joinedAt)}</AppText> },
    { key: 'edit', title: '', width: 48, align: 'right', render: (e) => <IconButton icon="create-outline" accessibilityLabel={`Edit ${e.name}`} size={34} onPress={() => open(e)} /> },
  ];

  const matrix = (
    <Card title="Roles & permissions" subtitle="Preview of what each role will be allowed to do">
      <Select<Role> compact value={previewRole} onChange={setPreviewRole} options={ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r], description: ROLE_DESCRIPTIONS[r] }))} />
      <AppText variant="caption" tone="secondary" style={styles.roleDesc}>
        {ROLE_DESCRIPTIONS[previewRole]}
      </AppText>
      <PermissionList role={previewRole} />
    </Card>
  );

  return (
    <Screen title="Employees" subtitle={`${employees.filter((e) => e.status === 'active').length} active of ${employees.length}`} actions={<Button label="Add employee" icon="person-add-outline" onPress={() => open(null)} />}>
      <Notice tone="primary" title="Prototype">
        Authentication and server-side authorisation are not implemented yet. Roles here are a preview of the planned permission model.
      </Notice>
      <View style={[styles.layout, wide && styles.layoutWide]}>
        <Card padded={false} style={[styles.tableCard, wide && styles.flex]}>
          <DataTable rows={employees} columns={columns} width={wide ? tableWidth - 380 : tableWidth} keyExtractor={(e) => e.id} onRowPress={open} rowAccessibilityLabel={(e) => `Edit ${e.name}`} />
        </Card>
        <View style={wide ? styles.side : undefined}>{matrix}</View>
      </View>
      <EmployeeFormModal visible={formOpen} employee={editing} onClose={() => setFormOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  layout: { gap: Spacing.lg },
  layoutWide: { flexDirection: 'row', alignItems: 'flex-start' },
  side: { width: 360 },
  tableCard: { overflow: 'hidden' },
  nameCell: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  permBox: { gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.background },
  permList: { gap: Spacing.sm, marginTop: Spacing.sm },
  permRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  roleDesc: { marginTop: Spacing.sm },
});
