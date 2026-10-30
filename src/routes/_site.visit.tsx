import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarOff, Clock, MapPin, Navigation, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/Section";
import { shopQuery } from "@/lib/queries";
import { formatTime, telLink } from "@/lib/shop";

export const Route = createFileRoute("/_site/visit")({
  head: () => ({
    meta: [
      { title: "Visit Our Shop — Jaipur Road, Pratapgarh, Alwar | Vinayak" },
      { name: "description", content: "Vinayak Paints & Hardware: Jaipur Road, Pratapgarh, Near New SBI Bank, Alwar, Rajasthan - 301027. Samay: 8 AM – 8 PM." },
      { property: "og:title", content: "Visit Vinayak Paints & Hardware" },
      { property: "og:description", content: "Pata, Google Maps directions, phone number aur dukaan ka samay." },
    ],
  }),
  component: VisitPage,
});

function VisitPage() {
  const { data: shop } = useSuspenseQuery(shopQuery());
  const mapQuery = encodeURIComponent(`${shop.shop_name}, ${shop.address}`);

  return (
    <>
      <PageHero eyebrow="Visit Our Shop" title="Dukaan par aaiye" subtitle="Hum aapka intezaar kar rahe hain." />
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <InfoCard Icon={MapPin} title="Pata">{shop.address}</InfoCard>
          <InfoCard Icon={Phone} title="Phone"><a className="font-semibold text-navy hover:underline" href={telLink(shop.phone)}>{shop.phone}</a></InfoCard>
          <InfoCard Icon={Clock} title="Business hours">
            {formatTime(shop.opening_time)} – {formatTime(shop.closing_time)}
            {shop.hours_note && <div className="text-sm text-muted-foreground">{shop.hours_note}</div>}
          </InfoCard>
          <InfoCard Icon={CalendarOff} title="Weekly holidays">{shop.holidays}</InfoCard>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild variant="gold" size="lg"><a href={shop.maps_url} target="_blank" rel="noreferrer"><Navigation /> Directions</a></Button>
            <Button asChild variant="outline" size="lg"><a href={telLink(shop.phone)}><Phone /> Call Now</a></Button>
          </div>
        </div>
        <div className="min-h-[360px] overflow-hidden rounded-3xl border border-border shadow-card lg:col-span-3">
          <iframe
            title="Vinayak Paints & Hardware location"
            src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
            className="h-full min-h-[360px] w-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </>
  );
}

function InfoCard({ Icon, title, children }: { Icon: typeof MapPin; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-soft text-navy"><Icon className="h-5 w-5" /></span>
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</div>
        <div className="mt-1 text-foreground">{children}</div>
      </div>
    </div>
  );
}
