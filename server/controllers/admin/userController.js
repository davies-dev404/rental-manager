const crypto = require('crypto');
const User = require('../../models/User');
const Counter = require('../../models/Counter');
const Property = require('../../models/Property');
const Unit = require('../../models/Unit');
const Tenant = require('../../models/Tenant');
const Payment = require('../../models/Payment');
const Settings = require('../../models/Settings');
const LandlordSubscription = require('../../models/LandlordSubscription');
const UnitEntitlement = require('../../models/UnitEntitlement');
const ActivityLog = require('../../models/ActivityLog');
const AdminLog = require('../../models/AdminLog');
const { escapeRegExp } = require('../../middleware/securityMiddleware');
const { logAdminAction } = require('../../utils/auditLogger');
const { getDemoExclusionScope } = require('../../services/adminScopeService');

const SAFE_USER_EXCLUDE = '-password -otp -otpExpires -twoFactorSecret -resetPasswordToken -resetPasswordExpires -refreshToken -refreshTokens';
const VALID_ACCOUNT_STATUSES = new Set(['active', 'suspended', 'pending_verification', 'deactivated']);

exports.listUsers = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const skip = (page - 1) * limit;
    const {
      search = '',
      role = 'all',
      status = 'all',
      verification = 'all',
      county = 'all',
      startDate = '',
      endDate = '',
      includeDemo = 'false'
    } = req.query;
    const scope = await getDemoExclusionScope();

    const filter = includeDemo === 'true' ? {} : { ...scope.userExcludeFilter };
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegExp(String(search).trim()), 'i');
      filter.$or = [
        { name: rx },
        { email: rx },
        { phone: rx },
        { companyName: rx },
        { landlordCode: rx },
        { identificationNumber: rx }
      ];
    }
    if (role === 'landlords') {
      filter.role = { $in: ['admin', 'landlord'] };
      filter.isSuperAdmin = { $ne: true };
    } else if (role && role !== 'all') {
      filter.role = String(role).trim();
    }
    if (status && status !== 'all' && VALID_ACCOUNT_STATUSES.has(String(status))) {
      filter.accountStatus = String(status);
    }
    if (verification === 'verified') filter.isVerified = true;
    if (verification === 'pending') filter.isVerified = { $ne: true };
    if (county && county !== 'all') filter.county = String(county).trim();
    if (startDate || endDate) {
      const start = startDate ? new Date(String(startDate)) : null;
      const end = endDate ? new Date(String(endDate)) : null;
      if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) {
        return res.status(400).json({ message: 'Registration date filters must be valid dates.' });
      }
      filter.createdAt = {};
      if (start) filter.createdAt.$gte = start;
      if (end) {
        end.setUTCHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .select(SAFE_USER_EXCLUDE)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
    ]);

    const userIds = users.map((u) => u._id);
    const [propCounts, unitCounts, tenantCounts, revenueAgg, subs, entitlements, bizSettings] = await Promise.all([
      Property.aggregate([
        { $match: { user: { $in: userIds }, ...scope.propertyExcludeFilter } },
        { $group: { _id: '$user', count: { $sum: 1 } } }
      ]),
      Unit.aggregate([
        { $match: scope.unitExcludeFilter },
        {
          $lookup: {
            from: Property.collection.name,
            localField: 'propertyId',
            foreignField: '_id',
            as: 'property'
          }
        },
        { $unwind: '$property' },
        { $match: { 'property.user': { $in: userIds } } },
        {
          $group: {
            _id: '$property.user',
            count: { $sum: 1 },
            occupiedCount: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] } }
          }
        }
      ]),
      Tenant.aggregate([
        { $match: { user: { $in: userIds }, ...scope.tenantExcludeFilter } },
        { $group: { _id: '$user', count: { $sum: 1 } } }
      ]),
      Payment.aggregate([
        {
          $match: {
            ...scope.paymentExcludeFilter,
            status: { $in: ['paid', 'confirmed', 'Completed', 'partial'] },
            category: { $ne: 'subscription' }
          }
        },
        {
          $lookup: {
            from: Unit.collection.name,
            localField: 'unitId',
            foreignField: '_id',
            as: 'unit'
          }
        },
        { $unwind: { path: '$unit', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: Property.collection.name,
            localField: 'unit.propertyId',
            foreignField: '_id',
            as: 'property'
          }
        },
        { $unwind: { path: '$property', preserveNullAndEmptyArrays: true } },
        {
          $addFields: {
            landlordOwner: { $ifNull: ['$property.user', { $ifNull: ['$user', '$unit.user'] }] }
          }
        },
        { $match: { landlordOwner: { $in: userIds } } },
        { $group: { _id: '$landlordOwner', total: { $sum: '$amount' } } }
      ]),
      LandlordSubscription.find({ landlordId: { $in: userIds } }).sort({ createdAt: -1 }).lean(),
      UnitEntitlement.find({ landlordId: { $in: userIds } }).lean(),
      Settings.find({ user: { $in: userIds } })
        .select('user orgName landlordName abbreviatedName orgEmail orgPhone orgAddress taxId mpesaType')
        .lean()
    ]);

    const propMap = new Map(propCounts.map((p) => [String(p._id), p.count]));
    const unitMap = new Map(unitCounts.map((u) => [String(u._id), u]));
    const tenantMap = new Map(tenantCounts.map((t) => [String(t._id), t.count]));
    const revMap = new Map(revenueAgg.map((r) => [String(r._id), r.total]));
    const bizMap = new Map(bizSettings.map((s) => [String(s.user), s]));
    const entMap = new Map(entitlements.map((e) => [String(e.landlordId), e]));
    const subMap = new Map();
    subs.forEach((s) => {
      const k = String(s.landlordId);
      if (!subMap.has(k)) subMap.set(k, s);
    });

    const items = users.map((u) => {
      const idStr = String(u._id);
      const effectiveStatus = u.accountStatus || (u.isVerified ? 'active' : 'pending_verification');
      const biz = bizMap.get(idStr);
      return {
        ...u,
        companyName: u.companyName || biz?.orgName || '',
        address: u.address || biz?.orgAddress || '',
        phone: u.phone || biz?.orgPhone || '',
        accountStatus: effectiveStatus,
        propertyCount: propMap.get(idStr) || 0,
        unitCount: unitMap.get(idStr)?.count || 0,
        occupiedUnitCount: unitMap.get(idStr)?.occupiedCount || 0,
        tenantCount: tenantMap.get(idStr) || 0,
        revenueGenerated: revMap.get(idStr) || 0,
        subscription: subMap.get(idStr) || null,
        entitlement: entMap.get(idStr) || null
      };
    });

    res.json({
      items,
      filters: {
        counties: await User.distinct('county', {
          ...(includeDemo === 'true' ? {} : scope.userExcludeFilter),
          role: { $in: ['admin', 'landlord'] },
          isSuperAdmin: { $ne: true }
        }).then((values) => values.filter(Boolean).sort())
      },
      demoUsersCount: scope.demoUserIds.length,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch users' });
  }
};

exports.getLandlordStats = async (req, res) => {
  try {
    const scope = await getDemoExclusionScope();
    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const trendStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
    const filter = {
      ...scope.userExcludeFilter,
      role: { $in: ['admin', 'landlord'] },
      isSuperAdmin: { $ne: true }
    };

    const [stats] = await User.aggregate([
      { $match: filter },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalLandlords: { $sum: 1 },
                activeLandlords: {
                  $sum: { $cond: [{ $eq: [{ $ifNull: ['$accountStatus', 'active'] }, 'active'] }, 1, 0] }
                },
                newToday: { $sum: { $cond: [{ $gte: ['$createdAt', todayStart] }, 1, 0] } },
                newThisMonth: { $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, 1, 0] } },
                verifiedLandlords: { $sum: { $cond: ['$isVerified', 1, 0] } },
                pendingVerification: { $sum: { $cond: [{ $ne: ['$isVerified', true] }, 1, 0] } }
              }
            }
          ],
          registrationTrend: [
            { $match: { createdAt: { $gte: trendStart } } },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
                count: { $sum: 1 }
              }
            },
            { $sort: { _id: 1 } }
          ],
          accountStatuses: [
            {
              $group: {
                _id: { $ifNull: ['$accountStatus', 'active'] },
                count: { $sum: 1 }
              }
            }
          ],
          countyDistribution: [
            { $match: { county: { $exists: true, $nin: ['', null] } } },
            { $group: { _id: '$county', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $limit: 10 }
          ]
        }
      }
    ]);

    const summary = stats?.summary?.[0] || {};
    const trendByMonth = new Map((stats?.registrationTrend || []).map((row) => [row._id, row.count]));
    const registrationTrend = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
      const month = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
      return { month, count: trendByMonth.get(month) || 0 };
    });
    const accountStatuses = new Map((stats?.accountStatuses || []).map((row) => [row._id, row.count]));

    res.json({
      ...summary,
      suspendedLandlords: accountStatuses.get('suspended') || 0,
      inactiveLandlords: Math.max(0, (summary.totalLandlords || 0) - (summary.activeLandlords || 0)),
      registrationTrend,
      accountStatusDistribution: [...accountStatuses.entries()].map(([statusName, count]) => ({
        status: statusName,
        count
      })),
      countyDistribution: (stats?.countyDistribution || []).map((row) => ({
        county: row._id,
        count: row.count
      }))
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load landlord metrics' });
  }
};

exports.createLandlord = async (req, res) => {
  try {
    const firstName = String(req.body.firstName || '').trim();
    const middleName = String(req.body.middleName || '').trim();
    const lastName = String(req.body.lastName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const identificationNumber = String(req.body.identificationNumber || '').trim().toUpperCase();
    const identificationType = String(req.body.identificationType || 'national_id').trim();

    if (!firstName || !lastName || !identificationNumber) {
      return res.status(400).json({ message: 'First name, last name, and ID/passport number are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }
    if (!['national_id', 'passport'].includes(identificationType)) {
      return res.status(400).json({ message: 'Identification type must be national ID or passport.' });
    }
    if (await User.exists({ email: new RegExp(`^${escapeRegExp(email)}$`, 'i') })) {
      return res.status(409).json({ message: 'That email address is already registered to another user.' });
    }
    if (await User.exists({ identificationNumber })) {
      return res.status(409).json({ message: 'That ID/passport number is already registered.' });
    }

    const sequence = await Counter.nextSequence('landlord_code');
    const landlordCode = `MF-LND-${new Date().getUTCFullYear()}-${String(sequence).padStart(6, '0')}`;
    const accountStatus = VALID_ACCOUNT_STATUSES.has(String(req.body.accountStatus))
      ? String(req.body.accountStatus)
      : 'pending_verification';
    const isVerified = req.body.isVerified === true;
    if (accountStatus === 'active' && !isVerified) {
      return res.status(400).json({ message: 'An active landlord account must be verified.' });
    }

    const user = new User({
      name: [firstName, middleName, lastName].filter(Boolean).join(' '),
      firstName,
      middleName,
      lastName,
      email,
      phone: String(req.body.phone || '').trim(),
      alternativePhone: String(req.body.alternativePhone || '').trim(),
      identificationType,
      identificationNumber,
      county: String(req.body.county || '').trim(),
      subCounty: String(req.body.subCounty || '').trim(),
      address: String(req.body.address || '').trim(),
      companyName: String(req.body.companyName || '').trim(),
      kraPin: String(req.body.kraPin || '').trim().toUpperCase(),
      businessRegistrationNumber: String(req.body.businessRegistrationNumber || '').trim(),
      gender: String(req.body.gender || ''),
      dateOfBirth: req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : undefined,
      landlordCode,
      role: 'landlord',
      authProvider: 'local',
      password: crypto.randomBytes(32).toString('hex'),
      accountStatus,
      isVerified
    });
    if (user.dateOfBirth && Number.isNaN(user.dateOfBirth.getTime())) {
      return res.status(400).json({ message: 'Date of birth must be a valid date.' });
    }

    await user.save();
    await logAdminAction({
      req,
      action: 'LANDLORD_CREATED',
      category: 'user',
      targetType: 'User',
      targetId: String(user._id),
      details: `Created landlord ${user.email} (${user.landlordCode})`,
      newState: { landlordCode: user.landlordCode, accountStatus: user.accountStatus }
    });

    const safeUser = user.toObject();
    delete safeUser.password;
    res.status(201).json({ success: true, user: safeUser });
  } catch (err) {
    if (err.code === 11000) {
      const duplicatedField = Object.keys(err.keyPattern || {})[0];
      const message = duplicatedField === 'identificationNumber'
        ? 'That ID/passport number is already registered.'
        : duplicatedField === 'email'
          ? 'That email address is already registered to another user.'
          : 'A unique landlord identifier could not be generated. Please retry.';
      return res.status(409).json({ message });
    }
    res.status(500).json({ message: err.message || 'Failed to create landlord' });
  }
};

exports.getUserDetail = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(SAFE_USER_EXCLUDE).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const scope = await getDemoExclusionScope();

    const properties = await Property.find({ user: user._id, ...scope.propertyExcludeFilter })
      .sort({ createdAt: -1 })
      .lean();
    const propIds = properties.map((p) => p._id);

    const units = await Unit.find({
      ...scope.unitExcludeFilter,
      $or: [
        { user: user._id },
        ...(propIds.length ? [{ propertyId: { $in: propIds } }] : [])
      ]
    })
      .sort({ unitNumber: 1 })
      .lean();
    const unitIds = units.map((u) => u._id);

    const [tenants, revAgg, paymentRecords, bizSettings, subscriptions, entitlement, activityLogs, adminLogs] = await Promise.all([
      Tenant.find({
        ...scope.tenantExcludeFilter,
        $or: [
          { user: user._id },
          ...(unitIds.length ? [{ unitId: { $in: unitIds } }] : [])
        ]
      })
        .select('unitId status')
        .lean(),
      Payment.aggregate([
        {
          $match: {
            ...scope.paymentExcludeFilter,
            status: { $in: ['paid', 'confirmed', 'Completed', 'partial'] },
            $or: [
              { user: user._id },
              ...(unitIds.length ? [{ unitId: { $in: unitIds } }] : [])
            ]
          }
        },
        { $group: { _id: '$unitId', total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]),
      Payment.find({
        ...scope.paymentExcludeFilter,
        $or: [
          { user: user._id },
          ...(unitIds.length ? [{ unitId: { $in: unitIds } }] : [])
        ]
      })
        .populate('unitId', 'unitNumber')
        .select('amount currency method status category type reference date invoiceNumber unitId')
        .sort({ date: -1, createdAt: -1 })
        .limit(25)
        .lean(),
      Settings.findOne({ user: user._id })
        .select('orgName landlordName abbreviatedName orgEmail orgPhone orgAddress taxId mpesaType paybillAccount accountType invoiceTitle integrations')
        .lean(),
      LandlordSubscription.find({ landlordId: user._id }).sort({ createdAt: -1 }).limit(15).lean(),
      UnitEntitlement.findOne({ landlordId: user._id }).lean(),
      ActivityLog.find({ userId: user._id }).sort({ timestamp: -1 }).limit(25).lean(),
      AdminLog.find({ targetType: 'User', targetId: String(user._id) }).sort({ createdAt: -1 }).limit(15).lean()
    ]);

    const unitToProp = new Map(units.map((u) => [String(u._id), String(u.propertyId)]));
    const propUnitCounts = new Map();
    const propOccupiedCounts = new Map();
    const propTenantCounts = new Map();
    const propRevTotals = new Map();

    units.forEach((u) => {
      const pId = String(u.propertyId);
      propUnitCounts.set(pId, (propUnitCounts.get(pId) || 0) + 1);
      if (u.status === 'occupied') propOccupiedCounts.set(pId, (propOccupiedCounts.get(pId) || 0) + 1);
    });
    tenants.forEach((t) => {
      const pId = t.unitId ? unitToProp.get(String(t.unitId)) : null;
      if (pId) propTenantCounts.set(pId, (propTenantCounts.get(pId) || 0) + 1);
    });

    let totalRevenueGenerated = 0;
    let totalPaymentsCount = 0;
    revAgg.forEach((r) => {
      totalRevenueGenerated += r.total || 0;
      totalPaymentsCount += r.count || 0;
      const pId = r._id ? unitToProp.get(String(r._id)) : null;
      if (pId) propRevTotals.set(pId, (propRevTotals.get(pId) || 0) + (r.total || 0));
    });

    const enrichedProperties = properties.map((p) => {
      const pId = String(p._id);
      return {
        ...p,
        unitCount: propUnitCounts.get(pId) || 0,
        occupiedUnits: propOccupiedCounts.get(pId) || 0,
        tenantCount: propTenantCounts.get(pId) || 0,
        revenueGenerated: propRevTotals.get(pId) || 0
      };
    });

    res.json({
      user: {
        ...user,
        companyName: user.companyName || bizSettings?.orgName || '',
        address: user.address || bizSettings?.orgAddress || '',
        phone: user.phone || bizSettings?.orgPhone || '',
        kraPin: user.kraPin || bizSettings?.taxId || '',
        accountStatus: user.accountStatus || (user.isVerified ? 'active' : 'pending_verification')
      },
      businessSettings: bizSettings
        ? {
            ...bizSettings,
            paybillNumber:
              bizSettings.integrations?.mpesa?.shortcode ||
              bizSettings.integrations?.mpesa?.businessNumber ||
              bizSettings.paybillNumber ||
              '',
            tillNumber: bizSettings.integrations?.mpesa?.tillNumber || bizSettings.tillNumber || '',
            accountNumber: bizSettings.paybillAccount || ''
          }
        : null,
      summary: {
        propertyCount: properties.length,
        unitCount: units.length,
        occupiedUnits: units.filter((u) => u.status === 'occupied').length,
        tenantCount: tenants.length,
        activeTenantsCount: tenants.filter((t) => t.status === 'active').length,
        revenueGenerated: totalRevenueGenerated,
        paymentsCount: totalPaymentsCount
      },
      properties: enrichedProperties,
      units,
      payments: paymentRecords,
      subscriptions,
      entitlement,
      activityLogs,
      adminLogs
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load user details' });
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    const { accountStatus, status, reason = '' } = req.body || {};
    const targetStatus = String(accountStatus || status || '').trim().toLowerCase();
    if (!VALID_ACCOUNT_STATUSES.has(targetStatus)) {
      return res.status(400).json({
        message: 'Invalid account status. Must be active, suspended, pending_verification, or deactivated.'
      });
    }

    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found' });

    // Safeguards: block self-suspension/deactivation & prevent locking out peer superadmins unintentionally
    if (String(target._id) === String(req.user._id) && targetStatus !== 'active') {
      return res.status(400).json({ message: 'You cannot suspend or deactivate your own administrator account.' });
    }
    if ((['superadmin', 'SUPER_ADMIN'].includes(target.role) || target.isSuperAdmin) && targetStatus !== 'active') {
      return res.status(403).json({ message: 'Super Admin accounts cannot be suspended via UI controls.' });
    }

    const prevStatus = target.accountStatus || (target.isVerified ? 'active' : 'pending_verification');
    target.accountStatus = targetStatus;

    if (targetStatus === 'active') {
      target.isVerified = true;
      target.suspendedAt = undefined;
      target.suspendedReason = '';
      target.suspendedBy = undefined;
      target.lockUntil = undefined;
      target.failedLoginAttempts = 0;
    } else if (targetStatus === 'suspended' || targetStatus === 'deactivated') {
      target.suspendedAt = new Date();
      target.suspendedReason = String(reason || (targetStatus === 'suspended' ? 'Suspended by Super Admin' : 'Deactivated by Super Admin')).trim();
      target.suspendedBy = req.user._id;
      // Immediately revoke active JWTs & refresh tokens
      target.tokenVersion = (target.tokenVersion || 0) + 1;
      target.refreshTokens = [];
      target.refreshToken = undefined;
    }

    await target.save();

    const actionMap = {
      active: prevStatus === 'suspended' || prevStatus === 'deactivated' ? 'USER_REACTIVATED' : 'USER_ACTIVATED',
      suspended: 'USER_SUSPENDED',
      deactivated: 'USER_DEACTIVATED',
      pending_verification: 'USER_SET_PENDING'
    };

    await logAdminAction({
      req,
      action: actionMap[targetStatus] || 'USER_STATUS_UPDATED',
      category: 'user',
      targetType: 'User',
      targetId: String(target._id),
      details: `${target.email} status changed from ${prevStatus} to ${targetStatus}${reason ? ` (${reason})` : ''}`,
      previousState: { accountStatus: prevStatus },
      newState: { accountStatus: targetStatus, reason: target.suspendedReason || '' }
    });

    const safeUser = target.toObject();
    delete safeUser.password;
    delete safeUser.otp;
    delete safeUser.otpExpires;
    delete safeUser.twoFactorSecret;
    delete safeUser.resetPasswordToken;
    delete safeUser.resetPasswordExpires;
    delete safeUser.refreshToken;
    delete safeUser.refreshTokens;

    res.json({ success: true, user: safeUser });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update user status' });
  }
};
