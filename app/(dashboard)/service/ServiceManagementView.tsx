'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ServiceJob, ServiceJobStatus } from '@/types/database';
import { formatCurrency, isValidPhone } from '@/lib/utils';
import {
  createServiceJobAction,
  updateServiceJobStatusAction,
  updateServiceJobDetailsAction,
} from './actions';
import {
  Search,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  User,
  Phone,
  Smartphone,
  Calendar,
  Send,
  Loader2,
  Wrench,
} from 'lucide-react';

interface ServiceManagementViewProps {
  initialJobs: ServiceJob[];
}

const ALL_STATUSES: ServiceJobStatus[] = [
  'Created',
  'Pending',
  'In Repair',
  'Hold',
  'Completed',
  'Delivered',
  'Reopened',
  'Cancelled',
];

export default function ServiceManagementView({ initialJobs }: ServiceManagementViewProps) {
  const router = useRouter();
  const [jobs, setJobs] = useState<ServiceJob[]>(initialJobs);

  useEffect(() => {
    setJobs(initialJobs);
  }, [initialJobs]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Modals & Forms
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<ServiceJob | null>(null);
  const [isUpdateStatusOpen, setIsUpdateStatusOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<ServiceJobStatus>('In Repair');
  const [statusNotes, setStatusNotes] = useState('');

  // Edit details modal
  const [isEditDetailsOpen, setIsEditDetailsOpen] = useState(false);
  const [editFinalCost, setEditFinalCost] = useState('');
  const [editAdvance, setEditAdvance] = useState('');
  const [editTechNotes, setEditTechNotes] = useState('');

  // New Job Form State
  const [newJobData, setNewJobData] = useState({
    customerName: '',
    primaryPhone: '',
    alternatePhone: '',
    deviceBrandModel: '',
    imei: '',
    repairIssue: '',
    technicianNotes: '',
    estimatedCost: '',
    finalCost: '',
    advancePayment: '',
    expectedDeliveryDate: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);

  // Filtered jobs
  const filteredJobs = jobs.filter((job) => {
    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      job.service_number.toLowerCase().includes(q) ||
      job.customer_name.toLowerCase().includes(q) ||
      job.primary_phone.toLowerCase().includes(q) ||
      job.device_brand_model.toLowerCase().includes(q);

    const matchStatus = statusFilter === 'All' || job.status === statusFilter;

    return matchSearch && matchStatus;
  });

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidPhone(newJobData.primaryPhone)) {
      setError('Please provide a valid 10-14 digit contact number.');
      return;
    }

    setLoading(true);
    const res = await createServiceJobAction({
      customerName: newJobData.customerName,
      primaryPhone: newJobData.primaryPhone,
      alternatePhone: newJobData.alternatePhone || undefined,
      deviceBrandModel: newJobData.deviceBrandModel,
      imei: newJobData.imei || undefined,
      repairIssue: newJobData.repairIssue,
      technicianNotes: newJobData.technicianNotes || undefined,
      estimatedCost: Number(newJobData.estimatedCost) || 0,
      finalCost: newJobData.finalCost ? Number(newJobData.finalCost) : Number(newJobData.estimatedCost) || 0,
      advancePayment: Number(newJobData.advancePayment) || 0,
      expectedDeliveryDate: newJobData.expectedDeliveryDate || undefined,
    });
    setLoading(false);

    if (res.success && res.job) {
      setJobs([res.job, ...jobs]);
      setIsNewJobOpen(false);
      setNewJobData({
        customerName: '',
        primaryPhone: '',
        alternatePhone: '',
        deviceBrandModel: '',
        imei: '',
        repairIssue: '',
        technicianNotes: '',
        estimatedCost: '',
        finalCost: '',
        advancePayment: '',
        expectedDeliveryDate: '',
      });
      alert(`Job created successfully! Service Number: ${res.serviceNumber}`);
      router.refresh();
    } else {
      setError(res.error || 'Failed to create service job');
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    setLoading(true);
    setNotificationMsg(null);
    const res = await updateServiceJobStatusAction(selectedJob.id, newStatus, statusNotes);
    setLoading(false);

    if (res.success) {
      setJobs((prev) =>
        prev.map((j) =>
          j.id === selectedJob.id ? (res.job ? (res.job as ServiceJob) : { ...j, status: newStatus }) : j
        )
      );
      setIsUpdateStatusOpen(false);
      setStatusNotes('');
      router.refresh();
      if (res.simulated) {
        alert(
          `Status changed to "${newStatus}". (Notification integration not configured: Simulated delivery in test mode).`
        );
      } else {
        alert(`Status updated and WhatsApp/SMS notification sent to customer!`);
      }
    } else {
      alert(res.error || 'Failed to update status');
    }
  };

  const handleEditDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    setLoading(true);
    const res = await updateServiceJobDetailsAction(selectedJob.id, {
      finalCost: Number(editFinalCost) || 0,
      advancePayment: Number(editAdvance) || 0,
      technicianNotes: editTechNotes,
    });
    setLoading(false);

    if (res.success) {
      setJobs((prev) =>
        prev.map((j) =>
          j.id === selectedJob.id
            ? res.job
              ? (res.job as ServiceJob)
              : {
                  ...j,
                  final_cost: Number(editFinalCost) || 0,
                  advance_payment: Number(editAdvance) || 0,
                  remaining_balance: (Number(editFinalCost) || 0) - (Number(editAdvance) || 0),
                  technician_notes: editTechNotes,
                }
            : j
        )
      );
      setIsEditDetailsOpen(false);
      router.refresh();
    } else {
      alert(res.error || 'Failed to update details');
    }
  };

  const openStatusModal = (job: ServiceJob) => {
    setSelectedJob(job);
    setNewStatus(job.status);
    setIsUpdateStatusOpen(true);
  };

  const openEditModal = (job: ServiceJob) => {
    setSelectedJob(job);
    setEditFinalCost(String(job.final_cost));
    setEditAdvance(String(job.advance_payment));
    setEditTechNotes(job.technician_notes || '');
    setIsEditDetailsOpen(true);
  };

  const getStatusBadgeClass = (status: ServiceJobStatus) => {
    switch (status) {
      case 'Created':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'Pending':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'In Repair':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'Hold':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'Completed':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Delivered':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'Reopened':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'Cancelled':
        return 'bg-slate-200 text-slate-600 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Actions Bar */}
      <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex flex-1 gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search job#, customer, phone, model..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-slate-800 focus:outline-none focus:border-sky-600"
          >
            <option value="All">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setIsNewJobOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded shadow-xs transition w-full md:w-auto justify-center"
        >
          <Plus className="w-4 h-4" />
          Create New Repair Job
        </button>
      </div>

      {/* Service Jobs List */}
      <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Service #</th>
                <th className="px-4 py-3">Date Intake</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Device / Model</th>
                <th className="px-4 py-3">Issue Reported</th>
                <th className="px-4 py-3">Est / Final Cost</th>
                <th className="px-4 py-3">Advance</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredJobs.length > 0 ? (
                filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-sky-800">
                      {job.service_number}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {job.date_received}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{job.customer_name}</div>
                      <div className="text-slate-500 text-[11px] font-mono">{job.primary_phone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-800 font-medium">
                      {job.device_brand_model}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate" title={job.repair_issue}>
                      {job.repair_issue}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {formatCurrency(job.final_cost || job.estimated_cost)}
                    </td>
                    <td className="px-4 py-3 text-emerald-700 font-medium">
                      {formatCurrency(job.advance_payment)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {formatCurrency((job.final_cost || job.estimated_cost) - job.advance_payment)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${getStatusBadgeClass(
                          job.status
                        )}`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => openStatusModal(job)}
                        className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium rounded border border-slate-300"
                      >
                        Update Status
                      </button>
                      <button
                        onClick={() => openEditModal(job)}
                        className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded border border-slate-300"
                      >
                        Edit Cost
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No service jobs found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Create New Repair Job */}
      {isNewJobOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 sticky top-0">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Wrench className="w-4 h-4 text-sky-700" />
                Intake New Service / Repair Job
              </h3>
              <button
                onClick={() => setIsNewJobOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="p-6 space-y-4 text-xs">
              {error && (
                <div className="p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Customer Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Customer full name"
                    value={newJobData.customerName}
                    onChange={(e) =>
                      setNewJobData({ ...newJobData, customerName: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Primary Phone (WhatsApp) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile number"
                    value={newJobData.primaryPhone}
                    onChange={(e) =>
                      setNewJobData({ ...newJobData, primaryPhone: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Device Brand & Model <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. OnePlus 11R 5G"
                    value={newJobData.deviceBrandModel}
                    onChange={(e) =>
                      setNewJobData({ ...newJobData, deviceBrandModel: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    IMEI Number (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Device IMEI if accessible"
                    value={newJobData.imei}
                    onChange={(e) => setNewJobData({ ...newJobData, imei: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Customer Reported Complaint / Issue <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Display broken, touch flickering, no power..."
                  value={newJobData.repairIssue}
                  onChange={(e) =>
                    setNewJobData({ ...newJobData, repairIssue: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Technician Internal Notes (Not shown to customer)
                </label>
                <textarea
                  rows={2}
                  placeholder="Internal diagnostic remarks, component supplier, passcode..."
                  value={newJobData.technicianNotes}
                  onChange={(e) =>
                    setNewJobData({ ...newJobData, technicianNotes: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-slate-300 rounded"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Estimated Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0.00"
                    value={newJobData.estimatedCost}
                    onChange={(e) =>
                      setNewJobData({ ...newJobData, estimatedCost: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Advance Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0.00"
                    value={newJobData.advancePayment}
                    onChange={(e) =>
                      setNewJobData({ ...newJobData, advancePayment: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Expected Delivery</label>
                  <input
                    type="date"
                    value={newJobData.expectedDeliveryDate}
                    onChange={(e) =>
                      setNewJobData({ ...newJobData, expectedDeliveryDate: e.target.value })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewJobOpen(false)}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-1.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white font-semibold rounded flex items-center gap-1.5"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save & Notify Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Update Job Status */}
      {isUpdateStatusOpen && selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">
                Update Status: {selectedJob.service_number}
              </h3>
              <button
                onClick={() => setIsUpdateStatusOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleStatusUpdate} className="p-6 space-y-4 text-xs">
              <div>
                <span className="text-slate-500 block mb-1">Device & Customer</span>
                <p className="font-semibold text-slate-800">
                  {selectedJob.device_brand_model} – {selectedJob.customer_name} ({selectedJob.primary_phone})
                </p>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Select New Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as ServiceJobStatus)}
                  className="w-full px-3 py-2 border border-slate-300 rounded font-medium text-slate-900 bg-white"
                >
                  {ALL_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Status Remarks / Progress Note
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Display fitted and tested, ready for pickup"
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-slate-900"
                />
              </div>

              <div className="p-3 bg-sky-50 rounded border border-sky-100 text-slate-600 text-[11px] flex gap-2">
                <Send className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>
                  Updating status will automatically trigger a WhatsApp/SMS alert to customer at{' '}
                  <strong className="text-slate-900">{selectedJob.primary_phone}</strong> with the tracking link.
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsUpdateStatusOpen(false)}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-1.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white font-semibold rounded flex items-center gap-1.5"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Update & Send Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Edit Costs & Technician Notes */}
      {isEditDetailsOpen && selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">
                Financials & Notes: {selectedJob.service_number}
              </h3>
              <button
                onClick={() => setIsEditDetailsOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditDetails} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Final Repair Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editFinalCost}
                    onChange={(e) => setEditFinalCost(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Advance Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editAdvance}
                    onChange={(e) => setEditAdvance(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Internal Technician Notes</label>
                <textarea
                  rows={3}
                  value={editTechNotes}
                  onChange={(e) => setEditTechNotes(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-slate-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEditDetailsOpen(false)}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-1.5 bg-sky-700 hover:bg-sky-800 text-white font-semibold rounded"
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
