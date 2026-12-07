'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { CustomerTrackingView } from '@/types/database';

export async function requestCustomerOTPAction(serviceNumber: string, phone: string) {
  try {
    const supabase = createAdminClient();
    const cleanService = serviceNumber.trim();
    const cleanPhone = phone.replace(/[\s-]/g, '').slice(-10);

    if (!cleanService || cleanPhone.length < 10) {
      return { success: false, error: 'Valid service number and 10-digit phone number are required.' };
    }

    // 1. Verify existence of service job with matching phone number
    const { data: job, error: jobErr } = await supabase
      .from('service_jobs')
      .select('id, service_number, primary_phone')
      .ilike('service_number', cleanService)
      .maybeSingle();

    if (jobErr || !job) {
      return { success: false, error: 'No repair job found with this Service Number.' };
    }

    const jobPhoneClean = job.primary_phone.replace(/[\s-]/g, '').slice(-10);
    if (jobPhoneClean !== cleanPhone) {
      return {
        success: false,
        error: 'Phone number does not match the registered contact for this service job.',
      };
    }

    // 2. Rate limiting: max 5 OTP requests in the last 15 minutes for this service number
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { count } = await supabase
      .from('customer_otps')
      .select('id', { count: 'exact', head: true })
      .eq('service_number', job.service_number)
      .gte('created_at', fifteenMinutesAgo);

    if ((count || 0) >= 5) {
      return {
        success: false,
        error: 'Too many verification requests. Please wait 15 minutes before trying again.',
      };
    }

    // 3. Generate a 6-digit numeric OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { error: insertErr } = await supabase.from('customer_otps').insert({
      service_number: job.service_number,
      phone: cleanPhone,
      otp_code: otpCode,
      expires_at: expiresAt,
      is_verified: false,
    });

    if (insertErr) {
      return { success: false, error: 'Failed to generate verification code.' };
    }

    // Optional SMS dispatch if Twilio SMS is configured
    const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioSmsFrom = process.env.TWILIO_SMS_FROM;

    if (twilioAccountSid && twilioAuthToken && twilioSmsFrom) {
      try {
        const formattedTo = phone.startsWith('+') ? phone.trim() : `+91${cleanPhone}`;
        const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
        const authHeader = 'Basic ' + Buffer.from(`${twilioAccountSid}:${twilioAuthToken}`).toString('base64');
        const body = new URLSearchParams();
        body.append('From', twilioSmsFrom);
        body.append('To', formattedTo);
        body.append('Body', `Your REFLECT repair tracking verification OTP for ${job.service_number} is: ${otpCode}. Valid for 10 minutes.`);

        const res = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        });

        if (res.ok) {
          return {
            success: true,
            message: 'Verification code sent to your registered mobile number.',
          };
        }
      } catch (err) {
        console.warn('OTP SMS dispatch failed:', err);
      }
    }

    return {
      success: true,
      message: 'Verification code generated (SMS provider not configured).',
      devPreviewCode: otpCode,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to request OTP';
    return { success: false, error: message };
  }
}

export async function verifyCustomerOTPAction(
  serviceNumber: string,
  phone: string,
  otp: string
): Promise<{ success: boolean; data?: CustomerTrackingView; error?: string }> {
  try {
    const supabase = createAdminClient();
    const cleanService = serviceNumber.trim();
    const cleanPhone = phone.replace(/[\s-]/g, '').slice(-10);

    // 1. Fetch latest non-expired OTP for this service number and phone
    const { data: latestOtp } = await supabase
      .from('customer_otps')
      .select('*')
      .ilike('service_number', cleanService)
      .eq('phone', cleanPhone)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!latestOtp) {
      return { success: false, error: 'Verification code expired or not found. Please request a new code.' };
    }

    if (latestOtp.attempts >= 5) {
      return { success: false, error: 'Too many incorrect attempts. Please request a new OTP.' };
    }

    if (latestOtp.otp_code !== otp.trim()) {
      await supabase
        .from('customer_otps')
        .update({ attempts: latestOtp.attempts + 1 })
        .eq('id', latestOtp.id);
      return { success: false, error: 'Invalid verification code.' };
    }

    await supabase
      .from('customer_otps')
      .update({ is_verified: true })
      .eq('id', latestOtp.id);

    // 2. Fetch customer-safe service job information (strictly excluding technician_notes)
    const { data: job, error: jobErr } = await supabase
      .from('service_jobs')
      .select(
        'id, service_number, device_brand_model, date_received, repair_issue, status, expected_delivery_date, advance_payment, final_cost, remaining_balance, updated_at'
      )
      .ilike('service_number', cleanService)
      .single();

    if (jobErr || !job) {
      return { success: false, error: 'Service job record not found.' };
    }

    // 3. Fetch status history
    const { data: history } = await supabase
      .from('service_status_history')
      .select('new_status, created_at, notes')
      .eq('service_job_id', job.id)
      .order('created_at', { ascending: true });

    const trackingData: CustomerTrackingView = {
      service_number: job.service_number,
      device_brand_model: job.device_brand_model,
      date_received: job.date_received,
      repair_issue: job.repair_issue,
      status: job.status,
      expected_delivery_date: job.expected_delivery_date,
      advance_payment: job.advance_payment,
      final_cost: job.final_cost,
      remaining_balance: job.remaining_balance,
      updated_at: job.updated_at,
      status_history: (history || []).map((h) => ({
        status: h.new_status,
        created_at: h.created_at,
        notes: h.notes,
      })),
    };

    return {
      success: true,
      data: trackingData,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Verification failed';
    return { success: false, error: message };
  }
}
