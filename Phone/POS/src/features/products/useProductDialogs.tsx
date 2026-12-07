import { useState } from 'react';

import { ConfirmDialog, useToast } from '@/components/ui';
import { useDispatch } from '@/store';
import type { Product } from '@/types';

import { ProductFormModal } from './ProductFormModal';

/** Add / edit / delete / activate flows for products, shared by the list and detail screens. */
export function useProductDialogs(options: { onDeleted?: () => void } = {}) {
  const dispatch = useDispatch();
  const toast = useToast();
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p: Product) => {
    setEditing(p);
    setFormOpen(true);
  };
  const toggleStatus = (p: Product) => {
    const status = p.status === 'active' ? 'inactive' : 'active';
    dispatch({ type: 'product/setStatus', productId: p.id, status });
    toast(`${p.name} ${status === 'active' ? 'activated' : 'deactivated'}`, 'success');
  };

  const elements = (
    <>
      <ProductFormModal
        visible={formOpen}
        product={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(p) => toast(editing ? `${p.name} updated` : `${p.name} added`, 'success')}
      />
      <ConfirmDialog
        visible={!!deleting}
        title={`Delete ${deleting?.name ?? 'product'}?`}
        message="The product will be removed from the catalogue and any open order. Past transactions keep their records. This cannot be undone."
        confirmLabel="Delete product"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            dispatch({ type: 'product/delete', productId: deleting.id });
            toast(`${deleting.name} deleted`, 'success');
            options.onDeleted?.();
          }
          setDeleting(null);
        }}
      />
    </>
  );

  return { openCreate, openEdit, confirmDelete: setDeleting, toggleStatus, elements };
}
