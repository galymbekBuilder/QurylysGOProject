import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Heart } from "lucide-react-native";
import { useStore } from "@/lib/store";
import { ProductCard } from "@/components/ProductCard";
import { COLORS } from "@/lib/constants";
import { useRouter } from "expo-router";
import { t } from "@/lib/i18n";

export default function FavoritesScreen() {
  const { favorites, products, isDark, profile } = useStore();
  const router = useRouter();
  const lang = profile?.language;

  const p = {
    screen: isDark ? "#0f172a" : "#f9fafb",
    card: isDark ? "#1e293b" : "#ffffff",
    text: isDark ? "#f1f5f9" : "#111827",
    muted: isDark ? "#94a3b8" : "#6b7280",
    border: isDark ? "#334155" : "#f3f4f6",
  };

  const favoriteProducts = products.filter((pr) => favorites.includes(pr.id));

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: p.screen }}>
      <View
        className="px-4 py-4 border-b"
        style={{ backgroundColor: p.card, borderBottomColor: p.border }}
      >
        <Text className="text-xl font-bold" style={{ color: p.text }}>
          {t(lang, "favorites_title")}
        </Text>
      </View>

      {favoriteProducts.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-y-3 px-6">
          <View
            className="w-20 h-20 rounded-full items-center justify-center"
            style={{ backgroundColor: `${COLORS.primary}10` }}
          >
            <Heart size={40} color={COLORS.primary} />
          </View>
          <Text className="text-lg font-bold" style={{ color: p.text }}>
            {t(lang, "favorites_empty_title")}
          </Text>
          <Text className="text-sm text-center" style={{ color: p.muted }}>
            {t(lang, "favorites_empty_hint")}
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/" as any)}
            className="mt-2 h-12 px-8 rounded-2xl items-center justify-center"
            style={{ backgroundColor: COLORS.primary }}
          >
            <Text className="text-white font-semibold">{t(lang, "favorites_go_home")}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={favoriteProducts}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
          contentContainerStyle={{ paddingVertical: 16, gap: 12 }}
          renderItem={({ item }) => <ProductCard product={item} />}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}
