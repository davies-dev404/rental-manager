const ADMIN_EMAIL_SUFFIX = '@makaziflow.co.ke';
const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeAdminEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function getConfiguredAdminEmailAllowlist() {
  const configured = new Set();
  const ownerEmail = normalizeAdminEmail(process.env.OWNER_EMAIL);
  if (ownerEmail && BASIC_EMAIL_REGEX.test(ownerEmail)) {
    configured.add(ownerEmail);
  }
  for (const raw of String(process.env.SUPERADMIN_EMAILS || '').split(',')) {
    const email = normalizeAdminEmail(raw);
    if (email && BASIC_EMAIL_REGEX.test(email)) {
      configured.add(email);
    }
  }
  return configured;
}

function isAllowedAdminEmail(email) {
  const normalized = normalizeAdminEmail(email);
  if (!BASIC_EMAIL_REGEX.test(normalized)) return false;
  return normalized.endsWith(ADMIN_EMAIL_SUFFIX) || getConfiguredAdminEmailAllowlist().has(normalized);
}

module.exports = {
  ADMIN_EMAIL_SUFFIX,
  normalizeAdminEmail,
  getConfiguredAdminEmailAllowlist,
  isAllowedAdminEmail
};
