import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { AlertCircle, TrendingUp, Users, PackageSearch } from 'lucide-react';
import { analyzeStockTrends } from '../services/aiService';
import ReactMarkdown from 'react-markdown';

const Dashboard: React.FC = () => {
  const { t } = useLanguage();
  const { products, sales, customers } = useData();
  const [aiInsights, setAiInsights] = useState<string>('');
  const [aiError, setAiError] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  const outOfStockProducts = products.filter((p) => (p.quantity ?? 0) === 0);
  const lowStockProducts = products.filter(
    (p) => (p.quantity ?? 0) > 0 && (p.quantity ?? 0) <= (p.minQuantity ?? 0)
  );
  const totalRevenue = sales.reduce((acc, sale) => acc + (sale.finalAmount || 0), 0);

  const handleGetAiInsights = async () => {
    setLoadingAi(true);
    setAiError('');
    try {
      const insights = await analyzeStockTrends(products, sales);
      setAiInsights(insights);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'Unable to analyze stock trends.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t('dashboard')}</h2>
          <p className="text-gray-500 mt-1">Welcome back, Shopkeeper!</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Today's Date</p>
          <p className="text-lg font-bold text-green-700">{new Date().toLocaleDateString()}</p>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <TrendingUp size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{t('totalSales')}</p>
              <p className="text-2xl font-bold text-gray-900">₹{totalRevenue.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Users size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{t('customers')}</p>
              <p className="text-2xl font-bold text-gray-900">{customers.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
              <AlertCircle size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{t('lowStock')}</p>
              <p className="text-2xl font-bold text-gray-900">{lowStockProducts.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-red-50 text-red-600 rounded-xl">
              <PackageSearch size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{t('outOfStock')}</p>
              <p className="text-2xl font-bold text-gray-900">{outOfStockProducts.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Alerts Section */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <AlertCircle size={20} className="text-red-500" />
              {t('stockAlerts')}
            </h3>
            <div className="space-y-4">
              {lowStockProducts.length === 0 && outOfStockProducts.length === 0 ? (
                <p className="text-gray-500 text-sm italic">{t('noData')}</p>
              ) : (
                <>
                  {outOfStockProducts.map((p) => (
                    <div key={p.id} className="p-3 bg-red-50 border border-red-100 rounded-xl flex justify-between items-center gap-2">
                      <span className="font-medium text-red-700 truncate">{p.name}</span>
                      <span className="text-xs font-bold uppercase bg-red-200 text-red-800 px-2 py-1 rounded-full shrink-0">
                        {t('outOfStock')}
                      </span>
                    </div>
                  ))}
                  {lowStockProducts.map((p) => (
                    <div key={p.id} className="p-3 bg-orange-50 border border-orange-100 rounded-xl flex justify-between items-center gap-2">
                      <span className="font-medium text-orange-700 truncate">{p.name}</span>
                      <span className="text-xs font-bold text-orange-800 shrink-0">
                        {p.quantity} {p.unit} left
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>

        {/* AI Insights Section */}
        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp size={20} className="text-green-600" />
                {t('aiInsights')}
              </h3>
              <button
                onClick={handleGetAiInsights}
                disabled={loadingAi}
                className="px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {loadingAi ? 'Analyzing...' : 'Refresh Insights'}
              </button>
            </div>

            {aiError && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                {aiError}
              </div>
            )}

            <div className="prose prose-green max-w-none">
              {aiInsights ? (
                <div className="bg-gray-50 p-6 rounded-xl border border-gray-100">
                  <ReactMarkdown>{aiInsights}</ReactMarkdown>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <TrendingUp size={48} className="mb-4 opacity-20" />
                  <p>{t('noData')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
