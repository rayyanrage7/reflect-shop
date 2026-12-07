'use server';

import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/auth';
import { generateInvoiceNumber, isValidPhone } from '@/lib/utils';
import { PaymentMethod } from '@/types/database';
import { revalidatePath } from 'next/cache';

export interface CreateSaleInput {
  inventoryId: string;
  customerName: string;
  customerPhone: string;
  alternatePhone?: string;
  salePrice: number;
  paymentMethod: PaymentMethod;
  saleDate: string;
  notes?: string;
}

export async function createSaleAction(input: CreateSaleInput) {
  try {
    const { user } = await requireAuth();
    const supabase = await createClient();

    // 1. Validation
    if (!input.inventoryId) {
      return { success: false, error: 'Please select an available device to sell.' };
    }
    if (!input.customerName || !input.customerName.trim()) {
      return { success: false, error: 'Customer name is required.' };
    }
    if (!input.customerPhone || !isValidPhone(input.customerPhone)) {
      return { success: false, error: 'Valid customer contact number is required.' };
    }
    if (input.salePrice === undefined || input.salePrice < 0) {
      return { success: false, error: 'Sale price must be a valid non-negative amount.' };
    }

    // 2. Fetch device details & verify Availability
    const { data: device, error: devError } = await supabase
      .from('inventory')
      .select('*')
      .eq('id', input.inventoryId)
      .single();

    if (devError || !device) {
      return { success: false, error: 'Selected device not found in inventory.' };
    }

    if (device.status !== 'Available') {
      return {
        success: false,
        error: `Device ${device.serial_number} is already marked as "${device.status}" and cannot be sold.`,
      };
    }

    // 3. Financial calculations
    const purchaseCost = Number(device.purchase_price) || 0;
    const extraCost = Number(device.extra_charges) || 0;
    const totalCost = purchaseCost + extraCost;
    const netProfit = Number(input.salePrice) - totalCost;

    const invoiceNumber = generateInvoiceNumber();

    // 4. Update Inventory status to 'Sold' first (safeguard)
    const { error: invUpdateError } = await supabase
      .from('inventory')
      .update({ status: 'Sold' })
      .eq('id', device.id)
      .eq('status', 'Available'); // optimistic concurrency check

    if (invUpdateError) {
      return { success: false, error: 'Failed to update device status. Please retry.' };
    }

    // 5. Insert Sale Record
    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert({
        invoice_number: invoiceNumber,
        inventory_id: device.id,
        serial_number: device.serial_number,
        model_name: device.model_name,
        imei: device.imei,
        sale_price: input.salePrice,
        purchase_cost: purchaseCost,
        extra_cost: extraCost,
        net_profit: netProfit,
        payment_method: input.paymentMethod,
        customer_name: input.customerName.trim(),
        customer_phone: input.customerPhone.trim(),
        alternate_phone: input.alternatePhone ? input.alternatePhone.trim() : null,
        sale_date: input.saleDate || new Date().toISOString().slice(0, 10),
        notes: input.notes || null,
        created_by: user.id,
      })
      .select()
      .single();

    if (saleError) {
      // Revert device availability if sale insert failed
      await supabase.from('inventory').update({ status: 'Available' }).eq('id', device.id);
      return { success: false, error: saleError.message };
    }

    revalidatePath('/sales');
    revalidatePath('/inventory');
    revalidatePath('/dashboard');
    revalidatePath('/reports');

    return {
      success: true,
      sale,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to record sale';
    return { success: false, error: message };
  }
}
