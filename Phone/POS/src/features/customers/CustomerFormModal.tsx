import { useState } from 'react';

import { AppModal, Button, Input, useToast } from '@/components/ui';
import { useAppState, useDispatch } from '@/store';
import type { Customer } from '@/types';
import { makeId } from '@/utils/id';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Props {
  visible: boolean;
  customer: Customer | null;
  onClose: () => void;
}

/** Mounted only while open so each opening starts from the customer being edited. */
export function CustomerFormModal(props: Props) {
  return props.visible ? <CustomerForm {...props} /> : null;
}

function CustomerForm({ customer, onClose }: Props) {
  const { customers } = useAppState();
  const dispatch = useDispatch();
  const toast = useToast();
  const [name, setName] = useState(customer?.name ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [email, setEmail] = useState(customer?.email ?? '');
  const [notes, setNotes] = useState(customer?.notes ?? '');
  const [submitted, setSubmitted] = useState(false);

  const normalizedPhone = phone.replace(/\s/g, '');
  const errors = {
    name: !name.trim() ? 'Name is required' : null,
    phone: phone && !/^\+?\d{7,15}$/.test(normalizedPhone) ? 'Enter a valid phone number' : phone && customers.some((c) => c.id !== customer?.id && c.phone.replace(/\s/g, '') === normalizedPhone) ? 'Another customer has this number' : null,
    email: email && !EMAIL.test(email.trim()) ? 'Enter a valid email address' : null,
  };
  const valid = !errors.name && !errors.phone && !errors.email;

  const save = () => {
    setSubmitted(true);
    if (!valid) return;
    dispatch({
      type: 'customer/upsert',
      customer: {
        id: customer?.id ?? makeId('cus'),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        notes: notes.trim() || undefined,
        createdAt: customer?.createdAt ?? new Date().toISOString(),
      },
    });
    toast(customer ? 'Customer updated' : 'Customer added', 'success');
    onClose();
  };

  return (
    <AppModal
      visible
      onClose={onClose}
      title={customer ? 'Edit customer' : 'Add customer'}
      size="sm"
      footer={
        <>
          <Button label="Cancel" variant="outline" onPress={onClose} />
          <Button label={customer ? 'Save changes' : 'Add customer'} onPress={save} />
        </>
      }
    >
      <Input label="Full name" required value={name} onChangeText={setName} error={submitted ? errors.name : null} autoFocus />
      <Input label="Contact number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+673 ..." error={phone ? errors.phone : null} />
      <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="name@example.com" error={email ? errors.email : null} />
      <Input label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Preferences, allergies, etc." />
    </AppModal>
  );
}
