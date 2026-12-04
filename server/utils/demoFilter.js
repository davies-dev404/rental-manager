/**
 * Strict workspace Demo vs Live data scoping helpers.
 * Ensures Demo Mode ONLY reads/modifies sample `isDemo: true` records
 * and Live Mode ONLY reads/modifies real `isDemo: { $ne: true }` records.
 */
const isDemoUser = (user) => Boolean(user?.isDemoMode);

const getDemoFilter = (user) => (isDemoUser(user) ? { isDemo: true } : { isDemo: { $ne: true } });

module.exports = {
  isDemoUser,
  getDemoFilter
};
