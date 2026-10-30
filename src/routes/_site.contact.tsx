import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Facebook, Instagram, Loader2, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHero } from "@/components/site/Section";
import { supabase } from "@/integrations/supabase/client";
import { shopQuery } from "@/lib/queries";
import { telLink, whatsappLink } from "@/lib/shop";

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { title: "Contact Us — Vinayak Paints & Hardware | Call, WhatsApp, Email" },
      { name: "description", content: "Vinayak Paints & Hardware se sampark karein: Call 9001455177, WhatsApp enquiry, email ya contact form." },
      { property: "og:title", content: "Contact Vinayak Paints & Hardware" },
      { property: "og:description", content: "Call, WhatsApp, email ya message bhejein." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { data: shop } = useSuspenseQuery(shopQuery());
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || form.phone.replace(/\D/g, "").length < 10 || !form.message.trim()) {
      toast.error("Kripya naam, sahi mobile number aur message bharein.");
      return;
    }
    setSending(true);
    const { error } = await supabase.from("enquiries").insert({
      name: form.name.trim().slice(0, 100),
      phone: form.phone.trim().slice(0, 20),
      email: form.email.trim().slice(0, 200) || null,
      message: form.message.trim().slice(0, 2000),
    });
    setSending(false);
    if (error) {
      toast.error("Message nahi bhej paaye. Kripya dobara try karein.");
      return;
    }
    toast.success("Dhanyavaad! Aapka message mil gaya hai. Hum jald sampark karenge.");
    setForm({ name: "", phone: "", email: "", message: "" });
  }

  const actions = [
    { Icon: Phone, title: "Call Now", text: shop.phone, href: telLink(shop.phone), variant: "default" as const },
    { Icon: MessageCircle, title: "WhatsApp Enquiry", text: shop.whatsapp, href: whatsappLink("Namaste! Mujhe jaankari chahiye.", shop.whatsapp), variant: "whatsapp" as const, external: true },
    { Icon: Mail, title: "Email", text: shop.email, href: `mailto:${shop.email}`, variant: "gold" as const },
  ];

  return (
    <>
      <PageHero eyebrow="Contact Us" title="Humse baat karein" subtitle="Rate, stock ya kisi bhi jaankari ke liye call, WhatsApp ya message karein." />
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <div className="space-y-4">
          {actions.map(({ Icon, title, text, href, variant, external }) => (
            <div key={title} className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="flex min-w-0 items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold-soft text-navy"><Icon className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <div className="font-semibold text-navy">{title}</div>
                  <div className="truncate text-sm text-muted-foreground">{text}</div>
                </div>
              </div>
              <Button asChild variant={variant} size="sm">
                <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>Kholein</a>
              </Button>
            </div>
          ))}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <div className="font-semibold text-navy">Social media</div>
            <div className="mt-3 flex gap-3">
              {[{ href: shop.instagram_url, Icon: Instagram, label: "Instagram" }, { href: shop.facebook_url, Icon: Facebook, label: "Facebook" }].map(({ href, Icon, label }) =>
                href ? (
                  <Button key={label} asChild variant="outline" size="sm"><a href={href} target="_blank" rel="noreferrer"><Icon /> {label}</a></Button>
                ) : (
                  <span key={label} className="inline-flex items-center gap-2 rounded-md border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground"><Icon className="h-4 w-4" /> {label} — jald aa raha hai</span>
                ),
              )}
            </div>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
          <h2 className="text-2xl font-semibold text-navy">Message bhejein</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">Naam *</Label>
              <Input id="name" value={form.name} maxLength={100} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Mobile number *</Label>
              <Input id="phone" type="tel" inputMode="tel" value={form.phone} maxLength={20} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email (optional)</Label>
            <Input id="email" type="email" value={form.email} maxLength={200} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="message">Message *</Label>
            <Textarea id="message" rows={5} value={form.message} maxLength={2000} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
          </div>
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={sending}>
            {sending ? <Loader2 className="animate-spin" /> : <Send />} Message bhejein
          </Button>
        </form>
      </section>
    </>
  );
}
