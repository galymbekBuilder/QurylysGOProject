import { supabase } from "./supabase";
import { isPersistedProductId } from "./product-id";
import type { CartItem, Product, RelatedProduct } from "./types";

type RelatedRule = {
  targetCategory: string;
  targetSubcategory?: string;
  titleIncludes?: string;
};

const RELATED_RULES: Record<string, RelatedRule[]> = {
  brick: [
    { targetCategory: "materials", targetSubcategory: "cement" },
    { targetCategory: "materials", targetSubcategory: "dry-mix", titleIncludes: "сетк" },
    { targetCategory: "fasteners", titleIncludes: "сетк" },
  ],
  rebar: [
    { targetCategory: "materials", targetSubcategory: "cement" },
    { targetCategory: "materials", targetSubcategory: "dry-mix" },
  ],
  cement: [{ targetCategory: "materials", targetSubcategory: "aggregate" }],
  concrete: [{ targetCategory: "materials", targetSubcategory: "aggregate" }],
  "ppr-pipe": [
    { targetCategory: "plumbing", targetSubcategory: "fitting" },
    { targetCategory: "plumbing", targetSubcategory: "faucet" },
  ],
  tile: [
    { targetCategory: "materials", targetSubcategory: "dry-mix", titleIncludes: "клей" },
    { targetCategory: "finishing", targetSubcategory: "plaster" },
  ],
  laminate: [{ targetCategory: "finishing", targetSubcategory: "plaster" }],
  cable: [
    { targetCategory: "electrical", targetSubcategory: "breaker" },
    { targetCategory: "electrical", targetSubcategory: "socket" },
  ],
  paint: [{ targetCategory: "paint", targetSubcategory: "primer" }],
  enamel: [{ targetCategory: "paint", targetSubcategory: "primer" }],
  "corrugated-sheet": [
    { targetCategory: "fasteners", targetSubcategory: "screw" },
    { targetCategory: "fasteners", targetSubcategory: "bolt" },
  ],
  "metal-tile": [{ targetCategory: "fasteners", targetSubcategory: "screw" }],
  radiator: [{ targetCategory: "heating", targetSubcategory: "heating-pipe" }],
  boiler: [{ targetCategory: "heating", targetSubcategory: "heating-pipe" }],
};

const CATEGORY_FALLBACK_RULES: Record<string, RelatedRule[]> = {
  materials: [{ targetCategory: "materials", targetSubcategory: "cement" }],
  "metal-rolling": [{ targetCategory: "materials", targetSubcategory: "cement" }],
  plumbing: [{ targetCategory: "plumbing", targetSubcategory: "fitting" }],
  electrical: [{ targetCategory: "electrical", targetSubcategory: "breaker" }],
  finishing: [{ targetCategory: "materials", targetSubcategory: "dry-mix" }],
  paint: [{ targetCategory: "paint", targetSubcategory: "primer" }],
  roofing: [{ targetCategory: "fasteners", targetSubcategory: "screw" }],
};

function toRelatedProduct(product: Product): RelatedProduct {
  return {
    id: product.id,
    title: product.title,
    price: Number(product.price) || 0,
    image_url: product.images?.[0]?.url ?? null,
  };
}

function rulesForProduct(product: Product): RelatedRule[] {
  const subcategory = product.technical_specs?.subcategory ?? "";
  if (subcategory && RELATED_RULES[subcategory]) {
    return RELATED_RULES[subcategory];
  }
  return CATEGORY_FALLBACK_RULES[product.category] ?? [];
}

function matchesRule(product: Product, rule: RelatedRule): boolean {
  if (product.category !== rule.targetCategory) return false;

  const subcategory = product.technical_specs?.subcategory ?? "";
  if (rule.targetSubcategory && subcategory === rule.targetSubcategory) {
    return true;
  }
  if (rule.titleIncludes) {
    return product.title.toLowerCase().includes(rule.titleIncludes.toLowerCase());
  }
  return !rule.targetSubcategory && !rule.titleIncludes;
}

function findLocalRelatedProducts(
  source: Product,
  catalog: Product[],
  excludedIds: Set<string>,
  limit = 8
): RelatedProduct[] {
  const rules = rulesForProduct(source);
  if (!rules.length) return [];

  const results: RelatedProduct[] = [];
  for (const candidate of catalog) {
    if (excludedIds.has(candidate.id) || candidate.id === source.id) continue;
    if (candidate.is_active === false) continue;
    if (rules.some((rule) => matchesRule(candidate, rule))) {
      results.push(toRelatedProduct(candidate));
      excludedIds.add(candidate.id);
      if (results.length >= limit) break;
    }
  }
  return results;
}

export async function fetchRelatedProductsForCart(
  cart: CartItem[],
  catalog: Product[] = []
): Promise<RelatedProduct[]> {
  const persistedIds = cart
    .map((item) => item.product_id)
    .filter((id) => isPersistedProductId(id));

  if (!persistedIds.length) {
    return [];
  }

  const inCart = new Set(persistedIds);
  const merged = new Map<string, RelatedProduct>();
  let rpcAvailable = true;

  for (const productId of persistedIds) {
    const { data, error } = await supabase.rpc("get_related_products", {
      current_product_id: productId,
    });

    if (error) {
      rpcAvailable = false;
      break;
    }

    for (const row of (data ?? []) as RelatedProduct[]) {
      if (inCart.has(row.id) || merged.has(row.id)) continue;
      merged.set(row.id, {
        id: row.id,
        title: row.title,
        price: Number(row.price) || 0,
        image_url: row.image_url ?? null,
      });
    }
  }

  if (merged.size === 0 && catalog.length > 0) {
    const excluded = new Set(inCart);
    for (const productId of persistedIds) {
      const source = catalog.find((p) => p.id === productId);
      if (!source) continue;
      for (const item of findLocalRelatedProducts(source, catalog, excluded)) {
        merged.set(item.id, item);
      }
    }
  }

  if (!rpcAvailable && merged.size === 0 && catalog.length > 0) {
    const excluded = new Set(inCart);
    for (const productId of persistedIds) {
      const source = catalog.find((p) => p.id === productId);
      if (!source) continue;
      for (const item of findLocalRelatedProducts(source, catalog, excluded)) {
        merged.set(item.id, item);
      }
    }
  }

  return Array.from(merged.values());
}
