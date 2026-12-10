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
  PASSWORD_RESET_TTL_MS
} = require('../utils/passwordReset');

assert.strictEqual(normalizeAdminEmail('  OWNER@MAKAZIFLOW.CO.KE '), 'owner@makaziflow.co.ke');
assert.strictEqual(isAllowedAdminEmail('Owner@MakaziFlow.co.ke'), true);
assert.strictEqual(isAllowedAdminEmail('owner@notmakaziflow.co.ke'), false);
assert.strictEqual(isAllowedAdminEmail('owner@makaziflow.co.ke.attacker.test'), false);
assert.strictEqual(isAllowedAdminEmail('owner@makaziflow.test'), false);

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

console.log(`Password reset policy tests passed (${ADMIN_EMAIL_SUFFIX}).`);
