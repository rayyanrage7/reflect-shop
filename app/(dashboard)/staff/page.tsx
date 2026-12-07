import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth';
import StaffManagementClient from './StaffManagementClient';
import { Profile } from '@/types/database';
import { Users } from 'lucide-react';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function StaffPage() {
  try {
    await requireAdmin();
  } catch {
    redirect('/dashboard');
  }

  const supabase = await createClient();

  const { data: staffList, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Users className="w-5 h-5 text-sky-700" />
          Staff & Access Management
        </h2>
        <p className="text-sm text-slate-500">
          Admin-only panel to dynamically provision staff accounts, manage RBAC privileges and revoke credentials
        </p>
      </div>

      <StaffManagementClient initialStaff={(staffList as Profile[]) || []} />
    </div>
  );
}
