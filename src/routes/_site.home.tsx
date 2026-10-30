import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, BadgeCheck, Clock, Handshake, MapPin, MessageCircle, Phone, Sparkles, Store, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/site/ProductCard";
import { SectionHeading } from "@/components/site/Section";
import { categoriesQuery, homeQuery, shopQuery } from "@/lib/queries";
import { formatTime, imageUrl, telLink, whatsappLink } from "@/lib/shop";

export const Route = createFileRoute("/_site/home")({
  head: () => ({
    meta: [
      { title: "Vinayak Paints & Hardware — Paint, Polish, Hardware, Sanitary | Alwar" },
      { name: "description", content: "Pratapgarh, Alwar ki bharosemand dukaan: Paint, Polish, Hardware aur Sanitary products. Rate ke liye WhatsApp par enquiry karein." },
      { property: "og:title", content: "Vinayak Paints & Hardware — Pratapgarh, Alwar" },
      { property: "og:description", content: "Paint, Polish, Hardware aur Sanitary — sab kuch ek hi chhat ke neeche." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(homeQuery()),
      context.queryClient.ensureQueryData(categoriesQuery()),
    ]),
  component: HomePage,
});

const WHY = [
  { Icon: Store, title: "Ek hi jagah sab kuch", text: "Paint, polish, hardware aur sanitary — alag-alag dukaan jaane ki zaroorat nahi." },
  { Icon: BadgeCheck, title: "Sahi product, sahi salah", text: "Aapke kaam ke hisaab se product chunne mein madad." },
  { Icon: Handshake, title: "Painters ka saathi", text: "Painters aur contractors ke liye poori range aur seedhi baat." },
  { Icon: MessageCircle, title: "WhatsApp par turant jawab", text: "Rate aur stock ki jaankari ke liye bas ek message karein." },
];

function HomePage() {
  const { data: home } = useSuspenseQuery(homeQuery());
  const { data: categories } = useSuspenseQuery(categoriesQuery());
  const { data: shop } = useSuspenseQuery(shopQuery());
  const banner = home.banners[0];
  const topCats = categories.filter((c) => !c.parent_id);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-navy-deep text-navy-foreground">
        <img
          src={imageUrl(banner?.image_url) ?? "/images/hero-shop.jpg"}
          alt="Vinayak Paints & Hardware dukaan"
          width={1600}
          height={912}
          fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:py-36">
          <div className="animate-rise inline-flex items-center gap-2 rounded-full border border-gold/40 bg-navy-foreground/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-gold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Pratapgarh, Alwar
          </div>
          <h1 className="animate-rise mt-5 max-w-3xl text-4xl font-semibold leading-[1.05] sm:text-6xl" style={{ animationDelay: "80ms" }}>
            {banner?.title ?? shop.shop_name}
          </h1>
          <p className="animate-rise mt-5 max-w-xl text-lg text-navy-foreground/85" style={{ animationDelay: "160ms" }}>
            {banner?.subtitle ?? shop.hero_tagline}
          </p>
          <div className="animate-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
            <Button asChild variant="gold" size="lg">
              {banner?.cta_link?.startsWith("http") ? (
                <a href={banner.cta_link} target="_blank" rel="noreferrer">{banner.cta_label ?? "Products Dekhein"} <ArrowRight /></a>
              ) : (
                <Link to="/products">{banner?.cta_label ?? "Products Dekhein"} <ArrowRight /></Link>
              )}
            </Button>
            <Button asChild variant="heroOutline" size="lg">
              <a href={whatsappLink("Namaste! Mujhe product ki jaankari chahiye.", shop.whatsapp)} target="_blank" rel="noreferrer">
                <MessageCircle /> WhatsApp Enquiry
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Intro */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:items-center">
        <SectionHeading eyebrow="Humare baare mein" title={`${shop.shop_name} mein aapka swagat hai`} subtitle={shop.intro_text ?? undefined} />
        <div className="grid grid-cols-2 gap-3">
          {[
            { Icon: Clock, label: "Samay", value: `${formatTime(shop.opening_time)} – ${formatTime(shop.closing_time)}` },
            { Icon: MapPin, label: "Location", value: "Jaipur Road, Pratapgarh" },
            { Icon: Phone, label: "Call", value: shop.phone },
            { Icon: Tag, label: "Categories", value: "Paint · Polish · Hardware · Sanitary" },
          ].map(({ Icon, label, value }) => (
            <div key={label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
              <Icon className="h-5 w-5 text-gold" />
              <div className="mt-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
              <div className="mt-1 text-sm font-semibold text-navy">{value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="bg-muted/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Categories" title="Humari product range" subtitle="Category chunein aur poori range dekhein." />
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {topCats.map((c) => (
              <Link
                key={c.id}
                to="/products"
                search={{ category: c.slug }}
                className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-navy shadow-card"
              >
                {c.image_url && (
                  <img src={imageUrl(c.image_url)!} alt={c.name} loading="lazy" width={640} height={800} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-deep via-navy-deep/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-navy-foreground">
                  <div className="font-display text-2xl font-semibold">{c.name}</div>
                  <div className="mt-1 line-clamp-2 text-xs text-navy-foreground/75">{c.description}</div>
                  <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-gold">
                    Dekhein <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Featured" title="Khaas products" />
          <Button asChild variant="outline"><Link to="/products">Sabhi products <ArrowRight /></Link></Button>
        </div>
        {home.featured.length ? (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {home.featured.map((p) => <ProductCard key={p.id} product={p} whatsapp={shop.whatsapp} />)}
          </div>
        ) : (
          <p className="mt-8 text-muted-foreground">Featured products jald hi yahan dikhenge.</p>
        )}
      </section>

      {/* Offers */}
      <section className="relative overflow-hidden bg-gradient-navy py-16 text-navy-foreground">
        <div className="pattern-dots absolute inset-0 opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Special Offers" title="Khaas offers" tone="light" subtitle="Offer ki poori jaankari ke liye WhatsApp ya call karein." />
          {home.offers.length ? (
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {home.offers.map((o) => (
                <div key={o.id} className="overflow-hidden rounded-2xl border border-gold/30 bg-navy-foreground/[0.06] backdrop-blur">
                  {o.image_url && <img src={imageUrl(o.image_url)!} alt={o.title} loading="lazy" className="aspect-video w-full object-cover" />}
                  <div className="p-5">
                    <h3 className="font-display text-xl font-semibold text-gold">{o.title}</h3>
                    {o.description && <p className="mt-2 text-sm text-navy-foreground/80">{o.description}</p>}
                    {o.valid_till && <p className="mt-3 text-xs text-navy-foreground/60">Valid till: {new Date(o.valid_till).toLocaleDateString("en-IN")}</p>}
                    <Button asChild variant="gold" size="sm" className="mt-4">
                      <a href={whatsappLink(`Namaste! Mujhe is offer ki jaankari chahiye: ${o.title}`, shop.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle /> Offer ke baare mein poochein</a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-gold/30 bg-navy-foreground/[0.06] p-6 text-navy-foreground/80">
              Abhi koi naya offer nahi hai. Naye offers ke liye jald hi dobara dekhein ya WhatsApp par poochein.
            </div>
          )}
        </div>
      </section>

      {/* Why us */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="Why choose us?" title="Humein kyun chunein?" align="center" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map(({ Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-border bg-card p-6 shadow-card transition hover:-translate-y-1 hover:shadow-elevated">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold-soft text-navy"><Icon className="h-6 w-6" /></span>
              <h3 className="mt-4 text-lg font-semibold text-navy">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Visit */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid overflow-hidden rounded-3xl bg-gradient-navy text-navy-foreground shadow-elevated md:grid-cols-2">
          <div className="p-8 sm:p-10">
            <div className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Visit our shop</div>
            <h2 className="mt-2 text-3xl font-semibold">Dukaan par aaiye</h2>
            <p className="mt-4 flex gap-2 text-navy-foreground/85"><MapPin className="mt-1 h-5 w-5 shrink-0 text-gold" />{shop.address}</p>
            <p className="mt-3 flex gap-2 text-navy-foreground/85"><Clock className="mt-1 h-5 w-5 shrink-0 text-gold" />{formatTime(shop.opening_time)} – {formatTime(shop.closing_time)} · {shop.holidays}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="gold"><a href={shop.maps_url} target="_blank" rel="noreferrer"><MapPin /> Directions</a></Button>
              <Button asChild variant="heroOutline"><a href={telLink(shop.phone)}><Phone /> Call Now</a></Button>
              <Button asChild variant="whatsapp"><a href={whatsappLink("Namaste!", shop.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a></Button>
            </div>
          </div>
          <img src="/images/hero-shop.jpg" alt="Dukaan ki jhalak" loading="lazy" width={800} height={600} className="h-64 w-full object-cover md:h-full" />
        </div>
      </section>
    </>
  );
}
