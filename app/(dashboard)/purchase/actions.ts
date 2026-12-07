'use server';

import { createClient } from '@/lib/supabase/server';
import { requireAuth, requireAdmin } from '@/lib/auth';
import { generateSerialNumber, isImeiNotApplicable, isValidIMEI, isValidPhone } from '@/lib/utils';
import { revalidatePath } from 'next/cache';

export interface CreatePurchaseInput {
  imei?: string | null;
  model_name: string;
  ram_storage: string;
  condition: string;
  purchase_price: number;
  expected_selling_price?: number;
  extra_charges?: number;
  extra_charges_service_type?: string;
  extra_charges_remarks?: string;
  seller_name: string;
  seller_phone: string;
  alternate_phone?: string;
  purchase_date: string;
}

export async function createPurchaseAction(formData: CreatePurchaseInput) {
  try {
    const { user } = await requireAuth();
    const supabase = await createClient();

    const imeiInput = (formData.imei ?? '').trim();
    const isNA = !imeiInput || isImeiNotApplicable(imeiInput);

    if (!isNA && !isValidIMEI(imeiInput)) {
      return { success: false, error: 'IMEI must be exactly 15 numeric digits (or N/A).' };
    }
    if (!formData.model_name || !formData.model_name.trim()) {
      return { success: false, error: 'Model name is required.' };
    }
    if (!formData.ram_storage || !formData.ram_storage.trim()) {
      return { success: false, error: 'RAM / Storage configuration is required.' };
    }
    if (!formData.condition) {
      return { success: false, error: 'Device condition is required.' };
    }
    if (formData.purchase_price === undefined || formData.purchase_price < 0) {
      return { success: false, error: 'Purchase price must be a valid non-negative number.' };
    }
    if (!formData.seller_name || !formData.seller_name.trim()) {
      return { success: false, error: 'Seller name is required.' };
    }
    if (!formData.seller_phone || !isValidPhone(formData.seller_phone)) {
      return { success: false, error: 'Valid seller contact number is required.' };
    }
    if (formData.alternate_phone && !isValidPhone(formData.alternate_phone)) {
      return { success: false, error: 'Alternate phone format is invalid.' };
    }

    const cleanImei: string | null = isNA ? null : imeiInput;

    // Prevent duplicate IMEI in inventory when provided
    if (cleanImei) {
      const { data: existingImei } = await supabase
        .from('inventory')
        .select('id, serial_number')
        .eq('imei', cleanImei)
        .maybeSingle();

      if (existingImei) {
        return {
          success: false,
          error: `Device with IMEI ${cleanImei} already exists in inventory (Serial: ${existingImei.serial_number}).`,
        };
      }
    }

    const serialNumber = generateSerialNumber();
    const extraCharges = Number(formData.extra_charges) || 0;
    const expectedSellingPrice = Number(formData.expected_selling_price) || 0;
    const purchaseDate = formData.purchase_date || new Date().toISOString().slice(0, 10);

    // 1. Insert into inventory (Status: Available)
    const { data: inventoryItem, error: invError } = await supabase
      .from('inventory')
      .insert({
        serial_number: serialNumber,
        model_name: formData.model_name.trim(),
        ram_storage: formData.ram_storage.trim(),
        imei: cleanImei,
        condition: formData.condition,
        purchase_price: formData.purchase_price,
        expected_selling_price: expectedSellingPrice,
        extra_charges: extraCharges,
        extra_charges_service_type: formData.extra_charges_service_type || null,
        extra_charges_remarks: formData.extra_charges_remarks || null,
        seller_name: formData.seller_name.trim(),
        seller_phone: formData.seller_phone.trim(),
        alternate_phone: formData.alternate_phone ? formData.alternate_phone.trim() : null,
        purchase_date: purchaseDate,
        status: 'Available',
        created_by: user.id,
      })
      .select()
      .single();

    if (invError) {
      return { success: false, error: invError.message };
    }

    // 2. Save into historical purchases table
    const { error: purchaseError } = await supabase.from('purchases').insert({
      inventory_id: inventoryItem.id,
      serial_number: serialNumber,
      imei: cleanImei,
      model_name: formData.model_name.trim(),
      ram_storage: formData.ram_storage.trim(),
      condition: formData.condition,
      purchase_price: formData.purchase_price,
      extra_charges: extraCharges,
      extra_charges_service_type: formData.extra_charges_service_type || null,
      extra_charges_remarks: formData.extra_charges_remarks || null,
      seller_name: formData.seller_name.trim(),
      seller_phone: formData.seller_phone.trim(),
      alternate_phone: formData.alternate_phone ? formData.alternate_phone.trim() : null,
      purchase_date: purchaseDate,
      created_by: user.id,
    });

    if (purchaseError) {
      await supabase.from('inventory').delete().eq('id', inventoryItem.id);
      return { success: false, error: purchaseError.message };
    }

    revalidatePath('/inventory');
    revalidatePath('/purchase');
    revalidatePath('/sales');
    revalidatePath('/dashboard');
    revalidatePath('/reports');

    return {
      success: true,
      serialNumber,
      inventoryId: inventoryItem.id,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create purchase';
    return { success: false, error: message };
  }
}

export async function addDeviceConditionAction(name: string) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    if (!name || !name.trim()) {
      return { success: false, error: 'Condition name is required' };
    }

    const { error } = await supabase
      .from('device_conditions')
      .insert({ name: name.trim() });

    if (error) return { success: false, error: error.message };

    revalidatePath('/purchase');
    revalidatePath('/inventory');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to add condition';
    return { success: false, error: message };
  }
}
