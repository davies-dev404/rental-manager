/**
 * Backend-Only Secure Initial Super Admin Provisioning Script
 * Usage:
 *   node server/scripts/provisionSuperAdmin.js --email admin@makaziflow.co.ke --name "Platform Owner" --password "StrongPassword#123"
 * To migrate an existing superadmin email and password:
 *   node server/scripts/provisionSuperAdmin.js --current-email old@example.com --email admin@makaziflow.co.ke --password "StrongPassword#123"
 * Or via environment variables:
 *   SUPERADMIN_EMAIL=... SUPERADMIN_PASSWORD=... SUPERADMIN_NAME="MakaziFlow Super Admin" node server/scripts/provisionSuperAdmin.js
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const User = require('../models/User');
const AdminLog = require('../models/AdminLog');
const { validatePassword } = require('../utils/passwordPolicy');
const { ADMIN_EMAIL_SUFFIX, normalizeAdminEmail, isAllowedAdminEmail } = require('../utils/adminEmailPolicy');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : 'true';
      args[key] = val;
      if (val !== 'true') i++;
    }
  }
  return args;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const email = normalizeAdminEmail(args.email || process.env.SUPERADMIN_EMAIL);
  const currentEmail = normalizeAdminEmail(args['current-email']);
  const name = String(args.name || process.env.SUPERADMIN_NAME || 'MakaziFlow Super Admin').trim();
  const phone = String(args.phone || process.env.SUPERADMIN_PHONE || '').trim();
  const password = String(args.password || process.env.SUPERADMIN_PASSWORD || '');

  if (!email) {
    console.error('❌ Missing --email or SUPERADMIN_EMAIL');
    process.exit(1);
  }
  if (!isAllowedAdminEmail(email)) {
    console.error(`❌ Superadmin email must be a valid address ending in ${ADMIN_EMAIL_SUFFIX}.`);
    process.exit(1);
  }
  if (currentEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(currentEmail)) {
    console.error('❌ --current-email must be a valid email address.');
    process.exit(1);
  }
  if (currentEmail && !password) {
    console.error('❌ --password is required when migrating an existing administrator email.');
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI || process.env.MONGODB_DEV_URI || 'mongodb://127.0.0.1:27017/rental_manager_dev';
  await mongoose.connect(uri);

  let user = await User.findOne({ email: currentEmail || email });
  if (currentEmail && !user) {
    throw new Error('No existing account was found for --current-email; refusing to create a new account during migration.');
  }
  const emailInUse = await User.findOne({ email, ...(user ? { _id: { $ne: user._id } } : {}) }).select('_id').lean();
  if (emailInUse) {
    throw new Error('The requested superadmin email already belongs to another account.');
  }
  if (user) {
    const emailChanged = normalizeAdminEmail(user.email) !== email;
    if (emailChanged && !currentEmail) {
      throw new Error('Use --current-email to explicitly migrate an existing account to a different email.');
    }
    user.role = 'superadmin';
    user.isSuperAdmin = true;
    user.isVerified = true;
    user.accountStatus = 'active';
    user.hasCompletedOnboarding = true;
    user.email = email;
    if (password) {
      const check = validatePassword(password);
      if (!check.valid) {
        console.error('❌ Password rejected by policy:', check.message);
        process.exit(1);
      }
      user.password = password;
    }
    if (emailChanged || password) {
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      user.refreshToken = undefined;
      user.refreshTokens = [];
      user.adminActiveSessionId = '';
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      user.otp = undefined;
      user.otpExpires = undefined;
      user.pendingAdminEmail = undefined;
      user.pendingAdminEmailOtp = undefined;
      user.pendingAdminEmailOtpExpires = undefined;
    }
    await user.save();
    console.log(`✅ Provisioned active superadmin account: ${email}`);
  } else {
    if (!password) {
      console.error('❌ Password (--password or SUPERADMIN_PASSWORD) is required to create a new superadmin account.');
      process.exit(1);
    }
    const check = validatePassword(password);
    if (!check.valid) {
      console.error('❌ Password rejected by policy:', check.message);
      process.exit(1);
    }
    user = await User.create({
      name,
      email,
      phone: phone || undefined,
      password,
      role: 'superadmin',
      isSuperAdmin: true,
      isVerified: true,
      accountStatus: 'active',
      hasCompletedOnboarding: true
    });
    console.log(`✅ Created new superadmin account: ${email}`);
  }

  await AdminLog.create({
    adminId: user._id,
    adminEmail: user.email,
    adminName: user.name,
    adminRole: 'superadmin',
    action: 'PROVISION_SUPERADMIN_CLI',
    category: 'security',
    targetType: 'User',
    targetId: String(user._id),
    details: `Backend CLI provisioned superadmin ${user.email}`,
    status: 'success'
  });

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('❌ Provisioning error:', err);
  process.exit(1);
});
