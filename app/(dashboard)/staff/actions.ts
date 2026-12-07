'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth';
import { UserRole } from '@/types/database';
import { revalidatePath } from 'next/cache';

// Admin dynamically creates new staff member
export async function createStaffAccountAction(formData: {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
}) {
  try {
    await requireAdmin();
    const adminSupabase = createAdminClient();

    if (!formData.email || !formData.password || !formData.fullName) {
      return { success: false, error: 'All fields are required.' };
    }

    if (formData.password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    // 1. Create user in Supabase Auth via Admin API
    const { data: userRecord, error: authError } = await adminSupabase.auth.admin.createUser({
      email: formData.email.trim(),
      password: formData.password,
      email_confirm: true,
      user_metadata: {
        full_name: formData.fullName.trim(),
        role: formData.role,
      },
    });

    if (authError || !userRecord.user) {
      return { success: false, error: authError?.message || 'Failed to create user' };
    }

    // 2. Insert into public.profiles
    const { error: profileError } = await adminSupabase.from('profiles').insert({
      id: userRecord.user.id,
      email: formData.email.trim(),
      full_name: formData.fullName.trim(),
      role: formData.role,
      is_active: true,
    });

    if (profileError) {
      // rollback auth user if profile insert failed
      await adminSupabase.auth.admin.deleteUser(userRecord.user.id);
      return { success: false, error: profileError.message };
    }

    revalidatePath('/staff');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create staff account';
    return { success: false, error: message };
  }
}

// Admin toggle activate/deactivate
export async function toggleStaffStatusAction(userId: string, currentStatus: boolean) {
  try {
    await requireAdmin();
    const adminSupabase = createAdminClient();

    const { error } = await adminSupabase
      .from('profiles')
      .update({ is_active: !currentStatus })
      .eq('id', userId);

    if (error) return { success: false, error: error.message };

    revalidatePath('/staff');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update user';
    return { success: false, error: message };
  }
}

// Admin reset staff password
export async function resetStaffPasswordAction(userId: string, newPassword: string) {
  try {
    await requireAdmin();
    const adminSupabase = createAdminClient();

    if (newPassword.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters long.' };
    }

    const { error } = await adminSupabase.auth.admin.updateUserById(userId, {
      password: newPassword,
    });

    if (error) return { success: false, error: error.message };

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to reset password';
    return { success: false, error: message };
  }
}
