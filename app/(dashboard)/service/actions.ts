'use server';

import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/auth';
import { generateServiceNumber, isValidPhone } from '@/lib/utils';
import { ServiceJobStatus } from '@/types/database';
import { sendStatusUpdateNotification } from '@/lib/notifications';
import { revalidatePath } from 'next/cache';

export interface CreateServiceJobInput {
  customerName: string;
  primaryPhone: string;
  alternatePhone?: string;
  deviceBrandModel: string;
  imei?: string;
  repairIssue: string;
  technicianNotes?: string;
  estimatedCost: number;
  finalCost?: number;
  advancePayment?: number;
  expectedDeliveryDate?: string;
}

export async function createServiceJobAction(input: CreateServiceJobInput) {
  try {
    const { user } = await requireAuth();
    const supabase = await createClient();

    if (!input.customerName || !input.customerName.trim()) {
      return { success: false, error: 'Customer name is required' };
    }
    if (!input.primaryPhone || !isValidPhone(input.primaryPhone)) {
      return { success: false, error: 'Valid primary contact phone number is required' };
    }
    if (input.alternatePhone && !isValidPhone(input.alternatePhone)) {
      return { success: false, error: 'Alternate contact phone format is invalid' };
    }
    if (!input.deviceBrandModel || !input.deviceBrandModel.trim()) {
      return { success: false, error: 'Device brand and model is required' };
    }
    if (!input.repairIssue || !input.repairIssue.trim()) {
      return { success: false, error: 'Repair issue description is required' };
    }

    const serviceNumber = generateServiceNumber();
    const estimatedCost = Number(input.estimatedCost) || 0;
    const finalCost = Number(input.finalCost) || estimatedCost;
    const advancePayment = Number(input.advancePayment) || 0;

    if (estimatedCost < 0 || finalCost < 0 || advancePayment < 0) {
      return { success: false, error: 'Cost and payment amounts cannot be negative.' };
    }

    // 1. Insert Service Job
    const { data: job, error: jobError } = await supabase
      .from('service_jobs')
      .insert({
        service_number: serviceNumber,
        customer_name: input.customerName.trim(),
        primary_phone: input.primaryPhone.trim(),
        alternate_phone: input.alternatePhone ? input.alternatePhone.trim() : null,
        device_brand_model: input.deviceBrandModel.trim(),
        imei: input.imei ? input.imei.trim() : null,
        repair_issue: input.repairIssue.trim(),
        technician_notes: input.technicianNotes || null,
        estimated_cost: estimatedCost,
        final_cost: finalCost,
        advance_payment: advancePayment,
        expected_delivery_date: input.expectedDeliveryDate || null,
        status: 'Created',
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single();

    if (jobError || !job) {
      return { success: false, error: jobError?.message || 'Failed to create repair job' };
    }

    // 2. Insert initial status history
    await supabase.from('service_status_history').insert({
      service_job_id: job.id,
      previous_status: null,
      new_status: 'Created',
      notes: 'Initial job created upon device intake',
      changed_by: user.id,
    });

    // 3. Dispatch Notification to customer
    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const trackingUrl = `${siteUrl}/track-repair?service=${serviceNumber}`;

    const notifyResult = await sendStatusUpdateNotification({
      jobId: job.id,
      serviceNumber,
      customerName: input.customerName,
      phone: input.primaryPhone,
      deviceModel: input.deviceBrandModel,
      status: 'Created (Device Received)',
      trackingUrl,
    });

    await supabase.from('notification_logs').insert({
      service_job_id: job.id,
      recipient_phone: input.primaryPhone.trim(),
      channel: notifyResult.channel,
      message: notifyResult.message,
      status: notifyResult.simulated ? 'simulated' : 'sent',
      provider_response: notifyResult.providerResponse || null,
    });

    revalidatePath('/service');
    revalidatePath('/dashboard');
    revalidatePath('/reports');

    return {
      success: true,
      serviceNumber,
      job,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create repair job';
    return { success: false, error: message };
  }
}

export async function updateServiceJobStatusAction(
  jobId: string,
  newStatus: ServiceJobStatus,
  notes?: string
) {
  try {
    const { user } = await requireAuth();
    const supabase = await createClient();

    const { data: job, error: fetchErr } = await supabase
      .from('service_jobs')
      .select('*')
      .eq('id', jobId)
      .single();

    if (fetchErr || !job) {
      return { success: false, error: 'Service job not found' };
    }

    const previousStatus = job.status as ServiceJobStatus;
    if (previousStatus === newStatus) {
      return {
        success: false,
        error: `Job is already in "${newStatus}" status.`,
      };
    }

    const updatePayload: Record<string, string | null> = {
      status: newStatus,
      updated_by: user.id,
    };

    if (newStatus === 'Delivered') {
      updatePayload.actual_delivery_date = new Date().toISOString().slice(0, 10);
    }

    const { data: updatedJob, error: updateErr } = await supabase
      .from('service_jobs')
      .update(updatePayload)
      .eq('id', jobId)
      .select()
      .single();

    if (updateErr) {
      return { success: false, error: updateErr.message };
    }

    await supabase.from('service_status_history').insert({
      service_job_id: jobId,
      previous_status: previousStatus,
      new_status: newStatus,
      notes: notes || null,
      changed_by: user.id,
    });

    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const trackingUrl = `${siteUrl}/track-repair?service=${job.service_number}`;

    const notifyResult = await sendStatusUpdateNotification({
      jobId: job.id,
      serviceNumber: job.service_number,
      customerName: job.customer_name,
      phone: job.primary_phone,
      deviceModel: job.device_brand_model,
      status: newStatus,
      trackingUrl,
    });

    await supabase.from('notification_logs').insert({
      service_job_id: job.id,
      recipient_phone: job.primary_phone,
      channel: notifyResult.channel,
      message: notifyResult.message,
      status: notifyResult.simulated ? 'simulated' : 'sent',
      provider_response: notifyResult.providerResponse || null,
    });

    revalidatePath('/service');
    revalidatePath('/dashboard');
    revalidatePath('/reports');

    return {
      success: true,
      job: updatedJob,
      notificationSent: !notifyResult.simulated,
      simulated: notifyResult.simulated,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update job status';
    return { success: false, error: message };
  }
}

export async function updateServiceJobDetailsAction(
  jobId: string,
  details: {
    finalCost?: number;
    advancePayment?: number;
    technicianNotes?: string;
    expectedDeliveryDate?: string;
  }
) {
  try {
    const { user } = await requireAuth();
    const supabase = await createClient();

    const updatePayload: Record<string, string | number | null> = {
      updated_by: user.id,
    };

    if (details.finalCost !== undefined) {
      if (details.finalCost < 0) {
        return { success: false, error: 'Final cost cannot be negative.' };
      }
      updatePayload.final_cost = details.finalCost;
    }
    if (details.advancePayment !== undefined) {
      if (details.advancePayment < 0) {
        return { success: false, error: 'Advance payment cannot be negative.' };
      }
      updatePayload.advance_payment = details.advancePayment;
    }
    if (details.technicianNotes !== undefined) {
      updatePayload.technician_notes = details.technicianNotes || null;
    }
    if (details.expectedDeliveryDate !== undefined) {
      updatePayload.expected_delivery_date = details.expectedDeliveryDate || null;
    }

    const { data: updatedJob, error } = await supabase
      .from('service_jobs')
      .update(updatePayload)
      .eq('id', jobId)
      .select()
      .single();

    if (error) return { success: false, error: error.message };

    revalidatePath('/service');
    revalidatePath('/dashboard');
    revalidatePath('/reports');
    return { success: true, job: updatedJob };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update';
    return { success: false, error: message };
  }
}
