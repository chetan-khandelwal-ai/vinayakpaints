import { Link } from "@tanstack/react-router";
import { Clock, Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./Logo";
import type { ShopSettings } from "@/lib/catalog.functions";
import { formatTime, telLink } from "@/lib/shop";

export function SiteFooter({ shop }: { shop: ShopSettings }) {
  return (
    <footer className="relative overflow-hidden bg-gradient-navy text-navy-foreground">
      <div className="pattern-dots absolute inset-0 opacity-40" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo tone="light" />
          <p className="mt-4 max-w-md text-sm text-navy-foreground/75">{shop.hero_tagline}</p>
          <div className="mt-5 flex gap-3">
            {[{ href: shop.instagram_url, Icon: Instagram, label: "Instagram" }, { href: shop.facebook_url, Icon: Facebook, label: "Facebook" }].map(({ href, Icon, label }) =>
              href ? (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-gold transition hover:bg-gold hover:text-gold-foreground">
                  <Icon className="h-4 w-4" />
                </a>
              ) : (
                <span key={label} title={`${label} jald aa raha hai`} className="grid h-10 w-10 place-items-center rounded-full border border-navy-foreground/15 text-navy-foreground/40">
                  <Icon className="h-4 w-4" />
                </span>
              ),
            )}
          </div>
        </div>
        <div>
          <h3 className="font-display text-lg text-gold">Quick Links</h3>
          <ul className="mt-4 space-y-2 text-sm text-navy-foreground/80">
            <li><Link to="/products" className="hover:text-gold">Product Catalogue</Link></li>
            <li><Link to="/about" className="hover:text-gold">About Us</Link></li>
            <li><Link to="/visit" className="hover:text-gold">Visit Our Shop</Link></li>
            <li><Link to="/contact" className="hover:text-gold">Contact Us</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg text-gold">Sampark</h3>
          <ul className="mt-4 space-y-3 text-sm text-navy-foreground/80">
            <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{shop.address}</li>
            <li><a href={telLink(shop.phone)} className="flex gap-2 hover:text-gold"><Phone className="h-4 w-4 text-gold" />{shop.phone}</a></li>
            <li><a href={`mailto:${shop.email}`} className="flex gap-2 break-all hover:text-gold"><Mail className="h-4 w-4 shrink-0 text-gold" />{shop.email}</a></li>
            <li className="flex gap-2"><Clock className="h-4 w-4 shrink-0 text-gold" />{formatTime(shop.opening_time)} – {formatTime(shop.closing_time)}</li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-navy-foreground/10 py-5 text-center text-xs text-navy-foreground/60">
        © {new Date().getFullYear()} {shop.shop_name} · Owner: {shop.owner_name}
      </div>
    </footer>
  );
}
