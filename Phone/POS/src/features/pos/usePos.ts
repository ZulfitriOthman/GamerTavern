import { useCallback, useMemo, useState } from 'react';

import { useToast } from '@/components/ui';
import { useAppState, useDispatch } from '@/store';
import { availableStock } from '@/store/reducer';
import type { ID, Product } from '@/types';

export type CatalogView = 'grid' | 'list';

export function matchesProductQuery(product: Product, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return product.name.toLowerCase().includes(q) || product.sku.toLowerCase().includes(q) || product.barcode.includes(q);
}

/** Search, category and view state for the POS catalogue. */
export function useCatalogFilters() {
  const { products, categories } = useAppState();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<ID | 'all'>('all');
  const [view, setView] = useState<CatalogView>('grid');

  const sellable = useMemo(() => products.filter((p) => p.status === 'active'), [products]);
  const activeCategories = useMemo(() => categories.filter((c) => c.status === 'active'), [categories]);

  const filtered = useMemo(
    () =>
      sellable
        .filter((p) => categoryId === 'all' || p.categoryId === categoryId)
        .filter((p) => matchesProductQuery(p, query))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [sellable, categoryId, query],
  );

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of sellable) if (matchesProductQuery(p, query)) map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    return map;
  }, [sellable, query]);

  return { query, setQuery, categoryId, setCategoryId, view, setView, filtered, categories: activeCategories, counts, total: sellable.filter((p) => matchesProductQuery(p, query)).length };
}

/** Units still sellable for a product after what is already in the current order and held orders. */
export function useRemainingStock() {
  const state = useAppState();
  return useCallback(
    (productId: ID) => {
      const inCart = state.currentOrder.lines.find((l) => l.productId === productId)?.quantity ?? 0;
      return availableStock(state, productId) - inCart;
    },
    [state],
  );
}

/** Adds a product to the order with user feedback for stock limits. */
export function useAddToOrder() {
  const dispatch = useDispatch();
  const toast = useToast();
  const remaining = useRemainingStock();
  return useCallback(
    (product: Product) => {
      if (product.status !== 'active') {
        toast(`${product.name} is inactive`, 'error');
        return false;
      }
      if (remaining(product.id) <= 0) {
        toast(product.stock <= 0 ? `${product.name} is out of stock` : `No more ${product.name} in stock`, 'error');
        return false;
      }
      dispatch({ type: 'cart/add', productId: product.id });
      return true;
    },
    [dispatch, remaining, toast],
  );
}

export function useBarcodeLookup() {
  const { products } = useAppState();
  const add = useAddToOrder();
  const toast = useToast();
  return useCallback(
    (code: string) => {
      const value = code.trim();
      if (!value) return;
      const product = products.find((p) => p.barcode === value || p.sku.toLowerCase() === value.toLowerCase());
      if (!product) {
        toast(`No product found for "${value}"`, 'error');
        return;
      }
      if (add(product)) toast(`Added ${product.name}`, 'success');
    },
    [products, add, toast],
  );
}
