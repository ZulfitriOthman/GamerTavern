import type { Href } from 'expo-router';

import type { IconName } from '@/components/ui/Icon';

export type ModuleKey =
  | 'dashboard'
  | 'pos'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'transactions'
  | 'customers'
  | 'reports'
  | 'employees'
  | 'settings';

export interface NavModule {
  key: ModuleKey;
  label: string;
  shortLabel: string;
  icon: IconName;
  activeIcon: IconName;
  href: Href;
  path: string;
  section: 'Sell' | 'Catalogue' | 'People' | 'Business';
  /** Shown in the phone bottom bar; the rest live under More. */
  phonePrimary?: boolean;
  description: string;
}

export const NAV_MODULES: NavModule[] = [
  { key: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: 'grid-outline', activeIcon: 'grid', href: '/', path: '/', section: 'Sell', phonePrimary: true, description: 'Business overview' },
  { key: 'pos', label: 'Point of Sale', shortLabel: 'Sell', icon: 'cart-outline', activeIcon: 'cart', href: '/pos', path: '/pos', section: 'Sell', phonePrimary: true, description: 'Ring up sales and take payment' },
  { key: 'transactions', label: 'Transactions', shortLabel: 'Sales', icon: 'receipt-outline', activeIcon: 'receipt', href: '/transactions', path: '/transactions', section: 'Sell', phonePrimary: true, description: 'Sales history, receipts, refunds' },
  { key: 'products', label: 'Products', shortLabel: 'Products', icon: 'cube-outline', activeIcon: 'cube', href: '/products', path: '/products', section: 'Catalogue', phonePrimary: true, description: 'Items, prices and status' },
  { key: 'categories', label: 'Categories', shortLabel: 'Categories', icon: 'pricetags-outline', activeIcon: 'pricetags', href: '/categories', path: '/categories', section: 'Catalogue', description: 'Group products for faster selling' },
  { key: 'inventory', label: 'Inventory', shortLabel: 'Inventory', icon: 'layers-outline', activeIcon: 'layers', href: '/inventory', path: '/inventory', section: 'Catalogue', description: 'Stock levels and movements' },
  { key: 'customers', label: 'Customers', shortLabel: 'Customers', icon: 'people-outline', activeIcon: 'people', href: '/customers', path: '/customers', section: 'People', description: 'Customer profiles and history' },
  { key: 'employees', label: 'Employees', shortLabel: 'Employees', icon: 'id-card-outline', activeIcon: 'id-card', href: '/employees', path: '/employees', section: 'People', description: 'Staff, roles and permissions' },
  { key: 'reports', label: 'Reports', shortLabel: 'Reports', icon: 'bar-chart-outline', activeIcon: 'bar-chart', href: '/reports', path: '/reports', section: 'Business', description: 'Sales, profit and performance' },
  { key: 'settings', label: 'Settings', shortLabel: 'Settings', icon: 'settings-outline', activeIcon: 'settings', href: '/settings', path: '/settings', section: 'Business', description: 'Business, receipts, payments, tax' },
];

export function isModuleActive(module: NavModule, pathname: string): boolean {
  if (module.path === '/') return pathname === '/';
  return pathname === module.path || pathname.startsWith(`${module.path}/`);
}
