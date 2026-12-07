import type { TextStyle, ViewStyle } from 'react-native';

export const Colors = {
  primary: '#2563EB',
  primaryHover: '#1D4ED8',
  primarySoft: '#EFF6FF',
  primaryBorder: '#BFDBFE',

  sidebar: '#111827',
  sidebarHover: '#1F2937',
  sidebarActive: '#1E293B',
  sidebarText: '#9CA3AF',
  sidebarTextActive: '#FFFFFF',
  sidebarBorder: '#1F2937',

  background: '#F8FAFC',
  card: '#FFFFFF',
  surfaceMuted: '#F1F5F9',

  text: '#111827',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',

  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#F59E0B',
  warningText: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',

  overlay: 'rgba(15, 23, 42, 0.45)',
} as const;

/** Categorical palette for charts and category tiles. */
export const ChartColors = ['#2563EB', '#16A34A', '#F59E0B', '#DC2626', '#7C3AED', '#0891B2', '#DB2777', '#64748B'];

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  pill: 999,
} as const;

export const FontSize = {
  xs: 11,
  sm: 12,
  md: 14,
  base: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  display: 28,
} as const;

export const FontWeight: Record<'regular' | 'medium' | 'semibold' | 'bold', TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

export const Shadow: Record<'sm' | 'md' | 'lg', ViewStyle> = {
  sm: { boxShadow: '0px 1px 2px rgba(15, 23, 42, 0.06)' },
  md: { boxShadow: '0px 4px 12px rgba(15, 23, 42, 0.08)' },
  lg: { boxShadow: '0px 12px 32px rgba(15, 23, 42, 0.18)' },
};

/** Minimum touch target recommended by platform guidelines. */
export const TOUCH_TARGET = 44;

export const Breakpoints = {
  /** Below this width the phone layout (bottom navigation) is used. */
  tablet: 768,
  /** At or above this width the sidebar is expanded by default. */
  desktop: 1200,
  /** Minimum content width (excluding the sidebar) for the side-by-side POS layout. */
  posSplit: 760,
} as const;

export const Layout = {
  sidebarExpanded: 232,
  sidebarCollapsed: 72,
  bottomNavHeight: 60,
  orderPanelWidth: 380,
  contentMaxWidth: 1400,
} as const;
