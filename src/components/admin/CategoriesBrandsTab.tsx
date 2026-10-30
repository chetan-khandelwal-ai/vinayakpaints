import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { imageUrl, slugify } from "@/lib/shop";
import { ImageUploader } from "./ImageUploader";
import { dbError, Empty, Field, FormDialog, RowActions, SaveBar, TabHeader, useRefreshAll } from "./common";

type CatForm = { id?: string; name: string; slug: string; description: string; parent_id: string; image: string[]; sort_order: number };

export function CategoriesTab() {
  const refresh = useRefreshAll();
  const cats = useQuery({ queryKey: ["admin", "categories"], queryFn: async () => (await supabase.from("categories").select("*").order("sort_order").order("name")).data ?? [] });
  const [form, setForm] = useState<CatForm | null>(null);
  const [saving, setSaving] = useState(false);
  const all = cats.data ?? [];
  const roots = all.filter((c) => !c.parent_id);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form?.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug || slugify(form.name),
        description: form.description.trim() || null,
        parent_id: form.parent_id || null,
        image_url: form.image[0] ?? null,
        sort_order: Number(form.sort_order) || 0,
      };
      if (form.id && payload.parent_id === form.id) { toast.error("Category khud ki parent nahi ho sakti"); return; }
      const { error } = form.id ? await supabase.from("categories").update(payload).eq("id", form.id) : await supabase.from("categories").insert(payload);
      dbError(error);
      toast.success("Category save ho gayi");
      setForm(null);
      refresh();
    } catch {
      /* shown */
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) { toast.error("Delete nahi ho paya"); return; }
    toast.success("Category delete ho gayi");
    refresh();
  }

  const row = (c: (typeof all)[number], sub = false) => (
    <li key={c.id} className={`flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card ${sub ? "ml-6" : ""}`}>
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted">{c.image_url && <img src={imageUrl(c.image_url)!} alt="" className="h-full w-full object-cover" />}</div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-navy">{c.name}</div>
        <div className="text-xs text-muted-foreground">{sub ? "Subcategory" : "Main category"} · /{c.slug}</div>
      </div>
      <RowActions name={c.name} onEdit={() => setForm({ id: c.id, name: c.name, slug: c.slug, description: c.description ?? "", parent_id: c.parent_id ?? "", image: c.image_url ? [c.image_url] : [], sort_order: c.sort_order })} onDelete={() => remove(c.id)} />
    </li>
  );

  return (
    <div>
      <TabHeader title="Categories" subtitle="Main categories aur subcategories" action={<Button variant="gold" onClick={() => setForm({ name: "", slug: "", description: "", parent_id: "", image: [], sort_order: all.length + 1 })}><Plus /> Nayi category</Button>} />
      {all.length === 0 ? <Empty>Koi category nahi.</Empty> : (
        <ul className="space-y-2">
          {roots.map((r) => [row(r), ...all.filter((c) => c.parent_id === r.id).map((c) => row(c, true))])}
        </ul>
      )}
      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Category edit karein" : "Nayi category"}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Photo"><ImageUploader value={form.image} onChange={(image) => setForm({ ...form, image })} folder="categories" multiple={false} /></Field>
            <Field label="Naam *"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: form.id ? form.slug : slugify(e.target.value) })} required /></Field>
            <Field label="Parent category" hint="Subcategory banane ke liye main category chunein">
              <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })}>
                <option value="">— Koi nahi (main category) —</option>
                {roots.filter((r) => r.id !== form.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <Field label="Description"><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="URL slug"><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} /></Field>
              <Field label="Kram (order)"><Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} /></Field>
            </div>
            <SaveBar saving={saving} onCancel={() => setForm(null)} />
          </form>
        )}
      </FormDialog>
    </div>
  );
}

export function BrandsTab() {
  const refresh = useRefreshAll();
  const brands = useQuery({ queryKey: ["admin", "brands"], queryFn: async () => (await supabase.from("brands").select("*").order("name")).data ?? [] });
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const { error } = await supabase.from("brands").insert({ name: name.trim() });
    try { dbError(error); } catch { return; }
    setName("");
    toast.success("Brand jud gaya");
    refresh();
  }
  async function rename() {
    if (!editing?.name.trim()) return;
    const { error } = await supabase.from("brands").update({ name: editing.name.trim() }).eq("id", editing.id);
    try { dbError(error); } catch { return; }
    setEditing(null);
    refresh();
  }
  async function remove(id: string) {
    const { error } = await supabase.from("brands").delete().eq("id", id);
    if (error) { toast.error("Delete nahi ho paya"); return; }
    refresh();
  }

  return (
    <div>
      <TabHeader title="Brands" subtitle="Products ke saath brand jodne ke liye" />
      <form onSubmit={add} className="mb-4 flex gap-2">
        <Input placeholder="Naye brand ka naam" value={name} onChange={(e) => setName(e.target.value)} />
        <Button variant="gold" type="submit"><Plus /> Jodein</Button>
      </form>
      {(brands.data ?? []).length === 0 ? <Empty>Abhi koi brand nahi jodha gaya.</Empty> : (
        <ul className="space-y-2">
          {(brands.data ?? []).map((b) => (
            <li key={b.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
              {editing?.id === b.id ? (
                <>
                  <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus />
                  <Button size="sm" variant="gold" onClick={rename}>Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                </>
              ) : (
                <>
                  <span className="flex-1 font-semibold text-navy">{b.name}</span>
                  <RowActions name={b.name} onEdit={() => setEditing({ id: b.id, name: b.name })} onDelete={() => remove(b.id)} />
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
