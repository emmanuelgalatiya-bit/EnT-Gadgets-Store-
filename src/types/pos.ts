import type { Timestamp } from 'firebase/firestore';

export type ProductCategory = 'cases' | 'chargers' | 'cables' | 'accessories';

export type PaymentMethod = 'cash' | 'airtel_money' | 'tnm_mpamba' | 'card';

export type SaleStatus = 'completed' | 'voided';

export type StockMovementType = 'sale' | 'restock' | 'adjustment' | 'void_restore';

export type AppView = 'pos' | 'inventory' | 'sales' | 'summary' | 'settings';

export interface StoreProfile {
  id: string;
  ownerId: string;
  storeName: string;
  location: string;
  phone: string;
  receiptFooter: string;
  nextReceiptSeq: number;
  seededDemo: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Product {
  id: string;
  ownerId: string;
  sku: string;
  name: string;
  category: ProductCategory;
  compatibleModel: string;
  costPriceMwk: number;
  sellingPriceMwk: number;
  stockQty: number;
  lowStockThreshold: number;
  imageUrl: string;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Sale {
  id: string;
  ownerId: string;
  receiptNumber: string;
  paymentMethod: PaymentMethod;
  paymentRef: string;
  customerName: string;
  subtotalMwk: number;
  discountMwk: number;
  totalMwk: number;
  totalCostMwk: number;
  amountTenderedMwk: number;
  changeDueMwk: number;
  itemCount: number;
  itemsSummary: string;
  status: SaleStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SaleItem {
  id: string;
  ownerId: string;
  saleId: string;
  productId: string;
  sku: string;
  productName: string;
  category: ProductCategory;
  quantity: number;
  unitPriceMwk: number;
  unitCostMwk: number;
  lineTotalMwk: number;
  createdAt?: Timestamp;
}

export interface StockMovement {
  id: string;
  ownerId: string;
  productId: string;
  productName: string;
  sku: string;
  type: StockMovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  note: string;
  saleId: string;
  createdAt?: Timestamp;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ProductFormInput {
  sku: string;
  name: string;
  category: ProductCategory;
  compatibleModel: string;
  costPriceMwk: number;
  sellingPriceMwk: number;
  stockQty: number;
  lowStockThreshold: number;
  imageUrl: string;
  active: boolean;
}
