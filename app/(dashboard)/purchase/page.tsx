import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';
import PurchaseForm from './PurchaseForm';
import { PurchaseRecord } from '@/types/database';
import { formatCurrency } from '@/lib/utils';
import { ShoppingCart, History } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function PurchasePage() {
  const supabase = await createClient();
  const current = await getCurrentUser();

  const [
    { data: conditionsData, error: condError },
    { data: purchasesData, error: purError },
  ] = await Promise.all([
    supabase
      .from('device_conditions')
      .select('name')
      .order('created_at', { ascending: true }),
    supabase
      .from('purchases')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  if (condError) throw new Error(condError.message);
  if (purError) throw new Error(purError.message);

  const conditions = conditionsData?.map((c) => c.name) || [];
  const recentPurchases = (purchasesData as PurchaseRecord[]) || [];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-sky-700" />
          Purchase & Stock Inward
        </h2>
        <p className="text-sm text-slate-500">
          Record newly bought mobile phones into inventory with validation and auto-serial generation
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PurchaseForm
            conditions={conditions}
            isAdmin={current?.profile?.role === 'admin'}
          />
        </div>

        <div className="space-y-4">
          <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-slate-500" />
              Recent Purchases
            </h3>
            <div className="space-y-3">
              {recentPurchases.length > 0 ? (
                recentPurchases.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-slate-50/80 rounded border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-sky-800">
                        {item.serial_number}
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(item.purchase_price)}
                      </span>
                    </div>
                    <div className="font-medium text-slate-800">
                      {item.model_name} ({item.ram_storage})
                    </div>
                    <div className="text-slate-500 flex justify-between">
                      <span>Seller: {item.seller_name}</span>
                      <span>{item.purchase_date}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 py-3 text-center">
                  No purchases recorded yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
