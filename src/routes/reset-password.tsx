import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError, OwnerAuthShell, PasswordField } from "@/components/site/OwnerAuthShell";
import { supabase } from "@/integrations/supabase/client";
import { completeOwnerPasswordReset } from "@/lib/owner-auth.functions";
import { MIN_PASSWORD_LENGTH, isFreshRecoverySession, validateNewPassword } from "@/lib/owner-auth-rules";
import { clearOwnerLoginMarks, recoveryTimestamp } from "@/lib/owner-session-client";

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

type State = "checking" | "ready" | "invalid" | "expired" | "done";

function ResetPassword() {
  const navigate = useNavigate();
  const savePassword = useServerFn(completeOwnerPasswordReset);
  const [state, setState] = useState<State>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Read the link result before the auth client tidies the address bar.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const linkError = hash.get("error_code") || hash.get("error");
    let done = false;
    const finish = (next: State) => {
      if (done) return;
      done = true;
      setState(next);
    };
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) finish("ready");
    });
    // A link opened twice (or pre-opened by an email app) shows an error the
    // second time, even though the first opening already started a valid reset
    // session in this browser. Trust the session, not just the address bar.
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      // getSession waits until the auth client has finished reading the link,
      // so the reset session is already set up (or absent) at this point.
      const ts = s.session ? recoveryTimestamp(s.session.access_token) : null;
      if (s.session && ts !== null && isFreshRecoverySession([{ method: "recovery", timestamp: ts }], Math.floor(Date.now() / 1000))) {
        finish("ready");
      } else {
        finish(linkError ? "expired" : "invalid");
      }
    })();
    return () => data.subscription.unsubscribe();
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validateNewPassword(password, confirm);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      await savePassword({ data: { password, confirm } });
      clearOwnerLoginMarks();
      await supabase.auth.signOut({ scope: "global" });
      setPassword("");
      setConfirm("");
      setState("done");
      setTimeout(() => navigate({ to: "/owner-panel", replace: true }), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kuch gadbad ho gayi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <OwnerAuthShell title="Naya Password" subtitle={`Kam se kam ${MIN_PASSWORD_LENGTH} characters, letters + numbers`} back="/owner-panel">
      <FormError message={error} />
      {state === "checking" && (
        <div className="mt-8 flex items-center gap-3 text-navy">
          <Loader2 className="h-5 w-5 animate-spin text-gold" /> Reset link check ho raha hai…
        </div>
      )}
      {(state === "invalid" || state === "expired") && (
        <div className="mt-6 space-y-4">
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            {state === "expired"
              ? "Ye reset link expire ho gaya hai ya pehle hi use ho chuka hai. Naya link mangwayein aur sirf sabse naye email ka link kholein (purane emails ke link kaam nahi karte)."
              : "Ye page sirf password reset email ke link se khulta hai. Kripya naya reset link mangwayein."}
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
