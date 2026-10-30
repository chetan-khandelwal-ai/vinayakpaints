import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { shopQuery } from "@/lib/queries";
import { whatsappLink } from "@/lib/shop";

export const Route = createFileRoute("/_site")({
  loader: ({ context }) => context.queryClient.ensureQueryData(shopQuery()),
  component: SiteLayout,
});

function SiteLayout() {
  const { data: shop } = useSuspenseQuery(shopQuery());
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader phone={shop.phone} />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter shop={shop} />
      <a
        href={whatsappLink("Namaste! Mujhe product ke baare mein jaankari chahiye.", shop.whatsapp)}
        target="_blank"
        rel="noreferrer"
        aria-label="WhatsApp par baat karein"
        className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-elevated transition-transform hover:scale-110"
      >
        <MessageCircle className="h-7 w-7" />
      </a>
    </div>
  );
}
