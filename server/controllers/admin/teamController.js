const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const AdminRole = require('../../models/AdminRole');
const ImpersonationLog = require('../../models/ImpersonationLog');
const { DEFAULT_ROLE_PERMISSIONS } = require('../../models/AdminRole');
const { getJwtSecret } = require('../../middleware/securityMiddleware');
const { logAdminAction } = require('../../utils/auditLogger');
const { isSuperAdminUser } = require('../../utils/superAdminRole');
const { validatePassword } = require('../../utils/passwordPolicy');

const IMPERSONATION_DURATION_MS = 30 * 60 * 1000;

function slugifyRole(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizePermissions(input) {
  const result = {};
  for (const key of Object.keys(DEFAULT_ROLE_PERMISSIONS)) {
    result[key] = Boolean(input && input[key]);
  }
  return result;
}

exports.listRoles = async (req, res) => {
  try {
    await AdminRole.ensureDefaultRoles();
    const roles = await AdminRole.find().sort({ isSystem: -1, name: 1 }).lean();
    return res.json({
      roles,
      permissionKeys: Object.keys(DEFAULT_ROLE_PERMISSIONS)
    });
  } catch (err) {
    console.error('listRoles error:', err);
    return res.status(500).json({ message: 'Failed to load admin roles' });
  }
};

exports.createRole = async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();
    const slug = slugifyRole(name);
    if (!name || !slug) {
      return res.status(400).json({ message: 'Role name is required.' });
    }
    const existing = await AdminRole.findOne({ $or: [{ slug }, { name }] }).lean();
    if (existing) {
      return res.status(409).json({ message: 'A role with that name already exists.' });
    }
    const role = await AdminRole.create({
      name,
      slug,
      description,
      isSystem: false,
      permissions: sanitizePermissions(req.body?.permissions)
    });
    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_ROLE_CREATED',
      category: 'security',
      targetType: 'AdminRole',
      targetId: String(role._id),
      details: `Created admin role "${role.name}"`,
      status: 'success'
    });
    return res.status(201).json({ role });
  } catch (err) {
    console.error('createRole error:', err);
    return res.status(500).json({ message: 'Failed to create role' });
  }
};

exports.updateRole = async (req, res) => {
  try {
    const role = await AdminRole.findById(req.params.id);
    if (!role) {
      return res.status(404).json({ message: 'Role not found.' });
    }
    if (req.body?.description !== undefined) {
      role.description = String(req.body.description || '').trim();
    }
    if (req.body?.permissions) {
      role.permissions = sanitizePermissions(req.body.permissions);
    }
    if (req.body?.name && !role.isSystem) {
      const cleanName = String(req.body.name).trim();
      if (cleanName) role.name = cleanName;
    }
    await role.save();
    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_ROLE_UPDATED',
      category: 'security',
      targetType: 'AdminRole',
      targetId: String(role._id),
      details: `Updated permissions for role "${role.name}"`,
      status: 'success'
    });
    return res.json({ role });
  } catch (err) {
    console.error('updateRole error:', err);
    return res.status(500).json({ message: 'Failed to update role' });
  }
};

exports.deleteRole = async (req, res) => {
  try {
    const role = await AdminRole.findById(req.params.id);
    if (!role) return res.status(404).json({ message: 'Role not found.' });
    if (role.isSystem) {
      return res.status(400).json({ message: 'Built-in system roles cannot be deleted.' });
    }
    const assignedCount = await User.countDocuments({ adminRoleId: role._id });
    if (assignedCount > 0) {
      return res.status(400).json({ message: 'Reassign team members before deleting this role.' });
    }
    await role.deleteOne();
    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_ROLE_DELETED',
      category: 'security',
      targetType: 'AdminRole',
      targetId: String(role._id),
      details: `Deleted custom role "${role.name}"`,
      status: 'success'
    });
    return res.json({ message: 'Role deleted.' });
  } catch (err) {
    console.error('deleteRole error:', err);
    return res.status(500).json({ message: 'Failed to delete role' });
  }
};

exports.listTeamMembers = async (req, res) => {
  try {
    await AdminRole.ensureDefaultRoles();
    const superAdminRole = await AdminRole.findOne({ slug: 'super-admin' }).lean();
    const members = await User.find({
      $or: [{ role: { $in: ['superadmin', 'SUPER_ADMIN'] } }, { isSuperAdmin: true }]
    })
      .select('name email phone role isSuperAdmin adminRoleId accountStatus lastLoginAt adminLastActiveAt createdAt')
      .populate('adminRoleId', 'name slug permissions')
      .sort({ createdAt: 1 })
      .lean();

    const normalized = members.map((m) => ({
      ...m,
      assignedRole: m.adminRoleId || superAdminRole || null
    }));

    return res.json({ members: normalized });
  } catch (err) {
    console.error('listTeamMembers error:', err);
    return res.status(500).json({ message: 'Failed to load team members' });
  }
};

exports.createTeamMember = async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const password = String(req.body?.password || '');
    const roleId = req.body?.adminRoleId;

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Valid name and email are required.' });
    }
    if (!password) {
      return res.status(400).json({ message: 'An initial password is required.' });
    }
    const pwdCheck = validatePassword(password);
    if (!pwdCheck.valid) {
      return res.status(400).json({ message: pwdCheck.message });
    }

    const existing = await User.findOne({ email }).select('_id').lean();
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    let roleDoc = null;
    if (roleId) {
      roleDoc = await AdminRole.findById(roleId).lean();
      if (!roleDoc) return res.status(400).json({ message: 'Selected admin role not found.' });
    }

    const member = await User.create({
      name,
      email,
      phone: phone || undefined,
      password,
      role: 'superadmin',
      isSuperAdmin: true,
      adminRoleId: roleDoc ? roleDoc._id : null,
      isVerified: true,
      accountStatus: 'active',
      hasCompletedOnboarding: true
    });

    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_TEAM_MEMBER_ADDED',
      category: 'security',
      targetType: 'User',
      targetId: String(member._id),
      details: `Added Msimamizi team member ${member.email} (${roleDoc?.name || 'Super Admin'})`,
      status: 'success'
    });

    return res.status(201).json({
      member: {
        _id: member._id,
        name: member.name,
        email: member.email,
        phone: member.phone,
        accountStatus: member.accountStatus,
        assignedRole: roleDoc
      }
    });
  } catch (err) {
    console.error('createTeamMember error:', err);
    return res.status(500).json({ message: 'Failed to create team member' });
  }
};

exports.updateTeamMember = async (req, res) => {
  try {
    const member = await User.findById(req.params.id);
    if (!member || !isSuperAdminUser(member)) {
      return res.status(404).json({ message: 'Team member not found.' });
    }

    if (req.body?.adminRoleId !== undefined) {
      if (req.body.adminRoleId) {
        const roleDoc = await AdminRole.findById(req.body.adminRoleId).lean();
        if (!roleDoc) return res.status(400).json({ message: 'Admin role not found.' });
        member.adminRoleId = roleDoc._id;
      } else {
        member.adminRoleId = null;
      }
    }

    if (req.body?.accountStatus && ['active', 'suspended'].includes(req.body.accountStatus)) {
      if (String(member._id) === String(req.user._id) && req.body.accountStatus === 'suspended') {
        return res.status(400).json({ message: 'You cannot suspend your own account.' });
      }
      member.accountStatus = req.body.accountStatus;
    }

    await member.save();
    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_TEAM_MEMBER_UPDATED',
      category: 'security',
      targetType: 'User',
      targetId: String(member._id),
      details: `Updated team member ${member.email}`,
      status: 'success'
    });

    return res.json({ message: 'Team member updated.' });
  } catch (err) {
    console.error('updateTeamMember error:', err);
    return res.status(500).json({ message: 'Failed to update team member' });
  }
};

exports.startImpersonation = async (req, res) => {
  try {
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 3) {
      return res.status(400).json({ message: 'Please provide a support reason or Ticket ID (min 3 characters).' });
    }

    const target = await User.findById(req.params.id).select(
      'name email role isSuperAdmin companyName accountStatus tokenVersion'
    );
    if (!target) {
      return res.status(404).json({ message: 'Target landlord not found.' });
    }
    if (isSuperAdminUser(target)) {
      return res.status(403).json({ message: 'Cannot impersonate another Msimamizi administrator.' });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + IMPERSONATION_DURATION_MS);
    const log = await ImpersonationLog.create({
      adminUserId: req.user._id,
      adminEmail: req.user.email,
      adminName: req.user.name || req.user.email,
      targetLandlordId: target._id,
      targetLandlordEmail: target.email,
      targetLandlordName: target.name || target.email,
      reason,
      ipAddress: req.ip || '',
      startedAt,
      expiresAt,
      status: 'active'
    });

    const token = jwt.sign(
      {
        id: target._id,
        tv: Number(target.tokenVersion || 0),
        portal: 'impersonation',
        impersonationLogId: String(log._id),
        impersonatedBy: String(req.user._id),
        impersonatorName: req.user.name || req.user.email,
        impersonationReason: reason
      },
      getJwtSecret(),
      { expiresIn: '30m' }
    );

    await logAdminAction({
      req,
      admin: req.user,
      action: 'MSIMAMIZI_IMPERSONATION_STARTED',
      category: 'security',
      targetType: 'User',
      targetId: String(target._id),
      details: `Started read-only portal impersonation of ${target.email}. Reason: ${reason}`,
      status: 'success'
    });

    return res.json({
      token,
      logId: String(log._id),
      expiresAt,
      targetUser: {
        _id: target._id,
        name: target.name,
        email: target.email,
        role: target.role,
        companyName: target.companyName,
        isImpersonation: true,
        impersonatorName: req.user.name || req.user.email,
        impersonationReason: reason,
        impersonationLogId: String(log._id),
        impersonationExpiresAt: expiresAt.toISOString()
      }
    });
  } catch (err) {
    console.error('startImpersonation error:', err);
    return res.status(500).json({ message: 'Failed to start impersonation session' });
  }
};

exports.endImpersonation = async (req, res) => {
  try {
    const log = await ImpersonationLog.findById(req.params.logId);
    if (!log) {
      return res.status(404).json({ message: 'Impersonation log not found.' });
    }
    if (log.status === 'active') {
      log.status = 'ended';
      log.endedAt = new Date();
      await log.save();

      await logAdminAction({
        req,
        admin: req.user,
        action: 'MSIMAMIZI_IMPERSONATION_ENDED',
        category: 'security',
        targetType: 'User',
        targetId: String(log.targetLandlordId),
        details: `Ended portal impersonation of ${log.targetLandlordEmail} (Log ${log._id})`,
        status: 'success'
      });
    }
    return res.json({ message: 'Impersonation session ended.', log });
  } catch (err) {
    console.error('endImpersonation error:', err);
    return res.status(500).json({ message: 'Failed to end impersonation session' });
  }
};

exports.listImpersonationLogs = async (req, res) => {
  try {
    const logs = await ImpersonationLog.find()
      .sort({ startedAt: -1 })
      .limit(100)
      .lean();
    return res.json({ logs });
  } catch (err) {
    console.error('listImpersonationLogs error:', err);
    return res.status(500).json({ message: 'Failed to load impersonation logs' });
  }
};
