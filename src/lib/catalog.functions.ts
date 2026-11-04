import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Public, read-only catalogue access. Products table has no price column, so
// nothing price-related can ever be returned from these endpoints.

function publicClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

const PRODUCT_FIELDS =
  "id, name, slug, description, specifications, variants, availability, images, is_featured, brand:brands(id, name), category:categories(id, name, slug, parent_id)";

export type PublicProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  specifications: { label: string; value: string }[];
  variants: string[];
  availability: string;
  images: string[];
  is_featured: boolean;
  brand: { id: string; name: string } | null;
  category: { id: string; name: string; slug: string; parent_id: string | null } | null;
};

export type ShopSettings = Database["public"]["Tables"]["shop_settings"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Banner = Database["public"]["Tables"]["banners"]["Row"];
export type Offer = Database["public"]["Tables"]["offers"]["Row"];

function asProducts(rows: unknown): PublicProduct[] {
  return ((rows as PublicProduct[]) ?? []).map((p) => ({
    ...p,
    specifications: Array.isArray(p.specifications) ? p.specifications : [],
  }));
}

export const getShopSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient().from("shop_settings").select("*").eq("id", 1).single();
  if (error) throw new Error(error.message);
  return data as ShopSettings;
});

export const getCategories = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("categories")
    .select("*")
    .order("sort_order")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
});

export const getHomeData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const [banners, offers, featured] = await Promise.all([
    sb.from("banners").select("*").eq("is_active", true).order("sort_order"),
    sb.from("offers").select("*").eq("is_active", true).order("created_at", { ascending: false }),
    sb.from("products").select(PRODUCT_FIELDS).eq("is_featured", true).order("created_at", { ascending: false }).limit(8),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  return {
    banners: (banners.data ?? []) as Banner[],
    offers: ((offers.data ?? []) as Offer[]).filter((o) => !o.valid_till || o.valid_till >= today),
    featured: asProducts(featured.data),
  };
});

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator((input: { category?: string | undefined; q?: string | undefined; brand?: string | undefined }) => ({
    category: typeof input?.category === "string" ? input.category.slice(0, 80) : undefined,
    q: typeof input?.q === "string" ? input.q.slice(0, 80) : undefined,
    brand: typeof input?.brand === "string" ? input.brand.slice(0, 80) : undefined,
  }))
  .handler(async ({ data }) => {
    const sb = publicClient();
    let query = sb.from("products").select(PRODUCT_FIELDS).order("name").limit(500);
    if (data.category) {
      const { data: cats } = await sb.from("categories").select("id, slug, parent_id");
      const root = cats?.find((c) => c.slug === data.category);
      if (!root) return [] as PublicProduct[];
      const ids = new Set([root.id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const c of cats ?? []) if (c.parent_id && ids.has(c.parent_id) && !ids.has(c.id)) { ids.add(c.id); grew = true; }
      }
      query = query.in("category_id", [...ids]);
    }
    if (data.brand) query = query.eq("brand_id", data.brand);
    if (data.q) {
      const term = data.q.replace(/[%,()]/g, " ").trim();
      if (term) query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
    }
    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);
    return asProducts(rows);
  });

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => ({ slug: String(input.slug).slice(0, 120) }))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: row, error } = await sb.from("products").select(PRODUCT_FIELDS).eq("slug", data.slug).maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) return null;
    const product = asProducts([row])[0];
    if (!product) return null;
    let related: PublicProduct[] = [];
    if (product.category) {
      const { data: rel } = await sb
        .from("products")
        .select(PRODUCT_FIELDS)
        .eq("category_id", product.category.id)
        .neq("id", product.id)
        .limit(4);
      related = asProducts(rel);
    }
    return { product, related };
  });

export const getBrands = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await publicClient().from("brands").select("id, name").order("name");
  return data ?? [];
});

export type ColourShade = {
  id: string;
  name: string;
  code: string;
  hex: string;
  family: string;
  collection: string;
  notes: string | null;
  brand: { id: string; name: string } | null;
  product: { slug: string; name: string; availability: string; brand: { name: string } | null } | null;
};

export const getColourShades = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("colour_shades")
    .select("id, name, code, hex, family, collection, notes, brand:brands(id, name), product:products(slug, name, availability, brand:brands(name))")
    .eq("is_active", true)
    .order("sort_order")
    .order("code")
    .limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ColourShade[];
});
