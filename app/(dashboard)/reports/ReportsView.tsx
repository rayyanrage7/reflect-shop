'use client';

import { useState, useMemo } from 'react';
import { SaleRecord, PurchaseRecord, ServiceJob } from '@/types/database';
import { formatCurrency } from '@/lib/utils';
import {
  Download,
  Calendar,
  TrendingUp,
  DollarSign,
  Package,
  Wrench,
  Printer,
} from 'lucide-react';

interface ReportsViewProps {
  sales: SaleRecord[];
  purchases: PurchaseRecord[];
  inventory: { id: string; status: string; purchase_price: number; extra_charges: number }[];
  repairs: ServiceJob[];
}

export default function ReportsView({
  sales,
  purchases,
  inventory,
  repairs,
}: ReportsViewProps) {
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'week' | 'month' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Filtered sales based on selected date range
  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      if (dateRange === 'all') return true;
      const sDate = new Date(s.sale_date);
      const now = new Date();

      if (dateRange === 'today') {
        return s.sale_date === now.toISOString().slice(0, 10);
      }
      if (dateRange === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(now.getDate() - 7);
        return sDate >= weekAgo;
      }
      if (dateRange === 'month') {
        const monthAgo = new Date();
        monthAgo.setDate(now.getDate() - 30);
        return sDate >= monthAgo;
      }
      if (dateRange === 'custom') {
        if (startDate && s.sale_date < startDate) return false;
        if (endDate && s.sale_date > endDate) return false;
        return true;
      }
      return true;
    });
  }, [sales, dateRange, startDate, endDate]);

  // Aggregate Metrics
  const totalSalesRevenue = filteredSales.reduce((acc, s) => acc + Number(s.sale_price), 0);
  const totalSalesPurchaseCost = filteredSales.reduce((acc, s) => acc + Number(s.purchase_cost), 0);
  const totalSalesExtraCost = filteredSales.reduce((acc, s) => acc + Number(s.extra_cost), 0);

  // REAL Net Profit = Sale Price - (Purchase Cost + Extra Charges)
  const trueNetProfit = filteredSales.reduce((acc, s) => acc + Number(s.net_profit), 0);

  // Inventory asset value of Available items
  const availableInventoryValue = inventory
    .filter((i) => i.status === 'Available')
    .reduce((acc, i) => acc + Number(i.purchase_price) + Number(i.extra_charges), 0);

  // Repairs stats
  const totalRepairs = repairs.length;
  const completedRepairs = repairs.filter((r) => r.status === 'Completed' || r.status === 'Delivered').length;
  const pendingRepairs = repairs.filter((r) => ['Created', 'Pending', 'In Repair', 'Hold'].includes(r.status)).length;
  const totalRepairRevenue = repairs.reduce((acc, r) => acc + Number(r.final_cost || r.estimated_cost), 0);

  // Export to CSV Function
  const exportToCSV = () => {
    const headers = ['Invoice', 'Date', 'Model', 'IMEI', 'Customer', 'Sale Price', 'Cost Price', 'Extra Cost', 'Net Profit', 'Payment Method'];
    const rows = filteredSales.map((s) => [
      s.invoice_number,
      s.sale_date,
      `"${s.model_name}"`,
      `'${s.imei || 'N/A'}`,
      `"${s.customer_name}"`,
      s.sale_price,
      s.purchase_cost,
      s.extra_cost,
      s.net_profit,
      s.payment_method,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `REFLECT-Sales-Report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Date Filter & Export Bar */}
      <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-700">Period:</span>
          {(['all', 'today', 'week', 'month', 'custom'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setDateRange(r)}
              className={`px-3 py-1.5 rounded font-medium capitalize transition ${
                dateRange === r
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              {r}
            </button>
          ))}

          {dateRange === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 pl-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2 py-1 border border-slate-300 rounded text-xs"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2 py-1 border border-slate-300 rounded text-xs"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold rounded"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
          <button
            onClick={exportToCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Aggregate Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Sales Revenue */}
        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
            Total Sales Revenue
          </div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(totalSalesRevenue)}</div>
          <p className="text-xs text-slate-500 mt-1">{filteredSales.length} devices sold in period</p>
        </div>

        {/* Real Net Profit */}
        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
            Actual Net Profit
          </div>
          <div
            className={`text-2xl font-bold ${
              trueNetProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {formatCurrency(trueNetProfit)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Excludes purchase & repair costs</p>
        </div>

        {/* Available Inventory Value */}
        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
            Active Stock Value
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatCurrency(availableInventoryValue)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {inventory.filter((i) => i.status === 'Available').length} devices in store
          </p>
        </div>

        {/* Repair Revenue */}
        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
            Service & Repair Revenue
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatCurrency(totalRepairRevenue)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {completedRepairs} done • {pendingRepairs} pending
          </p>
        </div>
      </div>

      {/* Sales Transactions Breakdown */}
      <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">
            Sales Breakdown & Profit Margin Table ({filteredSales.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Invoice #</th>
                <th className="px-4 py-2.5">Device</th>
                <th className="px-4 py-2.5">IMEI</th>
                <th className="px-4 py-2.5">Sale Price</th>
                <th className="px-4 py-2.5">Cost Price</th>
                <th className="px-4 py-2.5">Extra Cost</th>
                <th className="px-4 py-2.5">Net Profit</th>
                <th className="px-4 py-2.5">Margin %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSales.length > 0 ? (
                filteredSales.map((s) => {
                  const totalCost = Number(s.purchase_cost) + Number(s.extra_cost);
                  const marginPercent = totalCost > 0 ? ((Number(s.net_profit) / totalCost) * 100).toFixed(1) : '100';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 text-slate-600">{s.sale_date}</td>
                      <td className="px-4 py-2.5 font-mono text-sky-800 font-medium">{s.invoice_number}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{s.model_name}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-600">{s.imei || 'N/A'}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-900">{formatCurrency(s.sale_price)}</td>
                      <td className="px-4 py-2.5 text-slate-600">{formatCurrency(s.purchase_cost)}</td>
                      <td className="px-4 py-2.5 text-slate-600">{formatCurrency(s.extra_cost)}</td>
                      <td className="px-4 py-2.5 font-bold text-emerald-700">{formatCurrency(s.net_profit)}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-700">{marginPercent}%</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    No sales recorded for selected period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
