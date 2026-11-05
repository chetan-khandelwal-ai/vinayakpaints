import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Palette, ExternalLink, FolderTree, Image, Inbox, LogOut, Package, Settings, Tag, Tags } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { ProductsTab } from "@/components/admin/ProductsTab";
import { BrandsTab, CategoriesTab } from "@/components/admin/CategoriesBrandsTab";
import { BannersTab, OffersTab } from "@/components/admin/BannersOffersTab";
import { EnquiriesTab } from "@/components/admin/EnquiriesTab";
import { ShopTab } from "@/components/admin/ShopTab";
import { ColoursTab } from "@/components/admin/ColoursTab";
import { supabase } from "@/integrations/supabase/client";
import { endOwnerSession } from "@/lib/owner-auth.functions";
import { clearOwnerLoginMarks, ownerSessionShouldEnd } from "@/lib/owner-session-client";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "products", label: "Products", Icon: Package },
  { key: "categories", label: "Categories", Icon: FolderTree },
  { key: "brands", label: "Brands", Icon: Tags },
  { key: "banners", label: "Banners", Icon: Image },
  { key: "offers", label: "Offers", Icon: Tag },
  { key: "colours", label: "Colours", Icon: Palette },
  { key: "enquiries", label: "Enquiries", Icon: Inbox },
  { key: "shop", label: "Shop Info", Icon: Settings },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export const Route = createFileRoute("/admin")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { tab?: TabKey | undefined } => ({
    tab: TABS.some((t) => t.key === s["tab"]) ? (s["tab"] as TabKey) : undefined,
  }),
  beforeLoad: async () => {
    if (ownerSessionShouldEnd()) {
      clearOwnerLoginMarks();
      await supabase.auth.signOut();
      throw redirect({ to: "/owner-panel" });
    }
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/owner-panel" });
    const { data: owner } = await supabase.rpc("is_owner");
    if (!owner) throw redirect({ to: "/owner-panel" });
  },
  head: () => ({
    meta: [
      { title: "Owner Dashboard — Vinayak Paints & Hardware" },
      { name: "description", content: "Private owner dashboard." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Owner Dashboard — Vinayak" },
      { property: "og:description", content: "Private owner dashboard." },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { tab = "products" } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const endSession = useServerFn(endOwnerSession);

  async function logout() {
    try { await endSession(); } catch { /* ignore */ }
    await qc.cancelQueries();
    qc.clear();
    clearOwnerLoginMarks();
    await supabase.auth.signOut();
    navigate({ to: "/owner-panel", replace: true });
  }

  return (
    <div className="min-h-screen bg-muted/50">
      <header className="sticky top-0 z-40 bg-gradient-navy text-navy-foreground shadow-elevated">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo tone="light" />
          <div className="flex items-center gap-1">
            <Link to="/home" className="hidden items-center gap-1 rounded-md px-3 py-2 text-sm font-semibold text-navy-foreground/80 hover:text-gold sm:inline-flex">
              <ExternalLink className="h-4 w-4" /> Website
            </Link>
            <button onClick={logout} className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-semibold text-gold hover:bg-navy-foreground/10">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 pb-2" aria-label="Dashboard sections">
          {TABS.map(({ key, label, Icon }) => (
            <Link
              key={key}
              to="/admin"
              search={{ tab: key }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition",
                tab === key ? "bg-gradient-gold text-gold-foreground" : "text-navy-foreground/75 hover:bg-navy-foreground/10",
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        {tab === "products" && <ProductsTab />}
        {tab === "categories" && <CategoriesTab />}
        {tab === "brands" && <BrandsTab />}
        {tab === "banners" && <BannersTab />}
        {tab === "offers" && <OffersTab />}
        {tab === "enquiries" && <EnquiriesTab />}
        {tab === "shop" && <ShopTab />}
        {tab === "colours" && <ColoursTab />}
      </main>
    </div>
  );
}
