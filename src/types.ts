export interface Product {
  id?: string;
  name: string;
  brand?: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  expiryDate?: string;
  price: number;
  category?: string;
}

export interface Customer {
  id?: string;
  name: string;
  phone: string;
  isLoyal: boolean;
  totalSpent: number;
  lastPurchaseDate?: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  total: number;
}

export interface Sale {
  id?: string;
  customerId?: string;
  customerName: string;
  items: SaleItem[];
  totalAmount: number;
  discount: number;
  finalAmount: number;
  timestamp: string;
}

export type Language = 'en' | 'hi' | 'mr';
