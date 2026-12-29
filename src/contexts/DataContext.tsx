import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Product, Customer, Sale, SaleItem } from '../types';

const STORAGE_KEYS = {
  products: 'agristock_products_v1',
  customers: 'agristock_customers_v1',
  sales: 'agristock_sales_v1',
};

const generateId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
};

const readStorage = <T,>(key: string): T[] => {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStorage = <T,>(key: string, value: T[]) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors silently; state still reflects changes in memory
  }
};

export interface CheckoutInput {
  cart: SaleItem[];
  selectedCustomerId?: string;
  newCustomerName?: string;
  discount: number;
}

interface DataContextType {
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, product: Omit<Product, 'id'>) => void;
  deleteProduct: (id: string) => void;
  getCustomerPurchases: (customerId: string) => Sale[];
  processCheckout: (input: CheckoutInput) => Sale;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() => readStorage<Product>(STORAGE_KEYS.products));
  const [customers, setCustomers] = useState<Customer[]>(() => readStorage<Customer>(STORAGE_KEYS.customers));
  const [sales, setSales] = useState<Sale[]>(() => readStorage<Sale>(STORAGE_KEYS.sales));

  useEffect(() => {
    writeStorage(STORAGE_KEYS.products, products);
  }, [products]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.customers, customers);
  }, [customers]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.sales, sales);
  }, [sales]);

  const addProduct = useCallback((product: Omit<Product, 'id'>) => {
    const created: Product = { ...product, id: generateId() };
    setProducts((prev) => [created, ...prev]);
  }, []);

  const updateProduct = useCallback((id: string, product: Omit<Product, 'id'>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...product, id } : p)));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const getCustomerPurchases = useCallback(
    (customerId: string) => {
      return sales
        .filter((s) => s.customerId === customerId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    },
    [sales]
  );

  const processCheckout = useCallback(
    ({ cart, selectedCustomerId, newCustomerName, discount }: CheckoutInput): Sale => {
      if (cart.length === 0) {
        throw new Error('Your cart is empty.');
      }

      // Validate live stock before modifying anything
      for (const item of cart) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) {
          throw new Error(`Product "${item.productName}" no longer exists in inventory.`);
        }
        if (product.quantity < item.quantity) {
          throw new Error(`Insufficient stock for "${item.productName}". Available: ${product.quantity}.`);
        }
      }

      const totalAmount = cart.reduce((acc, item) => acc + item.total, 0);
      const safeDiscount = Number.isFinite(discount)
        ? Math.min(Math.max(0, discount), totalAmount)
        : 0;
      const finalAmount = Math.max(0, totalAmount - safeDiscount);
      const timestamp = new Date().toISOString();

      let targetCustomerId: string | undefined;
      let customerName = 'Guest';

      const existingCustomer = selectedCustomerId
        ? customers.find((c) => c.id === selectedCustomerId)
        : undefined;
      const trimmedNewName = (newCustomerName || '').trim().slice(0, 120);

      if (existingCustomer?.id) {
        targetCustomerId = existingCustomer.id;
        customerName = existingCustomer.name;
        setCustomers((prev) =>
          prev.map((c) => {
            if (c.id !== existingCustomer.id) return c;
            const nextSpent = Number(c.totalSpent ?? 0) + finalAmount;
            return {
              ...c,
              totalSpent: nextSpent,
              lastPurchaseDate: timestamp,
              isLoyal: nextSpent > 5000,
            };
          })
        );
      } else if (trimmedNewName) {
        const newId = generateId();
        targetCustomerId = newId;
        customerName = trimmedNewName;
        const createdCustomer: Customer = {
          id: newId,
          name: trimmedNewName,
          phone: '',
          totalSpent: finalAmount,
          lastPurchaseDate: timestamp,
          isLoyal: finalAmount > 5000,
        };
        setCustomers((prev) => [createdCustomer, ...prev]);
      }

      const newSale: Sale = {
        id: generateId(),
        ...(targetCustomerId ? { customerId: targetCustomerId } : {}),
        customerName,
        items: cart.map((item) => ({ ...item })),
        totalAmount,
        discount: safeDiscount,
        finalAmount,
        timestamp,
      };

      setProducts((prev) =>
        prev.map((p) => {
          const sold = cart.find((item) => item.productId === p.id);
          if (!sold) return p;
          return { ...p, quantity: Math.max(0, p.quantity - sold.quantity) };
        })
      );

      setSales((prev) => [newSale, ...prev]);
      return newSale;
    },
    [products, customers]
  );

  return (
    <DataContext.Provider
      value={{
        products,
        customers,
        sales,
        addProduct,
        updateProduct,
        deleteProduct,
        getCustomerPurchases,
        processCheckout,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within DataProvider');
  return context;
};
