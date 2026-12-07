import {
  defaultSettings,
  generateHistory,
  mockCategories,
  mockCustomers,
  mockEmployees,
  mockProducts,
} from '@/data';
import { makeId } from '@/utils/id';

import { newOrder, type AppState } from './reducer';

export function createInitialState(now = new Date()): AppState {
  const history = generateHistory(now);
  return {
    products: mockProducts,
    categories: mockCategories,
    customers: mockCustomers,
    employees: mockEmployees,
    transactions: history.transactions,
    movements: history.movements,
    settings: defaultSettings,
    currentOrder: newOrder(makeId('ord'), history.nextOrderNumber, now.toISOString()),
    heldOrders: [],
    nextOrderNumber: history.nextOrderNumber + 1,
    currentEmployeeId: 'emp_c1',
  };
}
