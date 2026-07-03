import type { AppLang } from "./i18n";
import { CATEGORIES, type CategoryId } from "./constants";

/** English names for category ids (same order as CATEGORIES). */
const EN: Record<CategoryId, string> = {
  tools: "Tools & plumbing",
  "hand-tools": "Hand tools",
  "doors-windows": "Doors, windows, stairs",
  electrical: "Electrical",
  plumbing: "Plumbing & water",
  inventory: "Construction inventory",
  materials: "Building materials",
  "metal-rolling": "Metal rolling & rebar",
  finishing: "Finishing materials",
  security: "Security systems",
  fasteners: "Fasteners",
  heating: "Heating",
  paint: "Paints & coatings",
  ventilation: "Ventilation",
  equipment: "Equipment",
  roofing: "Roofing & facades",
};

/** Kazakh (short labels). */
const KZ: Partial<Record<CategoryId, string>> = {
  tools: "Құрал-сайман, сантехника",
  "hand-tools": "Қол құралдары",
  "doors-windows": "Есік, терезе",
  electrical: "Электрика",
  plumbing: "Су жүргізу",
  inventory: "Инвентарь",
  materials: "Құрылыс материалдары",
  "metal-rolling": "Металл прокат, арматура",
  finishing: "Сәндеу",
  security: "Қауіпсіздік",
  fasteners: "Бекітуші",
  heating: "Жылу",
  paint: "Бояу",
  ventilation: "Вентиляция",
  equipment: "Техника",
  roofing: "Шатыр, фасад",
};

export function categoryLabel(lang: AppLang | undefined, id: string): string {
  const l = lang ?? "ru";
  const base = CATEGORIES.find((c) => c.id === id)?.name ?? id;
  if (l === "en") return EN[id as CategoryId] ?? base;
  if (l === "kz") return KZ[id as CategoryId] ?? base;
  return base;
}
