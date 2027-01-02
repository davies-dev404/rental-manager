 const axios = require('axios');
const crypto = require('crypto');

const MOBILESASA_API_URL = 'https://api.mobilesasa.com/v1/send/message';

function resolveMobileSasaToken(rawToken) {
  const token = String(rawToken || '').trim();
  if (!token) return '';
  if (token.startsWith('your_') || token.includes('placeholder') || token === 'changeme') {
    return '';
  }
  return token;
}

function normalizeMobileSasaPhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('254') && digits.length >= 12) {
    return digits;
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return `254${digits.slice(1)}`;
  }
  if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) {
    return `254${digits}`;
  }
  return raw.startsWith('+') ? digits : raw;
}

/**
 * Send a transactional / OTP / reminder SMS via MobileSasa v1 API.
 */
async function sendMobileSasaSMS({ apiToken, phone, message, senderID, callbackUrl }) {
  const token = resolveMobileSasaToken(apiToken);
  if (!token) {
    throw new Error('MobileSasa API token is not configured.');
  }

  const normalizedPhone = normalizeMobileSasaPhone(phone);
  if (!normalizedPhone) {
    throw new Error('Invalid recipient phone number for MobileSasa SMS.');
  }

  const resolvedSender = String(senderID || process.env.MOBILESASA_SENDER_ID || 'MOBILESASA').trim() || 'MOBILESASA';
  const resolvedCallback = String(callbackUrl || process.env.MOBILESASA_CALLBACK_URL || '').trim();

  const payload = {
    senderID: resolvedSender,
    phone: normalizedPhone,
    message: String(message || '').trim()
  };
  if (resolvedCallback && resolvedCallback.length <= 255) {
    payload.callbackUrl = resolvedCallback;
  }

  const response = await axios.post(MOBILESASA_API_URL, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    timeout: 15000
  });

  const data = response.data || {};
  if (data.status === false) {
    throw new Error(data.message || `MobileSasa rejected SMS (${data.responseCode || 'error'})`);
  }

  return data;
}

function timingSafeStringEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies MobileSasa webhook callbacks using either:
 * 1. X-MobileSasa-Signature: t=<unix>,v1=<hmac_sha256(secret, `${t}.${rawBody}`)>
 * 2. X-MobileSasa-Secret: <secret>
 */
function verifyMobileSasaWebhook({ secret, signatureHeader, secretHeader, rawBody }) {
  const cleanSecret = String(secret || '').trim();
  if (!cleanSecret) return false;

  if (signatureHeader && typeof signatureHeader === 'string') {
    const parts = Object.fromEntries(
      signatureHeader.split(',').map((segment) => {
        const idx = segment.indexOf('=');
        return idx > 0
          ? [segment.slice(0, idx).trim(), segment.slice(idx + 1).trim()]
          : [segment.trim(), ''];
      })
    );
    if (parts.t && parts.v1) {
      const bodyStr = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
      const expected = crypto
        .createHmac('sha256', cleanSecret)
        .update(`${parts.t}.${bodyStr}`)
        .digest('hex');
      if (timingSafeStringEqual(parts.v1, expected)) {
        return true;
      }
    }
  }

  if (secretHeader && timingSafeStringEqual(secretHeader, cleanSecret)) {
    return true;
  }

  return false;
}

module.exports = {
  MOBILESASA_API_URL,
  resolveMobileSasaToken,
  normalizeMobileSasaPhone,
  sendMobileSasaSMS,
  verifyMobileSasaWebhook
};
