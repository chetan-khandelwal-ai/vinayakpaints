import { queryOptions } from "@tanstack/react-query";
import {
  getBrands,
  getCategories,
  getHomeData,
  getProduct,
  getShopSettings,
  listProducts,
} from "./catalog.functions";

export const shopQuery = () =>
  queryOptions({ queryKey: ["shop"], queryFn: () => getShopSettings(), staleTime: 60_000 });

export const categoriesQuery = () =>
  queryOptions({ queryKey: ["categories"], queryFn: () => getCategories(), staleTime: 60_000 });

export const brandsQuery = () =>
  queryOptions({ queryKey: ["brands"], queryFn: () => getBrands(), staleTime: 60_000 });

export const homeQuery = () =>
  queryOptions({ queryKey: ["home"], queryFn: () => getHomeData(), staleTime: 30_000 });

export const productsQuery = (filters: { category?: string | undefined; q?: string | undefined; brand?: string | undefined }) =>
  queryOptions({
    queryKey: ["products", filters],
    queryFn: () => listProducts({ data: filters }),
    staleTime: 30_000,
  });

export const productQuery = (slug: string) =>
  queryOptions({ queryKey: ["product", slug], queryFn: () => getProduct({ data: { slug } }), staleTime: 30_000 });
