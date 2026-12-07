import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import DashboardShell from '@/components/DashboardShell';

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const current = await getCurrentUser();

  if (!current || !current.profile) {
    redirect('/login');
  }

  return <DashboardShell userProfile={current.profile}>{children}</DashboardShell>;
}
