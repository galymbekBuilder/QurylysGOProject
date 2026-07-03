import { supabase } from "./supabase";
import type { Product, ProductImage } from "./types";
import { normalizeProductImages } from "./merge-products";

type ProductRow = Product & {
  seller_name?: string;
};

async function loadImagesByProductId(productIds: string[]) {
  const ids = Array.from(new Set(productIds.filter(Boolean)));
  const map = new Map<string, ProductImage[]>();
  if (!ids.length) return map;

  const { data, error } = await supabase
    .from("product_images")
    .select("*")
    .in("product_id", ids);

  if (error || !data) return map;

  for (const image of data as ProductImage[]) {
    const list = map.get(image.product_id) ?? [];
    list.push(image);
    map.set(image.product_id, list);
  }

  return map;
}

async function loadSellerNames(sellerIds: string[]) {
  const ids = Array.from(new Set(sellerIds.filter(Boolean)));
  const map = new Map<string, string>();
  if (!ids.length) return map;

  const { data, error } = await supabase
    .from("profiles")
    .select("id,name")
    .in("id", ids);

  if (error || !data) return map;

  for (const profile of data as Array<{ id: string; name: string }>) {
    map.set(profile.id, profile.name);
  }

  return map;
}

export async function hydrateProducts(rows: ProductRow[]) {
  const imageMap = await loadImagesByProductId(rows.map((p) => p.id));
  const sellerMap = await loadSellerNames(rows.map((p) => p.seller_id));

  return rows.map((p) =>
    normalizeProductImages({
      ...p,
      seller_name: sellerMap.get(p.seller_id) || p.seller_name || "Продавец",
      images: imageMap.get(p.id) ?? [],
    } as Product)
  );
}

export async function loadProductsSortedByDistance(
  latitude: number,
  longitude: number,
  condition?: string | null,
  limit = 500
) {
  const { data, error } = await supabase.rpc("get_products_sorted_by_distance", {
    user_lat: latitude,
    user_lng: longitude,
    product_condition: condition ?? null,
    row_limit: limit,
  });

  if (error) throw error;
  return hydrateProducts((data ?? []) as ProductRow[]);
}

export async function loadActiveProducts(limit = 500) {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return hydrateProducts((data ?? []) as ProductRow[]);
}

/** Все объявления продавца (включая снятые с публикации) — чтобы не терять свои карточки. */
export async function loadSellerProducts(sellerId: string) {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return hydrateProducts((data ?? []) as ProductRow[]);
}

export async function loadProductsByIds(productIds: string[]) {
  const ids = Array.from(new Set(productIds.filter(Boolean)));
  if (!ids.length) return [] as Product[];

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .in("id", ids);

  if (error) throw error;
  return hydrateProducts((data ?? []) as ProductRow[]);
}

export async function loadProductById(productId: string) {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .single();

  if (error || !data) throw error ?? new Error("Product not found");
  const [product] = await hydrateProducts([data as ProductRow]);
  return product;
}
