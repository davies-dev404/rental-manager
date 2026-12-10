const crypto = require('crypto');

const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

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
  createPasswordResetToken,
  hashPasswordResetToken,
  createPasswordResetUrl
};
