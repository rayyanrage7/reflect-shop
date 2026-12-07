'use client';

import { useState } from 'react';
import { loginAction } from './actions';
import { Lock, Mail, ShieldAlert, ArrowRight, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const res = await loginAction(formData);

    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg border border-slate-200 shadow-sm p-8 space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded bg-sky-700 text-white flex items-center justify-center font-bold text-2xl mx-auto shadow-xs">
            R
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">REFLECT</h1>
          <p className="text-xs text-slate-500">
            Mobile Shop Inventory & Service Management System
          </p>
        </div>

        {error && (
          <div className="p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Staff Email / Username</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                name="email"
                required
                placeholder="staff@reflect.com"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                name="password"
                required
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white font-semibold rounded text-xs transition flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                Secure Staff Sign In
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
          Customer looking to check repair status?{' '}
          <Link href="/track-repair" className="text-sky-700 font-semibold hover:underline">
            Track Repair Here
          </Link>
        </div>
      </div>
    </div>
  );
}
