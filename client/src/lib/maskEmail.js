/**
 * Masks an email address for display in verification and recovery screens
 * (e.g. "kipsoidavis@gmail.com" -> "k******s@gmail.com").
 */
export function maskEmail(email) {
  const raw = String(email || "").trim();
  const atIdx = raw.indexOf("@");
  if (atIdx <= 0) return raw;

  const local = raw.slice(0, atIdx);
  const domain = raw.slice(atIdx + 1);
  if (!domain) return raw;

  if (local.length === 1) {
    return `${local[0]}***@${domain}`;
  }
  if (local.length === 2) {
    return `${local[0]}*@${domain}`;
  }
  const starCount = Math.min(Math.max(local.length - 2, 4), 6);
  return `${local[0]}${"*".repeat(starCount)}${local[local.length - 1]}@${domain}`;
}
