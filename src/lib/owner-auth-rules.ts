import { normalizeIndianPhone } from "./shop";

// Authorized owner identity. Not secret (both appear on the public site),
// but always re-checked on the server before any login or reset.
export const OWNER_PHONE = "+919001455177";
export const OWNER_EMAIL = "nemirawat@gmail.com";
export const MIN_PASSWORD_LENGTH = 12;

export function isOwnerIdentity(phone: string, email: string): boolean {
  return normalizeIndianPhone(phone) === OWNER_PHONE && email.trim().toLowerCase() === OWNER_EMAIL;
}

export function isOwnerEmail(email: string): boolean {
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

/** Returns an error message (Hinglish) or null when the new password is acceptable. */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Password kam se kam ${MIN_PASSWORD_LENGTH} characters ka hona chahiye.`;
  if (password.length > 72) return "Password 72 characters se zyada nahi ho sakta.";
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return "Password mein letters aur numbers dono hone chahiye.";
  if (password !== confirm) return "Dono password match nahi kar rahe.";
  return null;
}
