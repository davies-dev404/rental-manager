const rateLimit = require('express-rate-limit');
const { protect, superAdmin } = require('./authMiddleware');
const { logAdminAction } = require('../utils/auditLogger');
const { getLiveMaintenanceStatus, invalidateMaintenanceCache } = require('../services/maintenanceService');
const { isSuperAdminUser } = require('../utils/superAdminRole');
const AdminRole = require('../models/AdminRole');
const { DEFAULT_ROLE_PERMISSIONS } = AdminRole;

const ALL_TRUE_PERMISSIONS = Object.keys(DEFAULT_ROLE_PERMISSIONS).reduce((acc, key) => {
  acc[key] = true;
  return acc;
}, {});

async function resolveAdminPermissions(user) {
  if (!user) {
    return {
      roleName: 'None',
      roleSlug: 'none',
      permissions: { ...DEFAULT_ROLE_PERMISSIONS, can_view_dashboard: false, can_manage_support: false }
    };
  }
  if (!user.adminRoleId) {
    return {
      roleName: 'Super Admin',
      roleSlug: 'super-admin',
      permissions: { ...ALL_TRUE_PERMISSIONS }
    };
  }
  try {
    const roleDoc = await AdminRole.findById(user.adminRoleId).select('name slug permissions').lean();
    if (!roleDoc || roleDoc.slug === 'super-admin') {
      return {
        roleName: roleDoc?.name || 'Super Admin',
        roleSlug: roleDoc?.slug || 'super-admin',
        permissions: { ...ALL_TRUE_PERMISSIONS }
      };
    }
    const merged = {};
    for (const key of Object.keys(DEFAULT_ROLE_PERMISSIONS)) {
      merged[key] = Boolean(roleDoc.permissions && roleDoc.permissions[key]);
    }
    return {
      roleName: roleDoc.name,
      roleSlug: roleDoc.slug,
      permissions: merged
    };
  } catch {
    return {
      roleName: 'Super Admin',
      roleSlug: 'super-admin',
      permissions: { ...ALL_TRUE_PERMISSIONS }
    };
  }
}

const IS_TEST = () => process.env.NODE_ENV === 'test';

const adminActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => IS_TEST() || req.method === 'OPTIONS' || req.method === 'GET',
  message: { message: 'Too many administrative requests. Please slow down.' }
});

/**
 * Enforces strict server-side Super Admin authorization and records denied privilege attempts.
 */
const requireSuperAdmin = [
  protect,
  async (req, res, next) => {
    if (isSuperAdminUser(req.user)) {
      const resolved = await resolveAdminPermissions(req.user);
      req.adminRole = { name: resolved.roleName, slug: resolved.roleSlug };
      req.adminPermissions = resolved.permissions;
      return next();
    }
    logAdminAction({
      req,
      admin: req.user,
      action: 'UNAUTHORIZED_ADMIN_ACCESS_ATTEMPT',
      category: 'security',
      targetType: 'Endpoint',
      targetId: req.originalUrl,
      details: `Blocked role=${req.user?.role || 'unknown'} (${req.user?.email || 'unauthenticated'}) from ${req.method} ${req.originalUrl}`,
      status: 'warning'
    }).catch(() => {});
    return res.status(403).json({ message: 'Super Admin authorization required' });
  }
];

function requireAdminPermission(permissionKey) {
  return (req, res, next) => {
    if (req.adminPermissions && req.adminPermissions[permissionKey] === true) {
      return next();
    }
    logAdminAction({
      req,
      admin: req.user,
      action: 'PERMISSION_DENIED',
      category: 'security',
      targetType: 'Endpoint',
      targetId: req.originalUrl,
      details: `Role "${req.adminRole?.name || 'unknown'}" lacks "${permissionKey}" for ${req.method} ${req.originalUrl}`,
      status: 'warning'
    }).catch(() => {});
    return res.status(403).json({
      code: 'INSUFFICIENT_PERMISSION',
      requiredPermission: permissionKey,
      message: `Your assigned role (${req.adminRole?.name || 'Staff'}) does not have permission to access this feature.`
    });
  };
}

/**
 * Global maintenance mode guard:
 * Allows health checks, auth routes, public landing info, and Super Admin endpoints.
 * Enforces both immediate manual toggle and active scheduled [startAt, endAt) windows.
 */
async function enforceMaintenanceMode(req, res, next) {
  try {
    if (
      req.method === 'OPTIONS' ||
      req.path === '/' ||
      req.path === '/api/health' ||
      req.path.startsWith('/api/auth') ||
      req.path.startsWith('/api/public') ||
      req.path.startsWith('/api/admin') ||
      req.path.startsWith('/api/super-admin')
    ) {
      return next();
    }

    const status = await getLiveMaintenanceStatus();
    if (!status.active) {
      return next();
    }

    if (isSuperAdminUser(req.user)) {
      return next();
    }

    return res.status(503).json({
      code: 'MAINTENANCE_MODE',
      maintenanceMode: true,
      scheduled: status.scheduled,
      startAt: status.startAt,
      endAt: status.endAt,
      message: status.message
    });
  } catch {
    return next();
  }
}

module.exports = {
  requireSuperAdmin,
  requireAdminPermission,
  resolveAdminPermissions,
  superAdmin,
  adminActionLimiter,
  enforceMaintenanceMode,
  invalidateMaintenanceCache
};
