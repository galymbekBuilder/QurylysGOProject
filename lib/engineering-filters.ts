import {
  getEngineeringCategoryDef,
  getEngineeringSubcategoryDef,
  hasEngineeringCatalog,
  type SpecFieldKey,
} from "./engineering-catalog";
import { t, type AppLang } from "./i18n";
import type { EngineeringFilterState, ProductTechnicalSpecs } from "./types";

export { hasEngineeringCatalog, getEngineeringCategoryDef, getEngineeringSubcategoryDef };

export const EMPTY_ENGINEERING_FILTERS: EngineeringFilterState = {
  subcategory: null,
  stRk: null,
  values: {},
};

export function patchEngineeringFilters(
  current: EngineeringFilterState,
  partial: Partial<EngineeringFilterState>
): EngineeringFilterState {
  return {
    ...current,
    ...partial,
    values:
      partial.values !== undefined
        ? { ...current.values, ...partial.values }
        : current.values,
  };
}

export function setEngineeringSubcategory(
  _current: EngineeringFilterState,
  subcategory: string | null
): EngineeringFilterState {
  return { subcategory, stRk: null, values: {} };
}

export function setEngineeringFieldValue(
  current: EngineeringFilterState,
  key: SpecFieldKey | string,
  value: string | null
): EngineeringFilterState {
  const values = { ...current.values };
  if (value == null || value === "") {
    delete values[key];
  } else {
    values[key] = value;
  }
  return { ...current, values };
}

/** Обратная совместимость: старые записи с `diameter` без subcategory. */
export function normalizeProductSpecs(
  specs: ProductTechnicalSpecs | null | undefined
): ProductTechnicalSpecs {
  const data: ProductTechnicalSpecs = { ...(specs ?? {}) };

  if (data.diameter != null && data.diameter_mm == null) {
    data.diameter_mm = data.diameter;
    if (!data.subcategory) {
      data.subcategory = "rebar";
    }
  }

  return data;
}

export function specsToFilterState(
  specs: ProductTechnicalSpecs | null | undefined
): EngineeringFilterState {
  const data = normalizeProductSpecs(specs);
  const values: Record<string, string | null> = {};

  for (const [key, raw] of Object.entries(data)) {
    if (key === "subcategory" || key === "st_rk" || key === "diameter") continue;
    if (raw != null && raw !== "") {
      values[key] = String(raw);
    }
  }

  return {
    subcategory: data.subcategory ?? null,
    stRk: data.st_rk ?? null,
    values,
  };
}

export function hasActiveEngineeringFilters(filters: EngineeringFilterState): boolean {
  if (filters.subcategory || filters.stRk) return true;
  return Object.values(filters.values).some((v) => Boolean(v));
}

function normalizeComparable(value: string | number | undefined | null): string | null {
  if (value == null || value === "") return null;
  return String(value).trim();
}

export function matchesEngineeringFilters(
  specs: ProductTechnicalSpecs | null | undefined,
  filters: EngineeringFilterState
): boolean {
  if (!hasActiveEngineeringFilters(filters)) return true;

  const data = normalizeProductSpecs(specs);

  if (filters.subcategory && data.subcategory !== filters.subcategory) {
    return false;
  }

  if (filters.stRk && data.st_rk !== filters.stRk) {
    return false;
  }

  for (const [key, filterValue] of Object.entries(filters.values)) {
    if (!filterValue) continue;
    const productValue = normalizeComparable(data[key]);
    if (productValue !== normalizeComparable(filterValue)) {
      return false;
    }
  }

  return true;
}

export function buildTechnicalSpecsPayload(
  categoryId: string,
  filters: EngineeringFilterState
): ProductTechnicalSpecs | null {
  if (!hasEngineeringCatalog(categoryId)) return null;
  if (!hasActiveEngineeringFilters(filters)) return null;

  const payload: ProductTechnicalSpecs = {};

  if (filters.subcategory) payload.subcategory = filters.subcategory;
  if (filters.stRk) payload.st_rk = filters.stRk;

  for (const [key, value] of Object.entries(filters.values)) {
    if (value) payload[key] = value;
  }

  return Object.keys(payload).length ? payload : null;
}

export function resetEngineeringSpecsForCategory(
  _categoryId: string
): EngineeringFilterState {
  return { ...EMPTY_ENGINEERING_FILTERS };
}

export function buildTechnicalSpecsContains(
  filters: EngineeringFilterState
): Record<string, string> | null {
  const payload: Record<string, string> = {};

  if (filters.subcategory) payload.subcategory = filters.subcategory;
  if (filters.stRk) payload.st_rk = filters.stRk;

  for (const [key, value] of Object.entries(filters.values)) {
    if (value) payload[key] = value;
  }

  return Object.keys(payload).length ? payload : null;
}

export function getActiveFilterFieldKeys(
  filters: EngineeringFilterState
): string[] {
  return Object.entries(filters.values)
    .filter(([, value]) => Boolean(value))
    .map(([key]) => key);
}

export function getEngineeringPreviewLines(
  categoryId: string,
  filters: EngineeringFilterState,
  lang?: AppLang
): string[] {
  if (!hasActiveEngineeringFilters(filters)) return [];

  const lines: string[] = [];
  const subcategoryDef = getEngineeringSubcategoryDef(categoryId, filters.subcategory);

  if (subcategoryDef) {
    lines.push(
      `${t(lang, "filter_engineering_subcategory")}: ${t(lang, subcategoryDef.labelKey)}`
    );
  }
  if (filters.stRk) {
    lines.push(`${t(lang, "filter_engineering_st_rk")}: ${filters.stRk}`);
  }
  if (subcategoryDef) {
    for (const field of subcategoryDef.fields) {
      const value = filters.values[field.key];
      if (value) {
        const unit = field.unit ? ` ${field.unit}` : "";
        lines.push(`${t(lang, field.labelKey)}: ${value}${unit}`);
      }
    }
  }

  return lines;
}
