import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Calculator, Lightbulb, Loader2, Palette, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PageHero } from "@/components/site/Section";
import { EnquireButton } from "@/components/site/ProductCard";
import { AvailabilityBadge } from "@/components/site/AvailabilityBadge";
import { getPaintAdvice, type AdvisorResult } from "@/lib/paint-advisor.functions";
import { CONDITIONS, PAINT_TYPES, SURFACES, type Condition, type PaintType, type Surface } from "@/lib/paint-estimate";
import { shopQuery } from "@/lib/queries";
import { getStoredRole, imageUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/paint-advisor")({
  head: () => ({
    meta: [
      { title: "Paint Advisor — Kitna Paint Lagega? | Vinayak Paints, Alwar" },
      { name: "description", content: "Room ka size, surface aur paint type daalein — litre ka anumaan aur dukaan ke suitable products ki AI salah paayein." },
      { property: "og:title", content: "Paint Advisor — Vinayak Paints & Hardware" },
      { property: "og:description", content: "Painters aur customers ke liye paint quantity calculator + AI product suggestion." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdvisorPage,
});

const DEFAULT_PAINT: Record<Surface, PaintType> = {
  interior_wall: "interior_emulsion",
  exterior_wall: "exterior_emulsion",
  ceiling: "interior_emulsion",
  wood: "wood_polish",
  metal: "enamel",
};

function AdvisorPage() {
  const { data: shop } = useSuspenseQuery(shopQuery());
  const advise = useServerFn(getPaintAdvice);
  const [surface, setSurface] = useState<Surface>("interior_wall");
  const [paintType, setPaintType] = useState<PaintType>("interior_emulsion");
  const [condition, setCondition] = useState<Condition>("repaint");
  const [dims, setDims] = useState({ lengthFt: "12", widthFt: "10", heightFt: "10", doors: "1", windows: "1", customAreaSqFt: "", coats: "2" });
  const [includeCeiling, setIncludeCeiling] = useState(false);
  const [note, setNote] = useState("");
  const [role, setRole] = useState<"customer" | "painter">("customer");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AdvisorResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setRole(getStoredRole() === "painter" ? "painter" : "customer"), []);

  const usesArea = surface === "wood" || surface === "metal";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await advise({
        data: {
          surface,
          paintType,
          condition,
          lengthFt: Number(dims.lengthFt) || 0,
          widthFt: Number(dims.widthFt) || 0,
          heightFt: Number(dims.heightFt) || 0,
          doors: Number(dims.doors) || 0,
          windows: Number(dims.windows) || 0,
          customAreaSqFt: Number(dims.customAreaSqFt) || 0,
          coats: Number(dims.coats) || 2,
          includeCeiling,
          note,
          role,
        },
      });
      setResult(res);
      requestAnimationFrame(() => document.getElementById("advisor-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setError("Kuch gadbad ho gayi. Dobara try karein.");
    } finally {
      setBusy(false);
    }
  }

  const setDim = (k: keyof typeof dims) => (e: React.ChangeEvent<HTMLInputElement>) => setDims({ ...dims, [k]: e.target.value });

  return (
    <>
      <PageHero eyebrow="Paint Advisor" title="Kitna paint lagega?" subtitle="Room ka naap, surface aur paint type chuniye. Hum litre ka hisaab lagayenge aur AI dukaan ke suitable products batayega." />
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-5">
        <form onSubmit={onSubmit} className="space-y-6 rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6 lg:col-span-2">
          <ChoiceGroup label="1. Kahan paint karna hai?" value={surface} options={SURFACES} onChange={(v) => { setSurface(v); setPaintType(DEFAULT_PAINT[v]); }} />
          <ChoiceGroup label="2. Paint type" value={paintType} options={PAINT_TYPES} onChange={setPaintType} />
          <ChoiceGroup label="3. Surface ki halat" value={condition} options={CONDITIONS} onChange={setCondition} />

          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-navy">4. Naap (feet mein)</legend>
            {!usesArea && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <NumField id="len" label="Lambai" value={dims.lengthFt} onChange={setDim("lengthFt")} />
                  <NumField id="wid" label="Chaudai" value={dims.widthFt} onChange={setDim("widthFt")} />
                  <NumField id="hgt" label="Unchai" value={dims.heightFt} onChange={setDim("heightFt")} disabled={surface === "ceiling"} />
                </div>
                {surface !== "ceiling" && (
                  <div className="grid grid-cols-2 gap-3">
                    <NumField id="doors" label="Darwaze" value={dims.doors} onChange={setDim("doors")} />
                    <NumField id="windows" label="Khidkiyan" value={dims.windows} onChange={setDim("windows")} />
                  </div>
                )}
                {surface === "interior_wall" && (
                  <label className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2 text-sm font-semibold">
                    Chhat (ceiling) bhi paint karni hai
                    <Switch checked={includeCeiling} onCheckedChange={setIncludeCeiling} />
                  </label>
                )}
              </>
            )}
            <NumField
              id="area"
              label={usesArea ? "Kul area (sq ft)" : "Ya seedha kul area (sq ft) — optional"}
              value={dims.customAreaSqFt}
              onChange={setDim("customAreaSqFt")}
              hint={usesArea ? "Jaise ek darwaza (dono taraf) ≈ 42 sq ft, gate/grill ka lambai x unchai." : undefined}
            />
            <div className="space-y-1.5">
              <Label>Coats</Label>
              <div className="flex gap-2">
                {["1", "2", "3"].map((c) => (
                  <button type="button" key={c} onClick={() => setDims({ ...dims, coats: c })} aria-pressed={dims.coats === c} className={cn("h-11 flex-1 rounded-lg border text-sm font-bold", dims.coats === c ? "border-navy bg-navy text-navy-foreground" : "border-border bg-background")}>
                    {c} coat
                  </button>
                ))}
              </div>
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="note">Kuch aur batana hai? (optional)</Label>
            <Textarea id="note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Jaise: bathroom mein seelan hai, washable paint chahiye…" />
          </div>

          {error && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} Hisaab aur salah paayein
          </Button>
        </form>

        <div id="advisor-result" className="scroll-mt-24 lg:col-span-3">
          {!result ? (
            <div className="grid h-full min-h-[280px] place-items-center rounded-3xl border border-dashed border-border p-8 text-center text-muted-foreground">
              <div>
                <Calculator className="mx-auto h-10 w-10 text-gold" />
                <p className="mt-3">Form bharke "Hisaab aur salah paayein" dabaiye. Yahan litre ka anumaan aur products dikhenge.</p>
              </div>
            </div>
          ) : (
            <Result result={result} whatsapp={shop.whatsapp} />
          )}
        </div>
      </section>
    </>
  );
}

function Result({ result, whatsapp }: { result: AdvisorResult; whatsapp: string }) {
  const e = result.estimate;
  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-navy p-6 text-navy-foreground shadow-elevated">
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Anumaanit zaroorat</div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat label="Paint karne ka area" value={`${e.areaSqFt} sq ft`} />
          <Stat label={`Paint (${e.coats} coat)`} value={`${e.paintLitres} L`} />
          <Stat label="Primer" value={e.primerLitres ? `${e.primerLitres} L` : "Zaroorat nahi"} />
        </div>
        {e.packs.length > 0 && <p className="mt-4 text-sm text-navy-foreground/80">Aam pack sizes mein: <strong className="text-gold">{e.packs.join(" + ")}</strong></p>}
        {e.needsPutty && <p className="mt-2 text-sm text-navy-foreground/80">Nayi / kharab deewar par paint se pehle wall putty lagayein.</p>}
        <p className="mt-3 text-xs text-navy-foreground/60">Hisaab: {e.coveragePerLitre} sq ft per litre per coat + 10% wastage. Asli coverage brand aur surface par nirbhar karta hai — dukaan par confirm karein.</p>
      </div>

      {result.aiError && <p className="rounded-2xl border border-gold/40 bg-gold-soft px-4 py-3 text-sm font-medium text-navy">{result.aiError}</p>}

      {result.summary && (
        <div className="rounded-3xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-2 font-bold text-navy"><Sparkles className="h-5 w-5 text-gold" /> AI salah</div>
          <p className="mt-2 text-foreground">{result.summary}</p>
          {result.tips.length > 0 && (
            <ul className="mt-4 space-y-2">
              {result.tips.map((t, i) => (
                <li key={i} className="flex gap-2 text-sm text-muted-foreground"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {t}</li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted-foreground">AI ki salah galat bhi ho sakti hai — final choice ke liye dukaan se baat karein.</p>
        </div>
      )}

      {result.products.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-navy">Dukaan ke suitable products</h2>
          <ul className="mt-3 space-y-3">
            {result.products.map((p) => {
              const img = imageUrl(p.image);
              return (
                <li key={p.slug} className="flex gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">{img && <img src={img} alt={p.name} className="h-full w-full object-cover" loading="lazy" />}</div>
                  <div className="min-w-0 flex-1">
                    <Link to="/products/$slug" params={{ slug: p.slug }} className="font-bold text-navy hover:text-gold">{p.name}</Link>
                    {p.brand && <div className="text-xs text-muted-foreground">{p.brand}</div>}
                    <div className="mt-1"><AvailabilityBadge status={p.availability} /></div>
                    {p.reason && <p className="mt-1 text-sm text-muted-foreground">{p.reason}</p>}
                    <EnquireButton productName={p.name} brand={p.brand} whatsapp={whatsapp} size="sm" className="mt-2" />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <Button asChild variant="outline"><Link to="/colours"><Palette /> Shade chuniye — Colour Catalogue</Link></Button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-navy-foreground/70">{label}</div>
      <div className="font-display text-2xl font-semibold text-gold">{value}</div>
    </div>
  );
}

function NumField({ id, label, value, onChange, disabled, hint }: { id: string; label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; disabled?: boolean; hint?: string | undefined }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" inputMode="decimal" min={0} step="0.5" value={value} onChange={onChange} disabled={disabled} className="h-11 text-base" />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ChoiceGroup<K extends string>({ label, value, options, onChange }: { label: string; value: K; options: Record<K, string>; onChange: (v: K) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-bold text-navy">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {(Object.keys(options) as K[]).map((k) => (
          <button
            type="button"
            key={k}
            onClick={() => onChange(k)}
            aria-pressed={value === k}
            className={cn("rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors", value === k ? "border-gold bg-gold-soft text-navy" : "border-border bg-background hover:border-gold/60")}
          >
            {options[k]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
