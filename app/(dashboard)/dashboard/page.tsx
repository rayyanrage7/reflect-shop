import { createClient } from '@/lib/supabase/server';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';
import {
  Package,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  ShoppingBag,
  Wrench,
  Truck,
  PlusCircle,
} from 'lucide-react';
import { SaleRecord, PurchaseRecord } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { data: inventoryData, error: invError },
    { data: recentSales, error: salesError },
    { data: recentPurchases, error: purchasesError },
    { data: activeRepairs, error: repairsError },
    { data: pendingDeliveries, error: deliveriesError },
  ] = await Promise.all([
    supabase.from('inventory').select('id, status, purchase_price, extra_charges'),
    supabase.from('sales').select('*').order('created_at', { ascending: false }).limit(5),
    supabase.from('purchases').select('*').order('created_at', { ascending: false }).limit(5),
    supabase
      .from('service_jobs')
      .select('id')
      .in('status', ['Created', 'Pending', 'In Repair', 'Hold', 'Reopened']),
    supabase.from('service_jobs').select('id').eq('status', 'Completed'),
  ]);

  const queryError =
    invError || salesError || purchasesError || repairsError || deliveriesError;
  if (queryError) {
    throw new Error(`Supabase query failed: ${queryError.message}`);
  }

  const inventory = inventoryData || [];
  const totalInventory = inventory.length;
  const availableDevices = inventory.filter((i) => i.status === 'Available').length;
  const soldDevices = inventory.filter((i) => i.status === 'Sold').length;

  const totalAvailablePurchaseValue = inventory
    .filter((i) => i.status === 'Available')
    .reduce(
      (sum, item) =>
        sum + (Number(item.purchase_price) || 0) + (Number(item.extra_charges) || 0),
      0
    );

  const activeRepairCount = activeRepairs?.length || 0;
  const pendingDeliveryCount = pendingDeliveries?.length || 0;

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Overview Dashboard</h2>
          <p className="text-sm text-slate-500">
            Real-time business summary and device inventory status
          </p>
        </div>

        {/* Quick action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/purchase"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            New Purchase
          </Link>
          <Link
            href="/sales"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-700 hover:bg-sky-800 text-white text-xs font-medium rounded transition"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            New Sale
          </Link>
          <Link
            href="/service"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-medium rounded transition"
          >
            <Wrench className="w-3.5 h-3.5 text-slate-600" />
            Book Repair
          </Link>
          <Link
            href="/inventory"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-medium rounded transition"
          >
            <Package className="w-3.5 h-3.5 text-slate-600" />
            Inventory
          </Link>
          <Link
            href="/reports"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-medium rounded transition"
          >
            Reports
          </Link>
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Stock</span>
            <Package className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalInventory}</div>
          <p className="text-xs text-slate-500 mt-1">All recorded devices</p>
        </div>

        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Available Stock</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700">{availableDevices}</div>
          <p className="text-xs text-slate-500 mt-1">Ready for sale in shop</p>
        </div>

        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Sold Devices</span>
            <TrendingUp className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{soldDevices}</div>
          <p className="text-xs text-slate-500 mt-1">Out of stock / Sold</p>
        </div>

        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Inventory Asset Value</span>
            <ArrowUpRight className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatCurrency(totalAvailablePurchaseValue)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Cost value of active stock</p>
        </div>
      </div>

      {/* Repair & Service Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Repair Jobs
              </p>
              <h3 className="text-xl font-bold text-slate-900">{activeRepairCount} Jobs</h3>
              <p className="text-xs text-slate-500">Under diagnosis, repair or awaiting parts</p>
            </div>
          </div>
          <Link
            href="/service"
            className="text-xs font-medium text-sky-700 hover:text-sky-800 hover:underline"
          >
            Manage Jobs →
          </Link>
        </div>

        <div className="bg-white p-4 rounded border border-slate-200 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Ready for Delivery
              </p>
              <h3 className="text-xl font-bold text-slate-900">{pendingDeliveryCount} Devices</h3>
              <p className="text-xs text-slate-500">Repaired & waiting for customer pickup</p>
            </div>
          </div>
          <Link
            href="/service"
            className="text-xs font-medium text-sky-700 hover:text-sky-800 hover:underline"
          >
            View Completed →
          </Link>
        </div>
      </div>

      {/* Recent Activity Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-sky-600" />
              Recent Sales
            </h3>
            <Link href="/sales" className="text-xs text-sky-600 hover:text-sky-800 font-medium">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5">Invoice</th>
                  <th className="px-4 py-2.5">Model</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSales && recentSales.length > 0 ? (
                  recentSales.map((sale: SaleRecord) => (
                    <tr key={sale.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-2.5 font-mono text-slate-700 font-medium">
                        {sale.invoice_number}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800 font-medium">{sale.model_name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{sale.customer_name}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {formatCurrency(sale.sale_price)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                          {sale.payment_method}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      No sales recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-600" />
              Recent Purchases
            </h3>
            <Link href="/purchase" className="text-xs text-sky-600 hover:text-sky-800 font-medium">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5">Serial</th>
                  <th className="px-4 py-2.5">Model</th>
                  <th className="px-4 py-2.5">Seller</th>
                  <th className="px-4 py-2.5">Cost</th>
                  <th className="px-4 py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentPurchases && recentPurchases.length > 0 ? (
                  recentPurchases.map((purchase: PurchaseRecord) => (
                    <tr key={purchase.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-2.5 font-mono text-slate-700 font-medium">
                        {purchase.serial_number}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800 font-medium">
                        {purchase.model_name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{purchase.seller_name}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {formatCurrency(purchase.purchase_price)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{purchase.purchase_date}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      No purchases recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
