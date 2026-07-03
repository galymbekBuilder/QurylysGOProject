import { supabase } from "./supabase";
import { isPersistedProductId } from "./product-id";

type DeletedRow = { id: string };

export async function deleteOwnedProduct(productId: string, sellerId: string) {
  if (!isPersistedProductId(productId)) {
    throw new Error("Можно удалить только опубликованное объявление");
  }

  const soft = await supabase
    .from("products")
    .update({ is_active: false })
    .eq("id", productId)
    .eq("seller_id", sellerId)
    .select("id")
    .maybeSingle();

  if (!soft.error && soft.data) {
    return productId;
  }

  const hard = await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("seller_id", sellerId)
    .select("id")
    .maybeSingle();

  if (hard.error || !hard.data) {
    throw hard.error ?? soft.error ?? new Error("Не удалось удалить объявление");
  }

  return productId;
}

export async function deleteOwnedProducts(productIds: string[], sellerId: string) {
  const ids = Array.from(new Set(productIds.filter(isPersistedProductId)));
  if (!ids.length) return [] as string[];

  const soft = await supabase
    .from("products")
    .update({ is_active: false })
    .eq("seller_id", sellerId)
    .in("id", ids)
    .select("id");

  if (!soft.error && soft.data && soft.data.length > 0) {
    return (soft.data as DeletedRow[]).map((row) => row.id);
  }

  const hard = await supabase
    .from("products")
    .delete()
    .eq("seller_id", sellerId)
    .in("id", ids)
    .select("id");

  if (hard.error) {
    throw hard.error;
  }

  return ((hard.data ?? []) as DeletedRow[]).map((row) => row.id);
}
