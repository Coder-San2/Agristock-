import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { Download, Calendar, FileText, TrendingUp } from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, isWithinInterval } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { parseSafeDate, formatSafeDate, escapeCsvCell } from '../utils/formatters';

const Reports: React.FC = () => {
  const { t } = useLanguage();
  const { sales } = useData();
  const [filter, setFilter] = useState<'all' | 'month' | 'year'>('all');

  const sortedSales = [...sales].sort(
    (a, b) => (parseSafeDate(b.timestamp)?.getTime() || 0) - (parseSafeDate(a.timestamp)?.getTime() || 0)
  );

  const now = new Date();
  const filteredSales = sortedSales.filter((sale) => {
    const date = parseSafeDate(sale.timestamp);
    if (!date) return filter === 'all';
    if (filter === 'month') {
      return isWithinInterval(date, { start: startOfMonth(now), end: endOfMonth(now) });
    }
    if (filter === 'year') {
      return isWithinInterval(date, { start: startOfYear(now), end: endOfYear(now) });
    }
    return true;
  });

  const totalRevenue = filteredSales.reduce((acc, sale) => acc + (sale.finalAmount || 0), 0);
  const totalTransactions = filteredSales.length;

  const chartData = filteredSales
    .reduce<{ name: string; value: number }[]>((acc, sale) => {
      const date = parseSafeDate(sale.timestamp);
      if (!date) return acc;
      const label =
        filter === 'year'
          ? format(date, 'MMM')
          : filter === 'all'
            ? format(date, 'MMM yyyy')
            : format(date, 'dd MMM');
      const existing = acc.find((d) => d.name === label);
      if (existing) {
        existing.value += sale.finalAmount || 0;
      } else {
        acc.push({ name: label, value: sale.finalAmount || 0 });
      }
      return acc;
    }, [])
    .reverse();

  const exportData = () => {
    if (filteredSales.length === 0) return;

    const header = ['Date', 'Customer', 'Total', 'Discount', 'Final Amount'].map(escapeCsvCell).join(',');
    const rows = filteredSales.map((s) =>
      [
        formatSafeDate(s.timestamp),
        s.customerName || 'Guest',
        s.totalAmount || 0,
        s.discount || 0,
        s.finalAmount || 0,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sales_report_${filter}_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t('reports')}</h2>
          <p className="text-gray-500 mt-1">Track your business performance</p>
        </div>
        <button
          onClick={exportData}
          disabled={filteredSales.length === 0}
          className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold shadow-sm hover:bg-gray-50 transition-all active:scale-95 disabled:opacity-50"
        >
          <Download size={20} />
          {t('exportData')}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        {[
          { id: 'all', label: 'All Time' },
          { id: 'month', label: t('monthly') },
          { id: 'year', label: t('yearly') },
        ].map((btn) => (
          <button
            key={btn.id}
            onClick={() => setFilter(btn.id as 'all' | 'month' | 'year')}
            className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${
              filter === btn.id
                ? 'bg-green-600 text-white shadow-md'
                : 'bg-white text-gray-500 border border-gray-100 hover:border-green-200'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400 uppercase font-bold tracking-widest mb-1">{t('totalSales')}</p>
            <p className="text-4xl font-bold text-green-700">₹{totalRevenue.toLocaleString()}</p>
          </div>
          <div className="p-4 bg-green-50 text-green-600 rounded-2xl">
            <TrendingUp size={32} />
          </div>
        </div>
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400 uppercase font-bold tracking-widest mb-1">Transactions</p>
            <p className="text-4xl font-bold text-blue-700">{totalTransactions}</p>
          </div>
          <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl">
            <FileText size={32} />
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100 min-w-0">
        <h3 className="text-lg font-bold text-gray-900 mb-8 flex items-center gap-2">
          <Calendar size={20} className="text-gray-400" />
          Revenue Trends
        </h3>
        {chartData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-gray-400 italic">{t('noData')}</div>
        ) : (
          <div className="h-80 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  dx={-10}
                />
                <Tooltip
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${entry.name}-${index}`} fill={index % 2 === 0 ? '#16a34a' : '#22c55e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Detailed Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-gray-900">{t('salesRegistry')}</h3>
        </div>
        <div className="overflow-x-auto">
          {filteredSales.length === 0 ? (
            <p className="text-center py-12 text-gray-400 italic">{t('noData')}</p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Items</th>
                  <th className="px-6 py-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-600">{formatSafeDate(sale.timestamp)}</td>
                    <td className="px-6 py-4 font-bold text-gray-900">{sale.customerName || 'Guest'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{(sale.items || []).length} items</td>
                    <td className="px-6 py-4 text-right font-bold text-green-700">₹{sale.finalAmount || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;
