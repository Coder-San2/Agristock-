import React, { useState } from 'react';
import { Customer } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { Search, User, Phone, Calendar, TrendingUp, ChevronRight, Star } from 'lucide-react';
import { analyzeCustomerData } from '../services/aiService';
import { formatSafeDate } from '../utils/formatters';
import ReactMarkdown from 'react-markdown';

const Customers: React.FC = () => {
  const { t } = useLanguage();
  const { customers, getCustomerPurchases } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [aiError, setAiError] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  const selectedCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId) || null
    : null;
  const purchaseHistory = selectedCustomer?.id ? getCustomerPurchases(selectedCustomer.id) : [];

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomerId(customer.id || null);
    setAiAnalysis('');
    setAiError('');
  };

  const handleAiAnalysis = async () => {
    if (!selectedCustomer) return;
    setLoadingAi(true);
    setAiError('');
    try {
      const analysis = await analyzeCustomerData(selectedCustomer, purchaseHistory);
      setAiAnalysis(analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to analyze customer data.');
    } finally {
      setLoadingAi(false);
    }
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredCustomers = customers.filter(
    (c) =>
      (c.name || '').toLowerCase().includes(normalizedSearch) ||
      (c.phone || '').includes(searchTerm.trim())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:h-[calc(100vh-120px)] min-h-0">
      {/* Customer List */}
      <div className="lg:col-span-1 flex flex-col space-y-6 min-h-0">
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

        <div className="flex-1 overflow-y-auto pr-2 space-y-3 min-h-0">
          {filteredCustomers.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-dashed border-gray-200 text-center text-gray-400 text-sm">
              {t('noData')}
            </div>
          ) : (
            filteredCustomers.map((customer) => (
              <button
                key={customer.id}
                onClick={() => handleSelectCustomer(customer)}
                className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between group ${
                  selectedCustomer?.id === customer.id
                    ? 'bg-green-50 border-green-200 shadow-sm'
                    : 'bg-white border-gray-100 hover:border-green-300'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`p-3 rounded-xl shrink-0 ${
                      customer.isLoyal ? 'bg-yellow-50 text-yellow-600' : 'bg-gray-50 text-gray-400'
                    }`}
                  >
                    <User size={20} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-gray-900 flex items-center gap-2 truncate">
                      <span className="truncate">{customer.name}</span>
                      {customer.isLoyal && <Star size={14} className="fill-yellow-400 text-yellow-400 shrink-0" />}
                    </h4>
                    <p className="text-xs text-gray-500 truncate">{customer.phone || 'No Phone'}</p>
                  </div>
                </div>
                <ChevronRight
                  size={18}
                  className={`transition-transform shrink-0 ${
                    selectedCustomer?.id === customer.id ? 'translate-x-1 text-green-600' : 'text-gray-300'
                  }`}
                />
              </button>
            ))
          )}
        </div>
      </div>

      {/* Customer Details & History */}
      <div className="lg:col-span-2 flex flex-col space-y-6 overflow-hidden min-h-0">
        {selectedCustomer ? (
          <>
            {/* Profile Header */}
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-wrap gap-6 items-center shrink-0">
              <div className="w-20 h-20 bg-green-100 rounded-3xl flex items-center justify-center text-green-700 shrink-0">
                <User size={40} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-2xl font-bold text-gray-900 truncate">{selectedCustomer.name}</h3>
                  {selectedCustomer.isLoyal && (
                    <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-xs font-bold rounded-full uppercase tracking-wider">
                      {t('loyal')}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-6 mt-2 text-gray-500 text-sm">
                  <span className="flex items-center gap-1">
                    <Phone size={14} /> {selectedCustomer.phone || 'N/A'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar size={14} /> Last: {formatSafeDate(selectedCustomer.lastPurchaseDate, 'Never')}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Total Spent</p>
                <p className="text-3xl font-bold text-green-700">
                  ₹{(selectedCustomer.totalSpent || 0).toLocaleString()}
                </p>
              </div>
            </div>

            {/* AI Analysis & History Panels */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-hidden min-h-0">
              {/* AI Insights */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col min-h-0">
                <div className="flex justify-between items-center mb-4 shrink-0">
                  <h4 className="font-bold text-gray-900 flex items-center gap-2">
                    <TrendingUp size={18} className="text-green-600" />
                    {t('aiInsights')}
                  </h4>
                  <button
                    onClick={handleAiAnalysis}
                    disabled={loadingAi}
                    className="text-xs font-bold text-green-600 hover:text-green-700 uppercase tracking-wider disabled:opacity-50"
                  >
                    {loadingAi ? 'Analyzing...' : 'Analyze'}
                  </button>
                </div>
                {aiError && (
                  <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                    {aiError}
                  </div>
                )}
                <div className="flex-1 overflow-y-auto bg-gray-50 rounded-2xl p-4 prose prose-sm prose-green max-w-none min-h-0">
                  {aiAnalysis ? (
                    <ReactMarkdown>{aiAnalysis}</ReactMarkdown>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400 italic py-8">
                      <TrendingUp size={32} className="mb-2 opacity-20" />
                      <p className="text-xs">Click analyze to get AI insights</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Purchase History */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col min-h-0">
                <h4 className="font-bold text-gray-900 mb-4 shrink-0">{t('salesRegistry')}</h4>
                <div className="flex-1 overflow-y-auto space-y-3 min-h-0">
                  {purchaseHistory.length === 0 ? (
                    <p className="text-center py-12 text-gray-400 italic">{t('noData')}</p>
                  ) : (
                    purchaseHistory.map((sale) => (
                      <div key={sale.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs font-bold text-gray-400">{formatSafeDate(sale.timestamp)}</span>
                          <span className="font-bold text-green-700">₹{sale.finalAmount || 0}</span>
                        </div>
                        <div className="space-y-1">
                          {(sale.items || []).map((item, idx) => (
                            <div key={idx} className="text-xs text-gray-600 flex justify-between gap-2">
                              <span className="truncate">
                                {item.productName} x {item.quantity}
                              </span>
                              <span className="shrink-0">₹{item.total}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 bg-white rounded-3xl border border-dashed border-gray-200 p-12">
            <User size={64} className="mb-4 opacity-10" />
            <p className="text-lg font-medium">Select a customer to view details</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Customers;
