import { normalizeIndianPhone } from "./shop";

// Authorized owner identity. Not secret (both appear on the public site),
// but always re-checked on the server before any login or reset.
export const OWNER_PHONE = "+919001455177";
export const OWNER_EMAIL = "chetangupta212008@gmail.com";
export const MIN_PASSWORD_LENGTH = 12;

export function isOwnerIdentity(phone: string, email: string): boolean {
  return normalizeIndianPhone(phone) === OWNER_PHONE && email.trim().toLowerCase() === OWNER_EMAIL;
}

export function isOwnerEmail(email: string): boolean {
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

// Password-reset links may only point back to this website. Anything else
// (including a caller-supplied foreign domain) falls back to the live site.
// Every origin here must also be in the auth Redirect URLs list, otherwise the
// reset link silently lands on the home page instead of /reset-password.
export const PRIMARY_SITE_ORIGIN = "https://vinayakpaints.lovable.app";
const ALLOWED_RESET_ORIGINS = new Set([
  PRIMARY_SITE_ORIGIN,
  "https://id-preview--c60739e8-3b41-5c7d-a487-44a868a15379.lovable.app",
  "https://project--c60739e8-3b41-5c7d-a487-44a868a15379.lovable.app",
  "https://c60739e8-3b41-5c7d-a487-44a868a15379.lovableproject.com",
]);

export function safeResetOrigin(origin: string): string {
  try {
    const u = new URL(origin);
    if (ALLOWED_RESET_ORIGINS.has(u.origin)) return u.origin;
  } catch {
    /* fall through */
  }
  return PRIMARY_SITE_ORIGIN;
}

/** Returns an error message (Hinglish) or null when the new password is acceptable. */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Password kam se kam ${MIN_PASSWORD_LENGTH} characters ka hona chahiye.`;
  if (password.length > 72) return "Password 72 characters se zyada nahi ho sakta.";
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return "Password mein letters aur numbers dono hone chahiye.";
  if (password !== confirm) return "Dono password match nahi kar rahe.";
  return null;
}

/** Recovery sessions (opened from a reset email) are valid for setting a new password for 1 hour. */
export const RECOVERY_WINDOW_SECONDS = 3600;

/**
 * Every new reset email cancels the previous link. To stop repeated taps on
 * "Reset link bhejein" from killing the link that is already on its way, a new
 * email is only sent once this many seconds have passed since the last one.
 */
export const RESET_COOLDOWN_SECONDS = 600;

export function isResetCooldownActive(lastSentAt: string | null | undefined, nowMs: number): boolean {
  if (!lastSentAt) return false;
  const sent = Date.parse(lastSentAt);
  if (Number.isNaN(sent)) return false;
  return nowMs - sent < RESET_COOLDOWN_SECONDS * 1000;
}

/** Owner dashboard access lifetime: 12 hours normally, 30 days with "Remember me". */
export const OWNER_SESSION_HOURS = 12;
export const OWNER_SESSION_HOURS_REMEMBER = 30 * 24;

export function ownerSessionHours(remember: boolean): number {
  return remember ? OWNER_SESSION_HOURS_REMEMBER : OWNER_SESSION_HOURS;
}

/**
 * Sign-in methods that come only from an emailed link. With the implicit link
 * flow the auth server records a reset-link sign-in as "otp" (not "recovery"),
 * so both must be accepted. Password logins ("password") never qualify.
 */
export const EMAIL_LINK_AMR_METHODS = ["recovery", "otp"] as const;

export function isEmailLinkMethod(method: unknown): boolean {
  return typeof method === "string" && (EMAIL_LINK_AMR_METHODS as readonly string[]).includes(method);
}

export function isFreshRecoverySession(amr: unknown, nowSeconds: number): boolean {
  if (!Array.isArray(amr)) return false;
  return amr.some((a) => {
    const m = a as { method?: unknown; timestamp?: unknown };
    return isEmailLinkMethod(m?.method) && typeof m.timestamp === "number" && nowSeconds - m.timestamp <= RECOVERY_WINDOW_SECONDS && m.timestamp <= nowSeconds + 60;
  });
}
