import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Paintbrush, ShieldCheck, ShoppingBag } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { ROLE_KEY, type Role } from "@/lib/shop";
const heroImg = "/images/hero-shop.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vinayak Paints & Hardware — Swagat hai" },
      { name: "description", content: "Vinayak Paints & Hardware, Pratapgarh (Alwar) — Customer, Painter ya Owner chunein aur aage badhein." },
      { property: "og:title", content: "Vinayak Paints & Hardware" },
      { property: "og:description", content: "Paint, Polish, Hardware aur Sanitary — Jaipur Road, Pratapgarh, Alwar." },
    ],
  }),
  component: RoleSelect,
});

const ROLES = [
  { key: "customer", title: "Customer", hint: "Products dekhein aur rate ke liye enquiry karein", Icon: ShoppingBag },
  { key: "painter", title: "Painter", hint: "Paint, polish aur tools ki poori range", Icon: Paintbrush },
  { key: "owner", title: "Owner", hint: "Secure password login ke saath dashboard", Icon: ShieldCheck },
] as const;

function RoleSelect() {
  const navigate = useNavigate();

  function choose(key: (typeof ROLES)[number]["key"]) {
    if (key === "owner") {
      navigate({ to: "/auth" });
      return;
    }
    window.localStorage.setItem(ROLE_KEY, key satisfies Role);
    navigate({ to: "/home" });
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-navy-deep text-navy-foreground">
      <img src={heroImg} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="absolute inset-0 bg-gradient-navy opacity-90" aria-hidden />
      <div className="pattern-dots absolute inset-0 opacity-40" aria-hidden />
      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-12">
        <div className="animate-rise rounded-full bg-navy-foreground/95 px-5 py-3 shadow-elevated">
          <Logo />
        </div>
        <h1 className="animate-rise mt-8 text-center text-4xl font-semibold sm:text-6xl" style={{ animationDelay: "80ms" }}>
          Swagat hai <span className="text-gradient-gold animate-shimmer">Vinayak</span> mein
        </h1>
        <p className="animate-rise mt-4 max-w-xl text-center text-navy-foreground/80" style={{ animationDelay: "160ms" }}>
          Paint, Polish, Hardware aur Sanitary — Pratapgarh, Alwar. Aage badhne ke liye apni pehchaan chunein.
        </p>

        <div className="mt-10 grid w-full gap-4 sm:grid-cols-3">
          {ROLES.map(({ key, title, hint, Icon }, i) => (
            <button
              key={key}
              onClick={() => choose(key)}
              className="animate-rise group relative flex flex-col items-start rounded-2xl border border-gold/25 bg-navy-foreground/[0.06] p-6 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:border-gold hover:bg-navy-foreground/[0.12] hover:shadow-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              style={{ animationDelay: `${240 + i * 90}ms` }}
            >
              <span className="grid h-14 w-14 place-items-center rounded-xl bg-gradient-gold text-gold-foreground shadow-gold">
                <Icon className="h-7 w-7" />
              </span>
              <span className="mt-5 font-display text-2xl font-semibold">{title}</span>
              <span className="mt-1 text-sm text-navy-foreground/70">{hint}</span>
              <span className="mt-6 inline-flex items-center gap-1 text-sm font-bold text-gold">
                Aage badhein <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          ))}
        </div>
        <p className="mt-10 text-center text-xs text-navy-foreground/50">Jaipur Road, Pratapgarh, Near New SBI Bank, Alwar, Rajasthan - 301027</p>
      </div>
    </main>
  );
}
