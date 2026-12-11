const SUPER_ADMIN_ROLES = new Set(['superadmin', 'SUPER_ADMIN']);

function isSuperAdminRole(role) {
  return SUPER_ADMIN_ROLES.has(String(role || '').trim());
}

function getConfiguredSuperAdminEmails() {
  return (process.env.SUPERADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function isSuperAdminUser(user) {
  if (!user) return false;
  const email = String(user.email || '').trim().toLowerCase();
  const superEmails = getConfiguredSuperAdminEmails();
  return Boolean(
    isSuperAdminRole(user.role) ||
    user.isSuperAdmin === true ||
    (email && superEmails.includes(email))
  );
}

module.exports = {
  SUPER_ADMIN_ROLES,
  isSuperAdminRole,
  getConfiguredSuperAdminEmails,
  isSuperAdminUser
};

