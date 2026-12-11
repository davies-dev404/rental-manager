/**
 * MakaziFlow Msimamizi Super Admin Bootstrap & Recovery Integration Test Suite
 */
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/rental_manager_superadmin_auth_test';
process.env.MONGODB_DEV_URI = 'mongodb://127.0.0.1:27017/rental_manager_superadmin_auth_test';
process.env.JWT_SECRET = 'super_admin_bootstrap_test_jwt_secret_2026';
process.env.MSIMAMIZI_BOOTSTRAP_SECRET = 'Bootstrap-Auth-Secret-2026-Strong!';

const assert = require('assert');
const crypto = require('crypto');
const http = require('http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const sentEmails = [];
const sendEmailPath = require.resolve('../utils/sendEmail');
require.cache[sendEmailPath] = {
  id: sendEmailPath,
  filename: sendEmailPath,
  loaded: true,
  exports: async (options) => {
    sentEmails.push(options);
    return { success: true };
  }
};

const app = require('../server');
const User = require('../models/User');
const SuperAdminBootstrap = require('../models/SuperAdminBootstrap');
const AdminLog = require('../models/AdminLog');

let server;
let baseUrl = '';

function extractTokenFromEmail(email) {
  const message = sentEmails.filter((item) => item.email === email).at(-1)?.message || '';
  const match = message.match(/href="[^"]*#token=([a-f0-9]{64})"/i);
  assert.ok(match, `Expected a verification link token in email sent to ${email}`);
  return match[1];
}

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
    const superEmail = 'chief.admin@makaziflow.co.ke';

    // 1. Public Msimamizi registration endpoints must be disabled
    const regBlock = await fetch(`${baseUrl}/api/admin/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail, password: 'StrongPassword#123' })
    });
    assert.strictEqual(regBlock.status, 403);

    // Public signup attempting role=SUPER_ADMIN must never elevate privileges
    const publicEscRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Regular Org Owner',
        email: 'org.owner@test.local',
        phone: '+254712345678',
        password: 'StrongPassword#123',
        role: 'SUPER_ADMIN'
      })
    });
    assert.strictEqual(publicEscRes.status, 201);
    const orgOwner = await User.findOne({ email: 'org.owner@test.local' });
    assert.strictEqual(orgOwner.role, 'admin');
    assert.strictEqual(orgOwner.isSuperAdmin, false);

    // 2. Unauthenticated bootstrap without valid secret must NOT issue setup token & must not enumerate
    const noSecretRes = await fetch(`${baseUrl}/api/admin/auth/initiate-access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail, bootstrapSecret: 'wrong-secret' })
    });
    assert.strictEqual(noSecretRes.status, 200);
    const noSecretBody = await noSecretRes.json();

    const bootstrapAfterBad = await SuperAdminBootstrap.findOne({ key: 'msimamizi_bootstrap' }).lean();
    assert.ok(!bootstrapAfterBad?.setupTokenHash, 'Invalid bootstrap secret must never issue setup token');

    // 3. Valid deployment bootstrap secret initiates official email verification
    const initRes = await fetch(`${baseUrl}/api/admin/auth/initiate-access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: superEmail,
        bootstrapSecret: process.env.MSIMAMIZI_BOOTSTRAP_SECRET
      })
    });
    assert.strictEqual(initRes.status, 200);
    const initBody = await initRes.json();
    assert.strictEqual(initBody.message, noSecretBody.message, 'Responses must remain anti-enumeration identical');

    const rawSetupToken = extractTokenFromEmail(superEmail);

    const verifyBadSetup = await fetch(`${baseUrl}/api/admin/auth/verify-setup-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail, token: 'invalid-token' })
    });
    assert.strictEqual(verifyBadSetup.status, 400);

    const verifyGoodSetup = await fetch(`${baseUrl}/api/admin/auth/verify-setup-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail, token: rawSetupToken })
    });
    assert.strictEqual(verifyGoodSetup.status, 200);

    // Reject wrong bootstrap secret at completion
    const badSecretComplete = await fetch(`${baseUrl}/api/admin/auth/complete-setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: superEmail,
        token: rawSetupToken,
        name: 'Platform Owner',
        password: 'InitialSuper#Password2026',
        confirmPassword: 'InitialSuper#Password2026',
        bootstrapSecret: 'wrong-secret'
      })
    });
    assert.strictEqual(badSecretComplete.status, 403);

    // Complete initial bootstrap
    const completeSetupRes = await fetch(`${baseUrl}/api/admin/auth/complete-setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: superEmail,
        token: rawSetupToken,
        name: 'Platform Owner',
        phone: '+254790264792',
        password: 'InitialSuper#Password2026',
        confirmPassword: 'InitialSuper#Password2026',
        bootstrapSecret: process.env.MSIMAMIZI_BOOTSTRAP_SECRET
      })
    });
    assert.strictEqual(completeSetupRes.status, 201);

    const superUser = await User.findOne({ email: superEmail });
    assert.ok(superUser);
    assert.strictEqual(superUser.role, 'SUPER_ADMIN');
    assert.strictEqual(superUser.isSuperAdmin, true);
    assert.strictEqual(superUser.isVerified, true);
    assert.ok(await bcrypt.compare('InitialSuper#Password2026', superUser.password));

    // Reusing setup token or attempting second bootstrap must fail permanently
    const reuseSetupRes = await fetch(`${baseUrl}/api/admin/auth/complete-setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: superEmail,
        token: rawSetupToken,
        name: 'Duplicate',
        password: 'InitialSuper#Password2026',
        confirmPassword: 'InitialSuper#Password2026',
        bootstrapSecret: process.env.MSIMAMIZI_BOOTSTRAP_SECRET
      })
    });
    assert.strictEqual(reuseSetupRes.status, 403);

    const secondInitRes = await fetch(`${baseUrl}/api/admin/auth/initiate-access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'second.attacker@makaziflow.co.ke',
        bootstrapSecret: process.env.MSIMAMIZI_BOOTSTRAP_SECRET
      })
    });
    assert.strictEqual(secondInitRes.status, 200);
    const bootstrapLocked = await SuperAdminBootstrap.findOne({ key: 'msimamizi_bootstrap' }).lean();
    assert.strictEqual(bootstrapLocked.initialized, true);
    assert.strictEqual(bootstrapLocked.setupTokenHash, '');

    // 4. Super Admin Login + OTP + HTTP-only Cookie + Access Control
    const loginStep1 = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail, password: 'InitialSuper#Password2026' })
    });
    assert.strictEqual(loginStep1.status, 200);
    const otpHtml = sentEmails.filter((item) => item.email === superEmail).at(-1)?.message || '';
    const loginOtp = [...otpHtml.matchAll(/<div[^>]*>\s*(\d)\s*<\/div>/g)].map((m) => m[1]).join('');
    assert.match(loginOtp, /^\d{6}$/);

    const loginStep2 = await fetch(`${baseUrl}/api/admin/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail, otp: loginOtp })
    });
    assert.strictEqual(loginStep2.status, 200);
    const setCookieHeader = loginStep2.headers.get('set-cookie') || '';
    assert.ok(setCookieHeader.includes('msimamizi_jwt=') && setCookieHeader.includes('HttpOnly'));
    const sessionData = await loginStep2.json();
    assert.strictEqual(sessionData.role, 'SUPER_ADMIN');
    assert.strictEqual(sessionData.isSuperAdmin, true);

    const [dashRes, usersRes, subsRes, settingsRes, logsRes, saOverviewRes] = await Promise.all([
      fetch(`${baseUrl}/api/admin/dashboard`, { headers: { Authorization: `Bearer ${sessionData.token}` } }),
      fetch(`${baseUrl}/api/admin/users`, { headers: { Authorization: `Bearer ${sessionData.token}` } }),
      fetch(`${baseUrl}/api/admin/subscriptions`, { headers: { Authorization: `Bearer ${sessionData.token}` } }),
      fetch(`${baseUrl}/api/admin/settings`, { headers: { Authorization: `Bearer ${sessionData.token}` } }),
      fetch(`${baseUrl}/api/admin/activity`, { headers: { Authorization: `Bearer ${sessionData.token}` } }),
      fetch(`${baseUrl}/api/super-admin/overview`, { headers: { Authorization: `Bearer ${sessionData.token}` } })
    ]);
    assert.strictEqual(dashRes.status, 200);
    assert.strictEqual(usersRes.status, 200);
    assert.strictEqual(subsRes.status, 200);
    assert.strictEqual(settingsRes.status, 200);
    assert.strictEqual(logsRes.status, 200);
    assert.strictEqual(saOverviewRes.status, 200);

    // 5. Password Recovery via initiate-access -> reset-password -> session revocation
    const recoveryReq = await fetch(`${baseUrl}/api/admin/auth/initiate-access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail })
    });
    assert.strictEqual(recoveryReq.status, 200);
    const resetToken = extractTokenFromEmail(superEmail);

    const completeResetRes = await fetch(`${baseUrl}/api/admin/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: resetToken,
        newPassword: 'RotatedSuper#Password2026'
      })
    });
    assert.strictEqual(completeResetRes.status, 200);

    const oldSessionDash = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${sessionData.token}` }
    });
    assert.strictEqual(oldSessionDash.status, 401);

    const reuseResetRes = await fetch(`${baseUrl}/api/admin/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: resetToken,
        newPassword: 'AnotherSuper#Password2026'
      })
    });
    assert.strictEqual(reuseResetRes.status, 400);

    const newPwdLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superEmail, password: 'RotatedSuper#Password2026' })
    });
    assert.strictEqual(newPwdLogin.status, 200);

    const securityLogs = await AdminLog.find({}).select('action').lean();
    const actions = new Set(securityLogs.map((l) => l.action));
    assert.ok(actions.has('MSIMAMIZI_BOOTSTRAP_INVALID_SECRET'));
    assert.ok(actions.has('MSIMAMIZI_BOOTSTRAP_INITIATED'));
    assert.ok(actions.has('MSIMAMIZI_SUPERADMIN_BOOTSTRAPPED'));
    assert.ok(actions.has('MSIMAMIZI_BOOTSTRAP_BLOCKED_ALREADY_INITIALIZED'));
    assert.ok(actions.has('MSIMAMIZI_ADMIN_LOGIN'));
    assert.ok(actions.has('MSIMAMIZI_PASSWORD_RESET_REQUESTED'));
    assert.ok(actions.has('MSIMAMIZI_PASSWORD_RESET_COMPLETED'));

    console.log('✅ ALL MSIMAMIZI SUPER ADMIN BOOTSTRAP & RECOVERY TESTS PASSED!');
  } finally {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect().catch(() => {});
    if (server) server.close();
  }
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ SUPER ADMIN BOOTSTRAP/RECOVERY TEST FAILED:', err);
    process.exit(1);
  });
