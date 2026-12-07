import TrackRepairClient from './TrackRepairClient';

export const metadata = {
  title: 'Track Repair Status | REFLECT Mobile Care',
  description: 'Live mobile repair progress tracking portal for REFLECT customers',
};

export default function TrackRepairPage() {
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between">
      {/* Brand Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-sky-700 text-white flex items-center justify-center font-bold text-lg">
            R
          </div>
          <div>
            <span className="font-bold text-slate-900 tracking-tight">REFLECT</span>
            <span className="block text-[10px] text-slate-500 font-mono tracking-wider">CUSTOMER CARE PORTAL</span>
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Helpline: <strong className="text-slate-800">+91 98765 43210</strong>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-6 my-4">
        <TrackRepairClient />
      </main>

      {/* Footer */}
      <footer className="py-4 border-t border-slate-200 text-center text-xs text-slate-500 bg-white">
        © {new Date().getFullYear()} REFLECT Mobile Care • Secure Customer Repair Tracking
      </footer>
    </div>
  );
}
