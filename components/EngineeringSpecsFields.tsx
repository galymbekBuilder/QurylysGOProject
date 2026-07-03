import { View, Text, TouchableOpacity, type TextStyle } from "react-native";
import {
  getEngineeringCategoryDef,
  getEngineeringSubcategoryDef,
  hasEngineeringCatalog,
  type EngineeringFieldDef,
} from "@/lib/engineering-catalog";
import {
  patchEngineeringFilters,
  setEngineeringFieldValue,
  setEngineeringSubcategory,
} from "@/lib/engineering-filters";
import { COLORS } from "@/lib/constants";
import type { EngineeringFilterState } from "@/lib/types";
import { t, type AppLang } from "@/lib/i18n";

type Props = {
  category: string;
  specs: EngineeringFilterState;
  onSpecsChange: (specs: EngineeringFilterState) => void;
  lang?: AppLang;
  isDark?: boolean;
};

export function EngineeringSpecsFields({
  category,
  specs,
  onSpecsChange,
  lang,
  isDark = false,
}: Props) {
  if (!hasEngineeringCatalog(category)) return null;

  const catalog = getEngineeringCategoryDef(category)!;
  const subcategoryDef = getEngineeringSubcategoryDef(category, specs.subcategory);
  const standards = subcategoryDef?.standards ?? [];

  const text = isDark ? "#f1f5f9" : "#111827";
  const muted = isDark ? "#94a3b8" : "#6b7280";
  const border = isDark ? "#334155" : "#e5e7eb";
  const inputBg = isDark ? "#0f172a" : "#f9fafb";

  const chipStyle = (active: boolean) => ({
    backgroundColor: active ? COLORS.primary : isDark ? "#334155" : "#F1F5F9",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
  });

  const chipText = (active: boolean): TextStyle => ({
    fontSize: 12,
    fontWeight: active ? "600" : "400",
    color: active ? "#fff" : text,
  });

  const renderField = (field: EngineeringFieldDef) => {
    const currentValue = specs.values[field.key] ?? null;

    return (
      <View key={field.key} className="mb-3">
        <Text className="text-xs font-medium mb-2" style={{ color: muted }}>
          {t(lang, field.labelKey)}
          {field.unit ? ` (${field.unit})` : ""}
        </Text>
        <View className="flex-row flex-wrap">
          <TouchableOpacity
            onPress={() =>
              onSpecsChange(setEngineeringFieldValue(specs, field.key, null))
            }
            style={chipStyle(!currentValue)}
          >
            <Text style={chipText(!currentValue)}>{t(lang, "filter_engineering_any")}</Text>
          </TouchableOpacity>
          {(field.options ?? []).map((option) => (
            <TouchableOpacity
              key={option}
              onPress={() =>
                onSpecsChange(setEngineeringFieldValue(specs, field.key, option))
              }
              style={chipStyle(currentValue === option)}
            >
              <Text style={chipText(currentValue === option)}>{option}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View
      className="rounded-2xl p-4 border"
      style={{ borderColor: border, backgroundColor: inputBg }}
    >
      <Text className="text-sm font-semibold mb-1" style={{ color: text }}>
        {t(lang, "filter_engineering_section")}
      </Text>
      <Text className="text-xs mb-3" style={{ color: muted }}>
        {t(lang, "create_engineering_hint")}
      </Text>

      <Text className="text-xs font-medium mb-2" style={{ color: muted }}>
        {t(lang, "filter_engineering_subcategory")}
      </Text>
      <View className="flex-row flex-wrap mb-4">
        <TouchableOpacity
          onPress={() => onSpecsChange(setEngineeringSubcategory(specs, null))}
          style={chipStyle(!specs.subcategory)}
        >
          <Text style={chipText(!specs.subcategory)}>{t(lang, "filter_engineering_any")}</Text>
        </TouchableOpacity>
        {catalog.subcategories.map((sub) => (
          <TouchableOpacity
            key={sub.id}
            onPress={() => onSpecsChange(setEngineeringSubcategory(specs, sub.id))}
            style={chipStyle(specs.subcategory === sub.id)}
          >
            <Text style={chipText(specs.subcategory === sub.id)}>
              {t(lang, sub.labelKey)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {subcategoryDef ? (
        <>
          <Text className="text-xs font-medium mb-2" style={{ color: muted }}>
            {t(lang, "filter_engineering_st_rk")}
          </Text>
          <View className="flex-row flex-wrap mb-4">
            <TouchableOpacity
              onPress={() => onSpecsChange(patchEngineeringFilters(specs, { stRk: null }))}
              style={chipStyle(!specs.stRk)}
            >
              <Text style={chipText(!specs.stRk)}>{t(lang, "filter_engineering_any")}</Text>
            </TouchableOpacity>
            {standards.map((standard) => (
              <TouchableOpacity
                key={standard}
                onPress={() =>
                  onSpecsChange(patchEngineeringFilters(specs, { stRk: standard }))
                }
                style={chipStyle(specs.stRk === standard)}
              >
                <Text style={chipText(specs.stRk === standard)}>{standard}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {subcategoryDef.fields.map(renderField)}
        </>
      ) : (
        <Text className="text-xs" style={{ color: muted }}>
          {t(lang, "create_engineering_pick_subcategory")}
        </Text>
      )}
    </View>
  );
}
