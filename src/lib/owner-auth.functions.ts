import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeIndianPhone } from "./shop";

// Two-step owner login.
// Step 1: SMS OTP to the authorized mobile (Twilio Verify, checked on the server).
//         On success the server issues a one-time, short-lived nonce (only its hash is stored).
// Step 2: Email OTP via Cloud Auth to the authorized email -> real auth session.
// Bind:   The signed-in session + unused nonce are bound in owner_sessions.
//         Database policies (is_owner) only grant admin rights to such bound sessions.

const OWNER_PHONE = "+919001455177";
const OWNER_EMAIL = "nemirawat@gmail.com";
const NONCE_TTL_MIN = 15;
const OWNER_SESSION_HOURS = 12;
const GATEWAY_URL = "https://connector-gateway.lovable.dev/twilio";
const VERIFY_SERVICE_NAME = "Vinayak Owner Login";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function sha256(input: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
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
    throw new Error("Bahut zyada koshish ho gayi. Kripya kuch der baad dobara try karein.");
  }
  await sb.from("otp_rate_events").insert({ kind, key });
}

function twilioHeaders() {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const twilioKey = process.env["TWILIO_API_KEY"];
  if (!lovableKey || !twilioKey) {
    throw new Error("SMS service abhi connect nahi hai. Kripya Twilio connection set karein.");
  }
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": twilioKey,
    "Content-Type": "application/x-www-form-urlencoded",
  };
}

let cachedServiceSid: string | undefined;
async function verifyServiceSid(): Promise<string> {
  const fromEnv = process.env["TWILIO_VERIFY_SERVICE_SID"];
  if (fromEnv) return fromEnv;
  if (cachedServiceSid) return cachedServiceSid;
  const headers = twilioHeaders();
  const list = await fetch(`${GATEWAY_URL}/verify/v2/Services?PageSize=50`, { headers });
  if (!list.ok) {
    const body = await list.text();
    console.error(`Twilio list services failed [${list.status}]: ${body}`);
    throw new Error("SMS service se connect nahi ho paya.");
  }
  const json = (await list.json()) as { services?: { sid: string; friendly_name: string }[] };
  const found = json.services?.find((s) => s.friendly_name === VERIFY_SERVICE_NAME);
  if (found) return (cachedServiceSid = found.sid);
  const created = await fetch(`${GATEWAY_URL}/verify/v2/Services`, {
    method: "POST",
    headers,
    body: new URLSearchParams({ FriendlyName: VERIFY_SERVICE_NAME, CodeLength: "6" }),
  });
  if (!created.ok) {
    const body = await created.text();
    console.error(`Twilio create service failed [${created.status}]: ${body}`);
    throw new Error("SMS service set up nahi ho paya.");
  }
  const svc = (await created.json()) as { sid: string };
  return (cachedServiceSid = svc.sid);
}

const DENIED = "Ye mobile number owner account se registered nahi hai. Access denied.";

export const sendOwnerPhoneOtp = createServerFn({ method: "POST" })
  .inputValidator((input: { phone: string }) => ({ phone: String(input?.phone ?? "").slice(0, 20) }))
  .handler(async ({ data }) => {
    const phone = normalizeIndianPhone(data.phone);
    await rateLimit("sms_send_global", "all", 30, 60);
    if (phone !== OWNER_PHONE) throw new Error(DENIED);
    await rateLimit("sms_send", phone, 5, 15);
    const sid = await verifyServiceSid();
    const res = await fetch(`${GATEWAY_URL}/verify/v2/Services/${sid}/Verifications`, {
      method: "POST",
      headers: twilioHeaders(),
      body: new URLSearchParams({ To: phone, Channel: "sms" }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Twilio send OTP failed [${res.status}]: ${body}`);
      throw new Error("OTP SMS nahi bhej paaye. Kripya thodi der baad try karein.");
    }
    return { ok: true };
  });

export const verifyOwnerPhoneOtp = createServerFn({ method: "POST" })
  .inputValidator((input: { phone: string; code: string }) => ({
    phone: String(input?.phone ?? "").slice(0, 20),
    code: String(input?.code ?? "").replace(/\D/g, "").slice(0, 10),
  }))
  .handler(async ({ data }) => {
    const phone = normalizeIndianPhone(data.phone);
    if (phone !== OWNER_PHONE) throw new Error(DENIED);
    if (data.code.length < 4) throw new Error("Sahi OTP daalein.");
    await rateLimit("sms_verify", phone, 8, 15);
    const sid = await verifyServiceSid();
    const res = await fetch(`${GATEWAY_URL}/verify/v2/Services/${sid}/VerificationCheck`, {
      method: "POST",
      headers: twilioHeaders(),
      body: new URLSearchParams({ To: phone, Code: data.code }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Twilio verify failed [${res.status}]: ${body}`);
      throw new Error("OTP galat hai ya expire ho gaya hai.");
    }
    const json = (await res.json()) as { status?: string };
    if (json.status !== "approved") throw new Error("OTP galat hai ya expire ho gaya hai.");

    const nonce = randomToken();
    const sb = await admin();
    const { error } = await sb.from("phone_verifications").insert({
      nonce_hash: await sha256(nonce),
      phone,
      expires_at: new Date(Date.now() + NONCE_TTL_MIN * 60_000).toISOString(),
    });
    if (error) throw new Error("Verification save nahi ho paya.");
    return { nonce };
  });

async function loadValidNonce(nonce: string) {
  if (!/^[a-f0-9]{64}$/.test(nonce)) return null;
  const sb = await admin();
  const { data } = await sb
    .from("phone_verifications")
    .select("*")
    .eq("nonce_hash", await sha256(nonce))
    .maybeSingle();
  if (!data || data.used_at || new Date(data.expires_at) < new Date() || data.phone !== OWNER_PHONE) return null;
  return data;
}

/** After phone is verified: check the email and make sure the owner account exists (never public signup). */
export const prepareOwnerEmail = createServerFn({ method: "POST" })
  .inputValidator((input: { nonce: string; email: string }) => ({
    nonce: String(input?.nonce ?? ""),
    email: String(input?.email ?? "").trim().toLowerCase().slice(0, 200),
  }))
  .handler(async ({ data }) => {
    await rateLimit("email_prepare", "owner", 10, 15);
    const verification = await loadValidNonce(data.nonce);
    if (!verification) throw new Error("Mobile verification expire ho gaya. Kripya dobara shuru karein.");
    if (data.email !== OWNER_EMAIL) throw new Error("Ye email owner account se registered nahi hai. Access denied.");

    const sb = await admin();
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
    return { ok: true };
  });

/** Final step: bind the email-verified session to the phone verification. */
export const bindOwnerSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { nonce: string }) => ({ nonce: String(input?.nonce ?? "") }))
  .handler(async ({ data, context }) => {
    const claims = context.claims as { email?: string; session_id?: string };
    if (claims.email?.toLowerCase() !== OWNER_EMAIL) throw new Error("Access denied.");
    if (!claims.session_id) throw new Error("Session invalid hai.");
    const verification = await loadValidNonce(data.nonce);
    if (!verification) throw new Error("Mobile verification expire ho gaya. Kripya dobara login karein.");

    const sb = await admin();
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Access denied.");

    const { error: useErr, count } = await sb
      .from("phone_verifications")
      .update({ used_at: new Date().toISOString() }, { count: "exact" })
      .eq("id", verification.id)
      .is("used_at", null);
    if (useErr || count !== 1) throw new Error("Verification pehle hi use ho chuka hai.");

    const { error } = await sb.from("owner_sessions").upsert({
      session_id: claims.session_id,
      user_id: context.userId,
      expires_at: new Date(Date.now() + OWNER_SESSION_HOURS * 3600_000).toISOString(),
    });
    if (error) throw new Error("Owner session save nahi ho paya.");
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
