import { View, Text, TouchableOpacity } from "react-native";
import { COLORS } from "@/lib/constants";
import type { AppLang } from "@/lib/i18n";

type Props = {
  lang: AppLang;
  onChange: (lang: AppLang) => void;
};

const OPTIONS: { id: AppLang; label: string }[] = [
  { id: "kz", label: "Қаз" },
  { id: "ru", label: "Рус" },
];

export function AuthLanguageSwitcher({ lang, onChange }: Props) {
  return (
    <View className="flex-row rounded-xl bg-gray-100 p-1 self-end">
      {OPTIONS.map((opt) => {
        const active = lang === opt.id;
        return (
          <TouchableOpacity
            key={opt.id}
            onPress={() => onChange(opt.id)}
            className="px-3 py-1.5 rounded-lg"
            style={{ backgroundColor: active ? COLORS.primary : "transparent" }}
          >
            <Text
              className="text-xs font-semibold"
              style={{ color: active ? "#fff" : "#6b7280" }}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
