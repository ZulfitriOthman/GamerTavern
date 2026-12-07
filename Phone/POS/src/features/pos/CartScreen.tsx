import { Redirect, router } from 'expo-router';

import { Breakpoints } from '@/constants/theme';
import { useContentLayout } from '@/hooks/use-responsive';

import { OrderPanel } from './OrderPanel';

/** Dedicated cart and checkout screen for phones. Wider layouts show the cart beside the catalogue. */
export default function CartScreen() {
  const { contentWidth, isPhone } = useContentLayout();
  if (!isPhone && contentWidth >= Breakpoints.posSplit) return <Redirect href="/pos" />;

  const back = () => (router.canGoBack() ? router.back() : router.replace('/pos'));
  return <OrderPanel variant="screen" onBack={back} onSaleFinished={back} />;
}
