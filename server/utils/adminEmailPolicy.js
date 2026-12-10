const ADMIN_EMAIL_SUFFIX = '@makaziflow.co.ke';

function normalizeAdminEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isAllowedAdminEmail(email) {
  const normalized = normalizeAdminEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) &&
    normalized.endsWith(ADMIN_EMAIL_SUFFIX);
}

module.exports = {
  ADMIN_EMAIL_SUFFIX,
  normalizeAdminEmail,
  isAllowedAdminEmail
};
