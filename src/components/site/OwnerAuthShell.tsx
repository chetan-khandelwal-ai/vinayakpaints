import { Link } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";

export function OwnerAuthShell({ title, subtitle, back = "/", children }: { title: string; subtitle: string; back?: "/" | "/owner-panel"; children: ReactNode }) {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-navy px-4 py-10">
      <div className="pattern-dots absolute inset-0 opacity-40" aria-hidden />
      <div className="relative w-full max-w-md">
        <Link to={back} className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-navy-foreground/70 hover:text-gold">
          <ArrowLeft className="h-4 w-4" /> Wapas
        </Link>
        <div className="animate-rise rounded-3xl bg-card p-6 shadow-elevated sm:p-8">
          <Logo />
          <div className="mt-6 flex items-center gap-2 text-navy">
            <ShieldCheck className="h-5 w-5 text-gold" />
            <h1 className="text-2xl font-semibold">{title}</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          {children}
        </div>
        <p className="mt-6 text-center text-xs text-navy-foreground/60">Ye login sirf dukaan ke registered owner ke liye hai.</p>
      </div>
    </main>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
      {message}
    </div>
  );
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: "current-password" | "new-password";
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 pr-12 text-base"
          maxLength={72}
          required
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground hover:text-navy"
          aria-label={show ? "Password chhupayein" : "Password dikhayein"}
          aria-pressed={show}
        >
          {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}
