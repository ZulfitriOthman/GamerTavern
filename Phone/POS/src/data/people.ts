import type { Customer, Employee } from '@/types';

// All people below are fictional. Emails use the reserved example.com domain.

export const mockEmployees: Employee[] = [
  { id: 'emp_owner', name: 'Hafiz Rahman', email: 'hafiz@example.com', phone: '+673 712 0001', role: 'owner', status: 'active', joinedAt: '2023-01-09T00:00:00.000Z' },
  { id: 'emp_admin', name: 'Siti Aminah', email: 'siti@example.com', phone: '+673 712 0002', role: 'admin', status: 'active', joinedAt: '2023-03-14T00:00:00.000Z' },
  { id: 'emp_mgr', name: 'Daniel Lim', email: 'daniel@example.com', phone: '+673 712 0003', role: 'manager', status: 'active', joinedAt: '2023-06-01T00:00:00.000Z' },
  { id: 'emp_c1', name: 'Nurul Huda', email: 'nurul@example.com', phone: '+673 712 0004', role: 'cashier', status: 'active', joinedAt: '2024-02-19T00:00:00.000Z' },
  { id: 'emp_c2', name: 'Arif Yusof', email: 'arif@example.com', phone: '+673 712 0005', role: 'cashier', status: 'active', joinedAt: '2024-08-05T00:00:00.000Z' },
  { id: 'emp_c3', name: 'Mei Ling Tan', email: 'meiling@example.com', phone: '+673 712 0006', role: 'cashier', status: 'inactive', joinedAt: '2024-11-11T00:00:00.000Z' },
];

export const mockCustomers: Customer[] = [
  { id: 'cus_1', name: 'Aisyah Kamal', phone: '+673 823 4410', email: 'aisyah.k@example.com', createdAt: '2025-02-11T00:00:00.000Z' },
  { id: 'cus_2', name: 'Brandon Chua', phone: '+673 871 2093', email: 'brandon.c@example.com', createdAt: '2025-04-02T00:00:00.000Z' },
  { id: 'cus_3', name: 'Farah Idris', phone: '+673 728 6651', email: 'farah.i@example.com', createdAt: '2025-05-20T00:00:00.000Z', notes: 'Prefers oat milk.' },
  { id: 'cus_4', name: 'Jason Wong', phone: '+673 889 1307', email: 'jason.w@example.com', createdAt: '2025-06-08T00:00:00.000Z' },
  { id: 'cus_5', name: 'Khairul Azmi', phone: '+673 715 9982', email: 'khairul.a@example.com', createdAt: '2025-07-15T00:00:00.000Z' },
  { id: 'cus_6', name: 'Lina Osman', phone: '+673 862 4471', email: 'lina.o@example.com', createdAt: '2025-09-01T00:00:00.000Z' },
  { id: 'cus_7', name: 'Marcus Teo', phone: '+673 730 5128', email: 'marcus.t@example.com', createdAt: '2025-10-23T00:00:00.000Z' },
  { id: 'cus_8', name: 'Nadia Hamid', phone: '+673 896 3345', email: 'nadia.h@example.com', createdAt: '2026-01-17T00:00:00.000Z' },
];
