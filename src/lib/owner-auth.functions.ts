import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { MIN_PASSWORD_LENGTH, OWNER_EMAIL, isOwnerEmail, isOwnerIdentity, safeResetOrigin } from "./owner-auth-rules";

// Owner login = phone + email + password, all checked on the server.
// Passwords are stored (hashed) only by Cloud Auth. After a successful check the
// server binds the new session in owner_sessions; database policies (is_owner)
// only grant admin rights to such bound sessions, so signing in with the
// password alone (skipping the phone check) never unlocks the dashboard.

const OWNER_SESSION_HOURS = 12;
const DENIED = "Phone number, email ya password galat hai. Access denied.";
const RESET_SENT = "Agar ye email owner account se registered hai, to password reset link bhej diya gaya hai. Apna inbox (aur spam folder) check karein.";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function publicAuthClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false, flowType: "implicit" },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

async function rateLimit(kind: string, key: string, max: number, windowMinutes: number) {
  const sb = await admin();
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();
  const { count } = await sb
    .from("otp_rate_events")
    .select("id", { count: "exact", head: true })
    .eq("kind", kind)
    .eq("key", key)
    .gte("created_at", since);
  if ((count ?? 0) >= max) {
    throw new Error("Bahut zyada koshish ho gayi. Kripya 15 minute baad dobara try karein.");
  }
  await sb.from("otp_rate_events").insert({ kind, key });
}

function jwtSessionId(token: string): string | null {
  try {
    const part = token.split(".")[1] ?? "";
    const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof json.session_id === "string" ? json.session_id : null;
  } catch {
    return null;
  }
}

async function ensureOwnerAccount() {
  const sb = await admin();
  // The existing admin account is reused (never duplicated). If the authorized
  // email was changed in owner-auth-rules, move that same account to it.
  const { data: roles } = await sb.from("user_roles").select("user_id").eq("role", "admin").limit(1);
  const adminId = roles?.[0]?.user_id;
  if (adminId) {
    const { data: found } = await sb.auth.admin.getUserById(adminId);
    const user = found?.user;
    if (user) {
      if (user.email?.toLowerCase() === OWNER_EMAIL) return user;
      const { data: moved, error } = await sb.auth.admin.updateUserById(user.id, { email: OWNER_EMAIL, email_confirm: true });
      if (error || !moved.user) throw new Error("Owner email update nahi ho paya.");
      return moved.user;
    }
  }
  const { data: list } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
  let user = list?.users.find((u) => u.email?.toLowerCase() === OWNER_EMAIL);
  if (!user) {
    const { data: created, error } = await sb.auth.admin.createUser({
      email: OWNER_EMAIL,
      email_confirm: true,
      user_metadata: { full_name: "Nemi Chand Gupta" },
    });
    if (error || !created.user) throw new Error("Owner account set up nahi ho paya.");
    user = created.user;
  }
  await sb.from("user_roles").upsert({ user_id: user.id, role: "admin" }, { onConflict: "user_id,role" });
  return user;
}

export const ownerPasswordLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { phone: string; email: string; password: string }) => ({
    phone: String(input?.phone ?? "").slice(0, 20),
    email: String(input?.email ?? "").trim().toLowerCase().slice(0, 200),
    password: String(input?.password ?? "").slice(0, 200),
  }))
  .handler(async ({ data }) => {
    await rateLimit("login_global", "all", 60, 15);
    await rateLimit("login", "owner", 10, 15);
    if (!isOwnerIdentity(data.phone, data.email) || data.password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(DENIED);
    }

    const client = publicAuthClient();
    const { data: auth, error } = await client.auth.signInWithPassword({ email: OWNER_EMAIL, password: data.password });
    if (error || !auth.session || auth.user?.email?.toLowerCase() !== OWNER_EMAIL) throw new Error(DENIED);

    const sessionId = jwtSessionId(auth.session.access_token);
    if (!sessionId) throw new Error("Session invalid hai. Dobara try karein.");

    const { data: isAdmin } = await client.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
    if (!isAdmin) throw new Error(DENIED);

    const sb = await admin();
    const { error: bindErr } = await sb.from("owner_sessions").upsert({
      session_id: sessionId,
      user_id: auth.user.id,
      expires_at: new Date(Date.now() + OWNER_SESSION_HOURS * 3600_000).toISOString(),
    });
    if (bindErr) throw new Error("Owner session save nahi ho paya.");

    return { access_token: auth.session.access_token, refresh_token: auth.session.refresh_token };
  });

/** Sends a reset link only to the authorized email; always answers the same way. */
export const requestOwnerPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((input: { email: string; origin: string }) => ({
    email: String(input?.email ?? "").trim().toLowerCase().slice(0, 200),
    origin: String(input?.origin ?? "").slice(0, 200),
  }))
  .handler(async ({ data }) => {
    await rateLimit("reset_global", "all", 20, 60);
    if (!isOwnerEmail(data.email)) return { message: RESET_SENT };
    await rateLimit("reset", "owner", 5, 60);

    // Only this website's own addresses are allowed as the reset-link target.
    const origin = safeResetOrigin(data.origin);

    await ensureOwnerAccount();
    const { error } = await publicAuthClient().auth.resetPasswordForEmail(OWNER_EMAIL, {
      redirectTo: `${origin}/reset-password`,
    });
    if (error) {
      console.error("Password reset email failed:", error.status, error.message);
      if (error.status === 429) throw new Error("Bahut zyada emails bheje gaye. Thodi der baad try karein.");
      throw new Error("Reset email abhi nahi bhej paaye. Thodi der baad try karein.");
    }
    return { message: RESET_SENT };
  });

/** After a password change: drop every admin session of this owner. */
export const revokeOwnerSessions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = await admin();
    await sb.from("owner_sessions").delete().eq("user_id", context.userId);
    return { ok: true };
  });

export const endOwnerSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const claims = context.claims as { session_id?: string };
    if (claims.session_id) {
      const sb = await admin();
      await sb.from("owner_sessions").delete().eq("session_id", claims.session_id).eq("user_id", context.userId);
    }
    return { ok: true };
  });
