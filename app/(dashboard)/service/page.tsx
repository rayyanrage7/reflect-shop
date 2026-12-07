import { createClient } from '@/lib/supabase/server';
import ServiceManagementView from './ServiceManagementView';
import { ServiceJob } from '@/types/database';
import { Wrench } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ServicePage() {
  const supabase = await createClient();

  const { data: jobs, error } = await supabase
    .from('service_jobs')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Wrench className="w-5 h-5 text-sky-700" />
          Service & Repair Management
        </h2>
        <p className="text-sm text-slate-500">
          Intake customer devices, assign repair stages, track internal notes, update costs and trigger notifications
        </p>
      </div>

      <ServiceManagementView initialJobs={(jobs as ServiceJob[]) || []} />
    </div>
  );
}
