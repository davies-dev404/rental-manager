const crypto = require('crypto');

const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

function resolvePasswordResetBaseUrl({ admin = false } = {}) {
  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER || process.env.VERCEL);
  if (isProduction) {
    return admin ? 'https://msimamizi.makaziflow.co.ke' : 'https://makaziflow.co.ke';
  }

  const candidates = admin
    ? [process.env.MSIMAMIZI_FRONTEND_URL, process.env.FRONTEND_URL]
    : [process.env.FRONTEND_URL, process.env.PUBLIC_APP_URL, process.env.CLIENT_URL];

  for (const candidate of candidates) {
    if (!candidate || !candidate.trim()) continue;
    const url = new URL(candidate.trim());
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error('Password reset URL must use HTTP or HTTPS.');
    }
    return url.origin;
  }

  return 'http://localhost:5173';
}

function createPasswordResetToken() {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, tokenHash };
}

function hashPasswordResetToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

function createPasswordResetUrl(baseUrl, pathname, token) {
  const base = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(base)) {
    throw new Error('Password reset URL must use an HTTP or HTTPS base URL.');
  }
  return `${base}${pathname}#token=${encodeURIComponent(token)}`;
}

module.exports = {
  PASSWORD_RESET_TTL_MS,
  resolvePasswordResetBaseUrl,
  createPasswordResetToken,
  hashPasswordResetToken,
  createPasswordResetUrl
};
