import type { Product } from "./types";
import { isPersistedProductId } from "./product-id";

/** Sort nested images by `order` from PostgREST */
export function normalizeProductImages(p: Product): Product {
  if (!p.images?.length) return p;
  const images = [...p.images].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  return { ...p, images };
}

/**
 * Server list wins on id conflict; keep unpublished `local-*` drafts;
 * keep previously loaded real listings (UUID) so refresh does not drop them.
 */
export function mergeProductsFromApi(
  server: Product[],
  previous: Product[]
): Product[] {
  const map = new Map<string, Product>();

  for (const p of server) {
    map.set(p.id, normalizeProductImages(p));
  }

  for (const p of previous) {
    if (String(p.id).startsWith("local-")) {
      map.set(p.id, normalizeProductImages(p));
      continue;
    }
    if (String(p.id).startsWith("mock-")) {
      continue;
    }
    if (isPersistedProductId(p.id) && !map.has(p.id)) {
      map.set(p.id, normalizeProductImages(p));
    }
  }

  return Array.from(map.values())
    .filter((p) => !String(p.id).startsWith("mock-"))
    .sort((a, b) =>
      String(b.created_at ?? "").localeCompare(String(a.created_at ?? ""))
    );
}
