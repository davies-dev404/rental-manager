const assert = require('assert');
const {
  ADMIN_EMAIL_SUFFIX,
  isAllowedAdminEmail,
  normalizeAdminEmail
} = require('../utils/adminEmailPolicy');
const {
  createPasswordResetToken,
  hashPasswordResetToken,
  createPasswordResetUrl,
  resolvePasswordResetBaseUrl,
  PASSWORD_RESET_TTL_MS
} = require('../utils/passwordReset');

assert.strictEqual(normalizeAdminEmail('  OWNER@MAKAZIFLOW.CO.KE '), 'owner@makaziflow.co.ke');
assert.strictEqual(isAllowedAdminEmail('Owner@MakaziFlow.co.ke'), true);
assert.strictEqual(isAllowedAdminEmail('owner@notmakaziflow.co.ke'), false);
assert.strictEqual(isAllowedAdminEmail('owner@makaziflow.co.ke.attacker.test'), false);
assert.strictEqual(isAllowedAdminEmail('owner@makaziflow.test'), false);

const originalAdminEnv = {
  OWNER_EMAIL: process.env.OWNER_EMAIL,
  SUPERADMIN_EMAILS: process.env.SUPERADMIN_EMAILS
};
process.env.OWNER_EMAIL = 'external.owner@gmail.com';
process.env.SUPERADMIN_EMAILS = 'backup.admin@outlook.com';
assert.strictEqual(isAllowedAdminEmail('external.owner@gmail.com'), true);
assert.strictEqual(isAllowedAdminEmail('backup.admin@outlook.com'), true);
assert.strictEqual(isAllowedAdminEmail('unlisted@gmail.com'), false);
for (const [key, value] of Object.entries(originalAdminEnv)) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

const firstToken = createPasswordResetToken();
const secondToken = createPasswordResetToken();
assert.notStrictEqual(firstToken.token, secondToken.token);
assert.strictEqual(firstToken.tokenHash, hashPasswordResetToken(firstToken.token));
assert.notStrictEqual(firstToken.token, firstToken.tokenHash);
assert.strictEqual(PASSWORD_RESET_TTL_MS, 30 * 60 * 1000);
assert.strictEqual(
  createPasswordResetUrl('https://makaziflow.co.ke/', '/reset-password', firstToken.token),
  `https://makaziflow.co.ke/reset-password#token=${encodeURIComponent(firstToken.token)}`
);
assert.throws(
  () => createPasswordResetUrl('javascript:alert(1)', '/reset-password', firstToken.token),
  /HTTP or HTTPS/
);

const originalEnv = {
  NODE_ENV: process.env.NODE_ENV,
  FRONTEND_URL: process.env.FRONTEND_URL,
  PUBLIC_APP_URL: process.env.PUBLIC_APP_URL,
  PROD_FRONTEND_URL: process.env.PROD_FRONTEND_URL,
  CLIENT_URL: process.env.CLIENT_URL,
  MSIMAMIZI_FRONTEND_URL: process.env.MSIMAMIZI_FRONTEND_URL
};
process.env.NODE_ENV = 'production';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.PUBLIC_APP_URL = 'http://localhost:5173';
process.env.PROD_FRONTEND_URL = 'https://makaziflow.afrinextech.co.ke';
process.env.CLIENT_URL = '';
process.env.MSIMAMIZI_FRONTEND_URL = 'https://msimamizi.afrinextech.co.ke';
assert.strictEqual(resolvePasswordResetBaseUrl(), 'https://makaziflow.co.ke');
assert.strictEqual(resolvePasswordResetBaseUrl({ admin: true }), 'https://msimamizi.makaziflow.co.ke');
process.env.PROD_FRONTEND_URL = 'https://makaziflow.co.ke';
assert.strictEqual(resolvePasswordResetBaseUrl(), 'https://makaziflow.co.ke');
for (const [key, value] of Object.entries(originalEnv)) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

console.log(`Password reset policy tests passed (${ADMIN_EMAIL_SUFFIX}).`);
