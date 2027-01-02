const axios = require('axios');

function cleanSecret(val) {
  const s = String(val || '').trim();
  if (!s || s.startsWith('your_') || s.includes('placeholder') || s === 'changeme') return '';
  return s;
}

/**
 * Formats a phone number into E.164 format for Twilio (e.g. 0712345678 -> +254712345678).
 */
function normalizeTwilioPhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';
  if (raw.startsWith('+')) {
    const digits = raw.replace(/\D/g, '');
    return digits.length >= 9 ? `+${digits}` : '';
  }
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('254') && digits.length >= 12) return `+${digits}`;
  if (digits.startsWith('0') && digits.length === 10) return `+254${digits.slice(1)}`;
  if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) return `+254${digits}`;
  return `+${digits}`;
}

function getTwilioConfig(overrides = {}) {
  const accountSid = cleanSecret(overrides.accountSid || process.env.TWILIO_ACCOUNT_SID);
  const apiKeySid = cleanSecret(overrides.apiKeySid || process.env.TWILIO_API_KEY_SID);
  const apiKeySecret = cleanSecret(overrides.apiKeySecret || process.env.TWILIO_API_KEY_SECRET);
  const authToken = cleanSecret(overrides.authToken || process.env.TWILIO_AUTH_TOKEN);
  const fromNumber = cleanSecret(overrides.fromNumber || process.env.TWILIO_PHONE_NUMBER || process.env.TWILIO_FROM_NUMBER);
  const messagingServiceSid = cleanSecret(overrides.messagingServiceSid || process.env.TWILIO_MESSAGING_SERVICE_SID);

  const authUser = apiKeySid && apiKeySecret ? apiKeySid : accountSid;
  const authPass = apiKeySid && apiKeySecret ? apiKeySecret : authToken;

  const isConfigured = Boolean(
    accountSid &&
      authUser &&
      authPass &&
      (fromNumber || messagingServiceSid)
  );

  return {
    accountSid,
    authUser,
    authPass,
    fromNumber,
    messagingServiceSid,
    isConfigured
  };
}

/**
 * Send an SMS via Twilio REST API v2010.
 * Supports both API Key (SK... + Secret) and Auth Token authentication.
 */
async function sendTwilioSMS({ phone, message, from, messagingServiceSid, statusCallback }) {
  const cfg = getTwilioConfig({ fromNumber: from, messagingServiceSid });
  if (!cfg.isConfigured) {
    throw new Error('Twilio is not fully configured (requires TWILIO_ACCOUNT_SID, API Key/Auth Token, and TWILIO_PHONE_NUMBER or TWILIO_MESSAGING_SERVICE_SID).');
  }

  const to = normalizeTwilioPhone(phone);
  if (!to) {
    throw new Error('Invalid recipient phone number for Twilio SMS.');
  }

  const params = new URLSearchParams();
  params.append('To', to);
  params.append('Body', String(message || '').trim());
  if (cfg.messagingServiceSid) {
    params.append('MessagingServiceSid', cfg.messagingServiceSid);
  } else {
    params.append('From', cfg.fromNumber);
  }
  const callback = cleanSecret(statusCallback || process.env.TWILIO_STATUS_CALLBACK_URL);
  if (callback) {
    params.append('StatusCallback', callback);
  }

  const basicAuth = Buffer.from(`${cfg.authUser}:${cfg.authPass}`).toString('base64');
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(cfg.accountSid)}/Messages.json`;

  const response = await axios.post(url, params.toString(), {
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    timeout: 15000
  });

  return response.data;
}

module.exports = {
  normalizeTwilioPhone,
  getTwilioConfig,
  sendTwilioSMS
};
