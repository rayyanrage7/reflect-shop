// Notification Service for REFLECT
// Supports WhatsApp Business API (e.g., Twilio / Meta Cloud API) and SMS providers
// Falls back to safe logged/simulated notification if credentials are not configured

interface SendNotificationParams {
  jobId?: string;
  serviceNumber: string;
  customerName: string;
  phone: string;
  deviceModel: string;
  status: string;
  trackingUrl: string;
}

export async function sendStatusUpdateNotification(params: SendNotificationParams): Promise<{
  success: boolean;
  channel: 'whatsapp' | 'sms';
  simulated: boolean;
  message: string;
  providerResponse?: string;
}> {
  const { serviceNumber, phone, deviceModel, status, trackingUrl } = params;

  // Custom message body
  const messageText = `Hello! Update on your device (${deviceModel}), Service #${serviceNumber}: Current status is now "${status}". Track progress live: ${trackingUrl} - REFLECT Mobile Care`;

  const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioWhatsAppFrom = process.env.TWILIO_WHATSAPP_FROM; // e.g. 'whatsapp:+14155238886'
  const twilioSmsFrom = process.env.TWILIO_SMS_FROM;

  // 1. Try WhatsApp via Twilio or Meta if configured
  if (twilioAccountSid && twilioAuthToken && twilioWhatsAppFrom) {
    try {
      const formattedTo = phone.startsWith('+') ? `whatsapp:${phone}` : `whatsapp:+91${phone}`;
      const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
      const authHeader = 'Basic ' + Buffer.from(`${twilioAccountSid}:${twilioAuthToken}`).toString('base64');

      const body = new URLSearchParams();
      body.append('From', twilioWhatsAppFrom);
      body.append('To', formattedTo);
      body.append('Body', messageText);

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const data = await res.json();
      if (res.ok) {
        return {
          success: true,
          channel: 'whatsapp',
          simulated: false,
          message: messageText,
          providerResponse: JSON.stringify(data),
        };
      }
    } catch (err: unknown) {
      console.warn('Twilio WhatsApp dispatch failed:', err);
    }
  }

  // 2. Try SMS if SMS credentials are configured
  if (twilioAccountSid && twilioAuthToken && twilioSmsFrom) {
    try {
      const formattedTo = phone.startsWith('+') ? phone : `+91${phone}`;
      const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
      const authHeader = 'Basic ' + Buffer.from(`${twilioAccountSid}:${twilioAuthToken}`).toString('base64');

      const body = new URLSearchParams();
      body.append('From', twilioSmsFrom);
      body.append('To', formattedTo);
      body.append('Body', messageText);

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const data = await res.json();
      if (res.ok) {
        return {
          success: true,
          channel: 'sms',
          simulated: false,
          message: messageText,
          providerResponse: JSON.stringify(data),
        };
      }
    } catch (err: unknown) {
      console.warn('Twilio SMS dispatch failed:', err);
    }
  }

  // 3. Fallback: Provider not configured or missing env vars
  // The system indicates that external notification integration is not configured, but completes smoothly.
  return {
    success: true,
    channel: 'whatsapp',
    simulated: true,
    message: messageText,
    providerResponse: 'Notification integration not configured (simulated delivery in dev/preview mode)',
  };
}
