import { useQuery } from "@tanstack/react-query";
import { Plus, Search, Star, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AvailabilityBadge } from "@/components/site/AvailabilityBadge";
import { supabase } from "@/integrations/supabase/client";
import { AVAILABILITY, imageUrl, slugify } from "@/lib/shop";
import { ImageUploader } from "./ImageUploader";
import { dbError, Empty, Field, FormDialog, RowActions, SaveBar, TabHeader, useRefreshAll } from "./common";

type Spec = { label: string; value: string };
type Form = {
  id?: string;
  name: string;
  slug: string;
  brand_id: string;
  category_id: string;
  description: string;
  specifications: Spec[];
  variantsText: string;
  availability: string;
  images: string[];
  is_featured: boolean;
};

const EMPTY: Form = { name: "", slug: "", brand_id: "", category_id: "", description: "", specifications: [], variantsText: "", availability: "in_stock", images: [], is_featured: false };

const selectCls = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

export function ProductsTab() {
  const refresh = useRefreshAll();
  const products = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, brand:brands(name), category:categories(name)").order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const cats = useQuery({ queryKey: ["admin", "categories"], queryFn: async () => (await supabase.from("categories").select("*").order("sort_order")).data ?? [] });
  const brands = useQuery({ queryKey: ["admin", "brands"], queryFn: async () => (await supabase.from("brands").select("*").order("name")).data ?? [] });

  const [q, setQ] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);

  const catOptions = useMemo(() => {
    const all = cats.data ?? [];
    const out: { id: string; label: string }[] = [];
    const walk = (parent: string | null, depth: number) => {
      for (const c of all.filter((x) => x.parent_id === parent)) {
        out.push({ id: c.id, label: `${"— ".repeat(depth)}${c.name}` });
        walk(c.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  }, [cats.data]);

  const list = (products.data ?? []).filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));

  function edit(p: NonNullable<typeof products.data>[number]) {
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand_id: p.brand_id ?? "",
      category_id: p.category_id ?? "",
      description: p.description ?? "",
      specifications: Array.isArray(p.specifications) ? (p.specifications as Spec[]) : [],
      variantsText: p.variants.join(", "),
      availability: p.availability,
      images: p.images,
      is_featured: p.is_featured,
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!form.name.trim()) { toast.error("Product ka naam daalein"); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || slugify(form.name) || crypto.randomUUID().slice(0, 8),
        brand_id: form.brand_id || null,
        category_id: form.category_id || null,
        description: form.description.trim() || null,
        specifications: form.specifications.filter((s) => s.label.trim() && s.value.trim()),
        variants: form.variantsText.split(",").map((v) => v.trim()).filter(Boolean),
        availability: form.availability,
        images: form.images,
        is_featured: form.is_featured,
      };
      const { error } = form.id
        ? await supabase.from("products").update(payload).eq("id", form.id)
        : await supabase.from("products").insert(payload);
      dbError(error);
      toast.success("Product save ho gaya");
      setForm(null);
      refresh();
    } catch {
      /* toast shown */
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) { toast.error("Delete nahi ho paya"); return; }
    toast.success("Product delete ho gaya");
    refresh();
  }

  async function quickAvailability(id: string, availability: string) {
    const { error } = await supabase.from("products").update({ availability }).eq("id", id);
    if (error) { toast.error("Update nahi ho paya"); return; }
    refresh();
  }

  return (
    <div>
      <TabHeader title="Products" subtitle={`${products.data?.length ?? 0} products`} action={<Button variant="gold" onClick={() => setForm({ ...EMPTY })}><Plus /> Naya product</Button>} />
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Product khojein…" className="pl-9" />
      </div>
      {products.isLoading ? <p className="text-muted-foreground">Load ho raha hai…</p> : list.length === 0 ? <Empty>Koi product nahi. "Naya product" dabakar jodein.</Empty> : (
        <ul className="space-y-3">
          {list.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                {p.images[0] && <img src={imageUrl(p.images[0])!} alt="" className="h-full w-full object-cover" loading="lazy" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {p.is_featured && <Star className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" />}
                  <span className="truncate font-semibold text-navy">{p.name}</span>
                </div>
                <div className="truncate text-xs text-muted-foreground">{[p.brand?.name, p.category?.name].filter(Boolean).join(" · ") || "—"}</div>
                <select value={p.availability} onChange={(e) => quickAvailability(p.id, e.target.value)} className="mt-1 h-7 rounded-md border border-input bg-background px-2 text-xs" aria-label="Availability">
                  {Object.entries(AVAILABILITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <RowActions name={p.name} onEdit={() => edit(p)} onDelete={() => remove(p.id)} />
            </li>
          ))}
        </ul>
      )}

      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Product edit karein" : "Naya product"}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Product photos" hint="Pehli photo main photo hogi. Photos apne aap chhoti (fast) ho jaati hain.">
              <ImageUploader value={form.images} onChange={(images) => setForm({ ...form, images })} folder="products" />
            </Field>
            <Field label="Product ka naam *">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: form.id ? form.slug : slugify(e.target.value) })} required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand">
                <select className={selectCls} value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value })}>
                  <option value="">— Brand chunein —</option>
                  {(brands.data ?? []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </Field>
              <Field label="Category">
                <select className={selectCls} value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">— Category chunein —</option>
                  {catOptions.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Description">
              <Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <Field label="Available variants" hint="Comma se alag karein, jaise: 1 L, 4 L, 10 L">
              <Input value={form.variantsText} onChange={(e) => setForm({ ...form, variantsText: e.target.value })} />
            </Field>
            <Field label="Specifications">
              <div className="space-y-2">
                {form.specifications.map((s, i) => (
                  <div key={i} className="flex gap-2">
                    <Input placeholder="Jaise: Finish" value={s.label} onChange={(e) => setForm({ ...form, specifications: form.specifications.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                    <Input placeholder="Jaise: Matt" value={s.value} onChange={(e) => setForm({ ...form, specifications: form.specifications.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
                    <Button type="button" size="icon" variant="ghost" onClick={() => setForm({ ...form, specifications: form.specifications.filter((_, j) => j !== i) })} aria-label="Hatayein"><X /></Button>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, specifications: [...form.specifications, { label: "", value: "" }] })}><Plus /> Specification jodein</Button>
              </div>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Availability">
                <select className={selectCls} value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                  {Object.entries(AVAILABILITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <div className="pt-1"><AvailabilityBadge status={form.availability} /></div>
              </Field>
              <Field label="Homepage par featured">
                <div className="flex h-10 items-center gap-3"><Switch checked={form.is_featured} onCheckedChange={(v) => setForm({ ...form, is_featured: v })} /> <span className="text-sm">{form.is_featured ? "Haan" : "Nahi"}</span></div>
              </Field>
            </div>
            <Field label="URL slug" hint="Product page ka link. Khaali chhodne par naam se ban jayega.">
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} />
            </Field>
            <SaveBar saving={saving} onCancel={() => setForm(null)} />
          </form>
        )}
      </FormDialog>
    </div>
  );
}
