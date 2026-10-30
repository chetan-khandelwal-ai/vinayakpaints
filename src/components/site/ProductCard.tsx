import { Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicProduct } from "@/lib/catalog.functions";
import { getStoredRole, imageUrl, productEnquiryLink } from "@/lib/shop";
import { AvailabilityBadge } from "./AvailabilityBadge";

export function EnquireButton({
  productName,
  brand,
  variant,
  whatsapp,
  size = "default",
  className,
}: {
  productName: string;
  brand?: string | null | undefined;
  variant?: string | null | undefined;
  whatsapp?: string | undefined;
  size?: "default" | "sm" | "lg";
  className?: string | undefined;
}) {
  return (
    <Button
      variant="whatsapp"
      size={size}
      className={className}
      onClick={() => {
        const url = productEnquiryLink({ productName, brand, variant, role: getStoredRole(), number: whatsapp });
        window.open(url, "_blank", "noopener");
      }}
    >
      <MessageCircle /> Enquire for Price
    </Button>
  );
}

export function ProductCard({ product, whatsapp }: { product: PublicProduct; whatsapp?: string | undefined }) {
  const img = imageUrl(product.images[0]);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated">
      <Link to="/products/$slug" params={{ slug: product.slug }} className="relative block aspect-[4/3] overflow-hidden bg-muted">
        {img ? (
          <img src={img} alt={product.name} loading="lazy" width={640} height={480} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center font-display text-3xl text-navy/30">V</div>
        )}
        <div className="absolute left-3 top-3">
          <AvailabilityBadge status={product.availability} />
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-foreground/60">
          {product.brand?.name ?? product.category?.name ?? "\u00a0"}
        </div>
        <Link to="/products/$slug" params={{ slug: product.slug }} className="mt-1 font-display text-lg font-semibold leading-snug text-navy hover:underline">
          {product.name}
        </Link>
        {product.variants.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {product.variants.slice(0, 3).map((v) => (
              <span key={v} className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">{v}</span>
            ))}
            {product.variants.length > 3 && <span className="px-1 text-[11px] text-muted-foreground">+{product.variants.length - 3}</span>}
          </div>
        )}
        <div className="mt-auto pt-4">
          <EnquireButton productName={product.name} brand={product.brand?.name} whatsapp={whatsapp} className="w-full" />
        </div>
      </div>
    </article>
  );
}
