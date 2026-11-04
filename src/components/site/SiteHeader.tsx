import { Link } from "@tanstack/react-router";
import { Menu, Phone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { getStoredRole, telLink, type Role } from "@/lib/shop";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/home", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/colours", label: "Colours" },
  { to: "/paint-advisor", label: "Paint Advisor" },
  { to: "/about", label: "About Us" },
  { to: "/visit", label: "Visit Shop" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader({ phone }: { phone: string }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  useEffect(() => setRole(getStoredRole()), []);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/home" aria-label="Vinayak Paints & Hardware — Home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-navy"
              activeProps={{ className: "text-navy bg-accent" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {role && (
            <Link
              to="/"
              className="hidden rounded-full border border-gold/50 bg-gold-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-navy sm:inline-block"
              title="Role badlein"
            >
              {role === "painter" ? "Painter" : "Customer"}
            </Link>
          )}
          <Button asChild variant="gold" size="sm" className="hidden sm:inline-flex">
            <a href={telLink(phone)}>
              <Phone /> Call Now
            </a>
          </Button>
          <button
            className="grid h-10 w-10 place-items-center rounded-md text-navy lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Menu band karein" : "Menu kholein"}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      <div className={cn("overflow-hidden border-t border-border bg-background transition-[max-height] duration-300 lg:hidden", open ? "max-h-[32rem]" : "max-h-0 border-t-0")}>
        <nav className="flex flex-col px-4 py-2">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-3 text-base font-semibold text-foreground"
              activeProps={{ className: "text-navy bg-accent" }}
            >
              {n.label}
            </Link>
          ))}
          <Link to="/" onClick={() => setOpen(false)} className="px-3 py-3 text-sm font-semibold text-muted-foreground">
            Role badlein
          </Link>
        </nav>
      </div>
    </header>
  );
}
