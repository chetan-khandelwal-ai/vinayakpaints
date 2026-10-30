import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { ImageUploader } from "./ImageUploader";
import { dbError, Field, TabHeader, useRefreshAll } from "./common";

type Settings = Database["public"]["Tables"]["shop_settings"]["Row"];

export function ShopTab() {
  const refresh = useRefreshAll();
  const settings = useQuery({
    queryKey: ["admin", "shop"],
    queryFn: async () => {
      const { data, error } = await supabase.from("shop_settings").select("*").eq("id", 1).single();
      if (error) throw error;
      return data;
    },
  });
  const [form, setForm] = useState<Settings | null>(null);
  const [specText, setSpecText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings.data) {
      setForm(settings.data);
      setSpecText(settings.data.specialities.join(", "));
    }
  }, [settings.data]);

  if (!form) return <p className="text-muted-foreground">Load ho raha hai…</p>;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setForm({ ...form, [k]: v });
  const text = (k: keyof Settings, multiline = false) => {
    const val = (form[k] as string | null) ?? "";
    return multiline ? (
      <Textarea rows={4} value={val} onChange={(e) => set(k, e.target.value as never)} />
    ) : (
      <Input value={val} onChange={(e) => set(k, e.target.value as never)} />
    );
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const { id: _id, updated_at: _u, ...rest } = form;
      const { error } = await supabase
        .from("shop_settings")
        .update({ ...rest, specialities: specText.split(",").map((s) => s.trim()).filter(Boolean), instagram_url: rest.instagram_url || null, facebook_url: rest.facebook_url || null })
        .eq("id", 1);
      dbError(error);
      toast.success("Shop ki jaankari update ho gayi");
      refresh();
    } catch { /* shown */ } finally { setSaving(false); }
  }

  return (
    <form onSubmit={save} className="space-y-8 pb-24">
      <TabHeader title="Shop Info & Website Content" subtitle="Yahan ki jaankari poori website par dikhti hai" />

      <Group title="Business ki jaankari">
        <Field label="Shop ka naam">{text("shop_name")}</Field>
        <Field label="Owner ka naam">{text("owner_name")}</Field>
        <Field label="Pata">{text("address", true)}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone">{text("phone")}</Field>
          <Field label="WhatsApp number">{text("whatsapp")}</Field>
        </div>
        <Field label="Email">{text("email")}</Field>
        <Field label="Google Maps link">{text("maps_url")}</Field>
      </Group>

      <Group title="Samay aur chhutti">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Kholne ka samay"><Input type="time" value={form.opening_time} onChange={(e) => set("opening_time", e.target.value)} /></Field>
          <Field label="Band hone ka samay"><Input type="time" value={form.closing_time} onChange={(e) => set("closing_time", e.target.value)} /></Field>
        </div>
        <Field label="Samay ka note">{text("hours_note")}</Field>
        <Field label="Weekly holidays">{text("holidays")}</Field>
      </Group>

      <Group title="Homepage content">
        <Field label="Tagline">{text("hero_tagline")}</Field>
        <Field label="Shop introduction">{text("intro_text", true)}</Field>
      </Group>

      <Group title="About Us content">
        <Field label="Dukaan ka itihaas">{text("about_history", true)}</Field>
        <Field label="Owner ka parichay">{text("about_owner", true)}</Field>
        <Field label="Specialities" hint="Comma se alag karein"><Input value={specText} onChange={(e) => setSpecText(e.target.value)} /></Field>
        <Field label="Customer service commitment">{text("commitment", true)}</Field>
        <Field label="Dukaan ki photos" hint="About page ki gallery mein dikhengi">
          <ImageUploader value={form.shop_photos} onChange={(v) => set("shop_photos", v)} folder="shop" max={12} />
        </Field>
      </Group>

      <Group title="Social media">
        <Field label="Instagram link">{text("instagram_url")}</Field>
        <Field label="Facebook link">{text("facebook_url")}</Field>
      </Group>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 p-3 backdrop-blur">
        <div className="mx-auto max-w-4xl">
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={saving}>{saving && <Loader2 className="animate-spin" />} Sab save karein</Button>
        </div>
      </div>
    </form>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-card">
      <h3 className="font-display text-lg font-semibold text-navy">{title}</h3>
      {children}
    </section>
  );
}
