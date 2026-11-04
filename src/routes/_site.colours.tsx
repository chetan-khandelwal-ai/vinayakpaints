import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Copy, MessageCircle, Palette, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PageHero } from "@/components/site/Section";
import { AvailabilityBadge } from "@/components/site/AvailabilityBadge";
import type { ColourShade } from "@/lib/catalog.functions";
import { coloursQuery, shopQuery } from "@/lib/queries";
import { getStoredRole, whatsappLink } from "@/lib/shop";
import { cn } from "@/lib/utils";

export const FAMILIES: { key: string; label: string; hex: string }[] = [
  { key: "white", label: "White / Off-white", hex: "#F1ECE1" },
  { key: "neutral", label: "Neutral", hex: "#D8CBB3" },
  { key: "grey", label: "Grey", hex: "#9DA3A6" },
  { key: "black", label: "Black", hex: "#0A0A0D" },
  { key: "yellow", label: "Yellow / Beige", hex: "#F6B600" },
  { key: "orange", label: "Orange", hex: "#E75B12" },
  { key: "red", label: "Red", hex: "#BB1E10" },
  { key: "pink", label: "Pink", hex: "#D8A0A6" },
  { key: "purple", label: "Purple", hex: "#6C6894" },
  { key: "blue", label: "Blue", hex: "#2271B3" },
  { key: "green", label: "Green", hex: "#48A43F" },
  { key: "brown", label: "Brown", hex: "#5A3826" },
];

export const Route = createFileRoute("/_site/colours")({
  loader: ({ context }) => context.queryClient.ensureQueryData(coloursQuery()),
  head: () => ({
    meta: [
      { title: "Colour Catalogue — Shades & Codes | Vinayak Paints, Alwar" },
      { name: "description", content: "Shade naam, code ya colour family se search karein. RAL standard shades aur dukaan ke brand shades — WhatsApp par enquire karein." },
      { property: "og:title", content: "Colour Catalogue — Vinayak Paints & Hardware" },
      { property: "og:description", content: "Searchable shade catalogue: naam, code, colour family aur matching products." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ColoursPage,
});

function ColoursPage() {
  const { data: shades } = useSuspenseQuery(coloursQuery());
  const { data: shop } = useSuspenseQuery(shopQuery());
  const [q, setQ] = useState("");
  const [family, setFamily] = useState<string | null>(null);
  const [collection, setCollection] = useState<string | null>(null);
  const [open, setOpen] = useState<ColourShade | null>(null);

  const collections = useMemo(() => [...new Set(shades.map((s) => s.collection))].sort(), [shades]);
  const presentFamilies = useMemo(() => new Set(shades.map((s) => s.family)), [shades]);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase().replace(/\s+/g, " ");
    return shades.filter(
      (s) =>
        (!family || s.family === family) &&
        (!collection || s.collection === collection) &&
        (!term ||
          s.name.toLowerCase().includes(term) ||
          s.code.toLowerCase().includes(term) ||
          s.code.toLowerCase().replace(/\s/g, "").includes(term.replace(/\s/g, "")) ||
          s.hex.toLowerCase().includes(term) ||
          (s.brand?.name.toLowerCase().includes(term) ?? false)),
    );
  }, [shades, q, family, collection]);

  return (
    <>
      <PageHero eyebrow="Colour Catalogue" title="Apna rang chuniye" subtitle="Shade ka naam, code (jaise RAL 5015) ya colour family se dhoondhein. Pasand aaye to WhatsApp par poochhein." />
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Shade naam, code ya brand search karein…" className="h-12 pl-10 text-base" aria-label="Shade search" />
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Colour family">
          <FamilyChip active={!family} onClick={() => setFamily(null)} label="Sabhi" />
          {FAMILIES.filter((f) => presentFamilies.has(f.key)).map((f) => (
            <FamilyChip key={f.key} active={family === f.key} onClick={() => setFamily(family === f.key ? null : f.key)} label={f.label} hex={f.hex} />
          ))}
        </div>
        {collections.length > 1 && (
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Shade collection">
            <FamilyChip active={!collection} onClick={() => setCollection(null)} label="Sabhi collections" />
            {collections.map((c) => (
              <FamilyChip key={c} active={collection === c} onClick={() => setCollection(collection === c ? null : c)} label={c} />
            ))}
          </div>
        )}

        <p className="mt-4 text-sm text-muted-foreground">{filtered.length} shades mile</p>

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
            Koi shade nahi mila. Doosra naam ya code try karein, ya WhatsApp par poochhein.
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filtered.map((s) => (
              <li key={s.id}>
                <button onClick={() => setOpen(s)} className="group w-full overflow-hidden rounded-2xl border border-border bg-card text-left shadow-card transition-transform hover:-translate-y-0.5">
                  <div className="h-24 w-full border-b border-border sm:h-28" style={{ backgroundColor: s.hex }} aria-hidden />
                  <div className="p-3">
                    <div className="truncate text-sm font-bold text-navy">{s.name}</div>
                    <div className="truncate text-xs text-muted-foreground">{s.code}{s.brand ? ` · ${s.brand.name}` : ""}</div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-8 text-xs text-muted-foreground">
          Screen par rang thoda alag dikh sakta hai. Asli shade card dukaan par dekhein. RAL shades international standard codes hain — enamel aur metal paint mein kaam aate hain.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="gold"><Link to="/paint-advisor"><Palette /> Kitna paint lagega? Paint Advisor</Link></Button>
        </div>
      </section>

      <ShadeDialog shade={open} onClose={() => setOpen(null)} whatsapp={shop.whatsapp} />
    </>
  );
}

function FamilyChip({ active, onClick, label, hex }: { active: boolean; onClick: () => void; label: string; hex?: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
        active ? "border-navy bg-navy text-navy-foreground" : "border-border bg-card text-foreground hover:border-gold",
      )}
    >
      {hex && <span className="h-4 w-4 rounded-full border border-border" style={{ backgroundColor: hex }} aria-hidden />}
      {label}
    </button>
  );
}

function ShadeDialog({ shade, onClose, whatsapp }: { shade: ColourShade | null; onClose: () => void; whatsapp: string }) {
  const [copied, setCopied] = useState(false);
  if (!shade) return null;
  const role = getStoredRole();
  const msg = `Namaste! Mujhe ye shade chahiye: ${shade.name} (${shade.code})${shade.brand ? `, ${shade.brand.name}` : ""}${shade.product ? ` — product: ${shade.product.name}` : ""}.${role === "painter" ? " (Painter enquiry)" : ""} Kripya rate aur availability batayein.`;
  return (
    <Dialog open={!!shade} onOpenChange={(o) => !o && (onClose(), setCopied(false))}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-md rounded-2xl p-0 overflow-hidden">
        <div className="h-40 w-full" style={{ backgroundColor: shade.hex }} aria-hidden />
        <div className="space-y-4 p-5">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl text-navy">{shade.name}</DialogTitle>
            <DialogDescription>{shade.collection}{shade.brand ? ` · ${shade.brand.name}` : ""}</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-muted p-3"><dt className="text-xs text-muted-foreground">Shade code</dt><dd className="font-bold text-navy">{shade.code}</dd></div>
            <div className="rounded-xl bg-muted p-3"><dt className="text-xs text-muted-foreground">Screen colour</dt><dd className="font-bold uppercase text-navy">{shade.hex}</dd></div>
          </dl>
          {shade.notes && <p className="text-sm text-muted-foreground">{shade.notes}</p>}
          {shade.product && (
            <div className="rounded-xl border border-border p-3">
              <div className="text-xs text-muted-foreground">Is shade mein milta hai</div>
              <Link to="/products/$slug" params={{ slug: shade.product.slug }} className="font-bold text-navy hover:text-gold" onClick={onClose}>
                {shade.product.name}{shade.product.brand ? ` — ${shade.product.brand.name}` : ""}
              </Link>
              <div className="mt-1"><AvailabilityBadge status={shade.product.availability} /></div>
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="whatsapp" className="flex-1" onClick={() => window.open(whatsappLink(msg, whatsapp), "_blank", "noopener")}>
              <MessageCircle /> Enquire for Price
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={async () => {
                try { await navigator.clipboard.writeText(`${shade.name} ${shade.code}`); setCopied(true); } catch { /* ignore */ }
              }}
            >
              {copied ? <Check /> : <Copy />} {copied ? "Copy ho gaya" : "Code copy karein"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
