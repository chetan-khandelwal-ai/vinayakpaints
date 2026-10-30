import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { imageUrl } from "@/lib/shop";
import { ImageUploader } from "./ImageUploader";
import { dbError, Empty, Field, FormDialog, RowActions, SaveBar, TabHeader, useRefreshAll } from "./common";

type BannerForm = { id?: string; title: string; subtitle: string; image: string[]; cta_label: string; cta_link: string; is_active: boolean; sort_order: number };

export function BannersTab() {
  const refresh = useRefreshAll();
  const banners = useQuery({ queryKey: ["admin", "banners"], queryFn: async () => (await supabase.from("banners").select("*").order("sort_order")).data ?? [] });
  const [form, setForm] = useState<BannerForm | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form?.title.trim()) return;
    setSaving(true);
    try {
      const payload = { title: form.title.trim(), subtitle: form.subtitle.trim() || null, image_url: form.image[0] ?? null, cta_label: form.cta_label.trim() || null, cta_link: form.cta_link.trim() || null, is_active: form.is_active, sort_order: Number(form.sort_order) || 0 };
      const { error } = form.id ? await supabase.from("banners").update(payload).eq("id", form.id) : await supabase.from("banners").insert(payload);
      dbError(error);
      toast.success("Banner save ho gaya");
      setForm(null);
      refresh();
    } catch { /* shown */ } finally { setSaving(false); }
  }
  async function toggle(id: string, is_active: boolean) {
    await supabase.from("banners").update({ is_active }).eq("id", id);
    refresh();
  }
  async function remove(id: string) {
    await supabase.from("banners").delete().eq("id", id);
    refresh();
  }

  return (
    <div>
      <TabHeader title="Homepage Banners" subtitle="Pehla active banner homepage par dikhta hai" action={<Button variant="gold" onClick={() => setForm({ title: "", subtitle: "", image: [], cta_label: "Products Dekhein", cta_link: "/products", is_active: true, sort_order: (banners.data?.length ?? 0) + 1 })}><Plus /> Naya banner</Button>} />
      {(banners.data ?? []).length === 0 ? <Empty>Koi banner nahi.</Empty> : (
        <ul className="space-y-3">
          {(banners.data ?? []).map((b) => (
            <li key={b.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">{b.image_url && <img src={imageUrl(b.image_url)!} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-navy">{b.title}</div>
                <div className="truncate text-xs text-muted-foreground">{b.subtitle}</div>
              </div>
              <Switch checked={b.is_active} onCheckedChange={(v) => toggle(b.id, v)} aria-label="Active" />
              <RowActions name={b.title} onEdit={() => setForm({ id: b.id, title: b.title, subtitle: b.subtitle ?? "", image: b.image_url ? [b.image_url] : [], cta_label: b.cta_label ?? "", cta_link: b.cta_link ?? "", is_active: b.is_active, sort_order: b.sort_order })} onDelete={() => remove(b.id)} />
            </li>
          ))}
        </ul>
      )}
      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Banner edit karein" : "Naya banner"}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Banner photo" hint="Chaudi (landscape) photo sabse achhi lagti hai"><ImageUploader value={form.image} onChange={(image) => setForm({ ...form, image })} folder="banners" multiple={false} /></Field>
            <Field label="Heading *"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Field>
            <Field label="Sub-heading"><Textarea rows={2} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Button text"><Input value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} /></Field>
              <Field label="Button link" hint="Jaise /products"><Input value={form.cta_link} onChange={(e) => setForm({ ...form, cta_link: e.target.value })} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Kram (order)"><Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} /></Field>
              <Field label="Active"><div className="flex h-10 items-center"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /></div></Field>
            </div>
            <SaveBar saving={saving} onCancel={() => setForm(null)} />
          </form>
        )}
      </FormDialog>
    </div>
  );
}

type OfferForm = { id?: string; title: string; description: string; image: string[]; valid_till: string; is_active: boolean };

export function OffersTab() {
  const refresh = useRefreshAll();
  const offers = useQuery({ queryKey: ["admin", "offers"], queryFn: async () => (await supabase.from("offers").select("*").order("created_at", { ascending: false })).data ?? [] });
  const [form, setForm] = useState<OfferForm | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form?.title.trim()) return;
    setSaving(true);
    try {
      const payload = { title: form.title.trim(), description: form.description.trim() || null, image_url: form.image[0] ?? null, valid_till: form.valid_till || null, is_active: form.is_active };
      const { error } = form.id ? await supabase.from("offers").update(payload).eq("id", form.id) : await supabase.from("offers").insert(payload);
      dbError(error);
      toast.success("Offer save ho gaya");
      setForm(null);
      refresh();
    } catch { /* shown */ } finally { setSaving(false); }
  }
  async function toggle(id: string, is_active: boolean) {
    await supabase.from("offers").update({ is_active }).eq("id", id);
    refresh();
  }
  async function remove(id: string) {
    await supabase.from("offers").delete().eq("id", id);
    refresh();
  }

  return (
    <div>
      <TabHeader title="Special Offers" subtitle="Offers mein rate nahi likhein — customer WhatsApp par poochega" action={<Button variant="gold" onClick={() => setForm({ title: "", description: "", image: [], valid_till: "", is_active: true })}><Plus /> Naya offer</Button>} />
      {(offers.data ?? []).length === 0 ? <Empty>Abhi koi offer nahi.</Empty> : (
        <ul className="space-y-3">
          {(offers.data ?? []).map((o) => (
            <li key={o.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-navy">{o.title}</div>
                <div className="text-xs text-muted-foreground">{o.valid_till ? `Valid till ${o.valid_till}` : "Koi expiry nahi"}</div>
              </div>
              <Switch checked={o.is_active} onCheckedChange={(v) => toggle(o.id, v)} aria-label="Active" />
              <RowActions name={o.title} onEdit={() => setForm({ id: o.id, title: o.title, description: o.description ?? "", image: o.image_url ? [o.image_url] : [], valid_till: o.valid_till ?? "", is_active: o.is_active })} onDelete={() => remove(o.id)} />
            </li>
          ))}
        </ul>
      )}
      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Offer edit karein" : "Naya offer"}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Photo (optional)"><ImageUploader value={form.image} onChange={(image) => setForm({ ...form, image })} folder="offers" multiple={false} /></Field>
            <Field label="Offer ka naam *"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Field>
            <Field label="Details"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Valid till"><Input type="date" value={form.valid_till} onChange={(e) => setForm({ ...form, valid_till: e.target.value })} /></Field>
              <Field label="Active"><div className="flex h-10 items-center"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /></div></Field>
            </div>
            <SaveBar saving={saving} onCancel={() => setForm(null)} />
          </form>
        )}
      </FormDialog>
    </div>
  );
}
