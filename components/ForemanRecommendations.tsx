import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { HardHat, Plus, Store } from "lucide-react-native";
import { COLORS } from "@/lib/constants";
import type { RelatedProduct } from "@/lib/types";
import { t, type AppLang } from "@/lib/i18n";

type Palette = {
  card: string;
  text: string;
  muted: string;
  border: string;
};

type Props = {
  items: RelatedProduct[];
  loading?: boolean;
  visible?: boolean;
  lang?: AppLang;
  palette: Palette;
  isDark?: boolean;
  onQuickAdd: (item: RelatedProduct) => void;
  onOpenProduct: (item: RelatedProduct) => void;
};

export function ForemanRecommendations({
  items,
  loading = false,
  visible = true,
  lang,
  palette,
  isDark = false,
  onQuickAdd,
  onOpenProduct,
}: Props) {
  if (!visible) {
    return null;
  }

  return (
    <View className="mt-2 mb-4">
      <View className="flex-row items-center gap-x-2 mb-3">
        <View
          className="w-8 h-8 rounded-lg items-center justify-center"
          style={{ backgroundColor: `${COLORS.primary}15` }}
        >
          <HardHat size={16} color={COLORS.primary} />
        </View>
        <Text className="text-base font-bold" style={{ color: palette.text }}>
          {t(lang, "foreman_title")}
        </Text>
      </View>

      {loading ? (
        <View className="py-6 items-center">
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : items.length === 0 ? (
        <Text className="text-sm leading-relaxed" style={{ color: palette.muted }}>
          {t(lang, "foreman_empty_hint")}
        </Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingRight: 4 }}
        >
          {items.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.9}
              onPress={() => onOpenProduct(item)}
              className="rounded-2xl border overflow-hidden"
              style={{
                width: 156,
                backgroundColor: palette.card,
                borderColor: palette.border,
                shadowColor: "#000",
                shadowOpacity: isDark ? 0.2 : 0.04,
                shadowRadius: 8,
                elevation: 2,
              }}
            >
              <View className="w-full h-24 bg-gray-100 items-center justify-center overflow-hidden">
                {item.image_url ? (
                  <Image
                    source={{ uri: item.image_url }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Store size={24} color={COLORS.mutedForeground} />
                )}
              </View>

              <View className="p-3">
                <Text
                  className="text-xs font-medium leading-tight"
                  style={{ color: palette.text }}
                  numberOfLines={2}
                >
                  {item.title}
                </Text>
                <Text className="text-sm font-bold mt-1" style={{ color: COLORS.primary }}>
                  {item.price.toLocaleString("ru-RU")} ₸
                </Text>

                <TouchableOpacity
                  onPress={() => onQuickAdd(item)}
                  className="mt-2 h-9 rounded-xl flex-row items-center justify-center gap-x-1"
                  style={{ backgroundColor: `${COLORS.primary}12` }}
                >
                  <Plus size={14} color={COLORS.primary} />
                  <Text className="text-xs font-semibold" style={{ color: COLORS.primary }}>
                    {t(lang, "foreman_quick_add")}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
