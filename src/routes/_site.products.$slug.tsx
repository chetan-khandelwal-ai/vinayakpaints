import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, Phone } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AvailabilityBadge } from "@/components/site/AvailabilityBadge";
import { EnquireButton, ProductCard } from "@/components/site/ProductCard";
import { productQuery, shopQuery } from "@/lib/queries";
import { imageUrl, telLink } from "@/lib/shop";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/products/$slug")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(productQuery(params.slug));
    if (!data?.product) throw notFound();
    return { name: data.product.name, brand: data.product.brand?.name, description: data.product.description };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Product — Vinayak Paints & Hardware" }, { name: "robots", content: "noindex" }] };
    const title = `${loaderData.name}${loaderData.brand ? ` (${loaderData.brand})` : ""} — Vinayak Paints & Hardware`;
    const description = (loaderData.description ?? `${loaderData.name} Vinayak Paints & Hardware, Pratapgarh (Alwar) par uplabdh.`).slice(0, 160);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold text-navy">Product nahi mila</h1>
      <Button asChild className="mt-6"><Link to="/products">Catalogue par jaayein</Link></Button>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(productQuery(slug));
  const { data: shop } = useSuspenseQuery(shopQuery());
  const [idx, setIdx] = useState(0);
  const [variant, setVariant] = useState<string | null>(null);
  if (!data?.product) return null;
  const { product, related } = data;
  const images = product.images.map((i) => imageUrl(i)!).filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <Link to="/products" search={product.category ? { category: product.category.slug } : {}} className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-navy">
        <ChevronLeft className="h-4 w-4" /> {product.category?.name ?? "Catalogue"}
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-3xl border border-border bg-muted shadow-card">
            {images[idx] ? (
              <img src={images[idx]} alt={product.name} width={900} height={900} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center font-display text-6xl text-navy/20">V</div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((src, i) => (
                <button key={src + i} onClick={() => setIdx(i)} className={cn("h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2", i === idx ? "border-gold" : "border-transparent")} aria-label={`Photo ${i + 1}`}>
                  <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          {product.brand && <div className="text-xs font-bold uppercase tracking-[0.2em] text-gold">{product.brand.name}</div>}
          <h1 className="mt-2 text-3xl font-semibold text-navy sm:text-4xl">{product.name}</h1>
          <div className="mt-4"><AvailabilityBadge status={product.availability} /></div>
          {product.description && <p className="mt-6 whitespace-pre-line text-muted-foreground">{product.description}</p>}

          {product.variants.length > 0 && (
            <div className="mt-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-navy">Available variants</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button key={v} onClick={() => setVariant(variant === v ? null : v)} className={cn("rounded-full border px-4 py-2 text-sm font-semibold transition", variant === v ? "border-navy bg-navy text-navy-foreground" : "border-border bg-card hover:border-gold")}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <EnquireButton productName={product.name} brand={product.brand?.name} variant={variant} whatsapp={shop.whatsapp} size="lg" className="flex-1" />
            <Button asChild variant="outline" size="lg"><a href={telLink(shop.phone)}><Phone /> Call karein</a></Button>
          </div>

          {product.specifications.length > 0 && (
            <div className="mt-10 overflow-hidden rounded-2xl border border-border">
              <h2 className="bg-muted px-4 py-3 text-sm font-bold uppercase tracking-wider text-navy">Specifications</h2>
              <dl className="divide-y divide-border">
                {product.specifications.map((s, i) => (
                  <div key={i} className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                    <dt className="font-semibold text-muted-foreground">{s.label}</dt>
                    <dd className="col-span-2 text-foreground">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-semibold text-navy">Isi category ke aur products</h2>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} whatsapp={shop.whatsapp} />)}
          </div>
        </section>
      )}
    </div>
  );
}
