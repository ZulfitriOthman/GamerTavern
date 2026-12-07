import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';

import { Breakpoints } from '@/constants/theme';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  return {
    width,
    height,
    isPhone: width < Breakpoints.tablet,
    isTablet: width >= Breakpoints.tablet && width < Breakpoints.desktop,
    isDesktop: width >= Breakpoints.desktop,
    isLandscape: width > height,
  };
}

export interface ContentLayout {
  /** Width of the main content area (window minus sidebar). */
  contentWidth: number;
  isPhone: boolean;
}

export const ContentLayoutContext = createContext<ContentLayout>({ contentWidth: 0, isPhone: false });

/** Layout of the area screens render into. Prefer this over window width for responsive grids. */
export function useContentLayout(): ContentLayout {
  return useContext(ContentLayoutContext);
}

/** Number of columns that fit a minimum item width, clamped to [min, max]. */
export function columnsFor(width: number, minItemWidth: number, gap: number, max = 6, min = 1): number {
  const cols = Math.floor((width + gap) / (minItemWidth + gap));
  return Math.max(min, Math.min(max, cols));
}
