/** Monetary amount in integer minor units (sen). BND 12.50 is stored as 1250. */
export type Cents = number;
export type ID = string;
/** ISO-8601 timestamp string. */
export type ISODate = string;

export type RecordStatus = 'active' | 'inactive';

export type PaymentMethod = 'cash' | 'card' | 'qr' | 'bank';

export interface Category {
  id: ID;
  name: string;
  /** Ionicons glyph name. */
  icon: string;
  color: string;
  status: RecordStatus;
}

export interface Product {
  id: ID;
  name: string;
  sku: string;
  barcode: string;
  categoryId: ID;
  price: Cents;
  cost: Cents;
  stock: number;
  lowStockThreshold: number;
  status: RecordStatus;
  description?: string;
  /** Optional remote or local image. When absent, a category-tinted placeholder is shown. */
  imageUri?: string;
}

export interface CartLine {
  productId: ID;
  name: string;
  unitPrice: Cents;
  quantity: number;
}

export type Discount =
  | { type: 'percent'; /** basis points: 1000 = 10% */ value: number }
  | { type: 'amount'; value: Cents };

export interface Order {
  id: ID;
  number: number;
  lines: CartLine[];
  customerId: ID | null;
  discount: Discount | null;
  createdAt: ISODate;
}

export interface HeldOrder extends Order {
  heldAt: ISODate;
}

export interface Tender {
  method: PaymentMethod;
  amount: Cents;
}

export type TransactionStatus = 'completed' | 'refunded' | 'voided';

export interface TransactionLine {
  productId: ID;
  name: string;
  quantity: number;
  unitPrice: Cents;
  unitCost: Cents;
  categoryId: ID;
}

export interface Transaction {
  id: ID;
  reference: string;
  orderNumber: number;
  createdAt: ISODate;
  cashierId: ID;
  customerId: ID | null;
  lines: TransactionLine[];
  subtotal: Cents;
  discount: Cents;
  tax: Cents;
  total: Cents;
  tenders: Tender[];
  paymentMethod: PaymentMethod | 'split';
  amountPaid: Cents;
  change: Cents;
  status: TransactionStatus;
}

export interface Customer {
  id: ID;
  name: string;
  phone: string;
  email: string;
  createdAt: ISODate;
  notes?: string;
}

export type Role = 'owner' | 'admin' | 'manager' | 'cashier';

export interface Employee {
  id: ID;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: RecordStatus;
  joinedAt: ISODate;
}

export type MovementType = 'sale' | 'refund' | 'stock_in' | 'stock_out' | 'adjustment';

export interface StockMovement {
  id: ID;
  productId: ID;
  type: MovementType;
  /** Signed change in units. */
  quantity: number;
  balanceAfter: number;
  reason: string;
  createdAt: ISODate;
  employeeId: ID;
}

export interface Settings {
  businessName: string;
  businessPhone: string;
  businessEmail: string;
  businessAddress: string;
  registrationNo: string;
  currency: 'BND';
  receiptHeader: string;
  receiptFooter: string;
  receiptShowLogo: boolean;
  receiptShowCustomer: boolean;
  receiptShowCashier: boolean;
  paymentMethods: Record<PaymentMethod, boolean>;
  splitPaymentEnabled: boolean;
  taxEnabled: boolean;
  taxName: string;
  /** basis points: 800 = 8% */
  taxRateBp: number;
  appearance: 'light' | 'dark' | 'system';
  language: 'en' | 'ms';
  printerEnabled: boolean;
  printerPaperWidth: '58mm' | '80mm';
  printerAutoPrint: boolean;
  scannerEnabled: boolean;
  scannerMode: 'keyboard' | 'camera';
  scannerSuffix: 'enter' | 'tab' | 'none';
}

export interface OrderTotals {
  itemCount: number;
  subtotal: Cents;
  discount: Cents;
  taxable: Cents;
  tax: Cents;
  total: Cents;
}
