// Browser-side "Remember me" handling for the owner login.
// Only a yes/no preference is stored here — never the password or any token.
// Without "Remember me" the session ends when the browser/tab is closed
// (sessionStorage marker disappears), while page refreshes keep it.

const REMEMBER_KEY = "vp_owner_remember";
const TAB_KEY = "vp_owner_tab";

export function markOwnerLogin(remember: boolean) {
  try {
    localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
    sessionStorage.setItem(TAB_KEY, "1");
  } catch {
    /* storage unavailable */
  }
}

export function clearOwnerLoginMarks() {
  try {
    localStorage.removeItem(REMEMBER_KEY);
    sessionStorage.removeItem(TAB_KEY);
  } catch {
    /* ignore */
  }
}

/** True when the owner chose not to be remembered and the browser was closed since login. */
export function ownerSessionShouldEnd(): boolean {
  try {
    return localStorage.getItem(REMEMBER_KEY) === "0" && sessionStorage.getItem(TAB_KEY) !== "1";
  } catch {
    return false;
  }
}

/** Reads the recovery timestamp (seconds) from an access token, if it came from a reset link. */
export function recoveryTimestamp(accessToken: string): number | null {
  try {
    const part = accessToken.split(".")[1] ?? "";
    const claims = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as { amr?: { method?: string; timestamp?: number }[] };
    // Reset-link sign-ins are recorded as "otp" by the auth server (implicit flow).
    const r = claims.amr?.find((a) => a.method === "recovery" || a.method === "otp");
    return typeof r?.timestamp === "number" ? r.timestamp : null;
  } catch {
    return null;
  }
}
