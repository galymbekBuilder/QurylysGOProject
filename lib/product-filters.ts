import { supabase } from "./supabase";
import {
  buildTechnicalSpecsContains,
  getActiveFilterFieldKeys,
  hasActiveEngineeringFilters,
  matchesEngineeringFilters,
} from "./engineering-filters";
import { hydrateProducts } from "./product-loaders";
import type { EngineeringFilterState, Product } from "./types";

export interface ProductFilterParams {
  category?: string;
  city?: string;
  priceFrom?: number;
  priceTo?: number;
  freeOnly?: boolean;
  condition?: string;
  sellerType?: string;
  wholesaleOnly?: boolean;
  engineering?: EngineeringFilterState;
  limit?: number;
}

type ProductsQuery = ReturnType<ReturnType<typeof supabase.from>["select"]>;

/** Динамическая сборка Supabase-запроса с JSONB-операторами (->>, @>). */
export function applyProductFiltersToQuery(
  query: ProductsQuery,
  params: ProductFilterParams
): ProductsQuery {
  let next = query.eq("is_active", true);

  if (params.category && params.category !== "all") {
    next = next.eq("category", params.category);
  }

  if (params.city && params.city !== "Все города") {
    next = next.eq("city", params.city);
  }

  if (params.freeOnly) {
    next = next.eq("is_free", true);
  } else {
    if (params.priceFrom != null && !Number.isNaN(params.priceFrom)) {
      next = next.gte("price", params.priceFrom);
    }
    if (params.priceTo != null && !Number.isNaN(params.priceTo)) {
      next = next.lte("price", params.priceTo);
    }
  }

  if (params.condition && params.condition !== "all") {
    next = next.eq("condition", params.condition);
  }

  if (params.sellerType && params.sellerType !== "all") {
    next = next.eq("seller_type", params.sellerType);
  }

  if (params.wholesaleOnly) {
    next = next.eq("wholesale", true);
  }

  const engineering = params.engineering;
  if (engineering && hasActiveEngineeringFilters(engineering)) {
    const containsPayload = buildTechnicalSpecsContains(engineering);
    if (containsPayload) {
      next = next.contains("technical_specs", containsPayload);
    }

    if (engineering.subcategory) {
      next = next.filter("technical_specs->>subcategory", "eq", engineering.subcategory);
    }
    if (engineering.stRk) {
      next = next.filter("technical_specs->>st_rk", "eq", engineering.stRk);
    }

    for (const key of getActiveFilterFieldKeys(engineering)) {
      const value = engineering.values[key];
      if (value) {
        next = next.filter(`technical_specs->>${key}`, "eq", value);
      }
    }
  }

  return next;
}

export async function loadProductsWithFilters(params: ProductFilterParams) {
  const limit = params.limit ?? 300;

  let query = supabase.from("products").select("*");
  query = applyProductFiltersToQuery(query, params);

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return hydrateProducts((data ?? []) as Product[]);
}

/** Клиентская фильтрация по инженерным параметрам (для уже загруженного каталога). */
export function filterProductsByEngineeringSpecs(
  products: Product[],
  filters: EngineeringFilterState
): Product[] {
  if (!hasActiveEngineeringFilters(filters)) return products;
  return products.filter((p) => matchesEngineeringFilters(p.technical_specs, filters));
}
