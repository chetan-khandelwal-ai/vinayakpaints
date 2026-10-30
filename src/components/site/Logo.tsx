import { cn } from "@/lib/utils";

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-gold shadow-gold">
        <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-navy-deep font-display text-lg font-semibold text-gold">
          V
        </span>
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn("font-display text-xl font-semibold tracking-tight", light ? "text-navy-foreground" : "text-navy")}>
          Vinayak
        </span>
        <span className={cn("mt-1 text-[9.5px] font-bold uppercase tracking-[0.28em]", light ? "text-gold" : "text-gold-foreground/70")}>
          Paints <span className="text-gold">&amp;</span> Hardware
        </span>
      </span>
    </span>
  );
}
