'use server';

import { createClient } from '@/lib/supabase/server';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

export async function updateInventoryItemAction(id: string, updates: {
  model_name?: string;
  ram_storage?: string;
  condition?: string;
  expected_selling_price?: number;
  extra_charges?: number;
  extra_charges_remarks?: string;
}) {
  try {
    await requireAuth();
    const supabase = await createClient();

    const { error } = await supabase
      .from('inventory')
      .update(updates)
      .eq('id', id);

    if (error) return { success: false, error: error.message };

    revalidatePath('/inventory');
    revalidatePath('/sales');
    revalidatePath('/dashboard');
    revalidatePath('/reports');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update';
    return { success: false, error: message };
  }
}

// Delete inventory: Admin only with safeguards (cannot delete if already sold)
export async function deleteInventoryItemAction(id: string) {
  try {
    await requireAdmin();
    const supabase = await createClient();

    // Verify if item is sold
    const { data: item } = await supabase
      .from('inventory')
      .select('status, serial_number')
      .eq('id', id)
      .single();

    if (item?.status === 'Sold') {
      return { success: false, error: 'Cannot delete an inventory item that has already been sold.' };
    }

    const { error } = await supabase
      .from('inventory')
      .delete()
      .eq('id', id);

    if (error) return { success: false, error: error.message };

    revalidatePath('/inventory');
    revalidatePath('/sales');
    revalidatePath('/dashboard');
    revalidatePath('/reports');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete';
    return { success: false, error: message };
  }
}
