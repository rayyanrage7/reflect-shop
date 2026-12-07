'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function loginAction(formData: FormData) {
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: error?.message || 'Invalid email or password.' };
  }

  // Verify user has an active staff/admin profile
  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('is_active, role')
    .eq('id', data.user.id)
    .single();

  if (profileErr || !profile) {
    await supabase.auth.signOut();
    return {
      error:
        'Your user account has no staff profile configured in the profiles table. Please contact an administrator.',
    };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return {
      error: 'Your account has been deactivated. Please contact an administrator.',
    };
  }

  redirect('/dashboard');
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
