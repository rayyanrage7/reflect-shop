import { createClient } from '@/lib/supabase/server';
import { Profile } from '@/types/database';

export async function getCurrentUser(): Promise<{
  user: { id: string; email: string };
  profile: Profile | null;
} | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profile && !profile.is_active) {
    return null;
  }

  return {
    user: { id: user.id, email: user.email || '' },
    profile: profile as Profile | null,
  };
}

export async function requireAuth() {
  const current = await getCurrentUser();
  if (!current || !current.user || !current.profile || !current.profile.is_active) {
    throw new Error('Unauthorized: Active staff profile required.');
  }
  return current;
}

export async function requireAdmin() {
  const current = await requireAuth();
  if (current.profile?.role !== 'admin') {
    throw new Error('Forbidden: Admin access required.');
  }
  return current;
}
