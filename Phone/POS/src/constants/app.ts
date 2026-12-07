import type { PaymentMethod, Role, TransactionStatus, MovementType } from '@/types';

export const APP_NAME = 'POS System';
export const CURRENCY = 'BND';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod | 'split', string> = {
  cash: 'Cash',
  card: 'Card',
  qr: 'QR Payment',
  bank: 'Bank Transfer',
  split: 'Split Payment',
};

export const PAYMENT_METHOD_ICONS: Record<PaymentMethod | 'split', string> = {
  cash: 'cash-outline',
  card: 'card-outline',
  qr: 'qr-code-outline',
  bank: 'business-outline',
  split: 'git-branch-outline',
};

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Administrator',
  manager: 'Manager',
  cashier: 'Cashier',
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  completed: 'Completed',
  refunded: 'Refunded',
  voided: 'Voided',
};

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  sale: 'Sale',
  refund: 'Refund / void',
  stock_in: 'Stock in',
  stock_out: 'Stock out',
  adjustment: 'Adjustment',
};

export interface Permission {
  key: string;
  label: string;
  roles: Role[];
}

/** Preview of the intended permission model. Enforcement will be server-side later. */
export const PERMISSIONS: Permission[] = [
  { key: 'sell', label: 'Process sales', roles: ['owner', 'admin', 'manager', 'cashier'] },
  { key: 'discount', label: 'Apply discounts', roles: ['owner', 'admin', 'manager'] },
  { key: 'refund', label: 'Refund and void transactions', roles: ['owner', 'admin', 'manager'] },
  { key: 'products', label: 'Manage products and categories', roles: ['owner', 'admin', 'manager'] },
  { key: 'inventory', label: 'Adjust inventory', roles: ['owner', 'admin', 'manager'] },
  { key: 'customers', label: 'Manage customers', roles: ['owner', 'admin', 'manager', 'cashier'] },
  { key: 'reports', label: 'View reports', roles: ['owner', 'admin', 'manager'] },
  { key: 'employees', label: 'Manage employees', roles: ['owner', 'admin'] },
  { key: 'settings', label: 'Change business settings', roles: ['owner', 'admin'] },
  { key: 'billing', label: 'Billing and ownership', roles: ['owner'] },
];
