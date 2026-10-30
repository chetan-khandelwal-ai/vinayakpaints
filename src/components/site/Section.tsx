import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, subtitle, align = "left", tone = "dark" }: { eyebrow?: string | undefined; title: string; subtitle?: string | undefined; align?: "left" | "center"; tone?: "dark" | "light" }) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold">{eyebrow}</div>}
      <h2 className={cn("mt-2 text-3xl font-semibold sm:text-4xl", tone === "light" ? "text-navy-foreground" : "text-navy")}>{title}</h2>
      <div className={cn("gold-rule mt-4", align === "center" && "mx-auto")} />
      {subtitle && <p className={cn("mt-4 text-base", tone === "light" ? "text-navy-foreground/75" : "text-muted-foreground")}>{subtitle}</p>}
    </div>
  );
}

export function PageHero({ eyebrow, title, subtitle, children }: { eyebrow?: string | undefined; title: string; subtitle?: string | undefined; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-gradient-navy text-navy-foreground">
      <div className="pattern-dots absolute inset-0 opacity-50" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        {eyebrow && <div className="animate-rise text-xs font-bold uppercase tracking-[0.25em] text-gold">{eyebrow}</div>}
        <h1 className="animate-rise mt-3 max-w-3xl text-4xl font-semibold sm:text-5xl">{title}</h1>
        {subtitle && <p className="animate-rise mt-4 max-w-2xl text-navy-foreground/80">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
