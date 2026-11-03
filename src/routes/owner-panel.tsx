import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, LogIn } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError, OwnerAuthShell, PasswordField } from "@/components/site/OwnerAuthShell";
import { supabase } from "@/integrations/supabase/client";
import { ownerPasswordLogin } from "@/lib/owner-auth.functions";
import { markOwnerLogin, ownerSessionShouldEnd } from "@/lib/owner-session-client";

export const Route = createFileRoute("/owner-panel")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Owner Login — Vinayak Paints & Hardware" },
      { name: "description", content: "Owner ke liye secure login." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Owner Login — Vinayak Paints & Hardware" },
      { property: "og:description", content: "Owner ke liye secure login." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerLogin,
});

function OwnerLogin() {
  const navigate = useNavigate();
  const login = useServerFn(ownerPasswordLogin);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already signed in as owner -> straight to the dashboard.
  useEffect(() => {
    (async () => {
      if (ownerSessionShouldEnd()) return;
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const { data: owner } = await supabase.rpc("is_owner");
      if (owner) navigate({ to: "/admin", replace: true });
    })();
  }, [navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const tokens = await login({ data: { phone, email, password, remember } });
      const { error: sessErr } = await supabase.auth.setSession(tokens);
      if (sessErr) throw new Error("Session shuru nahi ho paya. Dobara try karein.");
      markOwnerLogin(remember);
      setPassword("");
      navigate({ to: "/admin", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kuch gadbad ho gayi. Dobara try karein.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <OwnerAuthShell title="Owner Login" subtitle="Registered phone, email aur password daalein">
      <FormError message={error} />
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone Number</Label>
          <div className="flex">
            <span className="grid place-items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm font-semibold">+91</span>
            <Input id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 rounded-l-none text-base" placeholder="10-digit mobile" required />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email Address</Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 text-base" required />
        </div>
        <div>
          <PasswordField id="password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-5 w-5 accent-[hsl(var(--gold))]" />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-sm font-bold text-navy underline-offset-4 hover:text-gold hover:underline">
              Forgot Password?
            </Link>
          </div>
        </div>
        <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || phone.replace(/\D/g, "").length < 10 || !email.includes("@") || !password}>
          {busy ? <Loader2 className="animate-spin" /> : <LogIn />} Login karein
        </Button>
      </form>
      <p className="mt-5 text-xs text-muted-foreground">
        "Remember me" on rakhne par aap 30 din tak logged in rahenge (password browser mein save nahi hota). Off rakhne par browser band karte hi logout ho jayega.
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        Pehli baar login kar rahe hain? "Forgot Password?" se registered email par link mangwa kar apna password set karein.
      </p>
    </OwnerAuthShell>
  );
}
