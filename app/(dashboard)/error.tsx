'use client';

import { useEffect } from 'react';
import { AlertCircle, RefreshCw, Key } from 'lucide-react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application Server Error:', error);
  }, [error]);

  const isSupabaseConfig =
    error.message?.includes('Missing NEXT_PUBLIC_SUPABASE') ||
    error.message?.includes('Missing') ||
    error.message?.includes('Supabase') ||
    error.message?.includes('fetch failed') ||
    error.message?.includes('URL and Key');

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg border border-slate-200 shadow-sm p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
          <AlertCircle className="w-6 h-6" />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900">
            {isSupabaseConfig ? 'Supabase Connection Error' : 'Server Error'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {error.message || 'An unexpected server error occurred.'}
          </p>
        </div>

        {isSupabaseConfig && (
          <div className="p-3.5 bg-slate-50 rounded border border-slate-200 text-left text-xs text-slate-600 space-y-2">
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-sky-700" />
              Verify .env.local Supabase Credentials:
            </div>
            <pre className="p-2 bg-slate-900 text-slate-100 rounded text-[11px] overflow-x-auto font-mono">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key`}
            </pre>
            <p className="text-[11px] text-slate-500">
              Ensure <code className="text-sky-700">supabase/schema.sql</code> has been executed in your Supabase SQL Editor and restart the server after updating <code className="text-sky-700">.env.local</code>.
            </p>
          </div>
        )}

        <div className="pt-2 flex justify-center gap-2">
          <button
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded shadow-xs transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      </div>
    </div>
  );
}
