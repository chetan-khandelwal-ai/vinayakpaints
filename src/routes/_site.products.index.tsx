import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/site/ProductCard";
import { PageHero } from "@/components/site/Section";
import { categoriesQuery, productsQuery, shopQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

type Search = { category?: string | undefined; q?: string | undefined };

export const Route = createFileRoute("/_site/products/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    category: typeof s["category"] === "string" && s["category"] ? s["category"] : undefined,
    q: typeof s["q"] === "string" && s["q"] ? s["q"] : undefined,
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQuery(deps)),
      context.queryClient.ensureQueryData(categoriesQuery()),
    ]),
  head: () => ({
    meta: [
      { title: "Product Catalogue — Paint, Polish, Hardware, Sanitary | Vinayak" },
      { name: "description", content: "Vinayak Paints & Hardware ki poori product range dekhein. Rate ke liye 'Enquire for Price' dabakar WhatsApp karein." },
      { property: "og:title", content: "Product Catalogue — Vinayak Paints & Hardware" },
      { property: "og:description", content: "Paint, Polish, Hardware aur Sanitary products ki poori range." },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { data: products } = useSuspenseQuery(productsQuery(search));
  const { data: categories } = useSuspenseQuery(categoriesQuery());
  const { data: shop } = useSuspenseQuery(shopQuery());
  const [q, setQ] = useState(search.q ?? "");

  useEffect(() => {
    const t = setTimeout(() => {
      if ((search.q ?? "") !== q) navigate({ to: "/products", search: { category: search.category, q: q || undefined }, replace: true });
    }, 350);
    return () => clearTimeout(t);
  }, [q, search.q, navigate]);

  const top = categories.filter((c) => !c.parent_id);
  const active = categories.find((c) => c.slug === search.category);
  const activeRoot = active?.parent_id ? categories.find((c) => c.id === active.parent_id) : active;
  const subs = activeRoot ? categories.filter((c) => c.parent_id === activeRoot.id) : [];

  return (
    <>
      <PageHero eyebrow="Product Catalogue" title={active ? active.name : "Sabhi Products"} subtitle={active?.description ?? "Rate jaanne ke liye kisi bhi product par 'Enquire for Price' dabayein."}>
        <div className="relative mt-8 max-w-xl">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Product khojein…"
            className="h-12 rounded-xl border-0 bg-card pl-12 text-base text-foreground"
            aria-label="Product khojein"
          />
        </div>
      </PageHero>

      <div className="sticky top-16 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6">
          <Chip active={!search.category} to={undefined} q={search.q}>Sabhi</Chip>
          {top.map((c) => (
            <Chip key={c.id} active={activeRoot?.id === c.id} to={c.slug} q={search.q}>{c.name}</Chip>
          ))}
        </div>
        {subs.length > 0 && (
          <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-3 sm:px-6">
            {subs.map((c) => (
              <Chip key={c.id} small active={active?.id === c.id} to={c.slug} q={search.q}>{c.name}</Chip>
            ))}
          </div>
        )}
      </div>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-sm text-muted-foreground">{products.length} products</p>
        {products.length ? (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} product={p} whatsapp={shop.whatsapp} />)}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
            Koi product nahi mila. Doosra shabd try karein ya WhatsApp par poochein.
          </div>
        )}
      </section>
    </>
  );
}

function Chip({ children, active, to, q, small }: { children: React.ReactNode; active: boolean; to: string | undefined; q?: string | undefined; small?: boolean }) {
  return (
    <Link
      to="/products"
      search={{ category: to, q }}
      className={cn(
        "shrink-0 rounded-full border px-4 font-semibold transition-colors",
        small ? "py-1 text-xs" : "py-2 text-sm",
        active ? "border-navy bg-navy text-navy-foreground" : "border-border bg-card text-foreground hover:border-gold",
      )}
    >
      {children}
    </Link>
  );
}
