process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/rental_manager_auth_recovery_test';
process.env.MONGODB_DEV_URI = process.env.MONGODB_URI;
process.env.JWT_SECRET = 'auth_recovery_integration_test_secret_2026';

const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');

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

let server;

async function waitForDbReady() {
  if (mongoose.connection.readyState === 1) return;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('MongoDB connection timed out')), 15000);
    mongoose.connection.once('connected', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

function getResetToken(email) {
  const message = sentEmails.filter((item) => item.email === email).at(-1)?.message || '';
  const match = message.match(/href="[^"]*#token=([a-f0-9]{64})"/i);
  assert.ok(match, `Expected a reset link in email sent to ${email}`);
  return match[1];
}

async function run() {
  await waitForDbReady();
  await mongoose.connection.dropDatabase();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const landlord = await User.create({
      name: 'Recovery Landlord',
      email: 'recovery@example.com',
      password: 'Initial#Password123',
      role: 'landlord'
    });
    const administrator = await User.create({
      name: 'Recovery Administrator',
      email: 'recovery-admin@makaziflow.test',
      password: 'Initial#AdminPassword123',
      role: 'superadmin',
      isSuperAdmin: true,
      isVerified: true
    });

    const landlordRequest = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: landlord.email })
    });
    assert.strictEqual(landlordRequest.status, 200);
    assert.strictEqual((await landlordRequest.json()).emailSent, undefined);
    const landlordResetToken = getResetToken(landlord.email);
    const landlordTokenHash = (await User.findById(landlord._id)).resetPasswordToken;
    assert.ok(landlordTokenHash);
    assert.notStrictEqual(landlordTokenHash, landlordResetToken);

    const landlordReset = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: landlordResetToken, newPassword: 'Updated#Landlord789' })
    });
    assert.strictEqual(landlordReset.status, 200);
    assert.strictEqual(await (await User.findById(landlord._id)).matchPassword('Updated#Landlord789'), true);

    const landlordTokenReuse = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: landlordResetToken, newPassword: 'Another#Landlord789' })
    });
    assert.strictEqual(landlordTokenReuse.status, 400);

    const adminRequest = await fetch(`${baseUrl}/api/admin/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: administrator.email })
    });
    assert.strictEqual(adminRequest.status, 200);
    const adminResetToken = getResetToken(administrator.email);

    const adminTokenOnUserEndpoint = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: adminResetToken, newPassword: 'Invalid#CrossFlow789' })
    });
    assert.strictEqual(adminTokenOnUserEndpoint.status, 400);

    const userTokenOnAdminEndpoint = await fetch(`${baseUrl}/api/admin/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: landlordResetToken, newPassword: 'Invalid#CrossFlow789' })
    });
    assert.strictEqual(userTokenOnAdminEndpoint.status, 400);

    const adminReset = await fetch(`${baseUrl}/api/admin/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: adminResetToken,
        newPassword: 'Updated#AdminPassword789',
        confirmPassword: 'Updated#AdminPassword789'
      })
    });
    assert.strictEqual(adminReset.status, 200);
    const adminResetResult = await adminReset.json();
    assert.strictEqual(adminResetResult.success, true);
    assert.strictEqual(await (await User.findById(administrator._id)).matchPassword('Updated#AdminPassword789'), true);

    const adminLoginAfterReset = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: administrator.email, password: 'Updated#AdminPassword789' })
    });
    assert.strictEqual(adminLoginAfterReset.status, 200);
    const adminLoginResult = await adminLoginAfterReset.json();
    assert.strictEqual(adminLoginResult.requiresOTP, true);
    assert.strictEqual(adminLoginResult.emailSent, true);

    const otpEmail = sentEmails.filter((item) => item.email === administrator.email).at(-1)?.message || '';
    const otp = [...otpEmail.matchAll(/<div[^>]*>\s*(\d)\s*<\/div>/g)].map((match) => match[1]).join('');
    assert.match(otp, /^\d{6}$/);
    const otpVerification = await fetch(`${baseUrl}/api/admin/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: administrator.email, otp })
    });
    assert.strictEqual(otpVerification.status, 200);
    const adminSession = await otpVerification.json();
    assert.ok(adminSession.token);

    const invalidEmailChange = await fetch(`${baseUrl}/api/admin/auth/account/email-change`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminSession.token}`
      },
      body: JSON.stringify({
        newEmail: 'administrator@elsewhere.test',
        currentPassword: 'Updated#AdminPassword789'
      })
    });
    assert.strictEqual(invalidEmailChange.status, 400);

    const emailChange = await fetch(`${baseUrl}/api/admin/auth/account/email-change`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminSession.token}`
      },
      body: JSON.stringify({
        newEmail: 'verified-admin@makaziflow.co.ke',
        currentPassword: 'Updated#AdminPassword789'
      })
    });
    assert.strictEqual(emailChange.status, 200);
    const emailOtpMessage = sentEmails.filter((item) => item.email === 'verified-admin@makaziflow.co.ke').at(-1)?.message || '';
    const emailOtp = [...emailOtpMessage.matchAll(/<div[^>]*>\s*(\d)\s*<\/div>/g)].map((match) => match[1]).join('');
    assert.match(emailOtp, /^\d{6}$/);

    const emailVerification = await fetch(`${baseUrl}/api/admin/auth/account/email-change/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminSession.token}`
      },
      body: JSON.stringify({ otp: emailOtp })
    });
    assert.strictEqual(emailVerification.status, 200);
    assert.strictEqual((await User.findById(administrator._id)).email, 'verified-admin@makaziflow.co.ke');

    const adminTokenReuse = await fetch(`${baseUrl}/api/admin/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: adminResetToken, newPassword: 'Another#AdminPassword789' })
    });
    assert.strictEqual(adminTokenReuse.status, 400);

    console.log('Password recovery integration tests passed for landlord reset links and Msimamizi reset-link-to-OTP flow.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
