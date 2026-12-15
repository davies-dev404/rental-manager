const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('./securityMiddleware');
const { isSuperAdminUser } = require('../utils/superAdminRole');

const protect = async (req, res, next) => {
  let token;
  const isAdminRoute = req.originalUrl?.startsWith('/api/admin') || req.baseUrl?.startsWith('/api/admin');

  // 1. Prioritize explicit Authorization Bearer Header so concurrent tabs
  //    (e.g., landlord on MakaziFlow + Super Admin on Msimamizi sharing the API host)
  //    never collide over a shared httpOnly cookie.
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }
  // 2. Fallback to portal-specific httpOnly cookie
  else if (isAdminRoute && req.cookies && req.cookies.msimamizi_jwt) {
    token = req.cookies.msimamizi_jwt;
  } else if (req.cookies && req.cookies.jwt) {
    token = req.cookies.jwt;
  }

  if (token && token !== 'undefined' && token !== 'null') {
    try {
      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.id).select(
        '-password -otp -otpExpires -twoFactorSecret -resetPasswordToken -resetPasswordExpires -refreshToken -refreshTokens'
      );
      if (!user) {
        return res.status(401).json({ message: 'User belonging to this token no longer exists' });
      }

      if (user.accountStatus === 'suspended') {
        return res.status(403).json({
          code: 'ACCOUNT_SUSPENDED',
          message: user.suspendedReason
            ? `Your account has been suspended: ${user.suspendedReason}`
            : 'Your account has been suspended by a platform administrator.'
        });
      }

      if (user.accountStatus === 'deactivated') {
        return res.status(403).json({
          code: 'ACCOUNT_DEACTIVATED',
          message: 'Your account has been deactivated. Please contact platform support.'
        });
      }

      // Enforce session invalidation after password reset / change / forced logout
      if (decoded.tv !== undefined && Number(decoded.tv) !== Number(user.tokenVersion || 0)) {
        return res.status(401).json({ message: 'Session has been revoked. Please sign in again.' });
      }
      if (user.passwordChangedAt && decoded.iat && Number(decoded.iat) < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
        return res.status(401).json({ message: 'Password recently changed. Please sign in again.' });
      }

      // Enforce single-device session + 5-hour inactivity auto-logout per portal
      if (decoded.portal === 'impersonation') {
        const ImpersonationLog = require('../models/ImpersonationLog');
        const log = decoded.impersonationLogId
          ? await ImpersonationLog.findById(decoded.impersonationLogId).select('status expiresAt').lean()
          : null;
        if (!log || log.status !== 'active' || new Date(log.expiresAt).getTime() <= Date.now()) {
          return res.status(401).json({
            code: 'IMPERSONATION_EXPIRED',
            message: 'Support impersonation session has ended or expired.'
          });
        }
        if (isAdminRoute) {
          return res.status(403).json({
            message: 'Impersonation tokens cannot access Msimamizi admin endpoints.'
          });
        }
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !req.originalUrl?.includes('/auth/logout')) {
          return res.status(403).json({
            code: 'IMPERSONATION_READ_ONLY',
            message: 'Impersonation session is read-only. Exit impersonation to make changes.'
          });
        }
        req.impersonation = {
          logId: decoded.impersonationLogId,
          adminId: decoded.impersonatedBy,
          adminName: decoded.impersonatorName,
          reason: decoded.impersonationReason
        };
      } else {
      const isMsimamiziSession = decoded.portal === 'msimamizi' || (!decoded.portal && isAdminRoute && Boolean(user.adminActiveSessionId));
      if (isMsimamiziSession) {
        if (user.adminActiveSessionId && decoded.sid !== user.adminActiveSessionId) {
          const isProd = process.env.NODE_ENV === 'production';
          res.clearCookie('msimamizi_jwt', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
          res.clearCookie('msimamizi_refresh', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
          return res.status(401).json({
            code: 'SESSION_REPLACED_BY_NEW_DEVICE',
            message: 'Your Msimamizi account was signed in on another device. This session has been logged out.'
          });
        }

        const idleTimeoutMs = Math.max(50, Number(process.env.MSIMAMIZI_IDLE_TIMEOUT_MS || (5 * 60 * 60 * 1000)));
        const lastActiveMs = user.adminLastActiveAt ? new Date(user.adminLastActiveAt).getTime() : 0;
        if (lastActiveMs && Date.now() - lastActiveMs > idleTimeoutMs) {
          await User.updateOne(
            { _id: user._id },
            { $set: { adminActiveSessionId: '', refreshTokens: [], refreshToken: '' } }
          ).catch(() => {});
          const isProd = process.env.NODE_ENV === 'production';
          res.clearCookie('msimamizi_jwt', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
          res.clearCookie('msimamizi_refresh', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
          return res.status(401).json({
            code: 'ADMIN_IDLE_TIMEOUT',
            message: 'Msimamizi session expired due to 5 hours of inactivity. Please sign in again.'
          });
        }

        // Passive SSE streams and session-status checks verify validity without extending the 5-hour idle timer
        const urlPath = req.originalUrl || '';
        const isPassiveCheck = urlPath.includes('/support/stream') || urlPath.includes('/admin/auth/session-check');
        const throttleMs = Math.min(60000, Math.floor(idleTimeoutMs / 3));
        if (!isPassiveCheck && (!lastActiveMs || Date.now() - lastActiveMs >= throttleMs)) {
          User.updateOne({ _id: user._id }, { $set: { adminLastActiveAt: new Date() } }).catch(() => {});
        }
      } else {
        const isWorkspaceSession = decoded.portal === 'makaziflow' || (!isAdminRoute && Boolean(user.workspaceActiveSessionId));
        if (isWorkspaceSession) {
          if (user.workspaceActiveSessionId && decoded.sid !== user.workspaceActiveSessionId) {
            const isProd = process.env.NODE_ENV === 'production';
            res.clearCookie('jwt', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
            res.clearCookie('refreshToken', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
            return res.status(401).json({
              code: 'SESSION_REPLACED_BY_NEW_DEVICE',
              message: 'Your MakaziFlow account was signed in on another device. This session has been logged out.'
            });
          }

          const idleTimeoutMs = Math.max(50, Number(process.env.MAKAZIFLOW_IDLE_TIMEOUT_MS || (5 * 60 * 60 * 1000)));
          const lastActiveMs = user.lastActiveAt ? new Date(user.lastActiveAt).getTime() : 0;
          if (lastActiveMs && Date.now() - lastActiveMs > idleTimeoutMs) {
            await User.updateOne(
              { _id: user._id },
              { $set: { workspaceActiveSessionId: '', refreshTokens: [], refreshToken: '' } }
            ).catch(() => {});
            const isProd = process.env.NODE_ENV === 'production';
            res.clearCookie('jwt', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
            res.clearCookie('refreshToken', { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' });
            return res.status(401).json({
              code: 'WORKSPACE_IDLE_TIMEOUT',
              message: 'Your MakaziFlow session expired due to 5 hours of inactivity. Please sign in again.'
            });
          }

          const urlPath = req.originalUrl || '';
          const isPassiveCheck = urlPath.includes('/support/stream') || urlPath.includes('/auth/session-check');
          const throttleMs = Math.min(60000, Math.floor(idleTimeoutMs / 3));
          if (!isPassiveCheck && (!lastActiveMs || Date.now() - lastActiveMs >= throttleMs)) {
            User.updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date() } }).catch(() => {});
          }
        }
      }
      }

      req.user = user;
      // Allow env-configured superadmin promotion without DB migration
      const superEmails = (process.env.SUPERADMIN_EMAILS || '')
        .split(',')
        .map(e => e.trim().toLowerCase())
        .filter(Boolean);
      if (superEmails.includes((req.user.email || '').toLowerCase())) {
        req.user.isSuperAdmin = true;
      }
      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, session expired or invalid' });
    }
  }

  return res.status(401).json({ message: 'Not authorized, no token provided' });
};

const admin = (req, res, next) => {
  if (req.user && (['admin', 'landlord'].includes(req.user.role) || isSuperAdminUser(req.user))) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as a landlord or administrator' });
  }
};

const superAdmin = (req, res, next) => {
  if (isSuperAdminUser(req.user)) {
    next();
  } else {
    res.status(403).json({ message: 'Super Admin authorization required' });
  }
};

module.exports = { protect, admin, superAdmin };
