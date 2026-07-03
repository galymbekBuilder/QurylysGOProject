/** UUID v4 (and common variants) for Postgres `uuid` columns — excludes route artifacts like `"index"`. */
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidLike(id: string): boolean {
  return UUID_RE.test(String(id).trim());
}

/** Safe to persist into Supabase foreign-key columns that reference `products.id`. */
export function isPersistedProductId(id: string): boolean {
  return isUuidLike(id);
}

/** Safe to pass to `.eq("id", …)` on `products` (or load from store / mocks). */
export function isValidProductRouteId(id: string): boolean {
  if (!id || id === "index") return false;
  if (id.startsWith("local-") || id.startsWith("mock-")) return true;
  return isUuidLike(id);
}
