import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { FAMILIES } from "@/lib/colours";
import { dbError, Empty, Field, FormDialog, RowActions, SaveBar, TabHeader, useRefreshAll } from "./common";

type ShadeForm = { id?: string; name: string; code: string; hex: string; family: string; collection: string; brand_id: string; product_id: string; notes: string; is_active: boolean; sort_order: number };
const SELECT = "flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

export function ColoursTab() {
  const refresh = useRefreshAll();
  const shades = useQuery({ queryKey: ["admin", "colours"], queryFn: async () => (await supabase.from("colour_shades").select("*").order("sort_order").order("code")).data ?? [] });
  const brands = useQuery({ queryKey: ["admin", "brands-lite"], queryFn: async () => (await supabase.from("brands").select("id, name").order("name")).data ?? [] });
  const products = useQuery({ queryKey: ["admin", "products-lite"], queryFn: async () => (await supabase.from("products").select("id, name").order("name")).data ?? [] });
  const [form, setForm] = useState<ShadeForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (shades.data ?? []).filter((s) => !t || s.name.toLowerCase().includes(t) || s.code.toLowerCase().includes(t) || s.collection.toLowerCase().includes(t));
  }, [shades.data, q]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!/^#[0-9a-fA-F]{6}$/.test(form.hex)) {
      toast.error("Colour code #RRGGBB jaisa hona chahiye");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim(),
        hex: form.hex.toUpperCase(),
        family: form.family,
        collection: form.collection.trim() || "RAL Classic",
        brand_id: form.brand_id || null,
        product_id: form.product_id || null,
        notes: form.notes.trim() || null,
        is_active: form.is_active,
        sort_order: Number(form.sort_order) || 0,
      };
      const { error } = form.id ? await supabase.from("colour_shades").update(payload).eq("id", form.id) : await supabase.from("colour_shades").insert(payload);
      dbError(error);
      toast.success("Shade save ho gaya");
      setForm(null);
      refresh();
    } catch { /* shown */ } finally { setSaving(false); }
  }
  async function toggle(id: string, is_active: boolean) {
    dbError((await supabase.from("colour_shades").update({ is_active }).eq("id", id)).error);
    refresh();
  }
  async function remove(id: string) {
    dbError((await supabase.from("colour_shades").delete().eq("id", id)).error);
    refresh();
  }

  const blank: ShadeForm = { name: "", code: "", hex: "#FFFFFF", family: "white", collection: "", brand_id: "", product_id: "", notes: "", is_active: true, sort_order: 0 };

  return (
    <div>
      <TabHeader title="Colour Catalogue" subtitle="Brand shade card se shade naam, code aur rang jodiye" action={<Button variant="gold" onClick={() => setForm(blank)}><Plus /> Naya shade</Button>} />
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Shade search…" className="pl-9" />
      </div>
      {list.length === 0 ? <Empty>Koi shade nahi.</Empty> : (
        <ul className="space-y-2">
          {list.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
              <div className="h-12 w-12 shrink-0 rounded-lg border border-border" style={{ backgroundColor: s.hex }} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-navy">{s.name}</div>
                <div className="truncate text-xs text-muted-foreground">{s.code} · {s.collection}</div>
              </div>
              <Switch checked={s.is_active} onCheckedChange={(v) => toggle(s.id, v)} aria-label="Website par dikhayein" />
              <RowActions name={s.name} onEdit={() => setForm({ id: s.id, name: s.name, code: s.code, hex: s.hex, family: s.family, collection: s.collection, brand_id: s.brand_id ?? "", product_id: s.product_id ?? "", notes: s.notes ?? "", is_active: s.is_active, sort_order: s.sort_order })} onDelete={() => remove(s.id)} />
            </li>
          ))}
        </ul>
      )}
      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Shade edit karein" : "Naya shade"}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Shade naam *"><Input value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
              <Field label="Shade code *" hint="Shade card par likha code"><Input value={form.code} maxLength={40} onChange={(e) => setForm({ ...form, code: e.target.value })} required /></Field>
            </div>
            <Field label="Rang (screen colour)">
              <div className="flex gap-2">
                <input type="color" value={form.hex} onChange={(e) => setForm({ ...form, hex: e.target.value.toUpperCase() })} className="h-10 w-14 cursor-pointer rounded-md border border-input" aria-label="Rang chunein" />
                <Input value={form.hex} maxLength={7} onChange={(e) => setForm({ ...form, hex: e.target.value })} />
              </div>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Colour family">
                <select className={SELECT} value={form.family} onChange={(e) => setForm({ ...form, family: e.target.value })}>
                  {FAMILIES.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                </select>
              </Field>
              <Field label="Collection" hint="Jaise brand ka shade card naam"><Input value={form.collection} maxLength={60} placeholder="RAL Classic" onChange={(e) => setForm({ ...form, collection: e.target.value })} /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand">
                <select className={SELECT} value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value })}>
                  <option value="">— Koi nahi —</option>
                  {(brands.data ?? []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </Field>
              <Field label="Product (jisme ye shade milta hai)">
                <select className={SELECT} value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
                  <option value="">— Koi nahi —</option>
                  {(products.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Notes"><Textarea rows={2} maxLength={400} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Rate mat likhiye" /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Kram (order)"><Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} /></Field>
              <Field label="Website par dikhayein"><div className="flex h-10 items-center"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /></div></Field>
            </div>
            <SaveBar saving={saving} onCancel={() => setForm(null)} />
          </form>
        )}
      </FormDialog>
    </div>
  );
}
