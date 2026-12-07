'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { InventoryItem } from '@/types/database';
import { formatCurrency } from '@/lib/utils';
import { deleteInventoryItemAction, updateInventoryItemAction } from './actions';
import {
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Eye,
  Trash2,
  Edit,
  X,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

interface InventoryTableProps {
  initialItems: InventoryItem[];
  conditions: string[];
  isAdmin: boolean;
}

export default function InventoryTable({
  initialItems,
  conditions,
  isAdmin,
}: InventoryTableProps) {
  const router = useRouter();
  const [items, setItems] = useState<InventoryItem[]>(initialItems);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Available' | 'Sold'>('All');
  const [conditionFilter, setConditionFilter] = useState<string>('All');
  const [maxPriceFilter, setMaxPriceFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'price_desc' | 'price_asc'>('date_desc');

  // Modals
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    model_name: '',
    ram_storage: '',
    condition: '',
    expected_selling_price: '',
    extra_charges: '',
    extra_charges_remarks: '',
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Search by serial, IMEI, or model
      const query = searchTerm.toLowerCase().trim();
      const matchSearch =
        !query ||
        item.serial_number.toLowerCase().includes(query) ||
        (item.imei || 'N/A').toLowerCase().includes(query) ||
        item.model_name.toLowerCase().includes(query) ||
        item.seller_name.toLowerCase().includes(query);

      // Status filter
      const matchStatus = statusFilter === 'All' || item.status === statusFilter;

      // Condition filter
      const matchCondition = conditionFilter === 'All' || item.condition === conditionFilter;

      // Price filter
      const matchPrice =
        !maxPriceFilter || Number(item.purchase_price) <= Number(maxPriceFilter);

      return matchSearch && matchStatus && matchCondition && matchPrice;
    }).sort((a, b) => {
      if (sortBy === 'date_desc') {
        return new Date(b.purchase_date).getTime() - new Date(a.purchase_date).getTime();
      }
      if (sortBy === 'date_asc') {
        return new Date(a.purchase_date).getTime() - new Date(b.purchase_date).getTime();
      }
      if (sortBy === 'price_desc') {
        return Number(b.purchase_price) - Number(a.purchase_price);
      }
      if (sortBy === 'price_asc') {
        return Number(a.purchase_price) - Number(b.purchase_price);
      }
      return 0;
    });
  }, [items, searchTerm, statusFilter, conditionFilter, maxPriceFilter, sortBy]);

  const totalPages = Math.ceil(filteredItems.length / pageSize) || 1;
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const openDetails = (item: InventoryItem) => {
    setSelectedItem(item);
    setIsDetailOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setSelectedItem(item);
    setEditFormData({
      model_name: item.model_name,
      ram_storage: item.ram_storage,
      condition: item.condition,
      expected_selling_price: item.expected_selling_price ? String(item.expected_selling_price) : '',
      extra_charges: item.extra_charges ? String(item.extra_charges) : '',
      extra_charges_remarks: item.extra_charges_remarks || '',
    });
    setIsEditOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const res = await updateInventoryItemAction(selectedItem.id, {
      model_name: editFormData.model_name,
      ram_storage: editFormData.ram_storage,
      condition: editFormData.condition,
      expected_selling_price: Number(editFormData.expected_selling_price) || 0,
      extra_charges: Number(editFormData.extra_charges) || 0,
      extra_charges_remarks: editFormData.extra_charges_remarks || undefined,
    });

    if (res.success) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === selectedItem.id
            ? {
                ...i,
                model_name: editFormData.model_name,
                ram_storage: editFormData.ram_storage,
                condition: editFormData.condition,
                expected_selling_price: Number(editFormData.expected_selling_price) || 0,
                extra_charges: Number(editFormData.extra_charges) || 0,
                extra_charges_remarks: editFormData.extra_charges_remarks || null,
              }
            : i
        )
      );
      setIsEditOpen(false);
      router.refresh();
    } else {
      alert(res.error || 'Failed to update item');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this inventory record? This action cannot be undone.')) {
      return;
    }

    const res = await deleteInventoryItemAction(id);
    if (res.success) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      if (isDetailOpen) setIsDetailOpen(false);
      router.refresh();
    } else {
      alert(res.error || 'Failed to delete record.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls / Filter Bar */}
      <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search serial, IMEI, model, seller..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-xs">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'All' | 'Available' | 'Sold');
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-none focus:border-sky-600"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available Stock</option>
              <option value="Sold">Sold</option>
            </select>

            {/* Condition Filter */}
            <select
              value={conditionFilter}
              onChange={(e) => {
                setConditionFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-none focus:border-sky-600"
            >
              <option value="All">All Conditions</option>
              {conditions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Quick Price Range */}
            <input
              type="number"
              placeholder="Max Price (₹)"
              value={maxPriceFilter}
              onChange={(e) => {
                setMaxPriceFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-28 px-2.5 py-1.5 border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-sky-600"
            />

            {/* Sort Options */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-800 focus:outline-none focus:border-sky-600"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="price_asc">Price: Low to High</option>
            </select>
          </div>
        </div>
      </div>

      {/* Clean Inventory Table */}
      <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Serial No</th>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3">Memory</th>
                <th className="px-4 py-3">IMEI</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Cost Price</th>
                <th className="px-4 py-3">Target Price</th>
                <th className="px-4 py-3">Seller</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedItems.length > 0 ? (
                paginatedItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-2.5 font-mono font-medium text-sky-800">{item.serial_number}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{item.model_name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{item.ram_storage}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{item.imei || 'N/A'}</td>
                    <td className="px-4 py-2.5 text-slate-700">{item.condition}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      {formatCurrency(item.purchase_price)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {item.expected_selling_price ? formatCurrency(item.expected_selling_price) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 truncate max-w-[120px]">
                      {item.seller_name}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                          item.status === 'Available'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.status === 'Available' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => openDetails(item)}
                        title="View Details"
                        className="p-1 text-slate-600 hover:text-sky-700 rounded hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openEdit(item)}
                        title="Edit Details"
                        className="p-1 text-slate-600 hover:text-sky-700 rounded hover:bg-slate-100"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      {isAdmin && item.status !== 'Sold' && (
                        <button
                          onClick={() => handleDelete(item.id)}
                          title="Delete Item"
                          className="p-1 text-slate-400 hover:text-red-700 rounded hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No matching devices found in inventory.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <div>
            Showing <span className="font-semibold">{filteredItems.length ? (currentPage - 1) * pageSize + 1 : 0}</span> to{' '}
            <span className="font-semibold">{Math.min(currentPage * pageSize, filteredItems.length)}</span> of{' '}
            <span className="font-semibold">{filteredItems.length}</span> devices
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1 rounded border border-slate-300 disabled:opacity-40 hover:bg-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1 rounded border border-slate-300 disabled:opacity-40 hover:bg-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Device Details Modal */}
      {isDetailOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">
                Device Details – {selectedItem.serial_number}
              </h3>
              <button
                onClick={() => setIsDetailOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block">Model</span>
                  <span className="font-semibold text-slate-800 text-sm">{selectedItem.model_name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Configuration</span>
                  <span className="font-semibold text-slate-800">{selectedItem.ram_storage}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">IMEI</span>
                  <span className="font-mono text-slate-800">{selectedItem.imei || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Condition</span>
                  <span className="text-slate-800">{selectedItem.condition}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Purchase Price</span>
                  <span className="font-bold text-slate-900">{formatCurrency(selectedItem.purchase_price)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Extra Charges</span>
                  <span className="font-semibold text-slate-800">{formatCurrency(selectedItem.extra_charges)}</span>
                </div>
                {selectedItem.extra_charges_service_type && (
                  <div className="col-span-2">
                    <span className="text-slate-400 block">Extra Charges Remark / Type</span>
                    <span className="text-slate-700">
                      {selectedItem.extra_charges_service_type} - {selectedItem.extra_charges_remarks || 'N/A'}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400 block">Seller Name</span>
                  <span className="text-slate-800">{selectedItem.seller_name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Seller Phone</span>
                  <span className="text-slate-800">{selectedItem.seller_phone}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Purchase Date</span>
                  <span className="text-slate-800">{selectedItem.purchase_date}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Status</span>
                  <span className="font-semibold text-slate-900">{selectedItem.status}</span>
                </div>
              </div>
            </div>
            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setIsDetailOpen(false)}
                className="px-4 py-1.5 text-xs bg-slate-200 hover:bg-slate-300 text-slate-800 font-medium rounded"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">
                Edit Device – {selectedItem.serial_number}
              </h3>
              <button
                onClick={() => setIsEditOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="p-6 space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Model Name</label>
                  <input
                    type="text"
                    required
                    value={editFormData.model_name}
                    onChange={(e) => setEditFormData({ ...editFormData, model_name: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">RAM/Storage</label>
                    <input
                      type="text"
                      required
                      value={editFormData.ram_storage}
                      onChange={(e) => setEditFormData({ ...editFormData, ram_storage: e.target.value })}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Condition</label>
                    <select
                      value={editFormData.condition}
                      onChange={(e) => setEditFormData({ ...editFormData, condition: e.target.value })}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white"
                    >
                      {conditions.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Target Selling Price (₹)</label>
                    <input
                      type="number"
                      value={editFormData.expected_selling_price}
                      onChange={(e) => setEditFormData({ ...editFormData, expected_selling_price: e.target.value })}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Extra Charges (₹)</label>
                    <input
                      type="number"
                      value={editFormData.extra_charges}
                      onChange={(e) => setEditFormData({ ...editFormData, extra_charges: e.target.value })}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Extra Charges Remarks</label>
                  <input
                    type="text"
                    value={editFormData.extra_charges_remarks}
                    onChange={(e) => setEditFormData({ ...editFormData, extra_charges_remarks: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded"
                  />
                </div>
              </div>
              <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-1.5 text-xs bg-slate-200 hover:bg-slate-300 text-slate-800 font-medium rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs bg-sky-700 hover:bg-sky-800 text-white font-medium rounded"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
