import { createClient } from '@/lib/supabase/server';
import ReportsView from './ReportsView';
import { BarChart3 } from 'lucide-react';
import { SaleRecord, PurchaseRecord, ServiceJob } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const supabase = await createClient();

  const [
    { data: sales, error: salesError },
    { data: purchases, error: purchasesError },
    { data: inventory, error: invError },
    { data: repairs, error: repairsError },
  ] = await Promise.all([
    supabase.from('sales').select('*').order('sale_date', { ascending: false }),
    supabase.from('purchases').select('*').order('purchase_date', { ascending: false }),
    supabase.from('inventory').select('id, status, purchase_price, extra_charges'),
    supabase.from('service_jobs').select('*'),
  ]);

  const queryError = salesError || purchasesError || invError || repairsError;
  if (queryError) throw new Error(queryError.message);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-sky-700" />
          Reports & Business Analytics
        </h2>
        <p className="text-sm text-slate-500">
          Analyze sales performance, inventory valuation, true net profit/loss, and repair statistics with export options
        </p>
      </div>

      <ReportsView
        sales={(sales as SaleRecord[]) || []}
        purchases={(purchases as PurchaseRecord[]) || []}
        inventory={inventory || []}
        repairs={(repairs as ServiceJob[]) || []}
      />
    </div>
  );
}
