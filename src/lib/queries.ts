import { queryOptions } from "@tanstack/react-query";
import {
  getBrands,
  getCategories,
  getColourShades,
  getHomeData,
  getProduct,
  getShopSettings,
  listProducts,
} from "./catalog.functions";

export const shopQuery = () =>
  queryOptions({ queryKey: ["shop"], queryFn: () => getShopSettings(), staleTime: 60_000 });

export const categoriesQuery = () =>
  queryOptions({ queryKey: ["categories"], queryFn: async () => (await getCategories()) ?? [], staleTime: 60_000 });

export const brandsQuery = () =>
  queryOptions({ queryKey: ["brands"], queryFn: async () => (await getBrands()) ?? [], staleTime: 60_000 });

export const homeQuery = () =>
  queryOptions({ queryKey: ["home"], queryFn: async () => (await getHomeData()) ?? { banners: [], offers: [], featured: [] }, staleTime: 30_000 });

export const productsQuery = (filters: { category?: string | undefined; q?: string | undefined; brand?: string | undefined }) =>
  // A server reply can come back empty (e.g. right after a new publish); never
  // hand React Query `undefined`, which crashes the page.
  queryOptions({
    queryKey: ["products", filters],
    queryFn: async () => (await listProducts({ data: filters })) ?? [],
    staleTime: 30_000,
  });

export const productQuery = (slug: string) =>
  queryOptions({ queryKey: ["product", slug], queryFn: async () => (await getProduct({ data: { slug } })) ?? null, staleTime: 30_000 });

export const coloursQuery = () =>
  queryOptions({ queryKey: ["colours"], queryFn: async () => (await getColourShades()) ?? [], staleTime: 60_000 });
