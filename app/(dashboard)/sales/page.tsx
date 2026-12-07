import { createClient } from '@/lib/supabase/server';
import SalesClientView from './SalesClientView';
import { InventoryItem, SaleRecord } from '@/types/database';
import { Smartphone } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function SalesPage() {
  const supabase = await createClient();

  const [
    { data: availableDevices, error: invError },
    { data: salesHistory, error: salesError },
  ] = await Promise.all([
    supabase
      .from('inventory')
      .select('*')
      .eq('status', 'Available')
      .order('model_name', { ascending: true }),
    supabase
      .from('sales')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  if (invError) throw new Error(invError.message);
  if (salesError) throw new Error(salesError.message);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-sky-700" />
          Sales & POS Billing
        </h2>
        <p className="text-sm text-slate-500">
          Sell stock inventory, calculate net profits, register customer details, and generate printable invoices
        </p>
      </div>

      <SalesClientView
        availableDevices={(availableDevices as InventoryItem[]) || []}
        initialSales={(salesHistory as SaleRecord[]) || []}
      />
    </div>
  );
}
