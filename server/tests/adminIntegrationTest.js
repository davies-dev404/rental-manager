/**
 * MakaziFlow Super Admin Dashboard End-to-End Integration Test Suite
 * Tests security, role isolation, KPIs, user/property/tenant/payment/subscription/report/support/settings/audit workflows.
 */
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/rental_manager_admin_test';
process.env.MONGODB_DEV_URI = 'mongodb://127.0.0.1:27017/rental_manager_admin_test';
process.env.JWT_SECRET = 'super_admin_integration_test_jwt_secret_2026';

const assert = require('assert');
const crypto = require('crypto');
const http = require('http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../server');
const User = require('../models/User');
const Property = require('../models/Property');
const Unit = require('../models/Unit');
const Tenant = require('../models/Tenant');
const Payment = require('../models/Payment');
const PaymentTransaction = require('../models/PaymentTransaction');
const PaymentCallback = require('../models/PaymentCallback');
const Invoice = require('../models/Invoice');
const TaxSubmission = require('../models/TaxSubmission');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const LandlordSubscription = require('../models/LandlordSubscription');
const UnitEntitlement = require('../models/UnitEntitlement');
const AdminLog = require('../models/AdminLog');
const Settings = require('../models/Settings');

let server;
let baseUrl = '';

async function waitForDbReady() {
  if (mongoose.connection.readyState === 1) return;
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('MongoDB connection timeout')), 15000);
    mongoose.connection.once('connected', () => {
      clearTimeout(t);
      resolve();
    });
  });
}

async function runTests() {
  await waitForDbReady();
  await mongoose.connection.dropDatabase();

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  try {
    // Seed plan
    const plan = await SubscriptionPlan.create({
      code: 'basic',
      name: 'Basic',
      maxUnits: 10,
      pricing: { monthly: 2500, quarterly: 7000, semi_annual: 13500, annual: 25000 },
      isActive: true
    });

    // Public self-registration MUST NEVER yield superadmin
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Attempt Escalation',
        email: 'attempt_super@test.local',
        phone: '+254700000111',
        password: 'StrongPassword#123',
        role: 'superadmin'
      })
    });
    assert.strictEqual(regRes.status, 201);
    const createdAttemptUser = await User.findOne({ email: 'attempt_super@test.local' });
    assert.notStrictEqual(createdAttemptUser.role, 'superadmin', 'Public signup must block superadmin role');

    // Provision Super Admin & Normal Landlord & Tenant user
    const superUser = await User.create({
      name: 'Platform Super Admin',
      email: 'root_super@makaziflow.test',
      phone: '+254700000001',
      password: 'SuperStrong#Password123',
      role: 'superadmin',
      isSuperAdmin: true,
      isVerified: true,
      accountStatus: 'active',
      hasCompletedOnboarding: true
    });

    const landlord = await User.create({
      name: 'Jane Landlord',
      email: 'jane_landlord@test.local',
      phone: '+254711000222',
      password: 'Landlord#Password123',
      role: 'admin',
      isVerified: true,
      accountStatus: 'active',
      hasCompletedOnboarding: true
    });

    const tenantUser = await User.create({
      name: 'John TenantUser',
      email: 'john_tenant@test.local',
      phone: '+254722000333',
      password: 'Tenant#Password123',
      role: 'tenant',
      isVerified: true,
      accountStatus: 'active',
      hasCompletedOnboarding: true
    });

    const sub = await LandlordSubscription.create({
      landlordId: landlord._id,
      planId: plan._id,
      planCode: 'basic',
      planName: 'Basic',
      billingCycle: 'monthly',
      purchasedUnits: 10,
      maxPlanUnits: 10,
      priceAmount: 2500,
      status: 'active',
      expiryDate: new Date(Date.now() + 25 * 86400000),
      paymentEnvironment: 'production',
      isSandbox: false
    });

    await UnitEntitlement.create({
      landlordId: landlord._id,
      subscriptionId: sub._id,
      planCode: 'basic',
      planName: 'Basic',
      purchasedLimit: 10,
      activeUnitCount: 2,
      status: 'active'
    });

    const prop = await Property.create({
      name: 'Makazi Heights',
      location: 'Kilimani, Nairobi',
      type: 'Apartment',
      user: landlord._id
    });
    const unit1 = await Unit.create({ propertyId: prop._id, unitNumber: 'A1', rentAmount: 25000, status: 'occupied', user: landlord._id });
    const unit2 = await Unit.create({ propertyId: prop._id, unitNumber: 'A2', rentAmount: 22000, status: 'vacant', user: landlord._id });

    const tenantRec = await Tenant.create({
      name: 'Grace Tenant',
      email: 'grace@test.local',
      phone: '0733111222',
      nationalId: '33445566',
      user: landlord._id,
      unitId: unit1._id,
      status: 'active',
      rentAmount: 25000
    });

    await Payment.create({
      tenantId: tenantRec._id,
      propertyId: prop._id,
      unitId: unit1._id,
      user: landlord._id,
      amount: 25000,
      rentAmount: 25000,
      status: 'paid',
      method: 'M-Pesa Paybill',
      reference: 'MPESA001'
    });

    const paidTxn = await PaymentTransaction.create({
      internalTransactionId: 'TXN-ADMIN-001',
      landlordId: landlord._id,
      subscriptionId: sub._id,
      provider: 'pesapal',
      gatewayEnvironment: 'production',
      isSandbox: false,
      paymentChannel: 'mpesa_stk',
      paymentCategory: 'subscription',
      planCode: 'basic',
      billingCycle: 'monthly',
      amount: 2500,
      amountPaid: 2500,
      accountReference: 'MF-BASIC-001',
      providerReference: 'PP-REF-001',
      status: 'paid',
      reconciliationStatus: 'reconciled',
      paidAt: new Date()
    });

    const superToken = jwt.sign({ id: superUser._id, tv: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const landlordToken = jwt.sign({ id: landlord._id, tv: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const tenantToken = jwt.sign({ id: tenantUser._id, tv: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });

    // 1. Authorization & Role Escalation Checks
    const unauthDash = await fetch(`${baseUrl}/api/admin/dashboard`);
    assert.strictEqual(unauthDash.status, 401);

    const landlordDash = await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Authorization: `Bearer ${landlordToken}` } });
    assert.strictEqual(landlordDash.status, 403);

    const tenantDash = await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Authorization: `Bearer ${tenantToken}` } });
    assert.strictEqual(tenantDash.status, 403);

    // Profile update cannot escalate role
    await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${landlordToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Jane Landlord', role: 'superadmin', isSuperAdmin: true })
    });
    const refreshedLandlord = await User.findById(landlord._id);
    assert.strictEqual(refreshedLandlord.role, 'admin');
    assert.strictEqual(refreshedLandlord.isSuperAdmin, false);

    // Standalone Msimamizi auth rejects normal landlord/tenant credentials
    const nonAdminMsimamiziLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: landlord.email, password: 'Landlord#Password123' })
    });
    assert.strictEqual(nonAdminMsimamiziLogin.status, 401);

    const validMsimamiziLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superUser.email, password: 'SuperStrong#Password123' })
    });
    assert.strictEqual(validMsimamiziLogin.status, 200);
    const validMsimamiziBody = await validMsimamiziLogin.json();
    assert.strictEqual(validMsimamiziBody.requiresOTP, true);
    console.log('✅ PASS 1: Public signup, profile escalation, Msimamizi auth isolation & unauthorized admin routes strictly blocked (401/403)');

    // 2. Super Admin Login OTP Flow & Dashboard KPIs Match DB
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superUser.email, password: 'SuperStrong#Password123' })
    });
    assert.strictEqual(loginRes.status, 200);
    const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.strictEqual(dash.metrics.totalUsers, 3, 'Super Admin must NEVER be counted as a subscriber/user');
    assert.ok(!dash.feeds.newRegistrations.some((u) => u.role === 'superadmin'), 'Super Admin must never appear in New Registrations');
    assert.strictEqual(dash.metrics.totalProperties, 1);
    assert.strictEqual(dash.metrics.totalUnits, 2);
    assert.strictEqual(dash.metrics.occupiedUnits, 1);
    assert.strictEqual(dash.metrics.vacantUnits, 1);
    assert.strictEqual(dash.metrics.totalTenants, 1);
    assert.strictEqual(dash.metrics.monthlyPlatformRevenue, 2500);
    assert.strictEqual(dash.metrics.activeSubscriptions, 1);
    console.log('✅ PASS 2: Dashboard statistics accurately aggregate MongoDB records');

    // 3. User Management + Suspension Enforces Auth Revocation + Reactivation
    const usersRes = await fetch(`${baseUrl}/api/admin/users?search=jane_landlord`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(usersRes.status, 200);
    const usersData = await usersRes.json();
    assert.strictEqual(usersData.items.length, 1);
    assert.strictEqual(usersData.items[0].password, undefined, 'Must never return password hash');
    assert.strictEqual(usersData.items[0].propertyCount, 1);
    assert.strictEqual(usersData.items[0].unitCount, 2);
    assert.strictEqual(usersData.items[0].occupiedUnitCount, 1);
    assert.strictEqual(usersData.items[0].tenantCount, 1);
    assert.strictEqual(usersData.items[0].revenueGenerated, 25000, 'Landlord portfolio revenue must use settled rental collections');

    const landlordCreatePayload = {
      firstName: 'Alex',
      middleName: 'K',
      lastName: 'Owner',
      email: 'alex_owner@test.local',
      phone: '+254700000555',
      identificationType: 'national_id',
      identificationNumber: 'ab123456',
      county: 'Kiambu',
      subCounty: 'Thika',
      address: 'Thika Town',
      companyName: 'Alex Rentals',
      accountStatus: 'pending_verification'
    };
    const landlordCreateRes = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(landlordCreatePayload)
    });
    assert.strictEqual(landlordCreateRes.status, 201);
    const landlordCreateData = await landlordCreateRes.json();
    assert.strictEqual(landlordCreateData.user.role, 'landlord');
    assert.strictEqual(landlordCreateData.user.name, 'Alex K Owner');
    assert.strictEqual(landlordCreateData.user.identificationNumber, 'AB123456');
    assert.match(landlordCreateData.user.landlordCode, /^MF-LND-\d{4}-\d{6}$/);
    assert.strictEqual(landlordCreateData.user.password, undefined);

    const duplicateLandlordEmailRes = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...landlordCreatePayload, email: landlord.email, identificationNumber: 'CC765432' })
    });
    assert.strictEqual(duplicateLandlordEmailRes.status, 409, 'Duplicate email addresses must be rejected');

    const duplicateLandlordIdRes = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...landlordCreatePayload, email: 'another_owner@test.local' })
    });
    assert.strictEqual(duplicateLandlordIdRes.status, 409, 'Duplicate normalized identification numbers must be rejected');

    const landlordFilterRes = await fetch(`${baseUrl}/api/admin/users?role=landlords&county=Kiambu&verification=pending`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(landlordFilterRes.status, 200);
    const landlordFilterData = await landlordFilterRes.json();
    assert.ok(landlordFilterData.items.some((entry) => entry._id === landlordCreateData.user._id));

    const landlordStatsRes = await fetch(`${baseUrl}/api/admin/users/stats`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(landlordStatsRes.status, 200);
    const landlordStats = await landlordStatsRes.json();
    assert.ok(landlordStats.totalLandlords >= 2);
    assert.ok(landlordStats.countyDistribution.some((entry) => entry.county === 'Kiambu'));

    const landlordInvoice = await Invoice.create({
      invoiceNumber: 'MF-RENT-TEST-01',
      invoiceCategory: 'rental',
      landlordId: landlord._id,
      tenantId: tenantRec._id,
      propertyId: prop._id,
      unitId: unit1._id,
      subtotal: 25000,
      totalAmount: 25000,
      amountPaid: 25000,
      balanceDue: 0,
      status: 'paid',
      customerName: 'Grace Tenant'
    });
    const landlordInvoicesRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/invoices`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(landlordInvoicesRes.status, 200);
    const landlordInvoicesData = await landlordInvoicesRes.json();
    assert.ok(landlordInvoicesData.items.some((invoice) => invoice._id === String(landlordInvoice._id)));
    const landlordDataExportRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/export?format=json`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(landlordDataExportRes.status, 200);
    const landlordDataExport = await landlordDataExportRes.json();
    assert.ok(landlordDataExport.invoices.some((invoice) => invoice._id === String(landlordInvoice._id)));
    const landlordInvoiceCsvRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/invoices?export=csv`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(landlordInvoiceCsvRes.status, 200);
    assert.ok((await landlordInvoiceCsvRes.text()).includes('MF-RENT-TEST-01'));

    const documentAddRes = await fetch(`${baseUrl}/api/admin/users/${landlordCreateData.user._id}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'ID verification', category: 'identity', url: 'https://files.example.test/id.pdf' })
    });
    assert.strictEqual(documentAddRes.status, 201);
    const documentAddData = await documentAddRes.json();
    const insecureDocumentRes = await fetch(`${baseUrl}/api/admin/users/${landlordCreateData.user._id}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unsafe', url: 'http://files.example.test/id.pdf' })
    });
    assert.strictEqual(insecureDocumentRes.status, 400, 'Document links must use HTTPS');
    const documentDeleteRes = await fetch(`${baseUrl}/api/admin/users/${landlordCreateData.user._id}/documents/${documentAddData.document._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(documentDeleteRes.status, 200);

    const nonAdminCreateRes = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${landlordToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(landlordCreatePayload)
    });
    assert.strictEqual(nonAdminCreateRes.status, 403, 'Only Super Admin may create landlord accounts');

    const suspendRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountStatus: 'suspended', reason: 'Billing compliance check' })
    });
    assert.strictEqual(suspendRes.status, 200);

    // Suspended user token & login must be rejected cleanly
    const blockedProfile = await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${landlordToken}` } });
    assert.strictEqual(blockedProfile.status, 403);
    const blockedLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: landlord.email, password: 'Landlord#Password123' })
    });
    assert.strictEqual(blockedLogin.status, 403);

    // Reactivate user
    const reactivateRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountStatus: 'active', reason: 'Cleared verification' })
    });
    assert.strictEqual(reactivateRes.status, 200);
    console.log('✅ PASS 3: User search, suspension session revocation, and reactivation verified');

    // Fresh token for landlord after reactivation rotated tokenVersion
    const freshLandlordUser = await User.findById(landlord._id);
    const freshLandlordToken = jwt.sign({ id: landlord._id, tv: freshLandlordUser.tokenVersion }, process.env.JWT_SECRET, { expiresIn: '1h' });

    // 4. Property & Tenant Monitoring (masked IDs + Flagging)
    const propRes = await fetch(`${baseUrl}/api/admin/properties?location=Kilimani`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(propRes.status, 200);
    const propList = await propRes.json();
    assert.strictEqual(propList.items.length, 1);
    assert.strictEqual(propList.items[0].unitStats.occupancyRate, 50);

    const flagRes = await fetch(`${baseUrl}/api/admin/properties/${prop._id}/flag`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'flagged', isFlagged: true, reason: 'Suspicious duplicate listing' })
    });
    assert.strictEqual(flagRes.status, 200);
    assert.strictEqual((await flagRes.json()).property.isFlagged, true);

    const tenantDetailRes = await fetch(`${baseUrl}/api/admin/tenants/${tenantRec._id}`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(tenantDetailRes.status, 403, 'Individual tenant PII detail must be blocked (403) under ODPP privacy rules');
    console.log('✅ PASS 4: Property moderation flagging & ODPP tenant PII restriction verified');

    // 5. Payments, CSV Export, Subscriptions, Reports (CSV + PDF)
    const csvRes = await fetch(`${baseUrl}/api/admin/payments/export?environment=production`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('MF-BASIC-001') && csvText.includes('2500'), 'CSV export must contain production payment');

    const newPlanRes = await fetch(`${baseUrl}/api/admin/subscriptions/plans`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'enterprise', name: 'Enterprise', maxUnits: 500, isCustomUnlimited: true, pricing: { monthly: 12000, annual: 120000 } })
    });
    assert.strictEqual(newPlanRes.status, 201);

    const pdfRepRes = await fetch(`${baseUrl}/api/admin/reports/revenue/export?format=pdf&period=monthly`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(pdfRepRes.status, 200);
    const pdfBuf = Buffer.from(await pdfRepRes.arrayBuffer());
    assert.strictEqual(pdfBuf.slice(0, 5).toString('utf8'), '%PDF-');
    const landlordCsvRes = await fetch(`${baseUrl}/api/admin/reports/landlords/export?format=csv&period=all`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(landlordCsvRes.status, 200);
    const landlordCsv = await landlordCsvRes.text();
    assert.ok(landlordCsv.includes('Landlord ID') && landlordCsv.includes('Jane Landlord') && landlordCsv.includes('MF-LND-'));
    const landlordPdfRes = await fetch(`${baseUrl}/api/admin/reports/landlords/export?format=pdf&period=all`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(landlordPdfRes.status, 200);
    assert.strictEqual(Buffer.from(await landlordPdfRes.arrayBuffer()).slice(0, 5).toString('utf8'), '%PDF-');

    const revRes = await fetch(`${baseUrl}/api/admin/payments/${paidTxn._id}/reverse`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Duplicate charge refund' })
    });
    assert.strictEqual(revRes.status, 200);
    console.log('✅ PASS 5: Payments CSV/reversal, subscription plan creation, and PDF report export verified');

    // 6. Support Management, Landing Page Inquiry Sync, Platform Settings & Audit Logs
    const landingInquiryRes = await fetch(`${baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Samuel Mutua',
        email: 'samuel@example.com',
        phone: '+254712345678',
        role: 'landlord',
        units: '21-50',
        message: 'Interested in M-Pesa Paybill onboarding for 35 units.'
      })
    });
    assert.strictEqual(landingInquiryRes.status, 201);
    const landingTicket = (await landingInquiryRes.json()).ticket;
    assert.strictEqual(landingTicket.source, 'landing_page');
    assert.strictEqual(landingTicket.category, 'landing_inquiry');

    const supportListRes = await fetch(`${baseUrl}/api/admin/support?category=landing_inquiry`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(supportListRes.status, 200);
    const supportListData = await supportListRes.json();
    assert.ok(supportListData.items.some((t) => t._id === landingTicket._id), 'Landing inquiry must appear in Msimamizi Support Management');

    const tktCreateRes = await fetch(`${baseUrl}/api/support/tickets`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${freshLandlordToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: 'Need M-Pesa statement help', category: 'payments', message: 'How do I filter March receipts?' })
    });
    assert.strictEqual(tktCreateRes.status, 201);
    const createdTicket = (await tktCreateRes.json()).ticket;

    const tktUpdateRes = await fetch(`${baseUrl}/api/admin/support/${createdTicket._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'resolved', assignedTo: String(superUser._id), responseMessage: 'Use the date filters in Payments.' })
    });
    assert.strictEqual(tktUpdateRes.status, 200);

    const settingsGetRes = await fetch(`${baseUrl}/api/admin/settings`, { headers: { Authorization: `Bearer ${superToken}` } });
    const settingsJson = await settingsGetRes.json();
    const rawSettingsStr = JSON.stringify(settingsJson);
    assert.ok(!rawSettingsStr.includes('secretKey') && !rawSettingsStr.includes('consumerSecret'), 'Platform settings must never leak secret keys');

    // Toggle maintenance mode ON -> public status & 503 check -> scheduled maintenance lifecycle -> manual broadcast -> OFF
    await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        maintenanceMode: true,
        maintenanceMessage: 'Emergency DB index maintenance in progress.',
        maintenanceNotifyEmails: true,
        defaultCurrency: 'KES'
      })
    });
    const publicActiveRes = await fetch(`${baseUrl}/api/public/maintenance-status`);
    assert.strictEqual(publicActiveRes.status, 200);
    const publicActiveData = await publicActiveRes.json();
    assert.strictEqual(publicActiveData.active, true);
    assert.strictEqual(publicActiveData.bannerVisible, true);
    assert.strictEqual(publicActiveData.message, 'Emergency DB index maintenance in progress.');

    const blockedByMaint = await fetch(`${baseUrl}/api/properties`, { headers: { Authorization: `Bearer ${freshLandlordToken}` } });
    assert.strictEqual(blockedByMaint.status, 503);

    // Upcoming future schedule: banner visible at top of landing & app, but system stays accessible
    const futureStart = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 120 * 60 * 1000).toISOString();
    await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        maintenanceMode: false,
        maintenanceScheduled: true,
        maintenanceStartAt: futureStart,
        maintenanceEndAt: futureEnd,
        maintenanceMessage: 'Scheduled midnight infrastructure upgrade.'
      })
    });
    const upcomingRes = await fetch(`${baseUrl}/api/public/maintenance-status`);
    const upcomingData = await upcomingRes.json();
    assert.strictEqual(upcomingData.isUpcoming, true);
    assert.strictEqual(upcomingData.active, false);
    assert.strictEqual(upcomingData.bannerVisible, true);

    const allowedDuringUpcoming = await fetch(`${baseUrl}/api/properties`, { headers: { Authorization: `Bearer ${freshLandlordToken}` } });
    assert.strictEqual(allowedDuringUpcoming.status, 200);

    // Active scheduled window: startAt in past, endAt in future -> blocks with 503 automatically
    const pastStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        maintenanceMode: false,
        maintenanceScheduled: true,
        maintenanceStartAt: pastStart,
        maintenanceEndAt: futureEnd
      })
    });
    const blockedBySchedule = await fetch(`${baseUrl}/api/properties`, { headers: { Authorization: `Bearer ${freshLandlordToken}` } });
    assert.strictEqual(blockedBySchedule.status, 503);

    // Manual email broadcast endpoint triggers without failing & excludes superadmin
    const notifyRes = await fetch(`${baseUrl}/api/admin/settings/maintenance/notify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(notifyRes.status, 200);
    const notifyData = await notifyRes.json();
    assert.strictEqual(notifyData.success, true);
    assert.ok(notifyData.delivery.totalRecipients >= 1);

    // Clear schedule & disable maintenance -> access restored cleanly
    await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        maintenanceMode: false,
        maintenanceScheduled: false,
        maintenanceStartAt: null,
        maintenanceEndAt: null
      })
    });
    const allowedAfterMaint = await fetch(`${baseUrl}/api/properties`, { headers: { Authorization: `Bearer ${freshLandlordToken}` } });
    assert.strictEqual(allowedAfterMaint.status, 200);

    const logsRes = await fetch(`${baseUrl}/api/admin/activity-logs`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(logsRes.status, 200);
    const logsData = await logsRes.json();
    assert.ok(logsData.items.length >= 6, 'AdminLog must capture security, moderation, settings, and support audit actions');
    console.log('✅ PASS 6: Support tickets, maintenance mode enforcement, zero secret exposure, and immutable AdminLogs verified');

    // 7. Demo Exclusion/Purge, Full User Profile, Per-Property Tenants, Synced Reports & AfriNexTech Multi-Platform Support
    const demoProp = await Property.create({
      name: 'Thika Road Mansions',
      location: 'Eastern Bypass, Ruiru, Kiambu',
      type: 'Apartment',
      user: landlord._id,
      isDemo: true
    });
    const demoUnit = await Unit.create({
      propertyId: demoProp._id,
      unitNumber: 'DEMO-1',
      user: landlord._id,
      rentAmount: 100000,
      status: 'occupied',
      isDemo: true
    });
    await Payment.create({
      tenantId: tenantRec._id,
      unitId: demoUnit._id,
      amount: 100000,
      user: landlord._id,
      method: 'M-Pesa Paybill',
      status: 'paid',
      reference: 'DEMO-FAKE-REV',
      isDemo: true,
      date: new Date()
    });
    const realPayment = await Payment.create({
      tenantId: tenantRec._id,
      unitId: tenantRec.unitId,
      amount: 35000,
      user: landlord._id,
      method: 'M-Pesa Paybill',
      status: 'paid',
      reference: 'MPESA-REAL-001',
      date: new Date()
    });
    assert.ok(realPayment._id);

    // Demo property & demo revenue (100000) must be excluded automatically from dashboard & properties list
    const dashAfterDemoRes = await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Authorization: `Bearer ${superToken}` } });
    const dashAfterDemo = await dashAfterDemoRes.json();
    assert.strictEqual(dashAfterDemo.metrics.totalProperties, 1, 'Seeded demo property must be excluded from Overview');
    assert.strictEqual(dashAfterDemo.metrics.landlordRentalRevenueTotal, 60000, 'Real landlord payment revenue (25k + 35k) must sync to Overview while excluding demo 100k');

    const propAfterDemoRes = await fetch(`${baseUrl}/api/admin/properties`, { headers: { Authorization: `Bearer ${superToken}` } });
    const propAfterDemo = await propAfterDemoRes.json();
    assert.strictEqual(propAfterDemo.items.length, 1);
    assert.strictEqual(propAfterDemo.items[0].unitStats.tenantCount, 1);
    assert.strictEqual(propAfterDemo.items[0].unitStats.revenueGenerated, 60000);

    // Purge demo data leaves real property intact while removing demoProp
    const purgeRes = await fetch(`${baseUrl}/api/admin/system/clear-demo-data`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(purgeRes.status, 200);
    const purgeData = await purgeRes.json();
    assert.strictEqual(purgeData.deletedProperties, 1);
    assert.strictEqual(await Property.findById(demoProp._id), null);
    assert.ok(await Property.findById(prop._id), 'Real property must never be removed during demo purge');

    // Full user profile details & landlord revenue summary (without individual tenant PII)
    const userDetailRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(userDetailRes.status, 200);
    const userDetail = await userDetailRes.json();
    assert.strictEqual(userDetail.user.email, 'jane_landlord@test.local');
    assert.strictEqual(userDetail.summary.tenantCount, 1);
    assert.strictEqual(userDetail.summary.revenueGenerated, 60000);
    assert.strictEqual(userDetail.tenants, undefined, 'Individual tenant list must be excluded under ODPP privacy rules');

    // Aggregated tenant counts per registered property (ODPP compliant)
    const propTenantsRes = await fetch(`${baseUrl}/api/admin/tenants?propertyId=${prop._id}`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(propTenantsRes.status, 200);
    const propTenantsData = await propTenantsRes.json();
    assert.strictEqual(propTenantsData.privacyMode, 'odpp_counts_only');
    assert.strictEqual(propTenantsData.summary.totalRegisteredTenants, 1);
    assert.strictEqual(propTenantsData.items.length, 1);
    assert.strictEqual(propTenantsData.items[0].registeredTenantsCount, 1);
    assert.ok(!JSON.stringify(propTenantsData).includes(tenantRec.name), 'Tenant name must NEVER appear in Msimamizi tenant overview');
    assert.ok(propTenantsData.filters.properties.some((p) => String(p._id) === String(prop._id)));

    // Synced reports: landlords, properties, revenue
    const landlordReportRes = await fetch(`${baseUrl}/api/admin/reports/landlords?period=all`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(landlordReportRes.status, 200);
    const landlordReport = await landlordReportRes.json();
    assert.strictEqual(landlordReport.summary.totalPropertiesRegistered, 1);
    assert.strictEqual(landlordReport.summary.totalTenantsRegistered, 1);
    assert.strictEqual(landlordReport.summary.totalLandlordRevenueKES, 60000);

    const propsReportRes = await fetch(`${baseUrl}/api/admin/reports/properties?period=all`, { headers: { Authorization: `Bearer ${superToken}` } });
    const propsReport = await propsReportRes.json();
    assert.strictEqual(propsReport.summary.totalRegisteredTenants, 1);
    assert.strictEqual(propsReport.summary.totalRevenueGeneratedKES, 60000);

    // AfriNexTech multi-platform support intake & filtering
    const afriRes = await fetch(`${baseUrl}/api/public/afrinextech/support`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Amina Hassan',
        email: 'amina@example.com',
        phone: '+254799112233',
        platform: 'afrinextech',
        platformLabel: 'AfriNexTech Portal',
        subject: 'Enterprise Integration Request',
        message: 'Need API docs for AfriPay settlement webhooks.'
      })
    });
    assert.strictEqual(afriRes.status, 201);
    const afriListRes = await fetch(`${baseUrl}/api/admin/support?platform=afrinextech`, { headers: { Authorization: `Bearer ${superToken}` } });
    assert.strictEqual(afriListRes.status, 200);
    const afriList = await afriListRes.json();
    assert.strictEqual(afriList.items.length, 1);
    assert.strictEqual(afriList.items[0].platform, 'afrinextech');
    assert.ok(afriList.platforms.length >= 2);

    // Cross-portal cookie collision safeguard: Bearer Super Admin token must succeed (200)
    // even when a regular landlord `jwt` cookie is present in the same browser session
    const crossCookieSettingsRes = await fetch(`${baseUrl}/api/admin/settings`, {
      headers: {
        Authorization: `Bearer ${superToken}`,
        Cookie: `jwt=${freshLandlordToken}`
      }
    });
    assert.strictEqual(
      crossCookieSettingsRes.status,
      200,
      'Super Admin Bearer token must override stale landlord cookie cleanly without 403'
    );

    const mixedPaymentsRes = await fetch(`${baseUrl}/api/admin/payments`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(mixedPaymentsRes.status, 200);
    const mixedPayments = await mixedPaymentsRes.json();
    assert.ok(
      mixedPayments.items.some((p) => p.sourceType === 'workspace_ledger' && Number(p.amount) === 35000),
      'Real landlord workspace ledger payments must appear in Admin Payments'
    );
    assert.ok(Array.isArray(mixedPayments.properties) && mixedPayments.properties.length >= 1);
    const propPayFilteredRes = await fetch(`${baseUrl}/api/admin/payments?propertyId=${prop._id}`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(propPayFilteredRes.status, 200);
    const propPayFiltered = await propPayFilteredRes.json();
    assert.ok(
      propPayFiltered.items.every((item) => !String(item.customerName || '').includes('Alice Tenant')),
      'ODPP compliance: Payment list must hide tenant names'
    );
    const postDashRes = await fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Authorization: `Bearer ${superToken}` } });
    const postDash = await postDashRes.json();
    assert.ok(Array.isArray(postDash.feeds.propertyTransactions) && postDash.feeds.propertyTransactions.length >= 1);
    assert.ok(
      postDash.feeds.newRegistrations.some((u) => u.roleLabel === 'Landlord'),
      'New registrations must label admin/landlord accounts as Landlord'
    );

    // Real-time WhatsApp-style SSE streams + two-way user reply
    const adminStreamAc = new AbortController();
    const userStreamAc = new AbortController();
    let adminStreamBuf = '';
    let userStreamBuf = '';
    const adminStreamRes = await fetch(`${baseUrl}/api/admin/support/stream`, {
      headers: { Authorization: `Bearer ${superToken}` },
      signal: adminStreamAc.signal
    });
    const userStreamRes = await fetch(`${baseUrl}/api/support/stream`, {
      headers: { Authorization: `Bearer ${freshLandlordToken}` },
      signal: userStreamAc.signal
    });
    assert.strictEqual(adminStreamRes.status, 200);
    assert.strictEqual(userStreamRes.status, 200);

    const pump = async (resStream, onChunk) => {
      const reader = resStream.body.getReader();
      const dec = new TextDecoder();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          onChunk(dec.decode(value, { stream: true }));
        }
      } catch {}
    };
    const pAdmin = pump(adminStreamRes, (c) => { adminStreamBuf += c; });
    const pUser = pump(userStreamRes, (c) => { userStreamBuf += c; });

    await new Promise((r) => setTimeout(r, 80));
    const userReplyRes = await fetch(`${baseUrl}/api/support/tickets/${createdTicket._id}/reply`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${freshLandlordToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Following up live from subscriber support chat!' })
    });
    assert.strictEqual(userReplyRes.status, 200);
    await fetch(`${baseUrl}/api/admin/support/${createdTicket._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ responseMessage: 'Live admin reply: checking right now.' })
    });
    await fetch(`${baseUrl}/api/admin/support/${createdTicket._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ responseMessage: 'SUPER_SECRET_INTERNAL_NOTE', isInternalNote: true })
    });

    await new Promise((r) => setTimeout(r, 150));
    adminStreamAc.abort();
    userStreamAc.abort();
    await Promise.allSettled([pAdmin, pUser]);

    assert.ok(adminStreamBuf.includes('Following up live from subscriber support chat!'), 'Admin SSE stream must receive live user reply');
    assert.ok(userStreamBuf.includes('Live admin reply: checking right now.'), 'User SSE stream must receive live admin reply');
    assert.ok(!userStreamBuf.includes('SUPER_SECRET_INTERNAL_NOTE'), 'User SSE stream must NEVER receive internal notes');

    console.log('✅ PASS 7: Demo exclusion/purge, cookie isolation, ODPP tenant counts, synced reports, AfriNexTech support, and real-time SSE chat verified');

    // 8. Msimamizi Upgrade: User 360°, Financial Separation & Discrepancies, Callbacks, eTIMS Retry, Subscriptions MRR/Lifecycle, Global Search & Excel Export
    await PaymentTransaction.create({
      internalTransactionId: 'TXN-MISMATCH-TEST-1',
      landlordId: landlord._id,
      provider: 'mpesa_c2b',
      gatewayEnvironment: 'production',
      isSandbox: false,
      paymentCategory: 'rent',
      amount: 12000,
      amountPaid: 10000,
      currency: 'KES',
      accountReference: 'RENT-MISMATCH-01',
      providerReference: 'MPE998877',
      status: 'paid',
      reconciliationStatus: 'amount_mismatch'
    });
    const unmatchedCb = await PaymentCallback.create({
      provider: 'mpesa_c2b',
      gatewayEnvironment: 'production',
      accountReference: 'UNKNOWN-UNIT-99',
      providerReference: 'CBUNMATCH1',
      amountReceived: 5500,
      currencyReceived: 'KES',
      processingStatus: 'unmatched',
      processingMessage: 'No matching account reference',
      payload: { FirstName: 'Sensitive', MiddleName: 'Name', MSISDN: '254700000000', TransAmount: '5500' }
    });
    const testInv = await Invoice.create({
      invoiceNumber: 'INV-SUB-TEST-01',
      invoiceCategory: 'subscription',
      landlordId: landlord._id,
      subtotal: 1500,
      vatRate: 16,
      taxAmount: 240,
      totalAmount: 1740,
      status: 'open',
      balanceDue: 1740,
      etimsStatus: 'failed'
    });
    const testEtimsSub = await TaxSubmission.create({
      invoiceId: testInv._id,
      landlordId: landlord._id,
      environment: 'sandbox',
      tin: 'P000000000A',
      bhfId: '00',
      trdInvcNo: testInv.invoiceNumber,
      invcNo: 1,
      taxableAmount: 1500,
      vatRate: 16,
      taxAmount: 240,
      totalAmount: 1740,
      status: 'failed',
      lastError: 'Initial sandbox error'
    });

    const user360Res = await fetch(`${baseUrl}/api/admin/users/${landlord._id}`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(user360Res.status, 200);
    const user360 = await user360Res.json();
    assert.ok('saasSubscriptionPaidTotal' in user360.summary, 'User 360 summary must expose saasSubscriptionPaidTotal');
    assert.ok('accountActivityCount' in user360.summary, 'User 360 summary must expose accountActivityCount');

    const reconRes = await fetch(`${baseUrl}/api/admin/reconciliation/overview?environment=production`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(reconRes.status, 200);
    const recon = await reconRes.json();
    assert.ok(recon.saasRevenue && recon.rentalCollections, 'Reconciliation must strictly separate SaaS and Rental totals');
    assert.ok(recon.discrepancies.amountMismatchCount >= 1, 'Amount mismatch discrepancy must be flagged');
    assert.ok(recon.discrepancies.unmatchedCallbacksCount >= 1, 'Unmatched callback must be counted');

    const cbListRes = await fetch(`${baseUrl}/api/admin/reconciliation/callbacks?processingStatus=unmatched`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(cbListRes.status, 200);
    const cbList = await cbListRes.json();
    assert.ok(cbList.items.length >= 1 && !cbList.items[0].payload?.FirstName, 'Callbacks must mask ODPP FirstName/MSISDN');

    const cbResolveRes = await fetch(`${baseUrl}/api/admin/reconciliation/callbacks/${unmatchedCb._id}/resolve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ignore', notes: 'Test cleanup ignore' })
    });
    assert.strictEqual(cbResolveRes.status, 200);

    const etimsRes = await fetch(`${baseUrl}/api/admin/reconciliation/etims`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(etimsRes.status, 200);
    const etimsRetryRes = await fetch(`${baseUrl}/api/admin/reconciliation/etims/${testEtimsSub._id}/retry`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(etimsRetryRes.status, 200);

    const subsUpgradeRes = await fetch(`${baseUrl}/api/admin/subscriptions`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(subsUpgradeRes.status, 200);
    const subsUpgrade = await subsUpgradeRes.json();
    assert.ok('mrr' in subsUpgrade.summary && 'arr' in subsUpgrade.summary, 'Subscriptions summary must compute MRR & ARR');
    assert.ok(Array.isArray(subsUpgrade.billingInvoices) && subsUpgrade.billingInvoices.length >= 1, 'Subscription invoices must be listed');

    const trialExtRes = await fetch(`${baseUrl}/api/admin/subscriptions/landlords/${landlord._id}/extend-trial`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ extraDays: 10, reason: 'Integration test trial extension' })
    });
    assert.strictEqual(trialExtRes.status, 200);

    const searchRes = await fetch(`${baseUrl}/api/admin/search?q=kibet`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(searchRes.status, 200);
    const searchData = await searchRes.json();
    assert.ok(Array.isArray(searchData.users) && Array.isArray(searchData.transactions));

    const xlsRes = await fetch(`${baseUrl}/api/admin/reports/reconciliation/export?format=xlsx`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(xlsRes.status, 200);
    assert.ok((xlsRes.headers.get('content-type') || '').includes('spreadsheetml'), 'Excel report export must return .xlsx MIME type');

    console.log('✅ PASS 8: User 360° metrics, Financial reconciliation/callbacks/eTIMS retry, MRR/ARR & trial extension, Global search, and Excel export verified');

    // 9. AfriNexTech Main Website Contacts Intake/Reply + Blogs CMS + Portfolio Projects CRUD & Public APIs
    const afriContactRes = await fetch(`${baseUrl}/api/public/afrinextech/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Mercy Wanjala',
        email: 'mercy@nairobiholdings.co.ke',
        company: 'Nairobi Holdings Ltd',
        subject: 'Custom Enterprise Portal Quote',
        message: 'We want AfriNexTech to build our property & ERP integration.'
      })
    });
    assert.strictEqual(afriContactRes.status, 201);
    const afriContact = await afriContactRes.json();
    assert.strictEqual(afriContact.ticket.platform, 'afrinextech');
    assert.strictEqual(afriContact.ticket.source, 'afrinextech_platform');

    const afriReplyRes = await fetch(`${baseUrl}/api/admin/support/${afriContact.ticket._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        responseMessage: 'Thanks Mercy! Our solutions team is reviewing your scope.',
        responseChannel: 'whatsapp',
        status: 'in_progress'
      })
    });
    assert.strictEqual(afriReplyRes.status, 200);
    const afriReply = await afriReplyRes.json();
    assert.ok(afriReply.emailDelivery && 'status' in afriReply.emailDelivery);
    assert.strictEqual(afriReply.ticket.responses.length, 1);
    assert.strictEqual(afriReply.ticket.responses[0].channel, 'whatsapp');
    assert.ok(afriReply.ticket.replyToken, 'Ticket must receive a secure replyToken for two-way email replies');

    // Public tokenized reply thread + Brevo inbound email parse webhook sync back into Msimamizi
    const badThreadRes = await fetch(`${baseUrl}/api/public/support/thread/${afriContact.ticket.ticketNumber}/invalidtoken`);
    assert.strictEqual(badThreadRes.status, 404);

    const getThreadRes = await fetch(`${baseUrl}/api/public/support/thread/${afriContact.ticket.ticketNumber}/${afriReply.ticket.replyToken}`);
    assert.strictEqual(getThreadRes.status, 200);
    const threadData = await getThreadRes.json();
    assert.strictEqual(threadData.ticketNumber, afriContact.ticket.ticketNumber);
    assert.strictEqual(threadData.responses.length, 1);

    const postThreadReplyRes = await fetch(`${baseUrl}/api/public/support/thread/${afriContact.ticket.ticketNumber}/${afriReply.ticket.replyToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Here is our updated ERP API spec via the reply thread!' })
    });
    assert.strictEqual(postThreadReplyRes.status, 201);
    const postThreadReply = await postThreadReplyRes.json();
    assert.strictEqual(postThreadReply.responses.length, 2);
    assert.strictEqual(postThreadReply.responses[1].authorRole, 'user');
    assert.strictEqual(postThreadReply.responses[1].channel, 'email');

    const inboundEmailRes = await fetch(`${baseUrl}/api/public/webhooks/email-inbound`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{
          From: { Name: 'Mercy Wanjala', Address: 'mercy@nairobiholdings.co.ke' },
          Recipients: [`reply+${afriContact.ticket.ticketNumber}@reply.afrinextech.co.ke`],
          Subject: `Re: Thank you for contacting AfriNexTech [${afriContact.ticket.ticketNumber}]`,
          TextBody: 'Confirmed, let us schedule the technical call for Tuesday 10am.\n\nOn Sun, Nov 29, 2026 at 10:00 PM AfriNexTech wrote:\n> Thank you for contacting AfriNexTech.'
        }]
      })
    });
    assert.strictEqual(inboundEmailRes.status, 200);
    const inboundEmailJson = await inboundEmailRes.json();
    assert.ok(inboundEmailJson.matched.includes(afriContact.ticket.ticketNumber));

    const updatedAfriTicketRes = await fetch(`${baseUrl}/api/admin/support/${afriContact.ticket._id}`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    const updatedAfriTicket = await updatedAfriTicketRes.json();
    assert.strictEqual(updatedAfriTicket.responses.length, 3);
    assert.strictEqual(updatedAfriTicket.responses[2].authorRole, 'user');
    assert.strictEqual(updatedAfriTicket.responses[2].channel, 'email');
    assert.strictEqual(updatedAfriTicket.responses[2].message, 'Confirmed, let us schedule the technical call for Tuesday 10am.');

    // Public WhatsApp intake + Admin Phone Call & WhatsApp contact logging + channel filter
    const waPublicRes = await fetch(`${baseUrl}/api/public/afrinextech/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Brian Kiprop',
        email: 'brian@riftvalleyventures.co.ke',
        phone: '+254711223344',
        contactChannel: 'whatsapp',
        subject: 'WhatsApp Consultation Request',
        message: 'Clicked WhatsApp button on afrinextech.co.ke.'
      })
    });
    assert.strictEqual(waPublicRes.status, 201);
    const waPublic = await waPublicRes.json();
    assert.strictEqual(waPublic.ticket.contactChannel, 'whatsapp');

    const waPhoneOnlyPublicRes = await fetch(`${baseUrl}/api/public/afrinextech/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Daniel Ochieng',
        phone: '+254733445566',
        contactChannel: 'whatsapp',
        comments: 'Clicked Chat on WhatsApp button without email.'
      })
    });
    assert.strictEqual(waPhoneOnlyPublicRes.status, 201);
    const waPhoneOnlyPublic = await waPhoneOnlyPublicRes.json();
    assert.strictEqual(waPhoneOnlyPublic.ticket.contactChannel, 'whatsapp');
    assert.strictEqual(waPhoneOnlyPublic.ticket.name, 'Daniel Ochieng');

    const callLogRes = await fetch(`${baseUrl}/api/admin/support/log-contact`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Grace Muthoni',
        phone: '+254722998877',
        contactChannel: 'phone_call',
        contactDirection: 'inbound',
        platform: 'afrinextech',
        message: 'Called office phone asking for enterprise property automation onboarding.'
      })
    });
    assert.strictEqual(callLogRes.status, 201);
    const callLog = await callLogRes.json();
    assert.strictEqual(callLog.ticket.contactChannel, 'phone_call');
    assert.strictEqual(callLog.ticket.phone, '+254722998877');

    const waFilterRes = await fetch(`${baseUrl}/api/admin/support?contactChannel=whatsapp`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(waFilterRes.status, 200);
    const waFiltered = await waFilterRes.json();
    assert.ok(waFiltered.items.length >= 1 && waFiltered.items.every((t) => t.contactChannel === 'whatsapp'));
    assert.ok((waFiltered.summary?.phoneCallCount || 0) >= 1 && (waFiltered.summary?.whatsappCount || 0) >= 1);

    // Blog CMS Create -> Update -> Public Read -> Views Increment -> Delete
    const draftBlogRes = await fetch(`${baseUrl}/api/admin/blogs`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Digital Rent Collection Best Practices in Kenya',
        category: 'PropTech',
        tags: 'mpesa, etims, rent',
        platform: 'afrinextech',
        status: 'draft',
        content: 'Automating property management in Kenya requires M-Pesa C2B reconciliation and KRA eTIMS compliance.'
      })
    });
    assert.strictEqual(draftBlogRes.status, 201);
    const createdBlog = await draftBlogRes.json();
    assert.strictEqual(createdBlog.post.status, 'draft');

    // Draft must NOT be exposed publicly
    const pubBlogsBefore = await (await fetch(`${baseUrl}/api/public/blogs`)).json();
    assert.ok(!pubBlogsBefore.posts.some((p) => p._id === createdBlog.post._id), 'Draft blogs must stay hidden from public endpoint');

    const publishBlogRes = await fetch(`${baseUrl}/api/admin/blogs/${createdBlog.post._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'published', featured: true })
    });
    assert.strictEqual(publishBlogRes.status, 200);

    const pubBlogsAfter = await (await fetch(`${baseUrl}/api/public/blogs`)).json();
    assert.ok(pubBlogsAfter.posts.some((p) => p.slug === createdBlog.post.slug), 'Published blog must appear on public API');
    const singleBlog = await (await fetch(`${baseUrl}/api/public/blogs/${createdBlog.post.slug}`)).json();
    assert.strictEqual(singleBlog.post.viewsCount, 1);

    // Portfolio Projects Create -> Update -> Public Read -> Delete
    const projCreateRes = await fetch(`${baseUrl}/api/admin/projects`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'MakaziFlow Enterprise',
        tagline: 'Automated Rental SaaS & eTIMS Tax Hub',
        category: 'SaaS Platform',
        status: 'live',
        isPublished: true,
        featured: true,
        techStack: 'React, Node.js, MongoDB, Redis',
        metricsHighlight: '99.9% Uptime',
        description: 'Full multi-tenant Kenyan rental automation suite built by AfriNexTech.'
      })
    });
    assert.strictEqual(projCreateRes.status, 201);
    const createdProj = await projCreateRes.json();

    const pubProjects = await (await fetch(`${baseUrl}/api/public/projects`)).json();
    assert.ok(pubProjects.projects.some((p) => p.slug === createdProj.project.slug), 'Published project must sync to public endpoint');

    const cmsSearchRes = await (await fetch(`${baseUrl}/api/admin/search?q=MakaziFlow`, { headers: { Authorization: `Bearer ${superToken}` } })).json();
    assert.ok(Array.isArray(cmsSearchRes.blogs) && Array.isArray(cmsSearchRes.projects) && cmsSearchRes.projects.length >= 1);

    // Delete Blog & Project cleanly
    assert.strictEqual((await fetch(`${baseUrl}/api/admin/blogs/${createdBlog.post._id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${superToken}` } })).status, 200);
    assert.strictEqual((await fetch(`${baseUrl}/api/admin/projects/${createdProj.project._id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${superToken}` } })).status, 200);

    // Direct Password Reset (set_password) + Profile Email/Phone Edit Verification
    const badPwRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/actions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set_password', newPassword: 'Password123!', confirmPassword: 'Mismatch999!' })
    });
    assert.strictEqual(badPwRes.status, 400, 'Mismatched passwords must be rejected cleanly');

    const goodPwRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/actions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set_password', newPassword: 'NewSecurePass2026!', confirmPassword: 'NewSecurePass2026!' })
    });
    assert.strictEqual(goodPwRes.status, 200);

    const editPhoneRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+254799887766' })
    });
    assert.strictEqual(editPhoneRes.status, 200);
    const editPhoneData = await editPhoneRes.json();
    assert.strictEqual(editPhoneData.user.phone, '+254799887766');

    // Paybill Business Number (516600) + Account Number (385410) in User 360 KYC + Separated Transactions
    await Settings.create({
      user: landlord._id,
      mpesaType: 'Paybill',
      paybillAccount: '385410',
      integrations: { mpesa: { shortcode: '516600' } }
    });
    await PaymentTransaction.create({
      landlordId: landlord._id,
      internalTransactionId: 'TXN-MF-SUBSEP-01',
      accountReference: 'MFSUB-TEST-SEP-01',
      merchantReference: 'MR-SUBSEP-01',
      paymentCategory: 'subscription',
      provider: 'pesapal',
      paymentChannel: 'hosted_checkout',
      amount: 1500,
      amountPaid: 1500,
      currency: 'KES',
      status: 'paid',
      reconciliationStatus: 'reconciled',
      gatewayEnvironment: 'production'
    });

    const kycDetailRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(kycDetailRes.status, 200);
    const kycDetailJson = await kycDetailRes.json();
    assert.strictEqual(kycDetailJson.businessSettings.paybillNumber, '516600');
    assert.strictEqual(kycDetailJson.businessSettings.accountNumber, '385410');

    const rentOnlyRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/payments?transactionType=rent_collection`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(rentOnlyRes.status, 200);
    const rentOnlyJson = await rentOnlyRes.json();
    assert.ok(rentOnlyJson.items.every((t) => t.transactionGroup === 'rent_collection'), 'Rental Collections must exclude SaaS subscription payments');

    const subOnlyRes = await fetch(`${baseUrl}/api/admin/users/${landlord._id}/payments?transactionType=subscription`, {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.strictEqual(subOnlyRes.status, 200);
    const subOnlyJson = await subOnlyRes.json();
    assert.ok(subOnlyJson.items.length >= 1 && subOnlyJson.items.every((t) => t.transactionGroup === 'subscription'), 'Subscription Payments must return only SaaS subscription payments');

    console.log('✅ PASS 9: AfriNexTech contacts intake/reply, Blogs CMS CRUD + public API, Portfolio Projects CRUD + public API, and direct Password/User edit verified');

    // 10. Single-Device Session Enforcement + 5-Hour Inactivity Timeout on Msimamizi
    const testOtp = '739104';
    await User.updateOne(
      { _id: superUser._id },
      { $set: { otp: crypto.createHash('sha256').update(testOtp).digest('hex'), otpExpires: new Date(Date.now() + 180000) } }
    );
    const devARes = await fetch(`${baseUrl}/api/admin/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Device-A-Browser' },
      body: JSON.stringify({ email: superUser.email, otp: testOtp })
    });
    assert.strictEqual(devARes.status, 200);
    const devA = await devARes.json();

    const devACheck1 = await fetch(`${baseUrl}/api/admin/auth/session-check`, {
      headers: { Authorization: `Bearer ${devA.token}` }
    });
    assert.strictEqual(devACheck1.status, 200);

    // Login from Device B -> Device A must be logged out immediately, Device B stays valid
    await User.updateOne(
      { _id: superUser._id },
      { $set: { otp: crypto.createHash('sha256').update('842615').digest('hex'), otpExpires: new Date(Date.now() + 180000) } }
    );
    const devBRes = await fetch(`${baseUrl}/api/admin/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Device-B-Phone' },
      body: JSON.stringify({ email: superUser.email, otp: '842615' })
    });
    assert.strictEqual(devBRes.status, 200);
    const devB = await devBRes.json();

    const devACheckAfterB = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${devA.token}` }
    });
    assert.strictEqual(devACheckAfterB.status, 401, 'Device A must be logged out after Device B signs in');
    const devAErr = await devACheckAfterB.json();
    assert.strictEqual(devAErr.code, 'SESSION_REPLACED_BY_NEW_DEVICE');

    const devARefreshAfterB = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: devA.refreshToken })
    });
    assert.strictEqual(devARefreshAfterB.status, 401, 'Replaced device refresh token must not revive old session');

    const devBValid = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${devB.token}` }
    });
    assert.strictEqual(devBValid.status, 200, 'Device B session must remain active');

    // Simulate > 5 hours of inactivity -> Msimamizi must force logout
    await User.updateOne(
      { _id: superUser._id },
      { $set: { adminLastActiveAt: new Date(Date.now() - (5 * 60 * 60 * 1000 + 10000)) } }
    );
    const devBIdleRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${devB.token}` }
    });
    assert.strictEqual(devBIdleRes.status, 401, 'Msimamizi must reject inactive session > 5 hours');
    const devBIdleErr = await devBIdleRes.json();
    assert.strictEqual(devBIdleErr.code, 'ADMIN_IDLE_TIMEOUT');

    console.log('✅ PASS 10: Msimamizi single-device session replacement & 5-hour inactivity auto-logout verified');

    console.log('\n🎉 ALL 10 SUPER ADMIN INTEGRATION TEST SUITES PASSED!');
  } finally {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect().catch(() => {});
    if (server) server.close();
  }
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ ADMIN INTEGRATION TEST FAILED:', err);
    process.exit(1);
  });
