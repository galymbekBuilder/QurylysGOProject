import { Alert, View, Text, TouchableOpacity, Image, useWindowDimensions } from "react-native";
import { Heart, MapPin, Star, Store, UserRound } from "lucide-react-native";
import { useStore } from "@/lib/store";
import { useRouter } from "expo-router";
import type { Product } from "@/lib/types";
import { COLORS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { isPersistedProductId } from "@/lib/product-id";
import { formatMoney } from "@/lib/ui";

interface ProductCardProps {
  product: Product;
  horizontal?: boolean;
}

export function ProductCard({ product, horizontal = false }: ProductCardProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const horizontalPad = 32;
  const gap = 12;
  const cardWidth = Math.min(200, Math.max(140, (width - horizontalPad - gap) / 2));

  const { favorites, toggleFavorite, profile, isDark } = useStore();
  const isFav = favorites.includes(product.id);
  const lang = profile?.language;
  const cardBg = isDark ? "#1e293b" : "#ffffff";
  const borderCol = isDark ? "#334155" : "#f3f4f6";
  const titleCol = isDark ? "#f1f5f9" : "#1f2937";
  const displayAddress = product.address?.trim() || product.city;

  const openProduct = () => {
    router.push({
      pathname: "/product/[id]",
      params: { id: String(product.id) },
    });
  };

  const handleFavorite = async () => {
    if (!profile) {
      router.push("/(auth)/" as any);
      return;
    }
    if (!isPersistedProductId(product.id)) {
      Alert.alert(
        t(lang, "demo_listing_title"),
        t(lang, "demo_favorite_hint")
      );
      return;
    }
    toggleFavorite(product.id);

    const { supabase } = await import("@/lib/supabase");
    const { error } = isFav
      ? await supabase
          .from("favorites")
          .delete()
          .eq("user_id", profile.id)
          .eq("product_id", product.id)
      : await supabase.from("favorites").upsert(
          {
            user_id: profile.id,
            product_id: product.id,
          },
          { onConflict: "user_id,product_id" }
        );

    if (error) {
      toggleFavorite(product.id);
      Alert.alert(t(lang, "common_error"), t(lang, "product_favorite_save_error"));
    }
  };

  const installmentPrice =
    product.condition !== "rent" && product.price > 0
      ? Math.round(product.price / 12)
      : null;

  const firstImage = product.images?.[0];

  if (horizontal) {
    return (
      <TouchableOpacity
        onPress={openProduct}
        className="flex-row rounded-2xl border overflow-hidden mb-3"
        style={{
          backgroundColor: cardBg,
          borderColor: borderCol,
          shadowColor: "#000",
          shadowOpacity: isDark ? 0.2 : 0.04,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        <View className="w-24 h-24 bg-gray-100 items-center justify-center">
          {firstImage ? (
            <Image
              source={{ uri: firstImage.url }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <Store size={24} color={COLORS.mutedForeground} />
          )}
        </View>

        <View className="flex-1 p-3">
          <Text
            className="text-sm font-medium leading-tight"
            style={{ color: titleCol }}
            numberOfLines={2}
          >
            {product.title}
          </Text>
          {product.is_free ? (
            <Text
              className="text-sm font-bold mt-1"
              style={{ color: COLORS.success }}
            >
              {t(lang, "label_free")}
            </Text>
          ) : product.condition === "rent" && product.rental_hourly_rate != null ? (
            <Text className="text-sm font-bold mt-1" style={{ color: COLORS.primary }}>
              {formatMoney(Number(product.rental_hourly_rate), lang)} ₸
              <Text className="text-xs font-medium" style={{ color: isDark ? "#94a3b8" : "#6b7280" }}>
                {t(lang, "product_per_hour")}
              </Text>
            </Text>
          ) : (
            <Text className="text-sm font-bold mt-1" style={{ color: titleCol }}>
              {formatMoney(product.price, lang)} ₸
            </Text>
          )}
          <View className="flex-row items-center gap-x-1 mt-1">
            <MapPin size={10} color={COLORS.mutedForeground} />
            <Text className="text-[10px] text-gray-400" numberOfLines={1}>
              {displayAddress}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View
      className="rounded-2xl border overflow-hidden"
      style={{
        width: cardWidth,
        backgroundColor: cardBg,
        borderColor: borderCol,
        shadowColor: "#000",
        shadowOpacity: isDark ? 0.2 : 0.04,
        shadowRadius: 8,
        elevation: 2,
      }}
    >
      <TouchableOpacity onPress={openProduct} activeOpacity={0.85}>
        <View className="w-full aspect-square bg-gray-100 items-center justify-center relative">
          {firstImage ? (
            <Image
              source={{ uri: firstImage.url }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <Store size={32} color={COLORS.mutedForeground} />
          )}

          <View className="absolute top-2 left-2 flex-row gap-x-1">
            {product.condition === "rent" && (
              <View
                className="rounded-md px-1.5 py-0.5"
                style={{ backgroundColor: `${COLORS.primary}CC` }}
              >
                <Text className="text-white text-[9px] font-medium">
                  {t(lang, "product_rent").toUpperCase()}
                </Text>
              </View>
            )}
            {product.condition === "used" && (
              <View className="bg-gray-700/80 rounded-md px-1.5 py-0.5">
                <Text className="text-white text-[9px] font-medium">{t(lang, "label_used")}</Text>
              </View>
            )}
            {product.wholesale && (
              <View
                className="rounded-md px-1.5 py-0.5"
                style={{ backgroundColor: `${COLORS.primary}CC` }}
              >
                <Text className="text-white text-[9px] font-medium">{t(lang, "label_wholesale")}</Text>
              </View>
            )}
            {product.is_free && (
              <View
                className="rounded-md px-1.5 py-0.5"
                style={{ backgroundColor: "#16A34ACC" }}
              >
                <Text className="text-white text-[9px] font-medium">{t(lang, "label_free").toUpperCase()}</Text>
              </View>
            )}
          </View>
        </View>

        <View className="p-2.5">
          <Text
            className="text-xs font-medium leading-tight"
            style={{ color: titleCol }}
            numberOfLines={2}
          >
            {product.title}
          </Text>

          {product.is_free ? (
            <Text
              className="text-sm font-bold mt-1"
              style={{ color: COLORS.success }}
            >
              {t(lang, "label_free")}
            </Text>
          ) : product.condition === "rent" && product.rental_hourly_rate != null ? (
            <Text className="text-sm font-bold mt-1" style={{ color: COLORS.primary }}>
              {formatMoney(Number(product.rental_hourly_rate), lang)} ₸
              <Text className="text-[10px] font-medium" style={{ color: isDark ? "#94a3b8" : "#6b7280" }}>
                {t(lang, "product_per_hour")}
              </Text>
            </Text>
          ) : (
            <>
              <Text className="text-sm font-bold mt-1" style={{ color: titleCol }}>
                {formatMoney(product.price, lang)} ₸
              </Text>
              {installmentPrice ? (
                <Text className="text-[10px]" style={{ color: isDark ? "#94a3b8" : "#9ca3af" }}>
                  {formatMoney(installmentPrice, lang)} ₸
                </Text>
              ) : null}
            </>
          )}

          <View className="flex-row items-center justify-between mt-1.5">
            <View className="flex-row items-center gap-x-0.5">
              {product.seller_type === "business" ? (
                <Store size={10} color={COLORS.primary} />
              ) : (
                <UserRound size={10} color={COLORS.mutedForeground} />
              )}
              <Text
                className="text-[10px]"
                style={{
                  color:
                    product.seller_type === "business"
                      ? COLORS.primary
                      : COLORS.mutedForeground,
                }}
              >
                {product.seller_type === "business"
                  ? t(lang, "badge_business")
                  : t(lang, "badge_private")}
              </Text>
            </View>
            <View className="flex-row items-center gap-x-0.5 flex-1 justify-end">
              <MapPin size={10} color={COLORS.mutedForeground} />
              <Text
                className="text-[10px] flex-shrink"
                style={{ color: isDark ? "#94a3b8" : "#9ca3af" }}
                numberOfLines={1}
              >
                {displayAddress}
              </Text>
            </View>
          </View>

          {product.rating > 0 && (
            <View className="flex-row items-center gap-x-1 mt-1">
              <Star size={10} color="#F59E0B" fill="#F59E0B" />
              <Text className="text-[10px] text-gray-500">
                {product.rating} ({product.reviews_count})
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={handleFavorite}
        className="absolute top-2 right-2 w-8 h-8 rounded-full items-center justify-center"
        style={{
          zIndex: 2,
          backgroundColor: isDark ? "rgba(30,41,59,0.92)" : "rgba(255,255,255,0.9)",
          shadowColor: "#000",
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 4,
        }}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      >
        <Heart
          size={16}
          color={isFav ? COLORS.primary : COLORS.mutedForeground}
          fill={isFav ? COLORS.primary : "none"}
        />
      </TouchableOpacity>
    </View>
  );
}
