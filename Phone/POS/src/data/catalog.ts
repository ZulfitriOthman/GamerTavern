import type { Category, Product } from '@/types';

export const mockCategories: Category[] = [
  { id: 'cat_coffee', name: 'Coffee', icon: 'cafe-outline', color: '#92400E', status: 'active' },
  { id: 'cat_tea', name: 'Tea & Specialty', icon: 'leaf-outline', color: '#15803D', status: 'active' },
  { id: 'cat_cold', name: 'Cold Drinks', icon: 'snow-outline', color: '#0891B2', status: 'active' },
  { id: 'cat_bakery', name: 'Bakery', icon: 'pizza-outline', color: '#D97706', status: 'active' },
  { id: 'cat_meals', name: 'Meals', icon: 'restaurant-outline', color: '#DC2626', status: 'active' },
  { id: 'cat_snacks', name: 'Snacks', icon: 'ice-cream-outline', color: '#DB2777', status: 'active' },
  { id: 'cat_retail', name: 'Retail', icon: 'bag-handle-outline', color: '#7C3AED', status: 'active' },
];

type Seed = [id: string, name: string, categoryId: string, price: number, cost: number, stock: number, low?: number, status?: 'inactive'];

const seeds: Seed[] = [
  ['p_americano', 'Americano', 'cat_coffee', 450, 120, 180],
  ['p_latte', 'Caffè Latte', 'cat_coffee', 550, 170, 160],
  ['p_cappuccino', 'Cappuccino', 'cat_coffee', 550, 165, 150],
  ['p_flatwhite', 'Flat White', 'cat_coffee', 600, 180, 8, 15],
  ['p_mocha', 'Mocha', 'cat_coffee', 650, 210, 120],
  ['p_kopio', 'Kopi O', 'cat_coffee', 250, 60, 200],
  ['p_tehtarik', 'Teh Tarik', 'cat_tea', 300, 80, 220],
  ['p_matcha', 'Matcha Latte', 'cat_tea', 700, 260, 6, 12],
  ['p_chai', 'Masala Chai', 'cat_tea', 550, 170, 90],
  ['p_lemontea', 'Iced Lemon Tea', 'cat_cold', 350, 90, 140],
  ['p_icedlatte', 'Iced Latte', 'cat_cold', 600, 185, 130],
  ['p_smoothie', 'Mango Smoothie', 'cat_cold', 750, 300, 0, 10],
  ['p_water', 'Mineral Water', 'cat_cold', 150, 50, 240],
  ['p_croissant', 'Butter Croissant', 'cat_bakery', 400, 150, 24, 10],
  ['p_muffin', 'Blueberry Muffin', 'cat_bakery', 450, 160, 9, 10],
  ['p_banana', 'Banana Bread', 'cat_bakery', 400, 130, 30],
  ['p_cheesecake', 'Burnt Cheesecake', 'cat_bakery', 850, 340, 14, 6],
  ['p_nasikatok', 'Nasi Katok', 'cat_meals', 300, 140, 60, 15],
  ['p_nasilemak', 'Nasi Lemak Ayam', 'cat_meals', 650, 290, 45, 10],
  ['p_sandwich', 'Chicken Club Sandwich', 'cat_meals', 900, 380, 25, 8],
  ['p_pasta', 'Aglio Olio Pasta', 'cat_meals', 1100, 420, 0, 5],
  ['p_kuih', 'Kuih Mor (6 pcs)', 'cat_snacks', 350, 120, 40],
  ['p_cookie', 'Chocolate Chip Cookie', 'cat_snacks', 250, 80, 75],
  ['p_chips', 'Cassava Chips', 'cat_snacks', 300, 110, 4, 10],
  ['p_beans', 'House Blend Beans 250g', 'cat_retail', 1800, 900, 22, 5],
  ['p_tumbler', 'Insulated Tumbler', 'cat_retail', 2500, 1100, 12, 4],
  ['p_totebag', 'Canvas Tote Bag', 'cat_retail', 1500, 550, 18, 5],
  ['p_dripbag', 'Drip Bag Coffee (5 pack)', 'cat_retail', 1200, 520, 0, 5, 'inactive'],
];

export const mockProducts: Product[] = seeds.map(([id, name, categoryId, price, cost, stock, low = 10, status], i) => ({
  id,
  name,
  categoryId,
  price,
  cost,
  stock,
  lowStockThreshold: low,
  status: status ?? 'active',
  sku: `SKU-${String(1001 + i)}`,
  barcode: `955${String(1000000 + i * 7919).padStart(9, '0')}${i % 10}`,
}));
