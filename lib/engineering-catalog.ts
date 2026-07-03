import type { CategoryId } from "./constants";

export type SpecFieldKey =
  | "diameter_mm"
  | "thickness_mm"
  | "width_mm"
  | "length_mm"
  | "outer_diameter_mm"
  | "wall_thickness_mm"
  | "profile_number"
  | "side_a_mm"
  | "side_b_mm"
  | "steel_grade"
  | "strength_grade"
  | "cement_grade"
  | "cement_type"
  | "mix_type"
  | "brick_format"
  | "brick_strength"
  | "fraction"
  | "material_type"
  | "thread_size"
  | "strength_class"
  | "cross_section_mm2"
  | "nominal_current_a"
  | "voltage_v"
  | "nominal_pressure_bar"
  | "power_kw"
  | "flow_rate_m3h"
  | "wear_class"
  | "tile_size"
  | "coverage_m2_per_l"
  | "volume_l"
  | "profile_wave"
  | "coating_type"
  | "radiator_sections";

export type EngineeringFieldType = "chip-select" | "text-input";

export interface EngineeringFieldDef {
  key: SpecFieldKey;
  labelKey: string;
  type: EngineeringFieldType;
  options?: readonly string[];
  unit?: string;
}

export interface EngineeringSubcategoryDef {
  id: string;
  labelKey: string;
  standards: readonly string[];
  fields: readonly EngineeringFieldDef[];
}

export interface EngineeringCategoryDef {
  subcategories: readonly EngineeringSubcategoryDef[];
}

export const STRENGTH_GRADES = [
  "M100",
  "M150",
  "M200",
  "M250",
  "M300",
  "M350",
  "M400",
  "M450",
  "M500",
] as const;

export const REBAR_DIAMETERS_MM = [
  "6",
  "8",
  "10",
  "12",
  "14",
  "16",
  "18",
  "20",
  "22",
  "25",
  "28",
  "32",
  "36",
  "40",
] as const;

export const STEEL_GRADES = ["A400", "A500C", "A500S", "A600", "Ст3сп", "09Г2С"] as const;

export const THREAD_SIZES = ["M6", "M8", "M10", "M12", "M14", "M16", "M20", "M24"] as const;
export const BOLT_LENGTHS_MM = ["20", "30", "40", "50", "60", "80", "100", "120", "150"] as const;
export const STRENGTH_CLASSES = ["4.8", "5.8", "8.8", "10.9", "12.9"] as const;
export const CABLE_CROSS_SECTIONS = ["1.5", "2.5", "4", "6", "10", "16", "25", "35", "50"] as const;
export const BREAKER_CURRENTS_A = ["6", "10", "16", "20", "25", "32", "40", "50", "63"] as const;
export const VOLTAGES = ["220", "380"] as const;
export const PPR_DIAMETERS_MM = ["20", "25", "32", "40", "50", "63", "75", "90", "110"] as const;
export const PRESSURE_BAR = ["10", "16", "20", "25"] as const;
export const HEATING_POWER_KW = ["1.5", "2", "3", "5", "7", "10", "12", "15", "18", "24"] as const;
export const FAN_FLOW_M3H = ["100", "150", "200", "300", "500", "800", "1000"] as const;
export const WEAR_CLASSES = ["21", "22", "23", "31", "32", "33"] as const;
export const TILE_SIZES = ["200×200", "300×300", "300×600", "600×600", "600×1200"] as const;
export const PAINT_VOLUMES_L = ["1", "3", "5", "10", "18"] as const;
export const ROOF_WAVES = ["H44", "H57", "H60", "H75"] as const;
export const COATING_TYPES = ["цинк", "полиэстер", "пурал", "пластизол"] as const;

export const ENGINEERING_CATALOG: Partial<Record<CategoryId, EngineeringCategoryDef>> = {
  "metal-rolling": {
    subcategories: [
      {
        id: "rebar",
        labelKey: "eng_sub_rebar",
        standards: ["СТ РК ISO 6935-2"],
        fields: [
          {
            key: "diameter_mm",
            labelKey: "eng_field_diameter",
            type: "chip-select",
            options: REBAR_DIAMETERS_MM,
            unit: "мм",
          },
          {
            key: "steel_grade",
            labelKey: "eng_field_steel_grade",
            type: "chip-select",
            options: STEEL_GRADES,
          },
        ],
      },
      {
        id: "sheet",
        labelKey: "eng_sub_sheet",
        standards: ["СТ РК 19903-2015"],
        fields: [
          {
            key: "thickness_mm",
            labelKey: "eng_field_thickness",
            type: "chip-select",
            options: ["0.5", "1", "1.5", "2", "3", "4", "5", "6", "8", "10", "12", "14", "16", "20"],
            unit: "мм",
          },
          {
            key: "width_mm",
            labelKey: "eng_field_width",
            type: "chip-select",
            options: ["1000", "1250", "1500"],
            unit: "мм",
          },
          {
            key: "steel_grade",
            labelKey: "eng_field_steel_grade",
            type: "chip-select",
            options: STEEL_GRADES,
          },
        ],
      },
      {
        id: "pipe",
        labelKey: "eng_sub_pipe",
        standards: ["СТ РК 10704-2007"],
        fields: [
          {
            key: "outer_diameter_mm",
            labelKey: "eng_field_outer_diameter",
            type: "chip-select",
            options: ["15", "20", "25", "32", "40", "50", "57", "76", "89", "108", "133", "159", "219", "273", "325"],
            unit: "мм",
          },
          {
            key: "wall_thickness_mm",
            labelKey: "eng_field_wall_thickness",
            type: "chip-select",
            options: ["2", "2.5", "3", "3.5", "4", "5", "6", "8"],
            unit: "мм",
          },
          {
            key: "steel_grade",
            labelKey: "eng_field_steel_grade",
            type: "chip-select",
            options: STEEL_GRADES,
          },
        ],
      },
      {
        id: "channel",
        labelKey: "eng_sub_channel",
        standards: ["СТ РК 8240-97"],
        fields: [
          {
            key: "profile_number",
            labelKey: "eng_field_profile_number",
            type: "chip-select",
            options: ["5", "6.5", "8", "10", "12", "14", "16", "18", "20", "22", "24", "27", "30"],
          },
          {
            key: "steel_grade",
            labelKey: "eng_field_steel_grade",
            type: "chip-select",
            options: STEEL_GRADES,
          },
        ],
      },
      {
        id: "ibeam",
        labelKey: "eng_sub_ibeam",
        standards: ["СТ РК 8239-97"],
        fields: [
          {
            key: "profile_number",
            labelKey: "eng_field_profile_number",
            type: "chip-select",
            options: ["10", "12", "14", "16", "18", "20", "22", "24", "27", "30", "33", "36", "40", "45", "50", "55", "60"],
          },
          {
            key: "steel_grade",
            labelKey: "eng_field_steel_grade",
            type: "chip-select",
            options: STEEL_GRADES,
          },
        ],
      },
      {
        id: "angle",
        labelKey: "eng_sub_angle",
        standards: ["СТ РК 8509-93"],
        fields: [
          {
            key: "side_a_mm",
            labelKey: "eng_field_side_a",
            type: "chip-select",
            options: ["25", "32", "40", "50", "63", "75", "100"],
            unit: "мм",
          },
          {
            key: "side_b_mm",
            labelKey: "eng_field_side_b",
            type: "chip-select",
            options: ["25", "32", "40", "50", "63", "75", "100"],
            unit: "мм",
          },
          {
            key: "thickness_mm",
            labelKey: "eng_field_thickness",
            type: "chip-select",
            options: ["3", "4", "5", "6", "8", "10"],
            unit: "мм",
          },
          {
            key: "steel_grade",
            labelKey: "eng_field_steel_grade",
            type: "chip-select",
            options: STEEL_GRADES,
          },
        ],
      },
    ],
  },
  materials: {
    subcategories: [
      {
        id: "cement",
        labelKey: "eng_sub_cement",
        standards: ["СТ РК 31108-2015"],
        fields: [
          {
            key: "cement_grade",
            labelKey: "eng_field_cement_grade",
            type: "chip-select",
            options: ["М400", "М500", "М600"],
          },
          {
            key: "cement_type",
            labelKey: "eng_field_cement_type",
            type: "chip-select",
            options: ["ПЦ", "ШПЦ", "ССП"],
          },
        ],
      },
      {
        id: "dry-mix",
        labelKey: "eng_sub_dry_mix",
        standards: ["СТ РК 31357-2015"],
        fields: [
          {
            key: "mix_type",
            labelKey: "eng_field_mix_type",
            type: "chip-select",
            options: ["штукатурка", "клей", "стяжка", "шпаклёвка", "гидроизоляция"],
          },
          {
            key: "strength_grade",
            labelKey: "eng_field_strength_grade",
            type: "chip-select",
            options: STRENGTH_GRADES,
          },
        ],
      },
      {
        id: "concrete",
        labelKey: "eng_sub_concrete",
        standards: ["СТ РК EN 206"],
        fields: [
          {
            key: "strength_grade",
            labelKey: "eng_field_strength_grade",
            type: "chip-select",
            options: STRENGTH_GRADES,
          },
        ],
      },
      {
        id: "brick",
        labelKey: "eng_sub_brick",
        standards: ["СТ РК 530-2012"],
        fields: [
          {
            key: "brick_format",
            labelKey: "eng_field_brick_format",
            type: "chip-select",
            options: ["1НФ", "1.4НФ", "2.1НФ"],
          },
          {
            key: "brick_strength",
            labelKey: "eng_field_brick_strength",
            type: "chip-select",
            options: ["М100", "М125", "М150", "М200", "М250", "М300"],
          },
        ],
      },
      {
        id: "aggregate",
        labelKey: "eng_sub_aggregate",
        standards: ["СТ РК 12801-2014"],
        fields: [
          {
            key: "material_type",
            labelKey: "eng_field_material_type",
            type: "chip-select",
            options: ["щебень", "песок", "отсев"],
          },
          {
            key: "fraction",
            labelKey: "eng_field_fraction",
            type: "chip-select",
            options: ["0-5", "5-10", "5-20", "20-40", "40-70"],
            unit: "мм",
          },
        ],
      },
    ],
  },
  fasteners: {
    subcategories: [
      {
        id: "bolt",
        labelKey: "eng_sub_bolt",
        standards: ["СТ РК ISO 4014-2013"],
        fields: [
          { key: "thread_size", labelKey: "eng_field_thread_size", type: "chip-select", options: THREAD_SIZES },
          { key: "length_mm", labelKey: "eng_field_length", type: "chip-select", options: BOLT_LENGTHS_MM, unit: "мм" },
          { key: "strength_class", labelKey: "eng_field_strength_class", type: "chip-select", options: STRENGTH_CLASSES },
        ],
      },
      {
        id: "anchor",
        labelKey: "eng_sub_anchor",
        standards: ["СТ РК 24379-2012"],
        fields: [
          { key: "thread_size", labelKey: "eng_field_thread_size", type: "chip-select", options: THREAD_SIZES },
          { key: "length_mm", labelKey: "eng_field_length", type: "chip-select", options: ["40", "60", "80", "100", "120", "150", "200"], unit: "мм" },
        ],
      },
      {
        id: "screw",
        labelKey: "eng_sub_screw",
        standards: ["СТ РК ISO 7049-2013"],
        fields: [
          { key: "thread_size", labelKey: "eng_field_thread_size", type: "chip-select", options: ["M3", "M4", "M5", "M6", "M8", "M10"] },
          { key: "length_mm", labelKey: "eng_field_length", type: "chip-select", options: ["16", "20", "25", "30", "35", "40", "50", "60"], unit: "мм" },
        ],
      },
      {
        id: "nut",
        labelKey: "eng_sub_nut",
        standards: ["СТ РК ISO 4032-2013"],
        fields: [
          { key: "thread_size", labelKey: "eng_field_thread_size", type: "chip-select", options: THREAD_SIZES },
          { key: "strength_class", labelKey: "eng_field_strength_class", type: "chip-select", options: STRENGTH_CLASSES },
        ],
      },
    ],
  },
  electrical: {
    subcategories: [
      {
        id: "cable",
        labelKey: "eng_sub_cable",
        standards: ["СТ РК 31996-2012"],
        fields: [
          { key: "cross_section_mm2", labelKey: "eng_field_cross_section", type: "chip-select", options: CABLE_CROSS_SECTIONS, unit: "мм²" },
          { key: "voltage_v", labelKey: "eng_field_voltage", type: "chip-select", options: VOLTAGES, unit: "В" },
        ],
      },
      {
        id: "breaker",
        labelKey: "eng_sub_breaker",
        standards: ["СТ РК IEC 60898-1-2013"],
        fields: [
          { key: "nominal_current_a", labelKey: "eng_field_nominal_current", type: "chip-select", options: BREAKER_CURRENTS_A, unit: "А" },
          { key: "voltage_v", labelKey: "eng_field_voltage", type: "chip-select", options: VOLTAGES, unit: "В" },
        ],
      },
      {
        id: "socket",
        labelKey: "eng_sub_socket",
        standards: ["СТ РК 7396-2011"],
        fields: [
          { key: "nominal_current_a", labelKey: "eng_field_nominal_current", type: "chip-select", options: ["10", "16"], unit: "А" },
          { key: "voltage_v", labelKey: "eng_field_voltage", type: "chip-select", options: ["220"], unit: "В" },
        ],
      },
    ],
  },
  plumbing: {
    subcategories: [
      {
        id: "ppr-pipe",
        labelKey: "eng_sub_ppr_pipe",
        standards: ["СТ РК 32415-2013"],
        fields: [
          { key: "outer_diameter_mm", labelKey: "eng_field_outer_diameter", type: "chip-select", options: PPR_DIAMETERS_MM, unit: "мм" },
          { key: "nominal_pressure_bar", labelKey: "eng_field_pressure", type: "chip-select", options: PRESSURE_BAR, unit: "бар" },
        ],
      },
      {
        id: "fitting",
        labelKey: "eng_sub_fitting",
        standards: ["СТ РК 32415-2013"],
        fields: [
          { key: "outer_diameter_mm", labelKey: "eng_field_outer_diameter", type: "chip-select", options: PPR_DIAMETERS_MM, unit: "мм" },
          { key: "nominal_pressure_bar", labelKey: "eng_field_pressure", type: "chip-select", options: PRESSURE_BAR, unit: "бар" },
        ],
      },
      {
        id: "faucet",
        labelKey: "eng_sub_faucet",
        standards: ["СТ РК 19681-2016"],
        fields: [
          { key: "nominal_pressure_bar", labelKey: "eng_field_pressure", type: "chip-select", options: ["6", "10", "16"], unit: "бар" },
        ],
      },
    ],
  },
  finishing: {
    subcategories: [
      {
        id: "tile",
        labelKey: "eng_sub_tile",
        standards: ["СТ РК 6141-2016"],
        fields: [
          { key: "tile_size", labelKey: "eng_field_tile_size", type: "chip-select", options: TILE_SIZES, unit: "мм" },
          { key: "thickness_mm", labelKey: "eng_field_thickness", type: "chip-select", options: ["7", "8", "9", "10", "11", "12"], unit: "мм" },
          { key: "wear_class", labelKey: "eng_field_wear_class", type: "chip-select", options: WEAR_CLASSES },
        ],
      },
      {
        id: "laminate",
        labelKey: "eng_sub_laminate",
        standards: ["СТ РК 32304-2013"],
        fields: [
          { key: "thickness_mm", labelKey: "eng_field_thickness", type: "chip-select", options: ["7", "8", "10", "12"], unit: "мм" },
          { key: "wear_class", labelKey: "eng_field_wear_class", type: "chip-select", options: WEAR_CLASSES },
        ],
      },
      {
        id: "plaster",
        labelKey: "eng_sub_plaster",
        standards: ["СТ РК 31377-2008"],
        fields: [
          { key: "mix_type", labelKey: "eng_field_mix_type", type: "chip-select", options: ["гипсовая", "цементная", "декоративная"] },
          { key: "strength_grade", labelKey: "eng_field_strength_grade", type: "chip-select", options: ["M50", "M75", "M100", "M150"] },
        ],
      },
    ],
  },
  heating: {
    subcategories: [
      {
        id: "radiator",
        labelKey: "eng_sub_radiator",
        standards: ["СТ РК EN 442-2015"],
        fields: [
          { key: "radiator_sections", labelKey: "eng_field_radiator_sections", type: "chip-select", options: ["4", "6", "8", "10", "12", "14"] },
          { key: "power_kw", labelKey: "eng_field_power", type: "chip-select", options: ["0.5", "0.8", "1.0", "1.2", "1.5", "2.0"], unit: "кВт" },
        ],
      },
      {
        id: "boiler",
        labelKey: "eng_sub_boiler",
        standards: ["СТ РК 5751-2015"],
        fields: [
          { key: "power_kw", labelKey: "eng_field_power", type: "chip-select", options: HEATING_POWER_KW, unit: "кВт" },
        ],
      },
      {
        id: "heating-pipe",
        labelKey: "eng_sub_heating_pipe",
        standards: ["СТ РК 30732-2006"],
        fields: [
          { key: "outer_diameter_mm", labelKey: "eng_field_outer_diameter", type: "chip-select", options: ["15", "20", "25", "32", "40", "50"], unit: "мм" },
          { key: "nominal_pressure_bar", labelKey: "eng_field_pressure", type: "chip-select", options: ["16", "25", "40"], unit: "бар" },
        ],
      },
    ],
  },
  paint: {
    subcategories: [
      {
        id: "paint",
        labelKey: "eng_sub_paint",
        standards: ["СТ РК 28196-2019"],
        fields: [
          { key: "volume_l", labelKey: "eng_field_volume", type: "chip-select", options: PAINT_VOLUMES_L, unit: "л" },
          { key: "coverage_m2_per_l", labelKey: "eng_field_coverage", type: "chip-select", options: ["6", "8", "10", "12"], unit: "м²/л" },
        ],
      },
      {
        id: "primer",
        labelKey: "eng_sub_primer",
        standards: ["СТ РК 28196-2019"],
        fields: [
          { key: "volume_l", labelKey: "eng_field_volume", type: "chip-select", options: PAINT_VOLUMES_L, unit: "л" },
          { key: "coverage_m2_per_l", labelKey: "eng_field_coverage", type: "chip-select", options: ["8", "10", "12", "14"], unit: "м²/л" },
        ],
      },
      {
        id: "enamel",
        labelKey: "eng_sub_enamel",
        standards: ["СТ РК 5470-2016"],
        fields: [
          { key: "volume_l", labelKey: "eng_field_volume", type: "chip-select", options: ["0.9", "2.7", "5", "10"], unit: "л" },
          { key: "coverage_m2_per_l", labelKey: "eng_field_coverage", type: "chip-select", options: ["6", "8", "10"], unit: "м²/л" },
        ],
      },
    ],
  },
  ventilation: {
    subcategories: [
      {
        id: "duct",
        labelKey: "eng_sub_duct",
        standards: ["СТ РК 14918-2020"],
        fields: [
          { key: "width_mm", labelKey: "eng_field_width", type: "chip-select", options: ["100", "125", "150", "200", "250", "315", "400"], unit: "мм" },
          { key: "thickness_mm", labelKey: "eng_field_thickness", type: "chip-select", options: ["0.5", "0.7", "0.9", "1.0"], unit: "мм" },
        ],
      },
      {
        id: "fan",
        labelKey: "eng_sub_fan",
        standards: ["СТ РК 10617-2016"],
        fields: [
          { key: "flow_rate_m3h", labelKey: "eng_field_flow_rate", type: "chip-select", options: FAN_FLOW_M3H, unit: "м³/ч" },
          { key: "power_kw", labelKey: "eng_field_power", type: "chip-select", options: ["0.05", "0.1", "0.2", "0.37", "0.55", "0.75", "1.1"], unit: "кВт" },
        ],
      },
    ],
  },
  roofing: {
    subcategories: [
      {
        id: "corrugated-sheet",
        labelKey: "eng_sub_corrugated",
        standards: ["СТ РК 24045-2016"],
        fields: [
          { key: "thickness_mm", labelKey: "eng_field_thickness", type: "chip-select", options: ["0.4", "0.45", "0.5", "0.7"], unit: "мм" },
          { key: "profile_wave", labelKey: "eng_field_profile_wave", type: "chip-select", options: ROOF_WAVES },
          { key: "coating_type", labelKey: "eng_field_coating", type: "chip-select", options: COATING_TYPES },
        ],
      },
      {
        id: "metal-tile",
        labelKey: "eng_sub_metal_tile",
        standards: ["СТ РК 24045-2016"],
        fields: [
          { key: "thickness_mm", labelKey: "eng_field_thickness", type: "chip-select", options: ["0.4", "0.45", "0.5"], unit: "мм" },
          { key: "profile_wave", labelKey: "eng_field_profile_wave", type: "chip-select", options: ["Монтеррей", "Супермонтеррей", "Каскад", "Банга"] },
          { key: "coating_type", labelKey: "eng_field_coating", type: "chip-select", options: COATING_TYPES },
        ],
      },
    ],
  },
};

export function getEngineeringCategoryDef(
  categoryId: string
): EngineeringCategoryDef | null {
  return ENGINEERING_CATALOG[categoryId as CategoryId] ?? null;
}

export function getEngineeringSubcategoryDef(
  categoryId: string,
  subcategoryId: string | null | undefined
): EngineeringSubcategoryDef | null {
  if (!subcategoryId) return null;
  const category = getEngineeringCategoryDef(categoryId);
  return category?.subcategories.find((s) => s.id === subcategoryId) ?? null;
}

export function hasEngineeringCatalog(categoryId: string): boolean {
  return Boolean(getEngineeringCategoryDef(categoryId));
}
