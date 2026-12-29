import React, { useState } from 'react';
import { Product, Customer, SaleItem } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { Search, Plus, Minus, Trash2, Receipt, CheckCircle2, AlertCircle } from 'lucide-react';

const Billing: React.FC = () => {
  const { t } = useLanguage();
  const { products, customers, processCheckout } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [discount, setDiscount] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');

  const addToCart = (product: Product) => {
    if (!product.id || product.quantity <= 0) return;
    setError('');

    const existing = cart.find((item) => item.productId === product.id);
    if (existing) {
      if (existing.quantity >= product.quantity) {
        setError(`Only ${product.quantity} ${product.unit} of ${product.name} available in stock.`);
        return;
      }
      setCart(
        cart.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          productId: product.id,
          productName: product.name,
          quantity: 1,
          price: product.price,
          total: product.price,
        },
      ]);
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    setError('');
    const product = products.find((p) => p.id === productId);
    const maxStock = product?.quantity ?? Infinity;

    setCart(
      cart.map((item) => {
        if (item.productId === productId) {
          const desired = item.quantity + delta;
          if (desired > maxStock) {
            setError(`Only ${maxStock} ${product?.unit || 'units'} of ${item.productName} available in stock.`);
            return item;
          }
          const newQty = Math.max(1, desired);
          return { ...item, quantity: newQty, total: newQty * item.price };
        }
        return item;
      })
    );
  };

  const removeFromCart = (productId: string) => {
    setError('');
    setCart(cart.filter((item) => item.productId !== productId));
  };

  const totalAmount = cart.reduce((acc, item) => acc + item.total, 0);
  const safeDiscount = Number.isFinite(discount)
    ? Math.min(Math.max(0, discount), totalAmount)
    : 0;
  const finalAmount = Math.max(0, totalAmount - safeDiscount);

  const handleCheckout = () => {
    if (cart.length === 0 || showSuccess) return;
    setError('');

    if (discount < 0 || discount > totalAmount) {
      setError('Discount must be between 0 and the total amount.');
      return;
    }

    try {
      processCheckout({
        cart,
        selectedCustomerId: selectedCustomer?.id,
        newCustomerName: !selectedCustomer ? customerSearch : undefined,
        discount: safeDiscount,
      });

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setCart([]);
        setSelectedCustomer(null);
        setCustomerSearch('');
        setDiscount(0);
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
    }
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredProducts = products.filter(
    (p) => (p.name || '').toLowerCase().includes(normalizedSearch) && (p.quantity ?? 0) > 0
  );

  const normalizedCustomerSearch = customerSearch.trim().toLowerCase();
  const filteredCustomers = customers.filter(
    (c) =>
      (c.name || '').toLowerCase().includes(normalizedCustomerSearch) ||
      (c.phone || '').includes(customerSearch.trim())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:h-[calc(100vh-120px)] min-h-0">
      {/* Product Selection */}
      <div className="lg:col-span-2 flex flex-col space-y-6 min-h-0">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm font-medium flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="relative shrink-0">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder={t('search')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white border border-gray-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-green-500 outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-2 min-h-0">
          {filteredProducts.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-dashed border-gray-200 text-center text-gray-400">
              {t('noData')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="bg-white p-4 rounded-2xl border border-gray-100 text-left hover:border-green-500 hover:shadow-md transition-all group"
                >
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <h4 className="font-bold text-gray-900 truncate">{product.name}</h4>
                    <span className="text-green-600 font-bold shrink-0">₹{product.price}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <span className="truncate">{product.brand || 'No Brand'}</span>
                    <span className="bg-gray-100 px-2 py-1 rounded-full shrink-0">
                      {product.quantity} {product.unit} left
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cart & Checkout */}
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 flex flex-col overflow-hidden min-h-0">
        <div className="p-6 bg-green-50 border-b border-green-100 shrink-0">
          <h3 className="text-xl font-bold text-green-800 flex items-center gap-2">
            <Receipt size={24} />
            {t('billing')}
          </h3>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 min-h-0">
          {/* Customer Selection */}
          <div className="space-y-2 relative">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('customerName')}</label>
            <div className="relative">
              <input
                type="text"
                maxLength={120}
                value={selectedCustomer ? selectedCustomer.name : customerSearch}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  setSelectedCustomer(null);
                }}
                placeholder="Search or enter name..."
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
              />
              {customerSearch.trim() && !selectedCustomer && filteredCustomers.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white border border-gray-100 rounded-xl shadow-xl z-10 mt-1 max-h-40 overflow-y-auto">
                  {filteredCustomers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(c);
                        setCustomerSearch('');
                        if (c.isLoyal && totalAmount > 0) {
                          setDiscount(Math.min(50, totalAmount));
                        }
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-green-50 border-b border-gray-50 last:border-0 flex justify-between items-center"
                    >
                      <span className="truncate">{c.name}</span>
                      {c.isLoyal && (
                        <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-1 rounded-full shrink-0">
                          {t('loyal')}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cart Items */}
          <div className="space-y-4">
            {cart.length === 0 ? (
              <div className="text-center py-12 text-gray-400 italic">{t('noData')}</div>
            ) : (
              cart.map((item) => (
                <div key={item.productId} className="flex justify-between items-center gap-2 group">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 truncate">{item.productName}</p>
                    <p className="text-xs text-gray-500">
                      ₹{item.price} x {item.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center bg-gray-50 rounded-lg p-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, -1)}
                        className="p-1 hover:text-green-600"
                        aria-label={`Decrease quantity of ${item.productName}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center font-bold text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, 1)}
                        className="p-1 hover:text-green-600"
                        aria-label={`Increase quantity of ${item.productName}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="text-red-400 hover:text-red-600 p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity"
                      aria-label={`Remove ${item.productName}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Summary & Checkout */}
        <div className="p-6 bg-gray-50 border-t border-gray-100 space-y-4 shrink-0">
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>{t('total')}</span>
              <span>₹{totalAmount}</span>
            </div>
            <div className="flex justify-between items-center text-sm text-gray-600">
              <span>{t('discount')}</span>
              <input
                type="number"
                min={0}
                max={totalAmount}
                step="0.01"
                value={discount}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDiscount(Number.isFinite(val) ? Math.max(0, val) : 0);
                }}
                className="w-24 px-2 py-1 bg-white border border-gray-200 rounded text-right focus:ring-1 focus:ring-green-500 outline-none"
              />
            </div>
            <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t border-gray-200">
              <span>{t('finalAmount')}</span>
              <span className="text-green-700">₹{finalAmount}</span>
            </div>
          </div>

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || showSuccess}
            className={`w-full py-4 rounded-2xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
              showSuccess ? 'bg-green-500' : 'bg-green-600 hover:bg-green-700 active:scale-95 disabled:opacity-50'
            }`}
          >
            {showSuccess ? (
              <>
                <CheckCircle2 size={24} /> Success!
              </>
            ) : (
              <>
                <Receipt size={24} /> {t('generateBill')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Billing;
