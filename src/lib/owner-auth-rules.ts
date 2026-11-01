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
    if (u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1")) return u.origin;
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

export function isFreshRecoverySession(amr: unknown, nowSeconds: number): boolean {
  if (!Array.isArray(amr)) return false;
  return amr.some((a) => {
    const m = a as { method?: unknown; timestamp?: unknown };
    return m?.method === "recovery" && typeof m.timestamp === "number" && nowSeconds - m.timestamp <= RECOVERY_WINDOW_SECONDS && m.timestamp <= nowSeconds + 60;
  });
}
