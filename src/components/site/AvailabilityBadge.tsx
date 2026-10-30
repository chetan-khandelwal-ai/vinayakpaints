import { AVAILABILITY } from "@/lib/shop";
import { cn } from "@/lib/utils";

const TONES = {
  success: "bg-success/15 text-success border-success/30",
  warning: "bg-warning/15 text-warning border-warning/30",
  navy: "bg-secondary text-navy border-navy/20",
  muted: "bg-muted text-muted-foreground border-border",
};

export function AvailabilityBadge({ status, className }: { status: string; className?: string }) {
  const a = AVAILABILITY[status] ?? { label: "Stock mein uplabdh", tone: "success" as const };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border bg-card/95 px-2.5 py-1 text-[11px] font-bold backdrop-blur", TONES[a.tone], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {a.label}
    </span>
  );
}
