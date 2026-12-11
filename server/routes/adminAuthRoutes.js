const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const User = require('../models/User');
const SuperAdminBootstrap = require('../models/SuperAdminBootstrap');
const sendEmail = require('../utils/sendEmail');
const sendSMS = require('../utils/sendSMS');
const { getOtpEmailBody } = require('../utils/emailTemplates');
const { getPasswordResetEmailBody } = require('../utils/emailTemplates');
const { logAdminAction } = require('../utils/auditLogger');
const { validatePassword } = require('../utils/passwordPolicy');
const {
  isSuperAdminRole,
  isSuperAdminUser,
  getConfiguredSuperAdminEmails
} = require('../utils/superAdminRole');
const {
  ADMIN_EMAIL_SUFFIX,
  normalizeAdminEmail,
  isAllowedAdminEmail
} = require('../utils/adminEmailPolicy');
const {
  PASSWORD_RESET_TTL_MS,
  resolvePasswordResetBaseUrl,
  createPasswordResetToken,
  hashPasswordResetToken,
  createPasswordResetUrl
} = require('../utils/passwordReset');
const {
  getJwtSecret,
  escapeRegExp,
  authLoginLimiter,
  authOtpLimiter,
  authResetLimiter
} = require('../middleware/securityMiddleware');
const { protect } = require('../middleware/authMiddleware');
const jwt = require('jsonwebtoken');

const ADMIN_IDLE_TIMEOUT_MS = 5 * 60 * 60 * 1000; // 5 hours inactivity limit
const ADMIN_MAX_SESSION_MS = 6 * 60 * 60 * 1000; // 6 hours max session window

const hashOtp = (value) => crypto.createHash('sha256').update(String(value || '').trim()).digest('hex');
const generateOtpCode = () => crypto.randomInt(100000, 1000000).toString();

const generateToken = (id, tokenVersion = 0, sessionId = '') =>
  jwt.sign({ id, tv: Number(tokenVersion || 0), sid: sessionId, portal: 'msimamizi' }, getJwtSecret(), { expiresIn: '6h' });

const generateRefreshToken = (id, tokenVersion = 0, sessionId = '') =>
  jwt.sign(
    { id, tv: Number(tokenVersion || 0), sid: sessionId, portal: 'msimamizi', kind: 'refresh', jti: crypto.randomUUID() },
    getJwtSecret(),
    { expiresIn: '6h' }
  );

const setAuthCookies = (res, token, refreshToken) => {
  const isProd = process.env.NODE_ENV === 'production';
  if (token) {
    res.cookie('msimamizi_jwt', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: ADMIN_MAX_SESSION_MS
    });
  }
  if (refreshToken) {
    res.cookie('msimamizi_refresh', refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: ADMIN_MAX_SESSION_MS
    });
  }
};

const clearAdminCookies = (res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('msimamizi_jwt', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
  res.clearCookie('msimamizi_refresh', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
};

const sha256Buffer = (value) => crypto.createHash('sha256').update(String(value || '')).digest();

function isValidAdminEmail(email) {
  return process.env.NODE_ENV === 'test' || isAllowedAdminEmail(email);
}

function isAllowedSuperAdminUser(user) {
  return isSuperAdminUser(user);
}

function verifyBootstrapSecret(providedSecret) {
  const configured = (process.env.MSIMAMIZI_BOOTSTRAP_SECRET || process.env.SUPERADMIN_BOOTSTRAP_SECRET || '').trim();
  const provided = String(providedSecret || '').trim();
  if (!configured || !provided) return false;
  if (process.env.NODE_ENV === 'production' && configured.length < 16) {
    return false;
  }
  return crypto.timingSafeEqual(sha256Buffer(provided), sha256Buffer(configured));
}

async function isPlatformSuperAdminInitialized() {
  const [existingSuper, bootstrapDoc] = await Promise.all([
    User.exists({
      $or: [{ role: { $in: ['superadmin', 'SUPER_ADMIN'] } }, { isSuperAdmin: true }]
    }),
    SuperAdminBootstrap.findOne({ key: 'msimamizi_bootstrap' }).lean()
  ]);

  if (existingSuper && bootstrapDoc && !bootstrapDoc.initialized) {
    await SuperAdminBootstrap.updateOne(
      { key: 'msimamizi_bootstrap' },
      { $set: { initialized: true, initializedAt: new Date(), setupTokenHash: '', setupTokenExpires: null } }
    ).catch(() => {});
  }

  return Boolean(existingSuper || bootstrapDoc?.initialized);
}

function resolveMsimamiziPaths() {
  const baseUrl = resolvePasswordResetBaseUrl({ admin: true });
  const baseHostname = new URL(baseUrl).hostname.toLowerCase();
  const isLocalFrontend = baseHostname === 'localhost' || baseHostname === '127.0.0.1' || baseHostname.endsWith('.localhost');
  return {
    baseUrl,
    resetPathname: isLocalFrontend ? '/msimamizi/reset-password' : '/reset-password',
    setupPathname: isLocalFrontend ? '/msimamizi/setup' : '/setup'
  };
}

async function verifyTurnstile(token, reqIp) {
  if (process.env.NODE_ENV === 'test') return true;
  const secretKey = (process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '').trim();
  if (!secretKey) return false;
  if (!token || typeof token !== 'string' || token.startsWith('cf-') || token.startsWith('XXXX.DUMMY.TOKEN')) {
    return false;
  }
  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (reqIp) formData.append('remoteip', reqIp);
    const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData
    });
    const outcome = await result.json();
    if (!result.ok || !outcome?.success) {
      console.warn('Cloudflare Turnstile verification failed:', {
        status: result.status,
        errorCodes: outcome?.['error-codes'] || [],
        hostname: outcome?.hostname || null
      });
    }
    return Boolean(outcome?.success);
  } catch (err) {
    console.warn('Cloudflare Turnstile verification request failed:', err.message);
    return false;
  }
}

// Explicitly reject any public registration attempts against Msimamizi
router.post('/register', (req, res) => {
  return res.status(403).json({ message: 'Public Super Admin registration is disabled.' });
});
router.post('/signup', (req, res) => {
  return res.status(403).json({ message: 'Public Super Admin registration is disabled.' });
});

const GENERIC_INITIATE_MESSAGE =
  'If the address is registered or authorized for platform setup, verification instructions have been sent. The link expires after 30 minutes.';

// Unified Super Admin Access Initiation:
// - If email exists -> initiates password recovery via single-use reset link
// - If email does not exist -> initiates one-time Super Admin bootstrap ONLY if uninitialized & authorized with bootstrap secret
router.post('/initiate-access', authResetLimiter, async (req, res) => {
  const reqIp = req.ip || 'unknown';
  try {
    const email = normalizeAdminEmail(req.body?.email);
    const bootstrapSecret = req.body?.bootstrapSecret;
    const turnstileToken = req.body?.turnstileToken;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid official email address.' });
    }

    if ((process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '').trim() && turnstileToken) {
      const captchaOk = await verifyTurnstile(turnstileToken, reqIp);
      if (!captchaOk) {
        return res.status(403).json({ message: 'Security verification failed. Please retry.' });
      }
    }

    const existingUser = await User.findOne({ email: new RegExp(`^${escapeRegExp(email)}$`, 'i') });
    const { baseUrl, resetPathname, setupPathname } = resolveMsimamiziPaths();

    // Case 1: Email exists -> Password recovery for Super Admin only
    if (existingUser) {
      if (!isAllowedSuperAdminUser(existingUser) || !isValidAdminEmail(existingUser.email)) {
        await logAdminAction({
          req,
          admin: existingUser,
          action: 'MSIMAMIZI_UNAUTHORIZED_RECOVERY_ATTEMPT',
          category: 'security',
          targetType: 'User',
          targetId: String(existingUser._id),
          details: `Blocked Msimamizi recovery attempt for non-SuperAdmin account ${email} from ${reqIp}`,
          status: 'warning'
        });
        return res.json({ success: true, message: GENERIC_INITIATE_MESSAGE });
      }

      if (['suspended', 'deactivated'].includes(existingUser.accountStatus)) {
        await logAdminAction({
          req,
          admin: existingUser,
          action: 'MSIMAMIZI_DISABLED_ADMIN_RECOVERY_BLOCKED',
          category: 'security',
          targetType: 'User',
          targetId: String(existingUser._id),
          details: `Blocked recovery for disabled Super Admin ${email}`,
          status: 'warning'
        });
        return res.json({ success: true, message: GENERIC_INITIATE_MESSAGE });
      }

      const { token, tokenHash } = createPasswordResetToken();
      existingUser.resetPasswordToken = tokenHash;
      existingUser.resetPasswordExpires = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
      await existingUser.save();

      let emailSent = false;
      try {
        await sendEmail({
          email: existingUser.email,
          toName: existingUser.name,
          fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
          replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
          subject: 'Msimamizi — Reset your administrator password',
          message: getPasswordResetEmailBody({
            name: existingUser.name,
            resetUrl: createPasswordResetUrl(baseUrl, resetPathname, token),
            expiryMinutes: PASSWORD_RESET_TTL_MS / (60 * 1000),
            orgName: 'MakaziFlow · Msimamizi',
            admin: true
          })
        });
        emailSent = true;
      } catch (emailError) {
        console.error('Msimamizi password reset email failed:', emailError.message);
      }

      await logAdminAction({
        req,
        admin: existingUser,
        action: 'MSIMAMIZI_PASSWORD_RESET_REQUESTED',
        category: 'auth',
        targetType: 'User',
        targetId: String(existingUser._id),
        details: `Msimamizi password reset link requested (Email: ${emailSent ? 'Sent' : 'Failed'}) from ${reqIp}`,
        status: emailSent ? 'success' : 'warning'
      });

      return res.json({ success: true, message: GENERIC_INITIATE_MESSAGE });
    }

    // Case 2: Email does NOT exist -> One-time initial Super Admin bootstrap ONLY
    const alreadyInitialized = await isPlatformSuperAdminInitialized();
    if (alreadyInitialized) {
      await logAdminAction({
        req,
        admin: { email, name: 'Unknown', role: 'anonymous' },
        action: 'MSIMAMIZI_BOOTSTRAP_BLOCKED_ALREADY_INITIALIZED',
        category: 'security',
        details: `Blocked Super Admin bootstrap for ${email} from ${reqIp}: already initialized`,
        status: 'warning'
      });
      return res.json({ success: true, message: GENERIC_INITIATE_MESSAGE });
    }

    if (!verifyBootstrapSecret(bootstrapSecret)) {
      await SuperAdminBootstrap.findOneAndUpdate(
        { key: 'msimamizi_bootstrap' },
        {
          $setOnInsert: { key: 'msimamizi_bootstrap', initialized: false },
          $inc: { attemptCount: 1 },
          $set: { lastAttemptAt: new Date() }
        },
        { upsert: true }
      ).catch(() => {});

      await logAdminAction({
        req,
        admin: { email, name: 'Unknown', role: 'anonymous' },
        action: 'MSIMAMIZI_BOOTSTRAP_INVALID_SECRET',
        category: 'security',
        details: `Rejected unverified Super Admin bootstrap for ${email} from ${reqIp}`,
        status: 'warning'
      });
      return res.json({ success: true, message: GENERIC_INITIATE_MESSAGE });
    }

    if (!isValidAdminEmail(email)) {
      await logAdminAction({
        req,
        admin: { email, name: 'Unknown', role: 'anonymous' },
        action: 'MSIMAMIZI_BOOTSTRAP_EMAIL_DISALLOWED',
        category: 'security',
        details: `Rejected bootstrap for ${email}: must use authorized MakaziFlow domain`,
        status: 'warning'
      });
      return res.json({ success: true, message: GENERIC_INITIATE_MESSAGE });
    }

    const allowlistedEmails = getConfiguredSuperAdminEmails();
    if (allowlistedEmails.length > 0 && !allowlistedEmails.includes(email)) {
      await logAdminAction({
        req,
        admin: { email, name: 'Unknown', role: 'anonymous' },
        action: 'MSIMAMIZI_BOOTSTRAP_EMAIL_NOT_ALLOWLISTED',
        category: 'security',
        details: `Rejected bootstrap for ${email}: not in SUPERADMIN_EMAILS allowlist`,
        status: 'warning'
      });
      return res.json({ success: true, message: GENERIC_INITIATE_MESSAGE });
    }

    const { token, tokenHash } = createPasswordResetToken();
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
      { upsert: true, new: true }
    );

    const setupUrl = createPasswordResetUrl(
      baseUrl,
      `${setupPathname}?email=${encodeURIComponent(email)}`,
      token
    );

    let setupEmailSent = false;
    try {
      await sendEmail({
        email,
        toName: 'Platform Super Administrator',
        fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        subject: 'Msimamizi — Verify official email & initialize Super Admin',
        message: getPasswordResetEmailBody({
          name: 'Platform Super Administrator',
          resetUrl: setupUrl,
          expiryMinutes: PASSWORD_RESET_TTL_MS / (60 * 1000),
          orgName: 'MakaziFlow · Msimamizi',
          admin: true,
          bootstrap: true
        })
      });
      setupEmailSent = true;
    } catch (emailError) {
      console.error('Msimamizi bootstrap verification email failed:', emailError.message);
    }

    await logAdminAction({
      req,
      admin: { email, name: 'Bootstrap Initiator', role: 'SUPER_ADMIN' },
      action: 'MSIMAMIZI_BOOTSTRAP_INITIATED',
      category: 'security',
      details: `Initial Super Admin verification link generated for ${email} (Email: ${setupEmailSent ? 'Sent' : 'Failed'}) from ${reqIp}`,
      status: setupEmailSent ? 'success' : 'warning'
    });

    return res.json({ success: true, message: GENERIC_INITIATE_MESSAGE });
  } catch (err) {
    console.error('Msimamizi initiate-access failed:', err.message);
    return res.status(500).json({ message: 'Unable to process administrator verification request.' });
  }
});

// Verify one-time Super Admin initial bootstrap token before showing setup form
router.post('/verify-setup-token', authResetLimiter, async (req, res) => {
  try {
    const email = normalizeAdminEmail(req.body?.email);
    const token = String(req.body?.token || '').trim();
    if (!email || !token) {
      return res.status(400).json({ valid: false, message: 'Invalid or expired setup verification link.' });
    }

    if (await isPlatformSuperAdminInitialized()) {
      return res.status(400).json({ valid: false, message: 'Invalid or expired setup verification link.' });
    }

    const bootstrapDoc = await SuperAdminBootstrap.findOne({
      key: 'msimamizi_bootstrap',
      initialized: false,
      pendingEmail: email,
      setupTokenHash: hashPasswordResetToken(token),
      setupTokenExpires: { $gt: new Date() },
      consumedAt: null
    }).lean();

    if (!bootstrapDoc) {
      return res.status(400).json({ valid: false, message: 'Invalid or expired setup verification link.' });
    }

    return res.json({ valid: true, email: bootstrapDoc.pendingEmail });
  } catch {
    return res.status(500).json({ valid: false, message: 'Unable to verify setup link.' });
  }
});

// Complete one-time initial Super Admin creation (role: SUPER_ADMIN) and lock bootstrap forever
router.post('/complete-setup', authResetLimiter, async (req, res) => {
  const reqIp = req.ip || 'unknown';
  try {
    const email = normalizeAdminEmail(req.body?.email);
    const token = String(req.body?.token || '').trim();
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const password = req.body?.password;
    const confirmPassword = req.body?.confirmPassword;
    const bootstrapSecret = req.body?.bootstrapSecret;

    if (!email || !token || !name || !password || !bootstrapSecret) {
      return res.status(400).json({
        message: 'Official email, setup token, full name, bootstrap secret, and password are required.'
      });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }
    if (!isValidAdminEmail(email)) {
      return res.status(400).json({ message: `Administrator email must end with ${ADMIN_EMAIL_SUFFIX}.` });
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        message: passwordValidation.message,
        errors: passwordValidation.errors
      });
    }

    if (!verifyBootstrapSecret(bootstrapSecret)) {
      await logAdminAction({
        req,
        admin: { email, name, role: 'anonymous' },
        action: 'MSIMAMIZI_BOOTSTRAP_COMPLETION_REJECTED_SECRET',
        category: 'security',
        details: `Rejected Super Admin setup completion for ${email} from ${reqIp}: invalid bootstrap secret`,
        status: 'warning'
      });
      return res.status(403).json({ message: 'Invalid platform bootstrap authorization secret.' });
    }

    const [alreadyInitialized, existingEmail] = await Promise.all([
      isPlatformSuperAdminInitialized(),
      User.findOne({ email: new RegExp(`^${escapeRegExp(email)}$`, 'i') }).select('_id').lean()
    ]);

    if (alreadyInitialized || existingEmail) {
      await logAdminAction({
        req,
        admin: { email, name, role: 'anonymous' },
        action: 'MSIMAMIZI_BOOTSTRAP_DUPLICATE_BLOCKED',
        category: 'security',
        details: `Blocked duplicate Super Admin creation for ${email} from ${reqIp}`,
        status: 'warning'
      });
      return res.status(403).json({
        message: 'Initial Super Admin setup has already been completed or this email is already registered.'
      });
    }

    const lockedBootstrap = await SuperAdminBootstrap.findOneAndUpdate(
      {
        key: 'msimamizi_bootstrap',
        initialized: false,
        pendingEmail: email,
        setupTokenHash: hashPasswordResetToken(token),
        setupTokenExpires: { $gt: new Date() },
        consumedAt: null
      },
      {
        $set: {
          initialized: true,
          initializedAt: new Date(),
          consumedAt: new Date(),
          setupTokenHash: '',
          setupTokenExpires: null
        }
      },
      { returnDocument: 'after' }
    );

    if (!lockedBootstrap) {
      return res.status(400).json({
        message: 'Setup verification link is invalid, expired, or has already been used.'
      });
    }

    let createdUser;
    try {
      createdUser = await User.create({
        name,
        email,
        phone: phone || undefined,
        password,
        authProvider: 'local',
        role: 'SUPER_ADMIN',
        isSuperAdmin: true,
        isVerified: true,
        accountStatus: 'active',
        hasCompletedOnboarding: true
      });
    } catch (createErr) {
      await SuperAdminBootstrap.updateOne(
        { key: 'msimamizi_bootstrap' },
        { $set: { initialized: false, consumedAt: null, initializedAt: null } }
      ).catch(() => {});
      throw createErr;
    }

    await SuperAdminBootstrap.updateOne(
      { key: 'msimamizi_bootstrap' },
      { $set: { superAdminUserId: createdUser._id } }
    ).catch(() => {});

    await logAdminAction({
      req,
      admin: createdUser,
      action: 'MSIMAMIZI_SUPERADMIN_BOOTSTRAPPED',
      category: 'security',
      targetType: 'User',
      targetId: String(createdUser._id),
      details: `Initial SUPER_ADMIN account (${createdUser.email}) created via verified email link from ${reqIp}; bootstrap permanently disabled`,
      status: 'success'
    });

    return res.status(201).json({
      success: true,
      message: 'Initial Super Admin account created successfully. Please sign in to Msimamizi.'
    });
  } catch (err) {
    console.error('Msimamizi complete-setup failed:', err.message);
    return res.status(500).json({ message: 'Unable to complete initial Super Admin setup.' });
  }
});

// Requesting a reset link does not reveal whether an administrator account exists.
router.post('/forgot-password', authResetLimiter, async (req, res) => {
  try {
    const email = normalizeAdminEmail(req.body?.email);
    if (!email || !isValidAdminEmail(email)) {
      return res.json({ message: 'If an administrator account exists, a reset link has been sent.' });
    }

    const user = await User.findOne({ email: new RegExp(`^${escapeRegExp(email)}$`, 'i') });
    if (!user || !isAllowedSuperAdminUser(user)) {
      return res.json({ message: 'If an administrator account exists, a reset link has been sent.' });
    }

    const { token, tokenHash } = createPasswordResetToken();
    user.resetPasswordToken = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
    await user.save();

    const baseUrl = resolvePasswordResetBaseUrl({ admin: true });
    const baseHostname = new URL(baseUrl).hostname.toLowerCase();
    const isLocalFrontend = baseHostname === 'localhost' || baseHostname === '127.0.0.1' || baseHostname.endsWith('.localhost');
    const pathname = isLocalFrontend ? '/msimamizi/reset-password' : '/reset-password';

    try {
      await sendEmail({
        email: user.email,
        toName: user.name,
        fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        subject: 'Msimamizi — Reset your administrator password',
        message: getPasswordResetEmailBody({
          name: user.name,
          resetUrl: createPasswordResetUrl(baseUrl, pathname, token),
          expiryMinutes: PASSWORD_RESET_TTL_MS / (60 * 1000),
          orgName: 'MakaziFlow · Msimamizi',
          admin: true
        })
      });
    } catch (emailError) {
      console.error('Msimamizi password reset email failed:', emailError.message);
    }

    await logAdminAction({
      req,
      admin: user,
      action: 'MSIMAMIZI_PASSWORD_RESET_REQUESTED',
      category: 'auth',
      targetType: 'User',
      targetId: String(user._id),
      details: 'Msimamizi password reset link requested.',
      status: 'success'
    });

    return res.json({ message: 'If an administrator account exists, a reset link has been sent.' });
  } catch (err) {
    console.error('Msimamizi password reset request failed:', err.message);
    return res.status(500).json({ message: 'Unable to process the password reset request.' });
  }
});

router.post('/reset-password', authResetLimiter, async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || typeof token !== 'string' || !newPassword) {
      return res.status(400).json({ message: 'Reset link and new password are required.' });
    }
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        message: passwordValidation.message,
        errors: passwordValidation.errors
      });
    }

    const user = await User.findOneAndUpdate({
      resetPasswordToken: hashPasswordResetToken(token),
      resetPasswordExpires: { $gt: Date.now() },
      $or: [
        { role: { $in: ['superadmin', 'SUPER_ADMIN'] } },
        { isSuperAdmin: true },
        { email: { $in: (process.env.SUPERADMIN_EMAILS || '').split(',').map((value) => value.trim().toLowerCase()).filter(Boolean) } }
      ],
      ...(process.env.NODE_ENV === 'test' ? {} : { email: /^[^\s@]+@makaziflow\.co\.ke$/i })
    }, {
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 }
    }, { returnDocument: 'after' });
    if (!user || !isAllowedSuperAdminUser(user) || !isValidAdminEmail(user.email) || ['suspended', 'deactivated'].includes(user.accountStatus)) {
      return res.status(400).json({ message: 'This password reset link is invalid or has expired.' });
    }

    user.password = newPassword;
    user.refreshToken = undefined;
    user.refreshTokens = [];
    user.adminActiveSessionId = '';
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.passwordChangedAt = new Date();
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    const otp = generateOtpCode();
    user.otp = hashOtp(otp);
    user.otpExpires = new Date(Date.now() + 3 * 60 * 1000);
    await user.save();
    clearAdminCookies(res);

    let emailSent = false;
    try {
      await sendEmail({
        email: user.email,
        toName: user.name,
        fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        subject: 'Msimamizi — Your One-Time Password (OTP)',
        message: getOtpEmailBody({
          name: user.name,
          otp,
          title: 'Msimamizi Admin Verification',
          subtitle: 'Password reset verification',
          instruction: 'Your password has been updated. Enter this code on the Msimamizi sign-in page to verify your identity.',
          expiryMinutes: 3,
          orgName: 'MakaziFlow · Msimamizi'
        })
      });
      emailSent = true;
    } catch (emailError) {
      console.error('Msimamizi post-reset OTP email failed:', emailError.message);
    }

    await logAdminAction({
      req,
      admin: user,
      action: 'MSIMAMIZI_PASSWORD_RESET_COMPLETED',
      category: 'auth',
      targetType: 'User',
      targetId: String(user._id),
      details: 'Msimamizi password reset completed; OTP verification is required before sign-in.',
      status: emailSent ? 'success' : 'warning'
    });
    return res.json({
      requiresOTP: true,
      email: user.email,
      emailSent,
      message: emailSent
        ? 'Password updated. Enter the OTP sent to your administrator email.'
        : 'Password updated, but we could not send the OTP. Return to Msimamizi sign-in and request a new code.'
    });
  } catch (err) {
    console.error('Msimamizi password reset failed:', err.message);
    return res.status(500).json({ message: 'Unable to reset the administrator password.' });
  }
});

// @desc    Standalone Msimamizi Super Admin Login Step 1 (Credentials -> OTP)
// @route   POST /api/admin/auth/login
// @access  Public (Super Admin accounts only)
router.post('/login', authLoginLimiter, async (req, res) => {
  const { email, password, turnstileToken } = req.body || {};
  const reqIp = req.ip || 'unknown';

  try {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !password || typeof password !== 'string') {
      return res.status(400).json({ message: 'Administrator email and password are required.' });
    }
    if (!isValidAdminEmail(cleanEmail)) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    const user = await User.findOne({ email: new RegExp(`^${escapeRegExp(cleanEmail)}$`, 'i') });
    if (!user || !isAllowedSuperAdminUser(user)) {
      await logAdminAction({
        req,
        admin: user || { email: cleanEmail, name: 'Unknown', role: 'anonymous' },
        action: 'MSIMAMIZI_UNAUTHORIZED_LOGIN_ATTEMPT',
        category: 'auth',
        details: `Denied Msimamizi login attempt for ${cleanEmail} from ${reqIp}`,
        status: 'warning'
      });
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    if (user.accountStatus === 'suspended' || user.accountStatus === 'deactivated') {
      return res.status(403).json({ message: 'This administrator account is currently disabled.' });
    }

    if (user.lockUntil && user.lockUntil > Date.now()) {
      const remainingMinutes = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
      return res.status(423).json({
        message: `Administrator account temporarily locked. Try again in ${remainingMinutes} minute(s).`,
        isLocked: true,
        remainingMinutes
      });
    }

    if (user.failedLoginAttempts >= 3) {
      const ok = await verifyTurnstile(turnstileToken, reqIp);
      if (!ok) {
        return res.status(403).json({
          message: 'Security verification required. Complete the CAPTCHA.',
          requireCaptcha: true
        });
      }
    }

    const isMatch = user.password ? await user.matchPassword(password) : false;
    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      await logAdminAction({
        req,
        admin: user,
        action: 'MSIMAMIZI_LOGIN_FAILED',
        category: 'auth',
        targetType: 'User',
        targetId: String(user._id),
        details: `Incorrect password entered for Msimamizi (${user.email})`,
        status: 'warning'
      });
      return res.status(401).json({
        message: 'Invalid administrator credentials.',
        requireCaptcha: user.failedLoginAttempts >= 3
      });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    const otp = generateOtpCode();
    user.otp = hashOtp(otp);
    user.otpExpires = new Date(Date.now() + 3 * 60 * 1000);
    await user.save();

    let emailSent = false;
    try {
      await sendEmail({
        email: user.email,
        toName: user.name,
        fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        subject: 'Msimamizi Admin — Your One-Time Password (OTP)',
        message: getOtpEmailBody({
          name: user.name,
          otp,
          title: 'Msimamizi Admin Verification',
          subtitle: 'MakaziFlow Owner Administration Portal',
          instruction: 'Use the verification code below to access Msimamizi.',
          expiryMinutes: 3,
          orgName: 'MakaziFlow · Msimamizi'
        })
      });
      emailSent = true;
    } catch (err) {
      console.error('Msimamizi OTP email failed:', err.message);
    }

    let smsSent = false;
    if (user.phone) {
      try {
        const smsRes = await sendSMS({
          phone: user.phone,
          message: `Your Msimamizi Admin verification code is: ${otp}. Expires in 3 minutes.`
        });
        smsSent = Boolean(smsRes?.success);
      } catch {}
    }

    if (!emailSent && !smsSent) {
      return res.status(503).json({
        message: 'Verification code could not be delivered via email or SMS. Please verify Brevo configuration.',
        emailSent: false,
        smsSent: false
      });
    }

    return res.json({
      requiresOTP: true,
      email: user.email,
      name: user.name,
      emailSent,
      smsSent
    });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to process administrator login.' });
  }
});

// @desc    Standalone Msimamizi Super Admin Login Step 2 (Verify OTP -> Session)
// @route   POST /api/admin/auth/verify-otp
// @access  Public (OTP required, Super Admin accounts only)
router.post('/verify-otp', authOtpLimiter, async (req, res) => {
  const { email, otp } = req.body || {};
  try {
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP code are required.' });
    }
    const cleanEmail = String(email).trim();
    if (!isValidAdminEmail(cleanEmail)) {
      return res.status(400).json({ message: 'Invalid or expired verification code.' });
    }
    const user = await User.findOne({
      email: new RegExp(`^${escapeRegExp(cleanEmail)}$`, 'i'),
      otp: hashOtp(otp),
      otpExpires: { $gt: Date.now() }
    });

    if (!user || !isAllowedSuperAdminUser(user)) {
      return res.status(400).json({ message: 'Invalid or expired verification code.' });
    }
    if (user.accountStatus === 'suspended' || user.accountStatus === 'deactivated') {
      return res.status(403).json({ message: 'Administrator account is disabled.' });
    }

    user.otp = undefined;
    user.otpExpires = undefined;
    user.isVerified = true;
    user.accountStatus = 'active';
    user.lastLoginAt = new Date();

    // Enforce single-device Msimamizi session: new login invalidates any prior device session
    const sessionId = crypto.randomBytes(16).toString('hex');
    const tv = user.tokenVersion || 0;
    const accessToken = generateToken(user._id, tv, sessionId);
    const refreshToken = generateRefreshToken(user._id, tv, sessionId);
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    const nowMs = Date.now();
    user.adminActiveSessionId = sessionId;
    user.adminLastActiveAt = new Date(nowMs);
    user.refreshTokens = [{
      tokenHash,
      createdAt: new Date(nowMs),
      expiresAt: new Date(nowMs + ADMIN_MAX_SESSION_MS),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 180)
    }];
    user.refreshToken = tokenHash;
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    await logAdminAction({
      req,
      admin: user,
      action: 'MSIMAMIZI_ADMIN_LOGIN',
      category: 'auth',
      targetType: 'User',
      targetId: String(user._id),
      details: `Super Admin ${user.email} authenticated via Msimamizi (single-device session ${sessionId.slice(0, 8)})`,
      status: 'success'
    });

    res.json({
      _id: user._id,
      id: user._id,
      name: user.name,
      email: user.email,
      role: isSuperAdminRole(user.role) ? user.role : 'SUPER_ADMIN',
      isSuperAdmin: true,
      avatar: user.avatar,
      token: accessToken,
      refreshToken,
      sessionTimeoutMs: Number(process.env.MSIMAMIZI_IDLE_TIMEOUT_MS || ADMIN_IDLE_TIMEOUT_MS),
      hasCompletedOnboarding: true
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to verify administrator OTP.' });
  }
});

// @desc    Resend Msimamizi Login OTP
// @route   POST /api/admin/auth/resend-otp
router.post('/resend-otp', authOtpLimiter, async (req, res) => {
  const { email } = req.body || {};
  try {
    if (!email) return res.status(400).json({ message: 'Email is required.' });
    if (!isValidAdminEmail(email)) {
      return res.json({ success: true, message: 'If an administrator account exists, a new code has been sent.' });
    }
    const user = await User.findOne({ email: new RegExp(`^${escapeRegExp(String(email).trim())}$`, 'i') });
    if (!user || !isAllowedSuperAdminUser(user)) {
      return res.json({ success: true, message: 'If an administrator account exists, a new code has been sent.' });
    }

    const otp = generateOtpCode();
    user.otp = hashOtp(otp);
    user.otpExpires = new Date(Date.now() + 3 * 60 * 1000);
    await user.save();

    let emailSent = false;
    try {
      await sendEmail({
        email: user.email,
        toName: user.name,
        fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        subject: 'Msimamizi Admin — Your One-Time Password (OTP)',
        message: getOtpEmailBody({
          name: user.name,
          otp,
          title: 'Msimamizi Admin Verification',
          subtitle: 'MakaziFlow Owner Administration Portal',
          instruction: 'Use the fresh verification code below to access Msimamizi.',
          expiryMinutes: 3,
          orgName: 'MakaziFlow · Msimamizi'
        })
      });
      emailSent = true;
    } catch {}

    let smsSent = false;
    if (user.phone) {
      try {
        const r = await sendSMS({ phone: user.phone, message: `Your Msimamizi Admin code is: ${otp}` });
        smsSent = Boolean(r?.success);
      } catch {}
    }

    res.json({ success: true, emailSent, smsSent });
  } catch {
    res.status(500).json({ message: 'Failed to resend OTP.' });
  }
});

router.post('/account/invitations', protect, authOtpLimiter, async (req, res) => {
  let invitedAdmin;
  try {
    const actor = await User.findById(req.user.id);
    if (!isAllowedSuperAdminUser(actor)) {
      return res.status(403).json({ message: 'Administrator account access is required.' });
    }

    const name = String(req.body?.name || '').trim();
    const email = normalizeAdminEmail(req.body?.email);
    const currentPassword = req.body?.currentPassword;
    if (name.length < 2 || name.length > 120 || !email || typeof currentPassword !== 'string' || !currentPassword) {
      return res.status(400).json({ message: 'Name, administrator email, and your current password are required.' });
    }
    if (!isAllowedAdminEmail(email)) {
      return res.status(400).json({ message: `Administrator email must end with ${ADMIN_EMAIL_SUFFIX}.` });
    }
    if (!actor.password || !await actor.matchPassword(currentPassword)) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    const existing = await User.findOne({ email: new RegExp(`^${escapeRegExp(email)}$`, 'i') }).select('_id').lean();
    if (existing) {
      return res.status(409).json({ message: 'That email address is already registered.' });
    }

    const { token, tokenHash } = createPasswordResetToken();
    invitedAdmin = new User({
      name,
      email,
      // A random, undisclosed password keeps the account unusable until its owner accepts the invite.
      password: crypto.randomBytes(48).toString('base64url'),
      role: 'superadmin',
      isSuperAdmin: true,
      isVerified: false,
      accountStatus: 'pending_verification',
      hasCompletedOnboarding: true,
      resetPasswordToken: tokenHash,
      resetPasswordExpires: new Date(Date.now() + PASSWORD_RESET_TTL_MS)
    });

    try {
      await invitedAdmin.save();
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: 'That email address is already registered.' });
      }
      throw err;
    }

    try {
      const baseUrl = resolvePasswordResetBaseUrl({ admin: true });
      const baseHostname = new URL(baseUrl).hostname.toLowerCase();
      const isLocalFrontend = baseHostname === 'localhost' || baseHostname === '127.0.0.1' || baseHostname.endsWith('.localhost');
      const pathname = isLocalFrontend
        ? '/msimamizi/reset-password?invite=1'
        : '/reset-password?invite=1';
      await sendEmail({
        email,
        toName: name,
        fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        subject: 'Msimamizi — Set up your administrator account',
        message: getPasswordResetEmailBody({
          name,
          resetUrl: createPasswordResetUrl(baseUrl, pathname, token),
          expiryMinutes: PASSWORD_RESET_TTL_MS / (60 * 1000),
          orgName: 'MakaziFlow · Msimamizi',
          admin: true,
          invitation: true
        })
      });
    } catch (emailError) {
      await User.deleteOne({ _id: invitedAdmin._id, resetPasswordToken: tokenHash });
      await logAdminAction({
        req,
        admin: actor,
        action: 'MSIMAMIZI_ADMIN_INVITATION_FAILED',
        category: 'auth',
        targetType: 'User',
        targetId: String(invitedAdmin._id),
        details: `Administrator setup email could not be delivered to ${email}.`,
        status: 'warning'
      });
      console.error('Msimamizi admin invitation email failed:', emailError.message);
      return res.status(503).json({ message: 'Unable to deliver the setup email. No new admin account was created.' });
    }

    await logAdminAction({
      req,
      admin: actor,
      action: 'MSIMAMIZI_ADMIN_INVITATION_SENT',
      category: 'auth',
      targetType: 'User',
      targetId: String(invitedAdmin._id),
      details: `Msimamizi admin setup invitation sent to ${email}.`,
      status: 'success'
    });
    return res.status(201).json({
      success: true,
      email,
      message: `A setup link was sent to ${email}. The new administrator must set a password and verify sign-in by email OTP.`
    });
  } catch (err) {
    console.error('Msimamizi admin invitation failed:', err.message);
    return res.status(500).json({ message: 'Unable to create the administrator invitation.' });
  }
});

router.post('/account/email-change', protect, authOtpLimiter, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('+pendingAdminEmail +pendingAdminEmailOtp +pendingAdminEmailOtpExpires');
    if (!isAllowedSuperAdminUser(user)) {
      return res.status(403).json({ message: 'Administrator account access is required.' });
    }

    const newEmail = normalizeAdminEmail(req.body?.newEmail);
    const currentPassword = req.body?.currentPassword;
    if (!newEmail || !currentPassword) {
      return res.status(400).json({ message: 'New administrator email and current password are required.' });
    }
    if (!isAllowedAdminEmail(newEmail)) {
      return res.status(400).json({ message: `Administrator email must end with ${ADMIN_EMAIL_SUFFIX}.` });
    }
    if (!await user.matchPassword(currentPassword)) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }
    if (newEmail === normalizeAdminEmail(user.email)) {
      return res.status(400).json({ message: 'Enter a different administrator email address.' });
    }
    const existing = await User.findOne({
      email: new RegExp(`^${escapeRegExp(newEmail)}$`, 'i'),
      _id: { $ne: user._id }
    }).select('_id').lean();
    if (existing) {
      return res.status(409).json({ message: 'That email address is already registered.' });
    }

    const otp = generateOtpCode();
    user.pendingAdminEmail = newEmail;
    user.pendingAdminEmailOtp = hashOtp(otp);
    user.pendingAdminEmailOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendEmail({
      email: newEmail,
      toName: user.name,
      fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
      replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
      subject: 'Msimamizi — Verify your new administrator email',
      message: getOtpEmailBody({
        name: user.name,
        otp,
        title: 'Verify your administrator email',
        subtitle: 'Msimamizi account security',
        instruction: `Enter this code to change your Msimamizi email to ${newEmail}.`,
        expiryMinutes: 10,
        orgName: 'MakaziFlow · Msimamizi'
      })
    });

    await logAdminAction({
      req,
      admin: user,
      action: 'MSIMAMIZI_EMAIL_CHANGE_REQUESTED',
      category: 'auth',
      targetType: 'User',
      targetId: String(user._id),
      details: `Administrator email change verification sent to ${newEmail}.`,
      status: 'success'
    });
    return res.json({ success: true, email: newEmail, message: 'Verification code sent to the new administrator email.' });
  } catch (err) {
    console.error('Msimamizi email change request failed:', err.message);
    return res.status(err.statusCode || 500).json({
      message: err.statusCode === 429 ? err.message : 'Unable to send the email verification code.'
    });
  }
});

router.post('/account/email-change/verify', protect, authOtpLimiter, async (req, res) => {
  try {
    const { otp } = req.body || {};
    if (!otp) return res.status(400).json({ message: 'Verification code is required.' });

    const user = await User.findById(req.user.id)
      .select('+pendingAdminEmail +pendingAdminEmailOtp +pendingAdminEmailOtpExpires');
    if (!isAllowedSuperAdminUser(user)) {
      return res.status(403).json({ message: 'Administrator account access is required.' });
    }
    if (!user.pendingAdminEmail || !user.pendingAdminEmailOtp ||
        !user.pendingAdminEmailOtpExpires || user.pendingAdminEmailOtpExpires <= Date.now() ||
        user.pendingAdminEmailOtp !== hashOtp(otp)) {
      return res.status(400).json({ message: 'Invalid or expired email verification code.' });
    }
    if (!isAllowedAdminEmail(user.pendingAdminEmail)) {
      return res.status(400).json({ message: `Administrator email must end with ${ADMIN_EMAIL_SUFFIX}.` });
    }
    const existing = await User.findOne({
      email: new RegExp(`^${escapeRegExp(user.pendingAdminEmail)}$`, 'i'),
      _id: { $ne: user._id }
    }).select('_id').lean();
    if (existing) {
      user.pendingAdminEmail = undefined;
      user.pendingAdminEmailOtp = undefined;
      user.pendingAdminEmailOtpExpires = undefined;
      await user.save();
      return res.status(409).json({ message: 'That email address is already registered.' });
    }

    const previousEmail = user.email;
    user.email = user.pendingAdminEmail;
    user.pendingAdminEmail = undefined;
    user.pendingAdminEmailOtp = undefined;
    user.pendingAdminEmailOtpExpires = undefined;
    user.otp = undefined;
    user.otpExpires = undefined;
    user.refreshToken = undefined;
    user.refreshTokens = [];
    user.adminActiveSessionId = '';
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    clearAdminCookies(res);

    await logAdminAction({
      req,
      admin: user,
      action: 'MSIMAMIZI_EMAIL_CHANGE_COMPLETED',
      category: 'auth',
      targetType: 'User',
      targetId: String(user._id),
      details: `Administrator email changed from ${previousEmail} to ${user.email}.`,
      status: 'success'
    });
    try {
      await sendEmail({
        email: previousEmail,
        toName: user.name,
        fromEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        replyToEmail: process.env.NO_REPLY_EMAIL || 'no-reply@makaziflow.co.ke',
        subject: 'Msimamizi — Administrator email changed',
        message: `<p>The email address for your Msimamizi administrator account was changed to ${user.email}.</p><p>If you did not make this change, contact MakaziFlow support immediately.</p>`
      });
    } catch (emailError) {
      console.error('Msimamizi email change notification failed:', emailError.message);
    }
    return res.json({
      success: true,
      email: user.email,
      reauthenticate: true,
      message: 'Administrator email updated. Sign in again using your new email address.'
    });
  } catch (err) {
    console.error('Msimamizi email verification failed:', err.message);
    return res.status(500).json({ message: 'Unable to verify the new administrator email.' });
  }
});

router.post('/account/password', protect, authOtpLimiter, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!isAllowedSuperAdminUser(user)) {
      return res.status(403).json({ message: 'Administrator account access is required.' });
    }
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required.' });
    }
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        message: passwordValidation.message,
        errors: passwordValidation.errors
      });
    }
    if (!await user.matchPassword(currentPassword)) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    user.passwordChangedAt = new Date();
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.otp = undefined;
    user.otpExpires = undefined;
    user.refreshToken = undefined;
    user.refreshTokens = [];
    user.adminActiveSessionId = '';
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    clearAdminCookies(res);
    await logAdminAction({
      req,
      admin: user,
      action: 'MSIMAMIZI_PASSWORD_CHANGED',
      category: 'auth',
      targetType: 'User',
      targetId: String(user._id),
      details: 'Administrator password changed from Account Security settings.',
      status: 'success'
    });
    return res.json({ success: true, reauthenticate: true, message: 'Password updated. Sign in again with your new password.' });
  } catch (err) {
    console.error('Msimamizi password change failed:', err.message);
    return res.status(500).json({ message: 'Unable to update the administrator password.' });
  }
});

router.get('/session-check', protect, (req, res) => {
  if (!isAllowedSuperAdminUser(req.user)) {
    return res.status(403).json({ message: 'Super Admin authorization required.' });
  }
  res.json({
    ok: true,
    idleTimeoutMs: Number(process.env.MSIMAMIZI_IDLE_TIMEOUT_MS || ADMIN_IDLE_TIMEOUT_MS)
  });
});

router.post('/ping', protect, (req, res) => {
  if (!isAllowedSuperAdminUser(req.user)) {
    return res.status(403).json({ message: 'Super Admin authorization required.' });
  }
  res.json({
    ok: true,
    adminLastActiveAt: new Date().toISOString(),
    idleTimeoutMs: Number(process.env.MSIMAMIZI_IDLE_TIMEOUT_MS || ADMIN_IDLE_TIMEOUT_MS)
  });
});

router.post('/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer') ? authHeader.split(' ')[1] : '';
    const token = bearer || req.cookies?.msimamizi_jwt;
    if (token && token !== 'undefined' && token !== 'null') {
      const decoded = jwt.verify(token, getJwtSecret());
      if (decoded?.id) {
        await User.updateOne(
          { _id: decoded.id },
          { $set: { adminActiveSessionId: '', refreshTokens: [], refreshToken: '' } }
        ).catch(() => {});
      }
    }
  } catch {
    // Token may already be expired; clear cookies regardless
  }
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('msimamizi_jwt', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
  res.clearCookie('msimamizi_refresh', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
  res.json({ success: true });
});

module.exports = router;
