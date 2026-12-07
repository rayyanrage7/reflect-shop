import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';
import InventoryTable from './InventoryTable';
import { InventoryItem } from '@/types/database';
import { Package } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function InventoryPage() {
  const supabase = await createClient();
  const current = await getCurrentUser();

  const [
    { data: invData, error: invError },
    { data: conditionsData, error: condError },
  ] = await Promise.all([
    supabase
      .from('inventory')
      .select('*')
      .order('purchase_date', { ascending: false }),
    supabase
      .from('device_conditions')
      .select('name')
      .order('created_at', { ascending: true }),
  ]);

  if (invError) throw new Error(invError.message);
  if (condError) throw new Error(condError.message);

  const inventory = (invData as InventoryItem[]) || [];
  const conditions = conditionsData?.map((c) => c.name) || [];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Package className="w-5 h-5 text-sky-700" />
          Inventory Management
        </h2>
        <p className="text-sm text-slate-500">
          Browse, search, filter, and inspect mobile shop inventory
        </p>
      </div>

      <InventoryTable
        initialItems={inventory}
        conditions={conditions}
        isAdmin={current?.profile?.role === 'admin'}
      />
    </div>
  );
}
