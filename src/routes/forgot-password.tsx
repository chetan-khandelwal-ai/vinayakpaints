import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, MailCheck, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError, OwnerAuthShell } from "@/components/site/OwnerAuthShell";
import { requestOwnerPasswordReset } from "@/lib/owner-auth.functions";

export const Route = createFileRoute("/forgot-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Forgot Password — Vinayak Owner" },
      { name: "description", content: "Owner password reset link registered email par mangwayein." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Forgot Password — Vinayak Owner" },
      { property: "og:description", content: "Owner password reset link registered email par mangwayein." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const requestReset = useServerFn(requestOwnerPasswordReset);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await requestReset({ data: { email, origin: window.location.origin } });
      setSent(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kuch gadbad ho gayi. Dobara try karein.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <OwnerAuthShell title="Forgot Password" subtitle="Registered email par secure reset link bheja jayega" back="/owner-panel">
      <FormError message={error} />
      {sent ? (
        <div className="mt-6 space-y-4">
          <div className="flex gap-3 rounded-xl bg-success/10 px-4 py-3 text-sm font-medium text-success">
            <MailCheck className="h-5 w-5 shrink-0" /> {sent}
          </div>
          <p className="text-xs text-muted-foreground">Link sirf ek baar kaam karega aur kuch samay baad expire ho jayega.</p>
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link to="/owner-panel">Login page par wapas</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Registered Email Address</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 text-base" required />
          </div>
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy || !email.includes("@")}>
            {busy ? <Loader2 className="animate-spin" /> : <Send />} Reset link bhejein
          </Button>
        </form>
      )}
    </OwnerAuthShell>
  );
}
