import { Image, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui';
import { Colors, Radius } from '@/constants/theme';
import { useLookups } from '@/store';
import type { Product } from '@/types';

/**
 * Product image with a category-tinted placeholder. Mock products ship without photos so the app
 * works offline and does not hotlink third-party images; set `imageUri` to show a real one.
 */
export function ProductImage({ product, size, height }: { product: Product; size?: number; height?: number }) {
  const { category } = useLookups();
  const cat = category(product.categoryId);
  const color = cat?.color ?? Colors.textSecondary;
  const dims = size ? { width: size, height: size } : { width: '100%' as const, height: height ?? 96 };
  const iconSize = size ? size * 0.46 : Math.min((height ?? 96) * 0.4, 40);

  if (product.imageUri) {
    return <Image source={{ uri: product.imageUri }} style={[styles.base, dims]} resizeMode="cover" accessibilityIgnoresInvertColors />;
  }
  return (
    <View style={[styles.base, dims, { backgroundColor: `${color}14` }]}>
      <Icon name={cat?.icon ?? 'cube-outline'} size={iconSize} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
