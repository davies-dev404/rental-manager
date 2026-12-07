const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Tenant = require('../models/Tenant');
const Unit = require('../models/Unit');
const Payment = require('../models/Payment');
const logActivity = require('../utils/logActivity');
const { protect } = require('../middleware/authMiddleware');
const { validateObjectId, pickAllowed, isValidObjectId } = require('../middleware/securityMiddleware');
const { idempotencyMiddleware } = require('../middleware/idempotencyMiddleware');
const { getDemoFilter, isDemoUser } = require('../utils/demoFilter');

const ALLOWED_TENANT_FIELDS = [
  'name', 'email', 'phone', 'nationalId', 'accountNumber', 'unitId', 'propertyId', 'rentAmount',
  'deposit', 'deposits', 'depositType', 'leaseStart', 'leaseEnd', 'nextPaymentDate',
  'status', 'utilities', 'emergencyContact', 'notes', 'kraPin', 'property', 'unit'
];

// Get all tenants with payment status
router.get('/', protect, async (req, res) => {
  try {
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));

    const demoFilter = getDemoFilter(req.user);
    let tenantQuery = Tenant.find({ user: req.user.id, ...demoFilter }).populate({
      path: 'unitId',
      select: 'unitNumber rentAmount propertyId',
      populate: {
        path: 'propertyId',
        select: 'name address'
      }
    }).sort({ createdAt: -1 });

    if (hasPagination) {
      tenantQuery = tenantQuery.skip((page - 1) * limit).limit(limit);
    }
    const tenants = await tenantQuery.lean();
    
    // Get current month date range
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Fetch payments for this month
    const tenantIds = tenants.map((t) => t._id);
    const payments = tenantIds.length > 0
      ? await Payment.find({
          user: req.user.id,
          ...demoFilter,
          tenantId: { $in: tenantIds },
          date: { $gte: startOfMonth, $lte: endOfMonth }
        }).select('tenantId amount rentAmount utilityAmount status').lean()
      : [];

    const tenantsWithStatus = tenants.map(tenant => {
        // Sum completed/paid payments for this tenant this month
        const tenantPayments = payments.filter(p => 
            p.tenantId && p.tenantId.toString() === tenant._id.toString() &&
            ['paid', 'partial', 'Completed'].includes(p.status)
        );
        
        const totalRentPaid = tenantPayments.reduce((sum, p) => sum + (p.rentAmount || 0), 0);
        const totalUtilityPaid = tenantPayments.reduce((sum, p) => sum + (p.utilityAmount || 0), 0);
        const totalPaid = tenantPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

        const expectedRent = tenant.rentAmount || tenant.unitId?.rentAmount || 0;
        
        // Sum active utilities configured for tenant
        const activeUtilities = Array.isArray(tenant.utilities) ? tenant.utilities : [];
        const expectedUtilities = activeUtilities
            .filter(u => !u.isIncluded)
            .reduce((sum, u) => sum + (Number(u.amount) || 0), 0);

        const totalExpected = expectedRent + expectedUtilities;
        const totalDue = Math.max(0, totalExpected - totalPaid);
        const rentDue = Math.max(0, expectedRent - totalRentPaid);
        const utilityDue = Math.max(0, expectedUtilities - totalUtilityPaid);

        let status = 'unpaid';
        if (totalDue === 0 && totalExpected > 0) {
            status = 'paid';
        } else if (totalPaid > 0) {
            status = 'partial';
        }

        const unitObj = tenant.unitId;
        const propObj = unitObj && typeof unitObj === 'object' ? unitObj.propertyId : null;
        const propId = propObj && typeof propObj === 'object' ? propObj._id : (propObj || null);
        const propName = propObj && typeof propObj === 'object' ? propObj.name : '';
        const unitNum = unitObj && typeof unitObj === 'object' ? unitObj.unitNumber : (tenant.unit || '');

        return { 
            ...tenant, 
            propertyId: propId ? propId.toString() : (tenant.propertyId ? tenant.propertyId.toString() : ''),
            property: propName || tenant.property || '',
            propertyName: propName || tenant.property || '',
            unitNumber: unitNum,
            unit: unitNum,
            paymentStatus: status,
            totalExpected,
            totalPaid,
            totalDue,
            rentDue,
            utilityDue,
            expectedRent,
            expectedUtilities,
            utilitiesBreakdown: activeUtilities
        };
    });

    res.json(tenantsWithStatus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add tenant
router.post('/', protect, idempotencyMiddleware('tenant_register'), async (req, res) => {
  let claimedUnitId = null;
  try {
    const payload = pickAllowed(req.body, ALLOWED_TENANT_FIELDS);
    if (typeof payload.nationalId === 'string') {
      payload.nationalId = payload.nationalId.trim();
    }
    if (typeof payload.accountNumber === 'string') {
      payload.accountNumber = payload.accountNumber.trim();
    }

    // Sanitize unitId: remove if empty, "none", "undefined", or invalid ObjectId
    if (!payload.unitId || payload.unitId === "" || payload.unitId === "none" || payload.unitId === "undefined" || payload.unitId === "null") {
      delete payload.unitId;
    } else if (!isValidObjectId(String(payload.unitId))) {
      delete payload.unitId;
    } else {
      const ownedUnit = await Unit.findOne({ _id: payload.unitId, user: req.user.id }).select('_id status');
      if (!ownedUnit) {
        return res.status(403).json({ message: 'Unit not found or not owned by your organization.' });
      }
      // Atomic vacancy claim protects against simultaneous double allocation
      if ((payload.status || 'active') === 'active') {
        const claimed = await Unit.findOneAndUpdate(
          { _id: payload.unitId, user: req.user.id, status: 'vacant' },
          { $set: { status: 'occupied' } },
          { returnDocument: 'after' }
        );
        if (!claimed) {
          return res.status(409).json({
            code: 'UNIT_ALREADY_OCCUPIED',
            message: 'Unit is already occupied or under maintenance. Please refresh and select a vacant unit.'
          });
        }
        claimedUnitId = claimed._id;
      }
    }

    // Default name validation
    if (!payload.name || payload.name.trim() === '') {
      return res.status(400).json({ message: 'Tenant Name is required.' });
    }

    // Default phone validation
    if (!payload.phone || payload.phone.trim() === '') {
      return res.status(400).json({ message: 'Tenant Phone Number is required.' });
    }

    // Default email if missing or empty
    if (!payload.email || payload.email.trim() === '') {
      const cleanName = payload.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'tenant';
      payload.email = `${cleanName}_${Date.now()}@makaziflow.com`;
    }

    // Deposit computation: if deposits array has items, sum them; otherwise use deposit field
    let totalDeposit = Number(payload.deposit) || 0;
    if (Array.isArray(payload.deposits) && payload.deposits.length > 0) {
      const sumDeposits = payload.deposits.reduce((acc, d) => acc + (Number(d.paid) || 0), 0);
      if (sumDeposits > 0) {
        totalDeposit = sumDeposits;
      }
    }
    payload.deposit = totalDeposit;

    if (!payload.depositType) {
      payload.depositType = payload.deposits?.[0]?.type || 'Rent Deposit';
    }

    const tenant = await Tenant.create({ ...payload, user: req.user.id, isDemo: isDemoUser(req.user) });

    // If unit assigned (already verified ownership above), update unit status to occupied
    if (tenant.unitId) {
      await Unit.findOneAndUpdate({ _id: tenant.unitId, user: req.user.id }, { status: 'occupied' });
    }

    await logActivity(req.user, 'Add Tenant', `Added tenant ${tenant.name}`, 'tenant', 'success');
    const { invalidateLandlordCache } = require('../services/cacheService');
    invalidateLandlordCache(req.user.id).catch(() => {});

    res.status(201).json(tenant);
  } catch (error) {
    if (claimedUnitId) {
      await Unit.findOneAndUpdate(
        { _id: claimedUnitId, user: req.user.id },
        { $set: { status: 'vacant' } }
      ).catch(() => {});
    }
    if (req.user) {
      await logActivity(req.user, 'Add Tenant Failed', `Failed to add tenant: ${error.message}`, 'tenant', 'error');
    }
    res.status(400).json({ message: error.message || 'Failed to add tenant.' });
  }
});

// Update tenant
router.put('/:id', protect, validateObjectId('id'), async (req, res) => {
  try {
    const payload = pickAllowed(req.body, ALLOWED_TENANT_FIELDS);

    if (payload.unitId === "" || payload.unitId === "no_unit" || payload.unitId === "none" || payload.unitId === "undefined" || payload.unitId === "null") {
      payload.unitId = null;
    } else if (payload.unitId && !isValidObjectId(String(payload.unitId))) {
      payload.unitId = null;
    }

    if (typeof payload.email === 'string') {
      payload.email = payload.email.trim();
    }
    if (typeof payload.nationalId === 'string') {
      payload.nationalId = payload.nationalId.trim();
    }
    if (typeof payload.accountNumber === 'string') {
      payload.accountNumber = payload.accountNumber.trim();
    }
    if (payload.leaseStart === "" || payload.leaseStart === null) {
      delete payload.leaseStart;
    }
    if (payload.rentAmount !== undefined && payload.rentAmount !== "") {
      const parsedRent = Number(payload.rentAmount);
      if (!Number.isNaN(parsedRent) && parsedRent >= 0) {
        payload.rentAmount = parsedRent;
      } else {
        delete payload.rentAmount;
      }
    }

    const originalTenant = await Tenant.findOne({ _id: req.params.id, user: req.user.id });
    if (!originalTenant) return res.status(404).json({ message: 'Tenant not found' });

    // Handle unit swap/removal logic (strictly scoped to req.user.id & atomic vacancy check)
    if (payload.unitId !== undefined && String(payload.unitId || '') !== String(originalTenant.unitId || '')) {
      if (payload.unitId) {
        const ownedTarget = await Unit.findOne({ _id: payload.unitId, user: req.user.id }).select('_id');
        if (!ownedTarget) {
          return res.status(403).json({ message: 'Unit not found or not owned by your organization.' });
        }
        const assignedUnit = await Unit.findOneAndUpdate(
          { _id: payload.unitId, user: req.user.id, status: 'vacant' },
          { $set: { status: 'occupied' } },
          { returnDocument: 'after' }
        );
        if (!assignedUnit) {
          return res.status(409).json({
            code: 'UNIT_ALREADY_OCCUPIED',
            message: 'Target unit is already occupied or unavailable.'
          });
        }
        if (payload.rentAmount === undefined) {
          payload.rentAmount = assignedUnit.rentAmount;
        }
      }
      // Vacate old unit only after verifying new assignment succeeded
      if (originalTenant.unitId) {
        await Unit.findOneAndUpdate({ _id: originalTenant.unitId, user: req.user.id }, { status: 'vacant' });
      }
    }

    // Deposit recalculation if updated
    if (Array.isArray(payload.deposits) && payload.deposits.length > 0) {
      const sumDeposits = payload.deposits.reduce((acc, d) => acc + (Number(d.paid) || 0), 0);
      if (sumDeposits > 0) {
        payload.deposit = sumDeposits;
      }
    }

    const tenant = await Tenant.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: payload },
      { returnDocument: 'after', runValidators: true }
    ).populate('unitId');
    await logActivity(req.user, 'Update Tenant', `Updated tenant "${tenant.name}" (Unit ${tenant.unitId?.unitNumber || 'N/A'})`, 'tenant', 'success');
    res.json(tenant);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update tenant.' });
  }
});

// Delete tenant
router.delete('/:id', protect, validateObjectId('id'), async (req, res) => {
  try {
    const tenant = await Tenant.findOne({ _id: req.params.id, user: req.user.id });
    if (!tenant) return res.status(404).json({ message: 'Tenant not found' });

    const tenantName = tenant.name;
    // Vacate unit if active
    if (tenant.status === 'active' && tenant.unitId) {
      await Unit.findOneAndUpdate({ _id: tenant.unitId, user: req.user.id }, { status: 'vacant' });
    }

    await tenant.deleteOne();
    await logActivity(req.user, 'Delete Tenant', `Removed tenant "${tenantName}"`, 'tenant', 'warning');
    res.json({ message: 'Tenant removed' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to delete tenant.' });
  }
});

module.exports = router;
