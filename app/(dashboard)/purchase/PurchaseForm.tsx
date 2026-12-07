'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPurchaseAction, addDeviceConditionAction } from './actions';
import { isImeiNotApplicable, isValidIMEI, isValidPhone } from '@/lib/utils';
import { Plus, Check, AlertCircle, Loader2 } from 'lucide-react';

interface PurchaseFormProps {
  conditions: string[];
  isAdmin: boolean;
}

export default function PurchaseForm({ conditions: initialConditions, isAdmin }: PurchaseFormProps) {
  const router = useRouter();
  const [conditions, setConditions] = useState<string[]>(initialConditions);
  const [newConditionInput, setNewConditionInput] = useState('');
  const [showAddCondition, setShowAddCondition] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [imeiNA, setImeiNA] = useState(false);

  const [formData, setFormData] = useState({
    model_name: '',
    ram_storage: '',
    imei: '',
    condition: initialConditions[0] || 'Phone full kit',
    purchase_price: '',
    expected_selling_price: '',
    extra_charges: '',
    extra_charges_service_type: 'None',
    extra_charges_remarks: '',
    seller_name: '',
    seller_phone: '',
    alternate_phone: '',
    purchase_date: new Date().toISOString().slice(0, 10),
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleAddCondition = async () => {
    if (!newConditionInput.trim()) return;
    const res = await addDeviceConditionAction(newConditionInput.trim());
    if (res.success) {
      setConditions((prev) => [...prev, newConditionInput.trim()]);
      setFormData((prev) => ({ ...prev, condition: newConditionInput.trim() }));
      setNewConditionInput('');
      setShowAddCondition(false);
    } else {
      setError(res.error || 'Failed to add condition');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Frontend validations
    const isNA = imeiNA || isImeiNotApplicable(formData.imei);
    if (!isNA && !isValidIMEI(formData.imei)) {
      setError('IMEI must be exactly 15 numeric digits (or select N/A).');
      return;
    }
    if (!isValidPhone(formData.seller_phone)) {
      setError('Please provide a valid 10-14 digit phone number for seller.');
      return;
    }
    if (Number(formData.purchase_price) < 0) {
      setError('Purchase price cannot be negative.');
      return;
    }

    setLoading(true);
    try {
      const res = await createPurchaseAction({
        model_name: formData.model_name,
        ram_storage: formData.ram_storage,
        imei: isNA ? 'N/A' : formData.imei,
        condition: formData.condition,
        purchase_price: Number(formData.purchase_price),
        expected_selling_price: formData.expected_selling_price ? Number(formData.expected_selling_price) : 0,
        extra_charges: formData.extra_charges ? Number(formData.extra_charges) : 0,
        extra_charges_service_type: formData.extra_charges_service_type !== 'None' ? formData.extra_charges_service_type : undefined,
        extra_charges_remarks: formData.extra_charges_remarks || undefined,
        seller_name: formData.seller_name,
        seller_phone: formData.seller_phone,
        alternate_phone: formData.alternate_phone || undefined,
        purchase_date: formData.purchase_date,
      });

      if (!res.success) {
        setError(res.error || 'Failed to record purchase.');
      } else {
        setSuccess(`Device recorded successfully! Serial: ${res.serialNumber}`);
        setImeiNA(false);
        router.refresh();
        // Reset form
        setFormData({
          model_name: '',
          ram_storage: '',
          imei: '',
          condition: conditions[0] || 'Phone full kit',
          purchase_price: '',
          expected_selling_price: '',
          extra_charges: '',
          extra_charges_service_type: 'None',
          extra_charges_remarks: '',
          seller_name: '',
          seller_phone: '',
          alternate_phone: '',
          purchase_date: new Date().toISOString().slice(0, 10),
        });
      }
    } catch {
      setError('An unexpected error occurred while saving.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded border border-slate-200 shadow-2xs p-4 sm:p-6 space-y-6">
      {error && (
        <div className="flex items-center gap-2 p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 p-3 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded">
          <Check className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Section 1: Device Details */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 pb-1 border-b border-slate-100">
          Device Specifications
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Model Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="model_name"
              required
              placeholder="e.g. iPhone 13 Pro Max / Samsung S23 Ultra"
              value={formData.model_name}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              RAM / Storage <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="ram_storage"
              required
              placeholder="e.g. 8GB/128GB or 256GB"
              value={formData.ram_storage}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-medium text-slate-700">
                IMEI Number (15 Digits) {!imeiNA && <span className="text-red-500">*</span>}
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={imeiNA}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setImeiNA(checked);
                    setFormData((prev) => ({
                      ...prev,
                      imei: checked ? 'N/A' : '',
                    }));
                  }}
                  className="rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                />
                <span>N/A (No IMEI)</span>
              </label>
            </div>
            <input
              type="text"
              name="imei"
              required={!imeiNA}
              disabled={imeiNA}
              maxLength={15}
              placeholder={imeiNA ? 'N/A (Not Applicable)' : '15-digit IMEI number or type N/A'}
              value={imeiNA ? 'N/A' : formData.imei}
              onChange={(e) => {
                const val = e.target.value;
                if (isImeiNotApplicable(val)) {
                  setImeiNA(true);
                  setFormData((prev) => ({ ...prev, imei: 'N/A' }));
                } else {
                  setFormData((prev) => ({ ...prev, imei: val }));
                }
              }}
              className="w-full font-mono px-3 py-2 border border-slate-300 rounded text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-medium text-slate-700">
                Condition <span className="text-red-500">*</span>
              </label>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowAddCondition(!showAddCondition)}
                  className="text-[11px] text-sky-600 hover:text-sky-800 font-medium"
                >
                  + New Condition
                </button>
              )}
            </div>
            <select
              name="condition"
              value={formData.condition}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 bg-white"
            >
              {conditions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {showAddCondition && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  placeholder="New condition name"
                  value={newConditionInput}
                  onChange={(e) => setNewConditionInput(e.target.value)}
                  className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded"
                />
                <button
                  type="button"
                  onClick={handleAddCondition}
                  className="px-2.5 py-1 text-xs bg-slate-900 text-white rounded hover:bg-slate-800"
                >
                  Save
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Pricing & Extra Charges */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 pb-1 border-b border-slate-100">
          Financial & Cost Details
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Purchase Price (₹) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="purchase_price"
              required
              min="0"
              step="0.01"
              placeholder="0.00"
              value={formData.purchase_price}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Target Selling Price (₹)
            </label>
            <input
              type="number"
              name="expected_selling_price"
              min="0"
              step="0.01"
              placeholder="Optional"
              value={formData.expected_selling_price}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Purchase Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="purchase_date"
              required
              value={formData.purchase_date}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 bg-white"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Extra Charges (₹)
            </label>
            <input
              type="number"
              name="extra_charges"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={formData.extra_charges}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Extra Charges Service Type
            </label>
            <select
              name="extra_charges_service_type"
              value={formData.extra_charges_service_type}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 bg-white"
            >
              <option value="None">None</option>
              <option value="Display">Display</option>
              <option value="Battery">Battery</option>
              <option value="Back panel">Back panel</option>
              <option value="General service">General service</option>
              <option value="Custom">Custom</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Extra Charges Remarks
            </label>
            <input
              type="text"
              name="extra_charges_remarks"
              placeholder="e.g. Battery replaced OEM"
              value={formData.extra_charges_remarks}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Seller Information */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 pb-1 border-b border-slate-100">
          Seller Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Seller Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="seller_name"
              required
              placeholder="Name of customer/dealer"
              value={formData.seller_name}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Seller Phone <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              name="seller_phone"
              required
              placeholder="10-digit mobile number"
              value={formData.seller_phone}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Alternate Contact Number
            </label>
            <input
              type="tel"
              name="alternate_phone"
              placeholder="Optional phone number"
              value={formData.alternate_phone}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end pt-4 border-t border-slate-200">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 px-5 py-2.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white text-xs font-semibold rounded shadow-xs transition sm:w-auto"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Recording Purchase...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Record Purchase & Stock Inward
            </>
          )}
        </button>
      </div>
    </form>
  );
}
