'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { InventoryItem, SaleRecord, PaymentMethod } from '@/types/database';
import { formatCurrency, isValidPhone } from '@/lib/utils';
import { createSaleAction } from './actions';
import {
  Search,
  CheckCircle,
  Printer,
  History,
  ShoppingCart,
  Calendar,
  AlertCircle,
  X,
  Plus,
} from 'lucide-react';

interface SalesClientViewProps {
  availableDevices: InventoryItem[];
  initialSales: SaleRecord[];
}

export default function SalesClientView({
  availableDevices,
  initialSales,
}: SalesClientViewProps) {
  const router = useRouter();
  const [salesList, setSalesList] = useState<SaleRecord[]>(initialSales);
  const [stock, setStock] = useState<InventoryItem[]>(availableDevices);

  useEffect(() => {
    setSalesList(initialSales);
  }, [initialSales]);

  useEffect(() => {
    setStock(availableDevices);
  }, [availableDevices]);

  // History filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyDateFilter, setHistoryDateFilter] = useState('');

  // Search & Selected device
  const [deviceSearchQuery, setDeviceSearchQuery] = useState('');
  const [selectedDevice, setSelectedDevice] = useState<InventoryItem | null>(null);

  // Billing form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [saleDate, setSaleDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successSale, setSuccessSale] = useState<SaleRecord | null>(null);
  const [activeTab, setActiveTab] = useState<'pos' | 'history'>('pos');

  // Filter available devices for search
  const filteredAvailable = stock.filter((d) => {
    const q = deviceSearchQuery.toLowerCase().trim();
    return (
      !q ||
      d.serial_number.toLowerCase().includes(q) ||
      (d.imei || 'N/A').toLowerCase().includes(q) ||
      d.model_name.toLowerCase().includes(q)
    );
  });

  const filteredSalesHistory = useMemo(() => {
    return salesList.filter((s) => {
      const q = historySearch.toLowerCase().trim();
      const matchQuery =
        !q ||
        s.serial_number.toLowerCase().includes(q) ||
        s.invoice_number.toLowerCase().includes(q) ||
        (s.imei || 'N/A').toLowerCase().includes(q) ||
        s.customer_name.toLowerCase().includes(q) ||
        s.model_name.toLowerCase().includes(q);
      const matchDate = !historyDateFilter || s.sale_date === historyDateFilter;
      return matchQuery && matchDate;
    });
  }, [salesList, historySearch, historyDateFilter]);

  const handleSelectDevice = (device: InventoryItem) => {
    setSelectedDevice(device);
    setSalePrice(
      device.expected_selling_price ? String(device.expected_selling_price) : String(device.purchase_price)
    );
    setError(null);
  };

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDevice) {
      setError('Please select a device to sell.');
      return;
    }
    if (!customerName.trim()) {
      setError('Customer name is required.');
      return;
    }
    if (!isValidPhone(customerPhone)) {
      setError('Please enter a valid 10-14 digit mobile number.');
      return;
    }
    if (Number(salePrice) <= 0) {
      setError('Sale price must be greater than zero.');
      return;
    }

    setLoading(true);
    setError(null);

    const res = await createSaleAction({
      inventoryId: selectedDevice.id,
      customerName,
      customerPhone,
      alternatePhone: alternatePhone || undefined,
      salePrice: Number(salePrice),
      paymentMethod,
      saleDate,
      notes: notes || undefined,
    });

    setLoading(false);

    if (res.success && res.sale) {
      setSuccessSale(res.sale);
      setSalesList([res.sale, ...salesList]);
      setStock((prev) => prev.filter((i) => i.id !== selectedDevice.id));
      setSelectedDevice(null);
      setCustomerName('');
      setCustomerPhone('');
      setAlternatePhone('');
      setSalePrice('');
      setNotes('');
      router.refresh();
    } else {
      setError(res.error || 'Failed to complete sale transaction');
    }
  };

  const handlePrintInvoice = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Navigation tabs */}
      <div className="flex border-b border-slate-200 gap-4 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('pos')}
          className={`pb-2.5 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'pos'
              ? 'border-sky-600 text-sky-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          Create New Bill / Sale
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`pb-2.5 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'history'
              ? 'border-sky-600 text-sky-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          Sales History ({salesList.length})
        </button>
      </div>

      {activeTab === 'pos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Step 1: Device Lookup (5 cols) */}
          <div className="lg:col-span-5 bg-white p-5 rounded border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 pb-1 border-b border-slate-100 flex items-center justify-between">
              <span>Step 1: Select Available Device</span>
              <span className="text-[11px] font-normal text-slate-400">
                {stock.length} ready in inventory
              </span>
            </h3>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search serial, IMEI, or model..."
                value={deviceSearchQuery}
                onChange={(e) => setDeviceSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-sky-600"
              />
            </div>

            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {filteredAvailable.length > 0 ? (
                filteredAvailable.map((d) => {
                  const isSelected = selectedDevice?.id === d.id;
                  return (
                    <div
                      key={d.id}
                      onClick={() => handleSelectDevice(d)}
                      className={`p-3 rounded border text-xs cursor-pointer transition ${
                        isSelected
                          ? 'border-sky-600 bg-sky-50/60 ring-1 ring-sky-600'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{d.model_name}</span>
                        <span className="text-sky-800 font-mono text-[11px]">
                          {d.serial_number}
                        </span>
                      </div>
                      <div className="text-slate-500 text-[11px] mt-1 flex justify-between">
                        <span>
                          {d.ram_storage} • {d.condition}
                        </span>
                        <span className="font-mono">{d.imei || 'N/A'}</span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-200 flex justify-between items-center text-[11px]">
                        <span className="text-slate-500">
                          Cost: {formatCurrency(d.purchase_price)}
                        </span>
                        <span className="font-bold text-slate-900">
                          Target: {d.expected_selling_price ? formatCurrency(d.expected_selling_price) : 'N/A'}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  No available devices found matching query.
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Customer & Bill Details (7 cols) */}
          <div className="lg:col-span-7 bg-white p-6 rounded border border-slate-200 shadow-2xs space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 pb-1 border-b border-slate-100">
              Step 2: Customer & Transaction Details
            </h3>

            {error && (
              <div className="p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {selectedDevice ? (
              <div className="p-3.5 bg-slate-50 rounded border border-slate-200 text-xs space-y-1">
                <div className="font-semibold text-slate-900 text-sm">
                  {selectedDevice.model_name} ({selectedDevice.ram_storage})
                </div>
                <div className="text-slate-600 flex flex-wrap gap-x-4">
                  <span>Serial: <strong className="font-mono text-sky-800">{selectedDevice.serial_number}</strong></span>
                  <span>IMEI: <strong className="font-mono">{selectedDevice.imei || 'N/A'}</strong></span>
                  <span>Condition: <strong>{selectedDevice.condition}</strong></span>
                </div>
                <div className="text-slate-500 text-[11px] pt-1 border-t border-slate-200 flex gap-4">
                  <span>Base Purchase Cost: {formatCurrency(selectedDevice.purchase_price)}</span>
                  <span>Extra Charges: {formatCurrency(selectedDevice.extra_charges)}</span>
                  <span>Total Device Cost: {formatCurrency(Number(selectedDevice.purchase_price) + Number(selectedDevice.extra_charges))}</span>
                </div>
              </div>
            ) : (
              <div className="p-4 border border-dashed border-slate-300 rounded text-center text-xs text-slate-500">
                Please select a device from the left panel to proceed with billing.
              </div>
            )}

            <form onSubmit={handleCompleteSale} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Customer Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter customer name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Customer Primary Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile number"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Alternate Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="Optional backup phone"
                    value={alternatePhone}
                    onChange={(e) => setAlternatePhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Sale Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Final Sale Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    placeholder="0.00"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded font-semibold text-slate-900 focus:outline-none focus:border-sky-600"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Payment Method <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI (GooglePay / PhonePe / Paytm)</option>
                    <option value="Card">Card (Debit / Credit)</option>
                    <option value="Bank Transfer">Bank Transfer (NEFT / IMPS)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Sales Notes / Warranty Terms
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional billing remarks, warranty details or accessories bundled"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
                />
              </div>

              {/* Profit calculation summary preview */}
              {selectedDevice && salePrice && (
                <div className="p-3 bg-sky-50/60 rounded border border-sky-200 flex justify-between items-center text-xs">
                  <div>
                    <span className="text-slate-600">Calculated Net Profit: </span>
                    <strong
                      className={`text-sm ${
                        Number(salePrice) - (Number(selectedDevice.purchase_price) + Number(selectedDevice.extra_charges)) >= 0
                          ? 'text-emerald-700'
                          : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(
                        Number(salePrice) - (Number(selectedDevice.purchase_price) + Number(selectedDevice.extra_charges))
                      )}
                    </strong>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    (Sale Price - Total Purchase & Extra Cost)
                  </span>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={loading || !selectedDevice}
                  className="px-6 py-2.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white font-semibold rounded text-xs transition"
                >
                  {loading ? 'Processing Transaction...' : 'Confirm & Generate Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* Sales History View */
        <div className="space-y-4">
          <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filter by serial, invoice, IMEI, customer..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-sky-600"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto text-xs">
              <label className="text-slate-600 font-medium">Sale Date:</label>
              <input
                type="date"
                value={historyDateFilter}
                onChange={(e) => setHistoryDateFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-none focus:border-sky-600"
              />
              {historyDateFilter && (
                <button
                  type="button"
                  onClick={() => setHistoryDateFilter('')}
                  className="text-sky-700 hover:underline font-medium"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Invoice #</th>
                    <th className="px-4 py-3">Serial #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Device / Model</th>
                    <th className="px-4 py-3">IMEI</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Sale Price</th>
                    <th className="px-4 py-3">Net Profit</th>
                    <th className="px-4 py-3 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSalesHistory.length > 0 ? (
                    filteredSalesHistory.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono font-medium text-sky-800">{s.invoice_number}</td>
                        <td className="px-4 py-2.5 font-mono text-slate-700">{s.serial_number}</td>
                        <td className="px-4 py-2.5 text-slate-600">{s.sale_date}</td>
                        <td className="px-4 py-2.5 font-medium text-slate-800">{s.model_name}</td>
                        <td className="px-4 py-2.5 font-mono text-slate-600">{s.imei || 'N/A'}</td>
                        <td className="px-4 py-2.5 text-slate-800">{s.customer_name}</td>
                        <td className="px-4 py-2.5 text-slate-600">{s.customer_phone}</td>
                        <td className="px-4 py-2.5">
                          <span className="px-1.5 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700">
                            {s.payment_method}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-bold text-slate-900">{formatCurrency(s.sale_price)}</td>
                        <td className="px-4 py-2.5 font-semibold text-emerald-700">{formatCurrency(s.net_profit)}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            onClick={() => setSuccessSale(s)}
                            className="inline-flex items-center gap-1 text-sky-700 hover:text-sky-900 font-medium"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={11} className="px-4 py-8 text-center text-slate-400">
                        No sales history records available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal for Printing & Sharing */}
      {successSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-xl w-full overflow-hidden border border-slate-300">
            {/* Header controls */}
            <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between print:hidden">
              <span className="font-semibold text-slate-800 text-xs">Tax Invoice & Cash Receipt</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintInvoice}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-700 hover:bg-sky-800 text-white text-xs font-medium rounded"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Invoice
                </button>
                <button
                  onClick={() => setSuccessSale(null)}
                  className="text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Area */}
            <div id="printable-invoice" className="p-8 text-slate-800 space-y-6 text-xs">
              {/* Business Header */}
              <div className="flex justify-between items-start border-b border-slate-300 pb-4">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">REFLECT</h1>
                  <p className="text-xs text-slate-600 font-medium">Mobile Sales, Care & Solutions</p>
                  <p className="text-[11px] text-slate-500">Shop No. 4, Main Market, Tech Plaza</p>
                  <p className="text-[11px] text-slate-500">Contact: +91 98765 43210</p>
                </div>
                <div className="text-right">
                  <span className="text-xs uppercase tracking-wider font-bold text-slate-400 block">Invoice</span>
                  <span className="font-mono font-bold text-slate-900 text-sm block">{successSale.invoice_number}</span>
                  <span className="text-[11px] text-slate-500 block">Date: {successSale.sale_date}</span>
                </div>
              </div>

              {/* Customer & Payment details */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Customer Information</span>
                  <p className="font-semibold text-slate-900">{successSale.customer_name}</p>
                  <p className="text-slate-600">Phone: {successSale.customer_phone}</p>
                  {successSale.alternate_phone && (
                    <p className="text-slate-500 text-[11px]">Alt: {successSale.alternate_phone}</p>
                  )}
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Payment Summary</span>
                  <p className="text-slate-700">Mode: <strong className="text-slate-900">{successSale.payment_method}</strong></p>
                  <p className="text-slate-700">Status: <strong className="text-emerald-700">PAID IN FULL</strong></p>
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-left border border-slate-200 rounded">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">Item Description</th>
                    <th className="p-2.5">IMEI</th>
                    <th className="p-2.5">Serial</th>
                    <th className="p-2.5 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-2.5 font-medium">{successSale.model_name}</td>
                    <td className="p-2.5 font-mono text-slate-600">{successSale.imei || 'N/A'}</td>
                    <td className="p-2.5 font-mono text-slate-600">{successSale.serial_number}</td>
                    <td className="p-2.5 text-right font-bold text-slate-900">
                      {formatCurrency(successSale.sale_price)}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Total & Remarks */}
              <div className="flex justify-between items-start pt-2">
                <div className="text-[11px] text-slate-500 max-w-xs space-y-1">
                  <p><strong>Terms:</strong> Standard 7-day checking warranty from date of sale.</p>
                  {successSale.notes && <p><strong>Notes:</strong> {successSale.notes}</p>}
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Total Amount Paid</span>
                  <span className="text-xl font-bold text-slate-900 block">
                    {formatCurrency(successSale.sale_price)}
                  </span>
                </div>
              </div>

              {/* Signatures */}
              <div className="pt-8 flex justify-between text-[11px] text-slate-500 border-t border-slate-200">
                <div>Customer Signature</div>
                <div>Authorized Signatory for REFLECT</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
