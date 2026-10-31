import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError, OwnerAuthShell, PasswordField } from "@/components/site/OwnerAuthShell";
import { supabase } from "@/integrations/supabase/client";
import { revokeOwnerSessions } from "@/lib/owner-auth.functions";
import { MIN_PASSWORD_LENGTH, validateNewPassword } from "@/lib/owner-auth-rules";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Naya Password Set Karein — Vinayak Owner" },
      { name: "description", content: "Owner account ka naya password set karein." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Naya Password — Vinayak Owner" },
      { property: "og:description", content: "Owner account ka naya password set karein." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

type State = "checking" | "ready" | "invalid" | "done";

function isRecoverySession(token: string) {
  try {
    const part = token.split(".")[1] ?? "";
    const claims = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as { amr?: { method?: string }[] };
    return !!claims.amr?.some((a) => a.method === "recovery");
  } catch {
    return false;
  }
}

function ResetPassword() {
  const navigate = useNavigate();
  const revoke = useServerFn(revokeOwnerSessions);
  const [state, setState] = useState<State>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const isRecoveryLink = hash.get("type") === "recovery";
    if (hash.get("error") || hash.get("error_code")) {
      setState("invalid");
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) setState("ready");
    });
    // The client may already have processed the link (and cleared the URL) before
    // this listener attached; then recognise the recovery session by its token.
    const t = setTimeout(async () => {
      const { data: s } = await supabase.auth.getSession();
      const ok = !!s.session && (isRecoveryLink || isRecoverySession(s.session.access_token));
      setState((cur) => (cur !== "checking" ? cur : ok ? "ready" : "invalid"));
    }, 1500);
    return () => {
      data.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validateNewPassword(password, confirm);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      const { error: upErr } = await supabase.auth.updateUser({ password });
      if (upErr) {
        throw new Error(
          upErr.message.toLowerCase().includes("different")
            ? "Naya password purane password se alag hona chahiye."
            : upErr.message.toLowerCase().includes("weak") || upErr.message.toLowerCase().includes("pwned")
              ? "Ye password kamzor ya leak ho chuka hai. Koi aur strong password chunein."
              : "Password save nahi ho paya. Link expire ho gaya ho to dobara reset link mangwayein.",
        );
      }
      try { await revoke(); } catch { /* sessions are also revoked below */ }
      await supabase.auth.signOut({ scope: "global" });
      setPassword("");
      setConfirm("");
      setState("done");
      setTimeout(() => navigate({ to: "/auth", replace: true }), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kuch gadbad ho gayi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <OwnerAuthShell title="Naya Password" subtitle={`Kam se kam ${MIN_PASSWORD_LENGTH} characters, letters + numbers`} back="/auth">
      <FormError message={error} />
      {state === "checking" && (
        <div className="mt-8 flex items-center gap-3 text-navy">
          <Loader2 className="h-5 w-5 animate-spin text-gold" /> Reset link check ho raha hai…
        </div>
      )}
      {state === "invalid" && (
        <div className="mt-6 space-y-4">
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            Ye reset link galat hai, pehle use ho chuka hai ya expire ho gaya hai.
          </p>
          <Button asChild variant="gold" size="lg" className="w-full">
            <Link to="/forgot-password">Naya reset link mangwayein</Link>
          </Button>
        </div>
      )}
      {state === "ready" && (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <PasswordField id="new-password" label="New Password" value={password} onChange={setPassword} autoComplete="new-password" />
          <PasswordField id="confirm-password" label="Confirm New Password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || !password || !confirm}>
            {busy ? <Loader2 className="animate-spin" /> : <KeyRound />} Password save karein
          </Button>
        </form>
      )}
      {state === "done" && (
        <div className="mt-6 flex gap-3 rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success">
          <CheckCircle2 className="h-5 w-5 shrink-0" /> Password badal gaya! Ab naye password se login karein. Login page khul raha hai…
        </div>
      )}
    </OwnerAuthShell>
  );
}
