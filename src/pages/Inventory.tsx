import React, { useState } from 'react';
import { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { Plus, Search, Edit2, Trash2, X, Save, AlertCircle } from 'lucide-react';
import { formatSafeDate } from '../utils/formatters';

const DEFAULT_FORM: Omit<Product, 'id'> = {
  name: '',
  brand: '',
  unit: 'kg',
  quantity: 0,
  minQuantity: 5,
  expiryDate: '',
  price: 0,
  category: '',
};

const Inventory: React.FC = () => {
  const { t } = useLanguage();
  const { products, addProduct, updateProduct, deleteProduct } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [formData, setFormData] = useState<Omit<Product, 'id'>>(DEFAULT_FORM);
  const [formError, setFormError] = useState('');

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData(DEFAULT_FORM);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const sanitizedName = formData.name.trim();
    const sanitizedBrand = (formData.brand || '').trim().slice(0, 100);
    const sanitizedCategory = (formData.category || '').trim().slice(0, 100);
    const sanitizedUnit = (formData.unit || 'kg').trim().slice(0, 30);
    const sanitizedExpiry = (formData.expiryDate || '').trim().slice(0, 20);
    const price = Number(formData.price);
    const quantity = Number(formData.quantity);
    const minQuantity = Number(formData.minQuantity);

    if (!sanitizedName) {
      setFormError('Product name is required.');
      return;
    }
    if (sanitizedName.length > 120) {
      setFormError('Product name must be 120 characters or fewer.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Price must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 0) {
      setFormError('Quantity must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(minQuantity) || minQuantity < 0) {
      setFormError('Minimum quantity must be 0 or greater.');
      return;
    }

    const payload: Omit<Product, 'id'> = {
      name: sanitizedName,
      brand: sanitizedBrand,
      unit: sanitizedUnit,
      quantity,
      minQuantity,
      expiryDate: sanitizedExpiry,
      price,
      category: sanitizedCategory,
    };

    if (editingProduct?.id) {
      updateProduct(editingProduct.id, payload);
    } else {
      addProduct(payload);
    }

    setIsModalOpen(false);
    setEditingProduct(null);
    setFormData(DEFAULT_FORM);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      brand: product.brand || '',
      unit: product.unit || 'kg',
      quantity: product.quantity ?? 0,
      minQuantity: product.minQuantity ?? 5,
      expiryDate: product.expiryDate || '',
      price: product.price ?? 0,
      category: product.category || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const confirmDelete = () => {
    if (!deleteTarget?.id) return;
    deleteProduct(deleteTarget.id);
    setDeleteTarget(null);
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredProducts = products.filter(
    (p) =>
      (p.name || '').toLowerCase().includes(normalizedSearch) ||
      (p.brand || '').toLowerCase().includes(normalizedSearch) ||
      (p.category || '').toLowerCase().includes(normalizedSearch)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h2 className="text-3xl font-bold text-gray-900">{t('inventory')}</h2>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl font-bold shadow-lg shadow-green-200 hover:bg-green-700 transition-all active:scale-95"
        >
          <Plus size={20} />
          {t('addProduct')}
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          placeholder={t('search')}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-4 bg-white border border-gray-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
        />
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-dashed border-gray-200 text-center text-gray-400">
          {t('noData')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
            >
              <div className="flex justify-between items-start gap-2 mb-4">
                <div className="min-w-0">
                  <h3 className="text-xl font-bold text-gray-900 truncate">{product.name}</h3>
                  <p className="text-sm text-gray-500 font-medium truncate">
                    {product.brand || 'No Brand'}
                    {product.category ? ` • ${product.category}` : ''}
                  </p>
                </div>
                <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={() => handleEdit(product)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                    aria-label={`Edit ${product.name}`}
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(product)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    aria-label={`Delete ${product.name}`}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">{t('quantity')}</p>
                  <p className={`text-lg font-bold ${product.quantity <= product.minQuantity ? 'text-red-600' : 'text-gray-900'}`}>
                    {product.quantity} {product.unit}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">{t('price')}</p>
                  <p className="text-lg font-bold text-gray-900">₹{product.price}</p>
                </div>
              </div>

              {product.expiryDate && (
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
                  <AlertCircle size={14} />
                  <span>Expires: {formatSafeDate(product.expiryDate)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-green-50 shrink-0">
              <h3 className="text-xl font-bold text-green-800">
                {editingProduct ? 'Edit Product' : t('addProduct')}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-green-100 rounded-full text-green-800"
                aria-label="Close modal"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 md:p-8 space-y-6 overflow-y-auto">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">{t('productName')}</label>
                  <input
                    required
                    maxLength={120}
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">{t('brand')}</label>
                  <input
                    maxLength={100}
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Category</label>
                  <input
                    maxLength={100}
                    type="text"
                    placeholder="e.g., Seeds, Fertilizer"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">{t('unit')}</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  >
                    <option value="kg">kg</option>
                    <option value="liter">liter</option>
                    <option value="bag">bag</option>
                    <option value="packet">packet</option>
                    <option value="unit">unit</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">{t('price')}</label>
                  <input
                    required
                    min={0}
                    step="0.01"
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">{t('quantity')}</label>
                  <input
                    required
                    min={0}
                    step="any"
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">{t('minQuantity')}</label>
                  <input
                    required
                    min={0}
                    step="any"
                    type="number"
                    value={formData.minQuantity}
                    onChange={(e) => setFormData({ ...formData, minQuantity: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">{t('expiryDate')}</label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-6 py-4 border border-gray-200 text-gray-600 rounded-2xl font-bold hover:bg-gray-50 transition-colors"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-4 bg-green-600 text-white rounded-2xl font-bold shadow-lg shadow-green-100 hover:bg-green-700 transition-all flex items-center justify-center gap-2"
                >
                  <Save size={20} />
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 space-y-5 text-center">
            <h3 className="text-xl font-bold text-gray-900">Delete Product?</h3>
            <p className="text-sm text-gray-600">
              Remove <span className="font-bold">{deleteTarget.name}</span> from inventory? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
