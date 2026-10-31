import { createFileRoute } from "@tanstack/react-router";

// Serves shop/product photos from the private storage bucket. The bucket has no
// public read rule (nobody can list or download it directly); this route reads
// on the server, only from the photo folders the dashboard uploads to, and only
// files named the way uploads are named (random id + image extension).
const KEY_PATTERN =
  /^(products|categories|banners|offers|shop)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|jpeg|png|gif|avif)$/i;

export const Route = createFileRoute("/api/public/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!KEY_PATTERN.test(path)) {
          return new Response("Not found", { status: 404 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("product-images").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        const type = data.type && data.type.startsWith("image/") && data.type !== "image/svg+xml" ? data.type : "image/webp";
        return new Response(data, {
          headers: {
            "content-type": type,
            "x-content-type-options": "nosniff",
            "cache-control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
