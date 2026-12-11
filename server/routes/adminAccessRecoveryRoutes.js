const express = require('express');
const crypto = require('crypto');
const User = require('../models/User');
const SuperAdminBootstrap = require('../models/SuperAdminBootstrap');
const AdminAccessLinkRateLimit = require('../models/AdminAccessLinkRateLimit');
const sendEmail = require('../utils/sendEmail');
const { getPasswordResetEmailBody } = require('../utils/emailTemplates');
const { logAdminAction } = require('../utils/auditLogger');
const { validatePassword } = require('../utils/passwordPolicy');
const { isSuperAdminRole, isSuperAdminUser, getConfiguredSuperAdminEmails } = require('../utils/superAdminRole');
const { normalizeAdminEmail, isAllowedAdminEmail } = require('../utils/adminEmailPolicy');
const {
  PASSWORD_RESET_TTL_MS,
  resolvePasswordResetBaseUrl,
  createPasswordResetToken,
  hashPasswordResetToken,
  createPasswordResetUrl
} = require('../utils/passwordReset');
const { getJwtSecret, authResetLimiter, escapeRegExp } = require('../middleware/securityMiddleware');

const router = express.Router();
const GENERIC_ACCESS_LINK_MESSAGE = 'If that email is authorized, a link has been sent.';
const ACCESS_LINK_LIMIT = 5;
const ACCESS_LINK_WINDOW_MS = 60 * 60 * 1000;
const SUPER_ADMIN_ROLES = ['superadmin', 'SUPER_ADMIN'];

function applyNoStoreHeaders(res) {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
    'CDN-Cache-Control': 'no-store',
    'Surrogate-Control': 'no-store',
    Pragma: 'no-cache',
    Expires: '0'
  });
}

function getConfiguredOwnerEmail() {
  const explicitOwner = normalizeAdminEmail(process.env.OWNER_EMAIL);
  if (explicitOwner) return isAllowedAdminEmail(explicitOwner) ? explicitOwner : '';

  // Backward-compatible first setup when a single Super Admin email is configured.
  const configuredAdmins = [...new Set(getConfiguredSuperAdminEmails().filter(isAllowedAdminEmail))];
  return configuredAdmins.length === 1 ? configuredAdmins[0] : '';
}

function findUserByEmail(email) {
  return User.findOne({ email: new RegExp(`^${escapeRegExp(email)}$`, 'i') });
}

async function getPlatformSetupComplete() {
  const marker = await SuperAdminBootstrap.findOne({ key: 'msimamizi_bootstrap' })
    .select('initialized')
    .lean();
  if (marker?.initialized) return true;

  const configuredAdmins = getConfiguredSuperAdminEmails().filter(isAllowedAdminEmail);
  const superAdminQuery = [
    { role: { $in: SUPER_ADMIN_ROLES } },
    { isSuperAdmin: true }
  ];
  if (configuredAdmins.length) superAdminQuery.push({ email: { $in: configuredAdmins } });

  const superAdminWithPassword = await User.findOne({
    $or: superAdminQuery,
    accountStatus: { $ne: 'pending_verification' },
    password: { $type: 'string', $ne: '' }
  }).select('_id').lean();
  if (!superAdminWithPassword) return false;

  await SuperAdminBootstrap.findOneAndUpdate(
    { key: 'msimamizi_bootstrap' },
    { $set: { initialized: true, initializedAt: new Date(), setupTokenHash: '', setupTokenExpires: null, pendingEmail: '' } },
    { upsert: true }
  );
  return true;
}

async function hasSuperAdminAccount() {
  const query = [
    { role: { $in: SUPER_ADMIN_ROLES } },
    { isSuperAdmin: true }
  ];
  const configuredAdmins = getConfiguredSuperAdminEmails().filter(isAllowedAdminEmail);
  if (configuredAdmins.length) query.push({ email: { $in: configuredAdmins } });
  return Boolean(await User.exists({ $or: query }));
}

async function clearPendingSetupToken() {
  await SuperAdminBootstrap.updateOne(
    { key: 'msimamizi_bootstrap' },
    { $set: { setupTokenHash: '', setupTokenExpires: null, pendingEmail: '', consumedAt: null } }
  );
}

async function consumeAccessLinkLimit(scope, value) {
  const hourBucket = Math.floor(Date.now() / ACCESS_LINK_WINDOW_MS);
  const scopeHash = crypto.createHmac('sha256', getJwtSecret())
    .update(`${scope}:${String(value || '').trim().toLowerCase()}`)
    .digest('hex');
  const id = `${scopeHash}:${hourBucket}`;

  try {
    const result = await AdminAccessLinkRateLimit.findOneAndUpdate(
      { _id: id, count: { $lt: ACCESS_LINK_LIMIT } },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date((hourBucket + 2) * ACCESS_LINK_WINDOW_MS) }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return Boolean(result && result.count <= ACCESS_LINK_LIMIT);
  } catch (error) {
    if (error?.code === 11000) return false;
    throw error;
  }
}

async function verifyTurnstile(token, reqIp) {
  if (process.env.NODE_ENV === 'test') return true;
  const secretKey = (process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '').trim();
  if (!secretKey || typeof token !== 'string' || !token.trim()) return false;

  try {
    const formData = new URLSearchParams({ secret: secretKey, response: token.trim() });
    if (reqIp && reqIp !== 'unknown') formData.append('remoteip', reqIp);
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData
    });
    const result = await response.json();
    if (!response.ok || !result?.success) {
      console.warn('Msimamizi Turnstile verification failed:', {
        status: response.status,
        errorCodes: result?.['error-codes'] || [],
        hostname: result?.hostname || null
      });
    }
    return Boolean(response.ok && result?.success);
  } catch (error) {
    console.warn('Msimamizi Turnstile verification request failed:', error.message);
    return false;
  }
}

function resolveResetPagePath(baseUrl) {
  const hostname = new URL(baseUrl).hostname.toLowerCase();
  const isLocalFrontend = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.localhost');
  return isLocalFrontend ? '/msimamizi/reset-password' : '/reset-password';
}

async function sendAccessLink({ email, name, token, firstSetup }) {
  const baseUrl = resolvePasswordResetBaseUrl({ admin: true });
  const resetUrl = createPasswordResetUrl(baseUrl, resolveResetPagePath(baseUrl), token);
  await sendEmail({
    email,
    toName: name,
    fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
    replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
    subject: firstSetup ? 'Msimamizi — Set your password' : 'Msimamizi — Reset your password',
    message: getPasswordResetEmailBody({
      name,
      resetUrl,
      expiryMinutes: PASSWORD_RESET_TTL_MS / (60 * 1000),
      orgName: 'MakaziFlow · Msimamizi',
      admin: true
    })
  });
}

function invalidLink(res) {
  return res.status(400).json({
    valid: false,
    message: 'This link is expired or has already been used. Request a new link to continue.'
  });
}

router.get('/access-status', async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    return res.json({ initialized: await getPlatformSetupComplete() });
  } catch (error) {
    console.error('Msimamizi setup status lookup failed:', error.message);
    return res.status(503).json({ message: 'Unable to load sign-in options.' });
  }
});

async function requestAccessLink(req, res) {
  const email = normalizeAdminEmail(req.body?.email);
  const reqIp = req.ip || 'unknown';
  try {
    const ipAllowed = await consumeAccessLinkLimit('ip', reqIp);
    if (!ipAllowed) {
      return res.json({ message: GENERIC_ACCESS_LINK_MESSAGE });
    }

    if (!await verifyTurnstile(req.body?.turnstileToken, reqIp)) {
      return res.status(403).json({ message: 'Security verification failed. Please retry.' });
    }

    const emailAllowed = email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? await consumeAccessLinkLimit('email', email)
      : true;
    if (!emailAllowed) {
      return res.json({ message: GENERIC_ACCESS_LINK_MESSAGE });
    }

    if (!isAllowedAdminEmail(email)) {
      return res.json({ message: GENERIC_ACCESS_LINK_MESSAGE });
    }

    const [setupComplete, existingUser] = await Promise.all([
      getPlatformSetupComplete(),
      findUserByEmail(email)
    ]);

    let firstSetup = false;
    let user = existingUser;
    let token;
    let tokenHash;

    if (!setupComplete) {
      const ownerEmail = getConfiguredOwnerEmail();
      if (!ownerEmail || email !== ownerEmail || (user && ['suspended', 'deactivated'].includes(user.accountStatus))) {
        return res.json({ message: GENERIC_ACCESS_LINK_MESSAGE });
      }
      if (!user && await hasSuperAdminAccount()) {
        return res.json({ message: GENERIC_ACCESS_LINK_MESSAGE });
      }

      firstSetup = true;
      ({ token, tokenHash } = createPasswordResetToken());
      if (user) {
        user.resetPasswordToken = tokenHash;
        user.resetPasswordExpires = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
        await user.save();
        await clearPendingSetupToken();
      } else {
        await SuperAdminBootstrap.findOneAndUpdate(
          { key: 'msimamizi_bootstrap', initialized: false },
          {
            $set: {
              key: 'msimamizi_bootstrap',
              initialized: false,
              pendingEmail: email,
              setupTokenHash: tokenHash,
              setupTokenExpires: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
              consumedAt: null,
              lastAttemptAt: new Date()
            }
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
      }
    } else {
      const authorizedByConfig = email === normalizeAdminEmail(process.env.OWNER_EMAIL) ||
        getConfiguredSuperAdminEmails().includes(email);
      if (!user || !isSuperAdminUser(user) || !isAllowedAdminEmail(user.email) ||
          (!authorizedByConfig && !isSuperAdminRole(user.role) && user.isSuperAdmin !== true) ||
          ['suspended', 'deactivated'].includes(user.accountStatus)) {
        return res.json({ message: GENERIC_ACCESS_LINK_MESSAGE });
      }

      ({ token, tokenHash } = createPasswordResetToken());
      user.resetPasswordToken = tokenHash;
      user.resetPasswordExpires = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
      await user.save();
      await clearPendingSetupToken();
    }

    try {
      await sendAccessLink({
        email,
        name: user?.name || 'MakaziFlow Super Administrator',
        token,
        firstSetup
      });
    } catch (error) {
      console.error('Msimamizi access link email failed:', error.message);
    }

    if (user) {
      await logAdminAction({
        req,
        admin: user,
        action: firstSetup ? 'MSIMAMIZI_SUPERADMIN_SETUP_LINK_REQUESTED' : 'MSIMAMIZI_PASSWORD_RESET_REQUESTED',
        category: 'auth',
        targetType: 'User',
        targetId: String(user._id),
        details: `Msimamizi access link requested from ${reqIp}.`,
        status: 'success'
      }).catch(() => {});
    }

    return res.json({ message: GENERIC_ACCESS_LINK_MESSAGE });
  } catch (error) {
    console.error('Msimamizi access link request failed:', error.message);
    return res.status(500).json({ message: 'Unable to process the access link request.' });
  }
}

router.post('/initiate-access', authResetLimiter, requestAccessLink);
// Keep the prior endpoint safe for old clients; it now uses the same Turnstile, rate limit, and authorization checks.
router.post('/forgot-password', authResetLimiter, requestAccessLink);
router.post('/complete-setup', authResetLimiter, (req, res) => res.status(410).json({
  message: 'This setup endpoint is retired. Request a secure email link from the Msimamizi sign-in page.'
}));

async function verifyAccessToken(req, res) {
  const token = String(req.body?.token || '').trim();
  if (!/^[a-f0-9]{64}$/i.test(token)) return invalidLink(res);

  try {
    const tokenHash = hashPasswordResetToken(token);
    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() }
    });

    const initialized = await getPlatformSetupComplete();
    if (user && isAllowedAdminEmail(user.email) && !['suspended', 'deactivated'].includes(user.accountStatus)) {
      const isFirstOwnerSetup = !initialized && user.email === getConfiguredOwnerEmail();
      if (isSuperAdminUser(user) || isFirstOwnerSetup) {
        return res.json({ valid: true, email: user.email, firstSetup: isFirstOwnerSetup });
      }
    }

    if (!initialized) {
      const ownerEmail = getConfiguredOwnerEmail();
      const anotherSuperAdminExists = await hasSuperAdminAccount();
      const setupToken = await SuperAdminBootstrap.findOne({
        key: 'msimamizi_bootstrap',
        initialized: false,
        pendingEmail: ownerEmail,
        setupTokenHash: tokenHash,
        setupTokenExpires: { $gt: new Date() },
        consumedAt: null
      }).select('pendingEmail').lean();
      if (ownerEmail && setupToken && !anotherSuperAdminExists) {
        return res.json({ valid: true, email: setupToken.pendingEmail, firstSetup: true });
      }
    }

    return invalidLink(res);
  } catch (error) {
    console.error('Msimamizi access link verification failed:', error.message);
    return res.status(500).json({ valid: false, message: 'Unable to verify this link.' });
  }
}

router.post('/verify-access-token', authResetLimiter, verifyAccessToken);
// Existing setup emails use this path; verification is now shared with reset links.
router.post('/verify-setup-token', authResetLimiter, verifyAccessToken);

async function resetPassword(req, res) {
  const { token, newPassword, confirmPassword } = req.body || {};
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token) || typeof newPassword !== 'string') {
    return invalidLink(res);
  }
  if (typeof confirmPassword !== 'string' || !confirmPassword) {
    return res.status(400).json({ message: 'Confirm your new password.' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match.' });
  }

  const passwordValidation = validatePassword(newPassword, { minLength: 12 });
  if (!passwordValidation.valid) {
    return res.status(400).json({ message: passwordValidation.message, errors: passwordValidation.errors });
  }

  try {
    const tokenHash = hashPasswordResetToken(token);
    const initializedBeforeReset = await getPlatformSetupComplete();
    let user = await User.findOneAndUpdate(
      {
        resetPasswordToken: tokenHash,
        resetPasswordExpires: { $gt: new Date() }
      },
      { $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 } },
      { returnDocument: 'after' }
    );

    if (user) {
      const firstOwnerSetup = !initializedBeforeReset && user.email === getConfiguredOwnerEmail();
      if ((!isSuperAdminUser(user) && !firstOwnerSetup) || !isAllowedAdminEmail(user.email) ||
          ['suspended', 'deactivated'].includes(user.accountStatus)) {
        return invalidLink(res);
      }
      if (firstOwnerSetup) {
        user.role = 'SUPER_ADMIN';
        user.isSuperAdmin = true;
        user.isVerified = true;
        user.accountStatus = 'active';
        user.hasCompletedOnboarding = true;
      }
    } else if (!initializedBeforeReset) {
      const ownerEmail = getConfiguredOwnerEmail();
      if (await hasSuperAdminAccount()) return invalidLink(res);
      const consumedSetupToken = ownerEmail && await SuperAdminBootstrap.findOneAndUpdate(
        {
          key: 'msimamizi_bootstrap',
          initialized: false,
          pendingEmail: ownerEmail,
          setupTokenHash: tokenHash,
          setupTokenExpires: { $gt: new Date() },
          consumedAt: null
        },
        {
          $set: {
            consumedAt: new Date(),
            setupTokenHash: '',
            setupTokenExpires: null,
            pendingEmail: ''
          }
        },
        { returnDocument: 'after' }
      );

      if (!consumedSetupToken) return invalidLink(res);

      user = await findUserByEmail(ownerEmail);
      if (user && ['suspended', 'deactivated'].includes(user.accountStatus)) return invalidLink(res);
      if (!user) {
        user = new User({
          name: process.env.OWNER_NAME || 'MakaziFlow Super Administrator',
          email: ownerEmail,
          authProvider: 'local',
          role: 'SUPER_ADMIN',
          isSuperAdmin: true,
          isVerified: true,
          accountStatus: 'active',
          hasCompletedOnboarding: true
        });
      } else {
        user.role = 'SUPER_ADMIN';
        user.isSuperAdmin = true;
        user.isVerified = true;
        user.accountStatus = 'active';
        user.hasCompletedOnboarding = true;
      }
    } else {
      return invalidLink(res);
    }

    user.password = newPassword;
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.refreshToken = undefined;
    user.refreshTokens = [];
    user.adminActiveSessionId = '';
    user.workspaceActiveSessionId = '';
    user.otp = undefined;
    user.otpExpires = undefined;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    await SuperAdminBootstrap.findOneAndUpdate(
      { key: 'msimamizi_bootstrap' },
      {
        $set: {
          initialized: true,
          initializedAt: new Date(),
          superAdminUserId: user._id,
          setupTokenHash: '',
          setupTokenExpires: null,
          pendingEmail: '',
          consumedAt: new Date()
        }
      },
      { upsert: true }
    );

    const production = process.env.NODE_ENV === 'production';
    res.clearCookie('msimamizi_jwt', { httpOnly: true, secure: production, sameSite: production ? 'none' : 'lax' });
    res.clearCookie('msimamizi_refresh', { httpOnly: true, secure: production, sameSite: production ? 'none' : 'lax' });

    await logAdminAction({
      req,
      admin: user,
      action: 'MSIMAMIZI_PASSWORD_RESET_COMPLETED',
      category: 'auth',
      targetType: 'User',
      targetId: String(user._id),
      details: 'Msimamizi password set or reset; previous sessions and reset tokens were invalidated.',
      status: 'success'
    }).catch(() => {});

    return res.json({
      success: true,
      email: user.email,
      message: 'Password set. Please sign in.'
    });
  } catch (error) {
    console.error('Msimamizi password update failed:', error.message);
    return res.status(500).json({ message: 'Unable to set the administrator password.' });
  }
}

router.post('/reset-password', authResetLimiter, resetPassword);

module.exports = router;
