import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, CheckCircle2, Loader2, Mail, ShieldCheck, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";
import { supabase } from "@/integrations/supabase/client";
import {
  bindOwnerSession,
  prepareOwnerEmail,
  sendOwnerPhoneOtp,
  verifyOwnerPhoneOtp,
} from "@/lib/owner-auth.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Owner Login — Vinayak Paints & Hardware" },
      { name: "description", content: "Owner ke liye secure 2-step login." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Owner Login — Vinayak Paints & Hardware" },
      { property: "og:description", content: "Owner ke liye secure 2-step login." },
    ],
  }),
  component: OwnerLogin,
});

const NONCE_KEY = "vinayak_owner_phone_proof";
type Step = "phone" | "phoneOtp" | "email" | "emailOtp" | "binding";

function errMsg(e: unknown) {
  return e instanceof Error ? e.message : "Kuch gadbad ho gayi. Dobara try karein.";
}

function OwnerLogin() {
  const navigate = useNavigate();
  const sendPhone = useServerFn(sendOwnerPhoneOtp);
  const verifyPhone = useServerFn(verifyOwnerPhoneOtp);
  const prepareEmail = useServerFn(prepareOwnerEmail);
  const bind = useServerFn(bindOwnerSession);

  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Already an owner, or returning from the email link with phone proof in this tab.
  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;
      const { data: owner } = await supabase.rpc("is_owner");
      if (owner) return navigate({ to: "/admin", replace: true });
      const nonce = sessionStorage.getItem(NONCE_KEY);
      if (nonce) await finish(nonce);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function finish(nonce: string) {
    setStep("binding");
    try {
      await bind({ data: { nonce } });
      sessionStorage.removeItem(NONCE_KEY);
      navigate({ to: "/admin", replace: true });
    } catch (e) {
      sessionStorage.removeItem(NONCE_KEY);
      await supabase.auth.signOut();
      setError(errMsg(e));
      setStep("phone");
    }
  }

  const onSendPhone = (e?: React.FormEvent) => {
    e?.preventDefault();
    run(async () => {
      await sendPhone({ data: { phone } });
      setCode("");
      setStep("phoneOtp");
      setCooldown(45);
    });
  };

  const onVerifyPhone = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { nonce } = await verifyPhone({ data: { phone, code } });
      sessionStorage.setItem(NONCE_KEY, nonce);
      setCode("");
      setStep("email");
    });
  };

  const onSendEmail = (e?: React.FormEvent) => {
    e?.preventDefault();
    run(async () => {
      const nonce = sessionStorage.getItem(NONCE_KEY);
      if (!nonce) {
        setStep("phone");
        throw new Error("Mobile verification nahi mila. Kripya dobara shuru karein.");
      }
      await prepareEmail({ data: { nonce, email } });
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth` },
      });
      if (error) throw new Error(error.status === 429 ? "Bahut zyada koshish. Thodi der baad try karein." : "Email OTP nahi bhej paaye.");
      setCode("");
      setStep("emailOtp");
      setCooldown(60);
    });
  };

  const onVerifyEmail = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: "email" });
      if (error) throw new Error("Email OTP galat hai ya expire ho gaya hai.");
      const nonce = sessionStorage.getItem(NONCE_KEY);
      if (!nonce) throw new Error("Mobile verification nahi mila. Dobara shuru karein.");
      await finish(nonce);
    });
  };

  const stepIndex = step === "phone" || step === "phoneOtp" ? 0 : 1;

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-navy px-4 py-10">
      <div className="pattern-dots absolute inset-0 opacity-40" aria-hidden />
      <div className="relative w-full max-w-md">
        <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-navy-foreground/70 hover:text-gold">
          <ArrowLeft className="h-4 w-4" /> Wapas
        </Link>
        <div className="animate-rise rounded-3xl bg-card p-6 shadow-elevated sm:p-8">
          <Logo />
          <div className="mt-6 flex items-center gap-2 text-navy">
            <ShieldCheck className="h-5 w-5 text-gold" />
            <h1 className="text-2xl font-semibold">Owner Login</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Secure 2-step verification: mobile OTP + email OTP</p>

          <ol className="mt-6 grid grid-cols-2 gap-2">
            {[{ Icon: Smartphone, label: "Mobile OTP" }, { Icon: Mail, label: "Email OTP" }].map(({ Icon, label }, i) => (
              <li key={label} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold", i === stepIndex ? "border-gold bg-gold-soft text-navy" : i < stepIndex ? "border-success/40 text-success" : "border-border text-muted-foreground")}>
                {i < stepIndex ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />} Step {i + 1}: {label}
              </li>
            ))}
          </ol>

          {error && <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</div>}

          {step === "phone" && (
            <form onSubmit={onSendPhone} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone">Registered mobile number</Label>
                <div className="flex">
                  <span className="grid place-items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm font-semibold">+91</span>
                  <Input id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 rounded-l-none text-base" placeholder="10-digit mobile" required />
                </div>
              </div>
              <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || phone.replace(/\D/g, "").length < 10}>
                {busy && <Loader2 className="animate-spin" />} SMS OTP bhejein
              </Button>
            </form>
          )}

          {step === "phoneOtp" && (
            <form onSubmit={onVerifyPhone} className="mt-6 space-y-4">
              <p className="text-sm text-muted-foreground">Registered mobile par SMS se 6-digit OTP bheja gaya hai.</p>
              <OtpInput value={code} onChange={setCode} id="phone-otp" />
              <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || code.length < 6}>
                {busy && <Loader2 className="animate-spin" />} Mobile OTP verify karein
              </Button>
              <div className="flex justify-between text-sm">
                <button type="button" className="font-semibold text-muted-foreground hover:text-navy" onClick={() => { setStep("phone"); setError(null); }}>Number badlein</button>
                <button type="button" className="font-semibold text-navy disabled:text-muted-foreground" disabled={cooldown > 0 || busy} onClick={() => onSendPhone()}>
                  {cooldown > 0 ? `Dobara bhejein (${cooldown}s)` : "OTP dobara bhejein"}
                </button>
              </div>
            </form>
          )}

          {step === "email" && (
            <form onSubmit={onSendEmail} className="mt-6 space-y-4">
              <div className="rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success">Mobile verify ho gaya ✓</div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Registered email address</Label>
                <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 text-base" required />
              </div>
              <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || !email.includes("@")}>
                {busy && <Loader2 className="animate-spin" />} Email OTP bhejein
              </Button>
            </form>
          )}

          {step === "emailOtp" && (
            <form onSubmit={onVerifyEmail} className="mt-6 space-y-4">
              <p className="text-sm text-muted-foreground">Registered email par code bheja gaya hai. Code yahan daalein — ya email mein aaye login link ko isi browser mein kholein.</p>
              <OtpInput value={code} onChange={setCode} id="email-otp" max={8} />
              <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || code.length < 6}>
                {busy && <Loader2 className="animate-spin" />} Email OTP verify karein
              </Button>
              <div className="flex justify-end text-sm">
                <button type="button" className="font-semibold text-navy disabled:text-muted-foreground" disabled={cooldown > 0 || busy} onClick={() => onSendEmail()}>
                  {cooldown > 0 ? `Dobara bhejein (${cooldown}s)` : "Code dobara bhejein"}
                </button>
              </div>
            </form>
          )}

          {step === "binding" && (
            <div className="mt-8 flex items-center gap-3 text-navy">
              <Loader2 className="h-5 w-5 animate-spin text-gold" /> Dashboard khul raha hai…
            </div>
          )}
        </div>
        <p className="mt-6 text-center text-xs text-navy-foreground/60">Ye login sirf dukaan ke registered owner ke liye hai.</p>
      </div>
    </main>
  );
}

function OtpInput({ value, onChange, id, max = 6 }: { value: string; onChange: (v: string) => void; id: string; max?: number }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>OTP</Label>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={max}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, max))}
        className="h-14 text-center text-2xl font-bold tracking-[0.5em]"
        required
      />
    </div>
  );
}
