const PaymentTransaction = require('../../models/PaymentTransaction');
const Payment = require('../../models/Payment');
const Property = require('../../models/Property');
const Unit = require('../../models/Unit');
const PaymentCallback = require('../../models/PaymentCallback');
const PaymentAllocation = require('../../models/PaymentAllocation');
const PaymentReceipt = require('../../models/PaymentReceipt');
const Invoice = require('../../models/Invoice');
const User = require('../../models/User');
const FinancialAuditEntry = require('../../models/FinancialAuditEntry');
const PaymentService = require('../../services/payments/PaymentService');
const { escapeRegExp, isValidObjectId } = require('../../middleware/securityMiddleware');
const { logAdminAction } = require('../../utils/auditLogger');
const { getDemoExclusionScope } = require('../../services/adminScopeService');

function buildPaymentFilter(query = {}) {
  const { search = '', provider = 'all', channel = 'all', status = 'all', category = 'all', reconciliationStatus = 'all', environment = 'production', startDate = '', endDate = '' } = query;
  const filter = {};

  if (environment === 'production') {
    filter.gatewayEnvironment = 'production';
    filter.isSandbox = { $ne: true };
  } else if (environment === 'sandbox') {
    filter.$or = [{ gatewayEnvironment: 'sandbox' }, { isSandbox: true }];
  }
  if (provider && provider !== 'all') filter.provider = String(provider);
  if (channel && channel !== 'all') filter.paymentChannel = String(channel);
  if (status && status !== 'all') {
    if (status === 'reversed') filter.status = { $in: ['reversed', 'refunded'] };
    else if (status === 'failed') filter.status = { $in: ['failed', 'cancelled'] };
    else filter.status = String(status);
  }
  if (reconciliationStatus && reconciliationStatus !== 'all') {
    if (reconciliationStatus === 'unreconciled') {
      filter.reconciliationStatus = { $in: ['pending', 'unmatched', 'amount_mismatch'] };
    } else {
      filter.reconciliationStatus = String(reconciliationStatus);
    }
  }
  if (category === 'saas') {
    filter.paymentCategory = { $in: ['subscription', 'unit_upgrade', 'subscription_renewal'] };
  } else if (category === 'rental') {
    filter.paymentCategory = { $in: ['rent', 'water', 'electricity', 'service_charge', 'penalty', 'deposit', 'combined'] };
  } else if (category && category !== 'all') {
    filter.paymentCategory = String(category);
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegExp(String(search).trim()), 'i');
    const searchClause = {
      $or: [
        { internalTransactionId: rx },
        { accountReference: rx },
        { providerReference: rx },
        { trackingId: rx },
        { customerName: rx },
        { customerEmail: rx },
        { customerPhone: rx }
      ]
    };
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, searchClause];
      delete filter.$or;
    } else {
      Object.assign(filter, searchClause);
    }
  }
  return filter;
}

exports.listPayments = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const skip = (page - 1) * limit;
    const filter = buildPaymentFilter(req.query);
    const scope = await getDemoExclusionScope();
    const { search = '', status = 'all', environment = 'production', startDate = '', endDate = '', propertyId = 'all' } = req.query;

    const [allProps, allUnits] = await Promise.all([
      Property.find(scope.propertyExcludeFilter)
        .populate('user', 'name email')
        .select('name location user')
        .sort({ name: 1 })
        .lean(),
      Unit.find(scope.unitExcludeFilter).select('_id propertyId unitNumber').lean()
    ]);

    const propMap = new Map(allProps.map((pr) => [String(pr._id), pr]));
    const unitMap = new Map(allUnits.map((u) => [String(u._id), u]));

    const selectedPropId = propertyId && propertyId !== 'all' && isValidObjectId(String(propertyId))
      ? String(propertyId)
      : null;
    const selectedPropUnitIds = selectedPropId
      ? allUnits.filter((u) => String(u.propertyId) === selectedPropId).map((u) => u._id)
      : [];

    if (selectedPropId) {
      const propClause = {
        $or: [
          { propertyId: selectedPropId },
          ...(selectedPropUnitIds.length > 0 ? [{ unitId: { $in: selectedPropUnitIds } }] : [])
        ]
      };
      if (filter.$and) {
        filter.$and.push(propClause);
      } else {
        Object.assign(filter, propClause);
      }
    }

    // Also load recorded landlord workspace payments when viewing rental/all production records
    const cat = String(req.query.category || 'all');
    const recStat = String(req.query.reconciliationStatus || 'all');
    const includeWorkspacePayments =
      environment !== 'sandbox' &&
      !['saas', 'subscription', 'unit_upgrade', 'subscription_renewal'].includes(cat) &&
      (recStat === 'all' || recStat === 'reconciled');
    const ledgerFilter = { ...scope.paymentExcludeFilter };
    if (selectedPropId) {
      ledgerFilter.$or = [
        { propertyId: selectedPropId },
        ...(selectedPropUnitIds.length > 0 ? [{ unitId: { $in: selectedPropUnitIds } }] : [])
      ];
    }
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegExp(String(search).trim()), 'i');
      const ledgerSearch = { $or: [{ reference: rx }, { invoiceNumber: rx }, { method: rx }, { type: rx }] };
      if (ledgerFilter.$or) {
        const propOr = ledgerFilter.$or;
        delete ledgerFilter.$or;
        ledgerFilter.$and = [{ $or: propOr }, ledgerSearch];
      } else {
        Object.assign(ledgerFilter, ledgerSearch);
      }
    }
    if (status && status !== 'all') {
      ledgerFilter.status = status === 'paid' ? { $in: ['paid', 'confirmed', 'Completed'] } : String(status);
    }
    if (startDate || endDate) {
      ledgerFilter.date = {};
      if (startDate) ledgerFilter.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        ledgerFilter.date.$lte = end;
      }
    }

    const [gatewayTxns, ledgerPayments, summaryAgg, ledgerSummaryAgg] = await Promise.all([
      PaymentTransaction.find(filter)
        .select('-metadata')
        .populate('landlordId', 'name email phone')
        .populate('subscriptionId', 'planCode planName billingCycle')
        .populate('invoiceId', 'invoiceNumber status totalAmount amountPaid balanceDue')
        .sort({ createdAt: -1 })
        .limit(300)
        .lean(),
      includeWorkspacePayments
        ? Payment.find(ledgerFilter)
          .populate('user', 'name email phone')
          .populate('unitId', 'unitNumber propertyId')
          .sort({ date: -1, createdAt: -1 })
          .limit(300)
          .lean()
        : Promise.resolve([]),
      PaymentTransaction.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            volume: { $sum: { $cond: [{ $gt: ['$amountPaid', 0] }, '$amountPaid', '$amount'] } }
          }
        }
      ]),
      includeWorkspacePayments
        ? Payment.aggregate([
          { $match: ledgerFilter },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              volume: { $sum: '$amount' }
            }
          }
        ])
        : Promise.resolve([])
    ]);

    const gatewayLinkedIds = new Set(
      ledgerPayments.map((p) => (p.paymentTransactionId ? String(p.paymentTransactionId) : null)).filter(Boolean)
    );

    const resolvePropDetails = (propIdVal, unitIdVal) => {
      const unitObj = unitIdVal && typeof unitIdVal === 'object' ? unitIdVal : unitMap.get(String(unitIdVal || ''));
      const pid = propIdVal
        ? String(propIdVal)
        : (unitObj?.propertyId ? String(unitObj.propertyId) : null);
      const propObj = pid ? propMap.get(pid) : null;
      return {
        propertyId: pid || null,
        propertyName: propObj?.name || '',
        unitNumber: unitObj?.unitNumber || ''
      };
    };

    const combined = [
      ...gatewayTxns.map((t) => {
        const isSub = ['subscription', 'unit_upgrade', 'subscription_renewal'].includes(t.paymentCategory);
        const propInfo = resolvePropDetails(t.propertyId, t.unitId);
        // ODPP Privacy Compliance: never expose tenant names/emails/phones on non-subscription payments
        const safeLabel = isSub
          ? (t.landlordId?.name || 'Landlord')
          : `${propInfo.propertyName || t.landlordId?.name || 'Property'}${propInfo.unitNumber ? ` · Unit ${propInfo.unitNumber}` : ''} (Tenant Protected - ODPP)`;
        return {
          ...t,
          tenantId: undefined,
          propertyId: propInfo.propertyId,
          propertyName: propInfo.propertyName || (isSub ? 'Platform Subscription' : 'Assigned Property'),
          unitNumber: propInfo.unitNumber,
          customerName: safeLabel,
          customerEmail: isSub ? (t.landlordId?.email || '') : 'ODPP Protected',
          customerPhone: isSub ? (t.landlordId?.phone || '') : '',
          sourceType: 'gateway',
          sortAt: new Date(t.paidAt || t.createdAt).getTime()
        };
      }),
      ...ledgerPayments
        .filter((p) => !p.paymentTransactionId || !gatewayLinkedIds.has(String(p.paymentTransactionId)))
        .map((p) => {
          const propInfo = resolvePropDetails(p.propertyId, p.unitId);
          return {
            _id: `pay_${p._id}`,
            isWorkspacePayment: true,
            sourceType: 'workspace_ledger',
            propertyId: propInfo.propertyId,
            propertyName: propInfo.propertyName || p.property || 'Property',
            unitNumber: propInfo.unitNumber,
            internalTransactionId: p.reference || p.invoiceNumber || String(p._id),
            accountReference: p.invoiceNumber || p.reference || p.type || 'Rent Payment',
            providerReference: p.reference || '',
            provider: p.method || 'M-Pesa / Ledger',
            paymentChannel: p.category || p.type || 'rent',
            paymentCategory: p.category || 'rent',
            paymentMethodDetail: propInfo.unitNumber ? `Unit ${propInfo.unitNumber}` : (p.type || 'Rent'),
            landlordId: p.user || null,
            customerName: `${propInfo.propertyName || 'Property'}${propInfo.unitNumber ? ` · Unit ${propInfo.unitNumber}` : ''} (Tenant Protected - ODPP)`,
            customerEmail: p.user?.email || '',
            amount: p.amount || 0,
            amountPaid: p.amount || 0,
            currency: p.currency || 'KES',
            status: ['paid', 'confirmed', 'Completed'].includes(p.status) ? 'paid' : p.status,
            createdAt: p.date || p.createdAt,
            sortAt: new Date(p.date || p.createdAt).getTime()
          };
        })
    ].sort((a, b) => b.sortAt - a.sortAt);

    const total = combined.length;
    const items = combined.slice(skip, skip + limit);

    const summary = {
      totalCount: total,
      paidCount: 0,
      paidVolume: 0,
      pendingCount: 0,
      failedCount: 0,
      refundedOrReversedCount: 0
    };
    summaryAgg.forEach((s) => {
      if (s._id === 'paid') {
        summary.paidCount += s.count;
        summary.paidVolume += s.volume || 0;
      } else if (['pending', 'processing'].includes(s._id)) {
        summary.pendingCount += s.count;
      } else if (['failed', 'cancelled'].includes(s._id)) {
        summary.failedCount += s.count;
      } else if (['reversed', 'refunded'].includes(s._id)) {
        summary.refundedOrReversedCount += s.count;
      }
    });
    ledgerSummaryAgg.forEach((s) => {
      if (['paid', 'confirmed', 'Completed', 'partial'].includes(s._id)) {
        summary.paidCount += s.count;
        summary.paidVolume += s.volume || 0;
      } else if (['pending', 'Pending', 'open'].includes(s._id)) {
        summary.pendingCount += s.count;
      } else if (['Failed', 'overdue'].includes(s._id)) {
        summary.failedCount += s.count;
      }
    });

    // Compute total paid per property across all non-demo settled payments
    const propTotalsAgg = await Payment.aggregate([
      {
        $match: {
          ...scope.paymentExcludeFilter,
          status: { $in: ['paid', 'confirmed', 'Completed', 'partial'] }
        }
      },
      {
        $lookup: {
          from: 'units',
          localField: 'unitId',
          foreignField: '_id',
          as: 'unitDoc'
        }
      },
      {
        $project: {
          amount: 1,
          resolvedPropId: { $ifNull: ['$propertyId', { $arrayElemAt: ['$unitDoc.propertyId', 0] }] }
        }
      },
      {
        $group: {
          _id: '$resolvedPropId',
          totalPaid: { $sum: '$amount' },
          paymentCount: { $sum: 1 }
        }
      }
    ]);

    const propTotalsById = new Map(
      propTotalsAgg
        .filter((x) => x._id)
        .map((x) => [String(x._id), { totalPaid: x.totalPaid || 0, paymentCount: x.paymentCount || 0 }])
    );

    res.json({
      items,
      summary,
      properties: allProps.map((pr) => {
        const stats = propTotalsById.get(String(pr._id)) || { totalPaid: 0, paymentCount: 0 };
        return {
          _id: String(pr._id),
          name: pr.name,
          location: pr.location || '',
          landlordName: pr.user?.name || 'Landlord',
          totalPaid: stats.totalPaid,
          paymentCount: stats.paymentCount
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load payment transactions' });
  }
};

exports.getPaymentDetail = async (req, res) => {
  try {
    const txn = await PaymentTransaction.findById(req.params.id)
      .select('-metadata.secret -metadata.apiKey -metadata.token')
      .populate('landlordId', 'name email phone')
      .populate('subscriptionId', 'planCode planName billingCycle status expiryDate')
      .lean();
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });

    const isSub = ['subscription', 'unit_upgrade', 'subscription_renewal'].includes(txn.paymentCategory);
    const sanitizedTxn = {
      ...txn,
      tenantId: undefined,
      customerName: isSub ? (txn.landlordId?.name || txn.customerName || 'Landlord') : `${txn.landlordId?.name || 'Landlord'} · Tenant Protected (ODPP)`,
      customerEmail: isSub ? (txn.landlordId?.email || txn.customerEmail || '') : 'ODPP Protected',
      customerPhone: isSub ? (txn.landlordId?.phone || txn.customerPhone || '') : ''
    };

    const [invoice, callbacks, allocations, rawReceipt] = await Promise.all([
      txn.invoiceId ? Invoice.findById(txn.invoiceId).select('invoiceNumber status totalAmount amountPaid balanceDue billingPeriod createdAt').lean() : null,
      PaymentCallback.find({ transactionId: txn._id }).select('-rawPayload.secret -rawPayload.password -payload.FirstName -payload.MiddleName -payload.LastName -payload.MSISDN').sort({ receivedAt: -1 }).lean(),
      PaymentAllocation.find({ transactionId: txn._id }).select('-tenantId').lean(),
      PaymentReceipt.findOne({ transactionId: txn._id }).lean()
    ]);

    const receipt = rawReceipt
      ? {
        ...rawReceipt,
        tenantId: undefined,
        recipientName: isSub ? rawReceipt.recipientName : 'Tenant Protected (ODPP)',
        recipientEmail: isSub ? rawReceipt.recipientEmail : ''
      }
      : null;

    res.json({ transaction: sanitizedTxn, invoice, callbacks, allocations, receipt });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load transaction details' });
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const result = await PaymentService.verifyTransactionStatus(req.params.id);
    await logAdminAction({
      req,
      action: 'PAYMENT_VERIFICATION_CHECKED',
      category: 'payment',
      targetType: 'PaymentTransaction',
      targetId: String(req.params.id),
      details: `Pulled verified gateway status for transaction ${result?.transaction?.internalTransactionId || req.params.id}: status=${result?.transaction?.status}`,
      newState: { status: result?.transaction?.status }
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Verification failed' });
  }
};

exports.reversePayment = async (req, res) => {
  try {
    const reason = String(req.body?.reason || '').trim();
    if (!reason || reason.length < 4) {
      return res.status(400).json({ message: 'An explicit audit reason (min 4 chars) is required for reversals/refunds.' });
    }
    const txn = await PaymentService.handleReversal({
      transactionId: req.params.id,
      reason,
      actorId: req.user._id
    });
    await logAdminAction({
      req,
      action: 'PAYMENT_REVERSED',
      category: 'payment',
      targetType: 'PaymentTransaction',
      targetId: String(req.params.id),
      details: `Reversed transaction ${txn.internalTransactionId} (${txn.currency || 'KES'} ${txn.amountPaid || txn.amount}): ${reason}`,
      newState: { status: txn.status, reversalReason: reason }
    });
    res.json({ success: true, transaction: txn });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to reverse payment' });
  }
};

exports.requeuePayment = async (req, res) => {
  try {
    const txn = await PaymentTransaction.findById(req.params.id);
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });

    const note = String(req.body?.reason || req.body?.note || 'Manual webhook/ledger requeue triggered by Super Admin').trim();
    const prevState = { status: txn.status, reconciliationStatus: txn.reconciliationStatus };

    let gatewayCheck = null;
    let replayedCallbacks = 0;

    // Attempt gateway verification if applicable
    if (!['mpesa_c2b', 'manual'].includes(txn.provider) && txn.status !== 'paid') {
      try {
        gatewayCheck = await PaymentService.verifyTransactionStatus(txn._id);
      } catch (verifyErr) {
        gatewayCheck = { error: verifyErr.message };
      }
    }

    // Re-flag any failed or unmatched callbacks tied to this transaction or accountReference for reprocessing
    const cbUpdate = await PaymentCallback.updateMany(
      {
        $or: [
          { transactionId: txn._id },
          ...(txn.accountReference ? [{ accountReference: txn.accountReference }] : []),
          ...(txn.providerReference ? [{ providerReference: txn.providerReference }] : [])
        ],
        processingStatus: { $in: ['unmatched', 'failed_status', 'amount_mismatch'] }
      },
      {
        $set: {
          processingStatus: 'received',
          processingMessage: `Requeued for reconciliation by Super Admin: ${note}`,
          updatedAt: new Date()
        }
      }
    );
    replayedCallbacks = cbUpdate.modifiedCount || 0;

    // Reload fresh copy and append requeue metadata
    const freshTxn = await PaymentTransaction.findById(txn._id);
    if (freshTxn) {
      if (freshTxn.status === 'failed' || freshTxn.status === 'unmatched') {
        freshTxn.status = 'processing';
        freshTxn.reconciliationStatus = 'pending';
      } else if (freshTxn.reconciliationStatus === 'unmatched' || freshTxn.reconciliationStatus === 'amount_mismatch') {
        freshTxn.reconciliationStatus = 'pending';
      }
      const meta = (freshTxn.metadata && typeof freshTxn.metadata === 'object') ? { ...freshTxn.metadata } : {};
      const history = Array.isArray(meta.requeueHistory) ? meta.requeueHistory : [];
      history.push({
        at: new Date().toISOString(),
        actorId: String(req.user._id),
        note,
        replayedCallbacks,
        gatewayResult: gatewayCheck?.transaction?.status || gatewayCheck?.error || 'queued'
      });
      meta.requeueHistory = history.slice(-20);
      freshTxn.metadata = meta;
      freshTxn.updatedAt = new Date();
      await freshTxn.save();
    }

    await logAdminAction({
      req,
      action: 'PAYMENT_REQUEUED',
      category: 'payment',
      targetType: 'PaymentTransaction',
      targetId: String(txn._id),
      details: `Requeued transaction ${txn.internalTransactionId} (${txn.provider}) for webhook/ledger sync (${replayedCallbacks} callback(s) re-triggered). ${note}`,
      previousState: prevState,
      newState: {
        status: freshTxn?.status || txn.status,
        reconciliationStatus: freshTxn?.reconciliationStatus || txn.reconciliationStatus,
        replayedCallbacks
      }
    });

    res.json({
      success: true,
      transaction: freshTxn || txn,
      replayedCallbacks,
      gatewayCheck: gatewayCheck?.error ? { warning: gatewayCheck.error } : { status: freshTxn?.status || txn.status },
      message: `Transaction ${txn.internalTransactionId} requeued (${replayedCallbacks} callback(s) re-triggered).`
    });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to requeue payment transaction' });
  }
};

exports.updatePayment = async (req, res) => {
  try {
    const txn = await PaymentTransaction.findById(req.params.id);
    if (!txn) return res.status(404).json({ message: 'Transaction not found' });

    const {
      providerReference,
      accountReference,
      paymentMethodDetail,
      amountPaid,
      status,
      reconciliationStatus,
      landlordId,
      invoiceNumber,
      invoiceId,
      notes = '',
      reason = ''
    } = req.body || {};

    const prevState = {
      providerReference: txn.providerReference,
      accountReference: txn.accountReference,
      amountPaid: txn.amountPaid,
      status: txn.status,
      reconciliationStatus: txn.reconciliationStatus,
      landlordId: txn.landlordId ? String(txn.landlordId) : null,
      invoiceId: txn.invoiceId ? String(txn.invoiceId) : null
    };

    if (providerReference !== undefined) {
      const cleanRef = String(providerReference).trim();
      txn.providerReference = cleanRef || undefined;
    }
    if (accountReference !== undefined && String(accountReference).trim()) {
      txn.accountReference = String(accountReference).trim();
    }
    if (paymentMethodDetail !== undefined) {
      txn.paymentMethodDetail = String(paymentMethodDetail).trim();
    }
    if (amountPaid !== undefined && amountPaid !== '') {
      const numericPaid = Number(amountPaid);
      if (!Number.isNaN(numericPaid) && numericPaid >= 0) {
        txn.amountPaid = numericPaid;
      }
    }

    // Optional landlord reassignment
    if (landlordId && isValidObjectId(String(landlordId))) {
      const landlordDoc = await User.findById(landlordId).select('_id name email').lean();
      if (!landlordDoc) return res.status(404).json({ message: 'Target landlord not found' });
      txn.landlordId = landlordDoc._id;
    }

    // Optional invoice reassignment by ID or invoiceNumber
    let linkedInvoice = null;
    if (invoiceId && isValidObjectId(String(invoiceId))) {
      linkedInvoice = await Invoice.findById(invoiceId);
      if (!linkedInvoice) return res.status(404).json({ message: 'Target invoice not found' });
      txn.invoiceId = linkedInvoice._id;
    } else if (invoiceNumber && String(invoiceNumber).trim()) {
      linkedInvoice = await Invoice.findOne({ invoiceNumber: String(invoiceNumber).trim() });
      if (!linkedInvoice) return res.status(404).json({ message: `Invoice "${invoiceNumber}" not found` });
      txn.invoiceId = linkedInvoice._id;
    } else if (txn.invoiceId) {
      linkedInvoice = await Invoice.findById(txn.invoiceId);
    }

    // Map friendly override statuses (Settled, Partial, Disputed) to schema enums
    const statusMap = {
      settled: 'paid',
      paid: 'paid',
      partial: 'processing',
      processing: 'processing',
      disputed: 'unmatched',
      unmatched: 'unmatched',
      pending: 'pending',
      failed: 'failed',
      reversed: 'reversed',
      refunded: 'refunded',
      cancelled: 'cancelled'
    };

    let overrideLabel = '';
    if (status && String(status).trim()) {
      const key = String(status).trim().toLowerCase();
      overrideLabel = key;
      if (!statusMap[key]) {
        return res.status(400).json({ message: `Unsupported status override: ${status}` });
      }
      txn.status = statusMap[key];
      if (key === 'settled' || key === 'paid') {
        txn.paidAt = txn.paidAt || new Date();
        txn.verifiedAt = new Date();
        txn.reconciledAt = new Date();
        if (!txn.amountPaid || txn.amountPaid <= 0) txn.amountPaid = txn.amount;
        if (!reconciliationStatus) txn.reconciliationStatus = 'reconciled';
      } else if (key === 'partial') {
        if (!reconciliationStatus) txn.reconciliationStatus = 'amount_mismatch';
      } else if (key === 'disputed' || key === 'unmatched') {
        if (!reconciliationStatus) txn.reconciliationStatus = 'unmatched';
      } else if (key === 'reversed' || key === 'refunded') {
        txn.reversedAt = txn.reversedAt || new Date();
        if (!reconciliationStatus) txn.reconciliationStatus = 'reversed';
      }
    }

    const allowedRecon = ['pending', 'reconciled', 'unmatched', 'amount_mismatch', 'reversed'];
    if (reconciliationStatus && allowedRecon.includes(String(reconciliationStatus))) {
      txn.reconciliationStatus = String(reconciliationStatus);
      if (txn.reconciliationStatus === 'reconciled') {
        txn.reconciledAt = new Date();
      }
    }

    const auditNote = String(notes || reason || '').trim();
    const meta = (txn.metadata && typeof txn.metadata === 'object') ? { ...txn.metadata } : {};
    if (overrideLabel === 'partial' || overrideLabel === 'disputed') {
      meta.manualStatusLabel = overrideLabel;
    } else if (status) {
      delete meta.manualStatusLabel;
    }
    const updatesLog = Array.isArray(meta.manualUpdates) ? meta.manualUpdates : [];
    updatesLog.push({
      at: new Date().toISOString(),
      actorId: String(req.user._id),
      note: auditNote || 'Manual payment metadata/status update',
      overrideLabel: overrideLabel || txn.status
    });
    meta.manualUpdates = updatesLog.slice(-20);
    txn.metadata = meta;
    txn.updatedAt = new Date();
    await txn.save();

    // Sync linked invoice if payment was manually settled or marked partial
    if (linkedInvoice && ['settled', 'paid', 'partial'].includes(overrideLabel)) {
      const paidVal = Number(txn.amountPaid || txn.amount || 0);
      if (overrideLabel === 'settled' || overrideLabel === 'paid') {
        linkedInvoice.amountPaid = Math.max(Number(linkedInvoice.amountPaid || 0), paidVal, Number(linkedInvoice.totalAmount || 0));
        linkedInvoice.balanceDue = 0;
        linkedInvoice.status = 'paid';
        linkedInvoice.paidAt = linkedInvoice.paidAt || new Date();
      } else if (overrideLabel === 'partial') {
        linkedInvoice.amountPaid = Math.min(Number(linkedInvoice.totalAmount || paidVal), paidVal);
        linkedInvoice.balanceDue = Math.max(0, Number(linkedInvoice.totalAmount || 0) - linkedInvoice.amountPaid);
        linkedInvoice.status = linkedInvoice.balanceDue > 0 ? 'partial' : 'paid';
      }
      linkedInvoice.updatedAt = new Date();
      await linkedInvoice.save();
    }

    await FinancialAuditEntry.create({
      entryType: 'manual_adjustment',
      landlordId: txn.landlordId,
      invoiceId: txn.invoiceId || undefined,
      transactionId: txn._id,
      amount: Number(txn.amountPaid || txn.amount || 0),
      currency: txn.currency || 'KES',
      direction: 'credit',
      reference: txn.providerReference || txn.internalTransactionId,
      previousStatus: prevState.status,
      newStatus: txn.status,
      actorId: req.user._id,
      reason: auditNote || 'Super Admin manual payment metadata/status update'
    });

    await logAdminAction({
      req,
      action: 'PAYMENT_UPDATED',
      category: 'payment',
      targetType: 'PaymentTransaction',
      targetId: String(txn._id),
      details: `Manually updated transaction ${txn.internalTransactionId} (ref=${txn.providerReference || '—'}, status=${txn.status}, recon=${txn.reconciliationStatus})${auditNote ? `: ${auditNote}` : ''}`,
      previousState: prevState,
      newState: {
        providerReference: txn.providerReference,
        accountReference: txn.accountReference,
        amountPaid: txn.amountPaid,
        status: txn.status,
        reconciliationStatus: txn.reconciliationStatus
      }
    });

    res.json({ success: true, transaction: txn });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update payment record' });
  }
};

exports.bulkPaymentAction = async (req, res) => {
  try {
    const { action = '', transactionIds = [], reason = '' } = req.body || {};
    if (!Array.isArray(transactionIds) || transactionIds.length === 0) {
      return res.status(400).json({ message: 'Select at least one gateway transaction for bulk action.' });
    }
    const validIds = transactionIds
      .map((id) => String(id))
      .filter((id) => !id.startsWith('pay_') && isValidObjectId(id))
      .slice(0, 50);

    if (validIds.length === 0) {
      return res.status(400).json({ message: 'No eligible gateway transactions selected.' });
    }

    if (action === 'reverse' && String(reason).trim().length < 4) {
      return res.status(400).json({ message: 'An explicit audit reason (min 4 chars) is required for bulk reversals.' });
    }

    let succeeded = 0;
    const errors = [];

    for (const id of validIds) {
      try {
        if (action === 'reverse') {
          await PaymentService.handleReversal({
            transactionId: id,
            reason: String(reason).trim(),
            actorId: req.user._id
          });
          succeeded += 1;
        } else if (action === 'requeue') {
          const txn = await PaymentTransaction.findById(id);
          if (txn) {
            if (['failed', 'unmatched'].includes(txn.status)) txn.status = 'processing';
            if (['unmatched', 'amount_mismatch'].includes(txn.reconciliationStatus)) txn.reconciliationStatus = 'pending';
            txn.updatedAt = new Date();
            await txn.save();
            await PaymentCallback.updateMany(
              { transactionId: txn._id, processingStatus: { $in: ['unmatched', 'failed_status', 'amount_mismatch'] } },
              { $set: { processingStatus: 'received', processingMessage: `Bulk requeued: ${reason || 'Admin bulk action'}`, updatedAt: new Date() } }
            );
            succeeded += 1;
          }
        } else if (action === 'mark_reconciled') {
          const txn = await PaymentTransaction.findById(id);
          if (txn) {
            txn.reconciliationStatus = 'reconciled';
            txn.reconciledAt = new Date();
            if (txn.status === 'pending' || txn.status === 'processing' || txn.status === 'unmatched') {
              txn.status = 'paid';
              txn.paidAt = txn.paidAt || new Date();
              if (!txn.amountPaid || txn.amountPaid <= 0) txn.amountPaid = txn.amount;
            }
            txn.updatedAt = new Date();
            await txn.save();
            succeeded += 1;
          }
        } else {
          return res.status(400).json({ message: `Unsupported bulk action: ${action}` });
        }
      } catch (itemErr) {
        errors.push({ id, message: itemErr.message });
      }
    }

    await logAdminAction({
      req,
      action: `PAYMENT_BULK_${String(action).toUpperCase()}`,
      category: 'payment',
      targetType: 'PaymentTransaction',
      details: `Executed bulk "${action}" on ${succeeded}/${validIds.length} transaction(s)${reason ? `: ${reason}` : ''}`,
      newState: { action, requested: validIds.length, succeeded, failed: errors.length }
    });

    res.json({
      success: true,
      action,
      requested: validIds.length,
      succeeded,
      failed: errors.length,
      errors
    });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Bulk payment action failed' });
  }
};

exports.exportPaymentsCsv = async (req, res) => {
  try {
    const filter = buildPaymentFilter({ ...req.query, environment: req.query.environment || 'production' });
    const propertyId = req.query.propertyId;
    if (propertyId && propertyId !== 'all' && isValidObjectId(String(propertyId))) {
      const propUnits = await Unit.find({ propertyId: String(propertyId) }).select('_id').lean();
      const unitIds = propUnits.map((u) => u._id);
      const propClause = {
        $or: [
          { propertyId: String(propertyId) },
          ...(unitIds.length > 0 ? [{ unitId: { $in: unitIds } }] : [])
        ]
      };
      if (filter.$and) filter.$and.push(propClause);
      else Object.assign(filter, propClause);
    }
    const txns = await PaymentTransaction.find(filter)
      .populate('landlordId', 'name email')
      .populate('subscriptionId', 'planName billingCycle')
      .sort({ createdAt: -1 })
      .limit(2500)
      .lean();

    const csvSafe = (v) => {
      const s = String(v ?? '');
      const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${neutralized.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Timestamp', 'Internal ID', 'Account Ref', 'Provider Ref', 'Environment',
      'Category', 'Provider', 'Channel', 'Subscriber Name', 'Subscriber Email',
      'Currency', 'Amount', 'Amount Paid', 'Status'
    ];
    const rows = txns.map((t) => [
      t.createdAt ? new Date(t.createdAt).toISOString() : '',
      t.internalTransactionId,
      t.accountReference,
      t.providerReference || t.trackingId || '',
      t.gatewayEnvironment || 'sandbox',
      t.paymentCategory,
      t.provider,
      t.paymentMethodDetail || t.paymentChannel || '',
      t.landlordId?.name || 'Subscriber',
      t.landlordId?.email || '',
      t.currency || 'KES',
      t.amount || 0,
      t.amountPaid || 0,
      t.status
    ]);

    const csv = [headers, ...rows].map((r) => r.map(csvSafe).join(',')).join('\n');
    await logAdminAction({
      req,
      action: 'EXPORT_PAYMENTS_CSV',
      category: 'report',
      targetType: 'PaymentTransaction',
      details: `Exported ${txns.length} payment transactions to CSV`
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="makaziflow-admin-transactions-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to export CSV' });
  }
};
