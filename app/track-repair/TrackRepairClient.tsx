'use client';

import { useState } from 'react';
import { requestCustomerOTPAction, verifyCustomerOTPAction } from './actions';
import { CustomerTrackingView, ServiceJobStatus } from '@/types/database';
import { formatCurrency } from '@/lib/utils';
import {
  Wrench,
  Search,
  KeyRound,
  CheckCircle2,
  Clock,
  AlertCircle,
  Smartphone,
  Calendar,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

const STANDARD_STAGES: ServiceJobStatus[] = [
  'Created',
  'Pending',
  'In Repair',
  'Completed',
  'Delivered',
];

export default function TrackRepairClient() {
  const [step, setStep] = useState<'input' | 'otp' | 'view'>('input');
  const [serviceNumber, setServiceNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackingData, setTrackingData] = useState<CustomerTrackingView | null>(null);

  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await requestCustomerOTPAction(serviceNumber, phone);
    setLoading(false);

    if (res.success) {
      if (res.devPreviewCode) {
        setPreviewOtp(res.devPreviewCode);
      }
      setStep('otp');
    } else {
      setError(res.error || 'Failed to request verification code.');
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await verifyCustomerOTPAction(serviceNumber, phone, otp);
    setLoading(false);

    if (res.success && res.data) {
      setTrackingData(res.data);
      setStep('view');
    } else {
      setError(res.error || 'Invalid OTP code.');
    }
  };

  // Timeline stage index
  const getStageIndex = (status: ServiceJobStatus) => {
    if (status === 'Hold' || status === 'Reopened' || status === 'Cancelled') return -1;
    return STANDARD_STAGES.indexOf(status);
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Input Job & Phone */}
      {step === 'input' && (
        <div className="bg-white p-6 sm:p-8 rounded-lg border border-slate-200 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-sky-50 text-sky-700 rounded-full flex items-center justify-center mx-auto border border-sky-100">
              <Wrench className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Track Your Mobile Repair</h2>
            <p className="text-xs text-slate-500">
              Enter the Service Number from your receipt and your registered mobile number
            </p>
          </div>

          {error && (
            <div className="p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRequestOTP} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Service / Job Receipt Number
              </label>
              <input
                type="text"
                required
                placeholder="e.g. SRV-2611-1024"
                value={serviceNumber}
                onChange={(e) => setServiceNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded font-mono text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Registered Contact Mobile Number
              </label>
              <input
                type="tel"
                required
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white font-semibold rounded text-xs transition flex items-center justify-center gap-2"
            >
              {loading ? 'Verifying Details...' : 'Send Verification OTP'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Step 2: OTP Verification */}
      {step === 'otp' && (
        <div className="bg-white p-6 sm:p-8 rounded-lg border border-slate-200 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-sky-50 text-sky-700 rounded-full flex items-center justify-center mx-auto border border-sky-100">
              <KeyRound className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Enter OTP Code</h2>
            <p className="text-xs text-slate-500">
              We sent a verification code to <strong>{phone}</strong> for Job #{serviceNumber}
            </p>
          </div>

          {previewOtp && (
            <div className="p-3 bg-amber-50 text-amber-900 border border-amber-200 rounded text-xs text-center">
              <span>Security Preview Code: </span>
              <strong className="font-mono text-sm tracking-widest">{previewOtp}</strong>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleVerifyOTP} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-center">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="• • • • • •"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full max-w-xs mx-auto block px-4 py-2.5 text-center font-mono text-lg tracking-widest border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('input')}
                className="w-1/3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded text-xs"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="w-2/3 py-2 bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white font-semibold rounded text-xs"
              >
                {loading ? 'Validating...' : 'Verify & View Status'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Step 3: Customer Safe Tracking Information */}
      {step === 'view' && trackingData && (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden space-y-6">
          {/* Header Summary */}
          <div className="p-6 bg-slate-900 text-white space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono text-sky-300 uppercase tracking-widest">
                  Job Reference
                </span>
                <h2 className="text-xl font-bold tracking-tight">{trackingData.service_number}</h2>
              </div>
              <span className="px-3 py-1 bg-sky-800/80 text-sky-200 rounded-full text-xs font-semibold">
                {trackingData.status}
              </span>
            </div>
            <div className="text-xs text-slate-300 flex flex-wrap gap-x-6 gap-y-1">
              <span>Device: <strong className="text-white">{trackingData.device_brand_model}</strong></span>
              <span>Intake Date: <strong className="text-white">{trackingData.date_received}</strong></span>
              {trackingData.expected_delivery_date && (
                <span>Expected Pickup: <strong className="text-white">{trackingData.expected_delivery_date}</strong></span>
              )}
            </div>
          </div>

          {/* Visual Progress Timeline */}
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
              Repair Progress Timeline
            </h3>

            {/* Special status callout if Hold / Reopened / Cancelled */}
            {(trackingData.status === 'Hold' ||
              trackingData.status === 'Reopened' ||
              trackingData.status === 'Cancelled') && (
              <div className="mb-4 p-3 rounded border text-xs flex items-center gap-2 bg-amber-50 text-amber-900 border-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Current Notice:</strong> This repair is marked as{' '}
                  <span className="underline font-semibold">{trackingData.status}</span>. Our technician is
                  reviewing required components or special client instructions.
                </span>
              </div>
            )}

            {/* Linear visual progress bar */}
            <div className="relative flex justify-between items-center max-w-lg mx-auto py-3">
              {STANDARD_STAGES.map((stage, idx) => {
                const currentIdx = getStageIndex(trackingData.status);
                const isPassed = currentIdx >= idx;
                const isCurrent = currentIdx === idx;

                return (
                  <div key={stage} className="flex flex-col items-center relative z-10">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition ${
                        isPassed
                          ? 'bg-sky-700 text-white'
                          : 'bg-slate-100 text-slate-400 border border-slate-300'
                      }`}
                    >
                      {isPassed ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>
                    <span
                      className={`text-[11px] mt-1.5 font-medium ${
                        isCurrent ? 'text-sky-800 font-bold' : 'text-slate-500'
                      }`}
                    >
                      {stage}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Issue & Payment Details */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-3">
              <h4 className="font-semibold text-slate-900 uppercase text-[11px] tracking-wider text-slate-500">
                Reported Complaint
              </h4>
              <p className="p-3 bg-slate-50 rounded border border-slate-200 text-slate-700">
                {trackingData.repair_issue}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-slate-900 uppercase text-[11px] tracking-wider text-slate-500">
                Cost & Payment Breakdown
              </h4>
              <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Estimated / Final Repair Cost:</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(trackingData.final_cost)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Advance Payment Made:</span>
                  <span className="font-semibold">
                    - {formatCurrency(trackingData.advance_payment)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-slate-900 text-sm">
                  <span>Remaining Balance Due:</span>
                  <span>{formatCurrency(trackingData.remaining_balance)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Activity / Status Change History */}
          <div className="px-6 pb-6 text-xs space-y-3">
            <h4 className="font-semibold uppercase text-[11px] tracking-wider text-slate-500">
              Status Activity Log
            </h4>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded overflow-hidden">
              {trackingData.status_history.map((h, i) => (
                <div key={i} className="p-3 bg-slate-50/50 flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-slate-800">{h.status}</span>
                    {h.notes && <p className="text-slate-500 text-[11px] mt-0.5">{h.notes}</p>}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(h.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 flex justify-between items-center text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Verified Customer Session
              </span>
              <button
                onClick={() => {
                  setStep('input');
                  setTrackingData(null);
                  setOtp('');
                }}
                className="text-sky-700 hover:underline font-medium"
              >
                Track Another Device
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
