import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CheckCircle2, HeartHandshake, User } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/Section";
import { shopQuery } from "@/lib/queries";
import { imageUrl } from "@/lib/shop";

export const Route = createFileRoute("/_site/about")({
  head: () => ({
    meta: [
      { title: "About Us — Vinayak Paints & Hardware, Pratapgarh" },
      { name: "description", content: "Vinayak Paints & Hardware aur owner Nemi Chand Gupta ke baare mein jaanein." },
      { property: "og:title", content: "About Vinayak Paints & Hardware" },
      { property: "og:description", content: "Dukaan, owner aur humari service commitment ke baare mein." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { data: shop } = useSuspenseQuery(shopQuery());
  const photos = shop.shop_photos.length ? shop.shop_photos : ["/images/hero-shop.jpg", "/images/cat-paint.jpg", "/images/cat-hardware.jpg"];

  return (
    <>
      <PageHero eyebrow="About Us" title={shop.shop_name} subtitle={shop.hero_tagline ?? undefined} />
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow="Humari kahani" title="Dukaan ka safar" />
          <p className="mt-6 whitespace-pre-line text-muted-foreground">{shop.about_history}</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-8 shadow-card">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-gold text-gold-foreground"><User className="h-7 w-7" /></span>
          <h2 className="mt-4 text-2xl font-semibold text-navy">{shop.owner_name}</h2>
          <div className="text-sm font-semibold text-gold">Owner</div>
          <p className="mt-4 whitespace-pre-line text-muted-foreground">{shop.about_owner}</p>
        </div>
      </section>

      <section className="bg-muted/60 py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Specialities" title="Humari visheshtaayein" />
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {shop.specialities.map((s) => (
                <li key={s} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 font-semibold text-navy">
                  <CheckCircle2 className="h-5 w-5 text-gold" /> {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-gradient-navy p-8 text-navy-foreground shadow-elevated">
            <HeartHandshake className="h-10 w-10 text-gold" />
            <h2 className="mt-4 text-2xl font-semibold">Customer service commitment</h2>
            <p className="mt-4 whitespace-pre-line text-navy-foreground/85">{shop.commitment}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="Gallery" title="Dukaan ki jhalkiyan" />
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3">
          {photos.map((p, i) => (
            <img key={p + i} src={imageUrl(p)!} alt={`Dukaan photo ${i + 1}`} loading="lazy" width={600} height={450} className="aspect-[4/3] w-full rounded-2xl object-cover shadow-card" />
          ))}
        </div>
        {!shop.shop_photos.length && <p className="mt-3 text-xs text-muted-foreground">Ye sample photos hain — asli dukaan ki photos jald hi.</p>}
      </section>
    </>
  );
}
