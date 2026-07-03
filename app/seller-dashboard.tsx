import { View, Text, ScrollView, TouchableOpacity, Dimensions, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, BarChart3, Eye, Package, Star, Trash2, Wallet } from "lucide-react-native";
import { LineChart, BarChart } from "react-native-chart-kit";
import { useStore } from "@/lib/store";
import { COLORS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { categoryLabel } from "@/lib/category-i18n";
import { deleteOwnedProduct, deleteOwnedProducts } from "@/lib/product-delete";
import { isPersistedProductId } from "@/lib/product-id";

const chartWidth = Dimensions.get("window").width - 32;

export default function SellerDashboardScreen() {
  const router = useRouter();
  const { profile, products, isDark, removeProduct } = useStore();
  const lang = profile?.language;

  const screenBg = isDark ? "#0f172a" : "#f9fafb";
  const cardBg = isDark ? "#1e293b" : "#ffffff";
  const textMain = isDark ? "#f1f5f9" : "#111827";
  const textMuted = isDark ? "#94a3b8" : "#6b7280";
  const border = isDark ? "#334155" : "#e5e7eb";

  if (!profile || profile.user_type !== "seller") {
    return (
      <SafeAreaView className="flex-1 items-center justify-center px-6" style={{ backgroundColor: screenBg }}>
        <Text className="text-center" style={{ color: textMain }}>
          {t(lang, "seller_dash_sellers_only")}
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="mt-4 px-6 py-3 rounded-xl"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Text className="text-white font-semibold">{t(lang, "common_ok")}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const myListings = products.filter(
    (p) => p.seller_id === profile.id && p.is_active !== false
  );

  const chartConfig = {
    backgroundGradientFrom: cardBg,
    backgroundGradientTo: cardBg,
    color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
    labelColor: () => textMuted,
    propsForDots: { r: "4" },
    decimalPlaces: 0,
  };

  const salesWeek = {
    labels: [
      t(lang, "seller_dash_day_mon"),
      t(lang, "seller_dash_day_tue"),
      t(lang, "seller_dash_day_wed"),
      t(lang, "seller_dash_day_thu"),
      t(lang, "seller_dash_day_fri"),
      t(lang, "seller_dash_day_sat"),
      t(lang, "seller_dash_day_sun"),
    ],
    datasets: [{ data: [12, 19, 8, 22, 15, 28, 18] }],
  };

  const categoryIds = ["tools", "electrical", "materials", "plumbing", "finishing"] as const;
  const categoryData = {
    labels: categoryIds.map((id) =>
      categoryLabel(lang, id).length > 10
        ? `${categoryLabel(lang, id).slice(0, 9)}…`
        : categoryLabel(lang, id)
    ),
    datasets: [{ data: [42, 35, 28, 22, 18] }],
  };

  const deleteProduct = (id: string) => {
    Alert.alert(t(lang, "delete_listing_title"), t(lang, "delete_listing_hint"), [
      { text: t(lang, "alert_cancel"), style: "cancel" },
      {
        text: t(lang, "common_delete"),
        style: "destructive",
        onPress: async () => {
          try {
            await deleteOwnedProduct(id, profile.id);
            removeProduct(id);
          } catch (error: any) {
            Alert.alert(t(lang, "common_error"), error?.message || t(lang, "delete_listing_error"));
          }
        },
      },
    ]);
  };

  const deleteAllProducts = () => {
    const realListingIds = myListings
      .map((p) => p.id)
      .filter(isPersistedProductId);

    if (!realListingIds.length) {
      Alert.alert(t(lang, "common_not_set"), t(lang, "edit_not_found"));
      return;
    }

    Alert.alert(
      t(lang, "common_delete_all"),
      `Будет удалено ${realListingIds.length} объявл. Моки не будут затронуты.`,
      [
        { text: t(lang, "alert_cancel"), style: "cancel" },
        {
          text: t(lang, "common_delete_all"),
          style: "destructive",
          onPress: async () => {
            try {
              const deletedIds = await deleteOwnedProducts(realListingIds, profile.id);
              const idsToRemove = deletedIds.length ? deletedIds : realListingIds;
              idsToRemove.forEach(removeProduct);
              Alert.alert(t(lang, "common_done"), `${t(lang, "seller_dash_products")}: ${idsToRemove.length}`);
            } catch (error: any) {
              Alert.alert(t(lang, "common_error"), error?.message || t(lang, "delete_listing_error"));
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: screenBg }} edges={["top", "bottom"]}>
      <View
        className="flex-row items-center gap-x-3 px-4 py-3 border-b"
        style={{ borderBottomColor: border, backgroundColor: cardBg }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full items-center justify-center"
          style={{ backgroundColor: isDark ? "#334155" : "#f3f4f6" }}
        >
          <ArrowLeft size={18} color={textMain} />
        </TouchableOpacity>
        <Text className="text-lg font-bold flex-1" style={{ color: textMain }}>
          {t(lang, "seller_dash_title")}
        </Text>
      </View>

      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 32 }}>
        <Text className="text-xs mb-3 leading-5" style={{ color: textMuted }}>
          {t(lang, "seller_dash_chart_note")}
        </Text>

        <View className="flex-row flex-wrap gap-3 mb-4">
          {[
            { icon: Wallet, label: t(lang, "seller_dash_revenue"), value: "1.2M ₸", key: "r" },
            { icon: Package, label: t(lang, "seller_dash_orders"), value: "48", key: "o" },
            { icon: Eye, label: t(lang, "seller_dash_views"), value: "3.4k", key: "v" },
            { icon: Star, label: t(lang, "seller_dash_rating"), value: "4.8", key: "s" },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <View
                key={m.key}
                className="rounded-2xl border p-4"
                style={{
                  width: (Dimensions.get("window").width - 16 - 12) / 2 - 6,
                  backgroundColor: cardBg,
                  borderColor: border,
                }}
              >
                <View className="w-9 h-9 rounded-lg items-center justify-center mb-2" style={{ backgroundColor: `${COLORS.primary}18` }}>
                  <Icon size={18} color={COLORS.primary} />
                </View>
                <Text className="text-xs" style={{ color: textMuted }}>
                  {m.label}
                </Text>
                <Text className="text-xl font-bold mt-1" style={{ color: textMain }}>
                  {m.value}
                </Text>
              </View>
            );
          })}
        </View>

        <Text className="text-sm font-semibold mb-2" style={{ color: textMain }}>
          {t(lang, "seller_dash_chart_sales")}
        </Text>
        <View className="rounded-2xl border overflow-hidden mb-6" style={{ borderColor: border, backgroundColor: cardBg }}>
          <LineChart
            data={salesWeek}
            width={chartWidth}
            height={200}
            chartConfig={chartConfig}
            bezier
            style={{ marginVertical: 8, borderRadius: 12 }}
          />
        </View>

        <View className="flex-row items-center gap-x-2 mb-2">
          <BarChart3 size={18} color={COLORS.primary} />
          <Text className="text-sm font-semibold" style={{ color: textMain }}>
            {t(lang, "seller_dash_chart_categories")}
          </Text>
        </View>
        <View className="rounded-2xl border overflow-hidden mb-6" style={{ borderColor: border, backgroundColor: cardBg }}>
          <BarChart
            data={categoryData}
            width={chartWidth}
            height={220}
            chartConfig={chartConfig}
            style={{ marginVertical: 8, borderRadius: 12 }}
            fromZero
            yAxisLabel=""
            yAxisSuffix=""
          />
        </View>

        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-base font-bold" style={{ color: textMain }}>
            {t(lang, "seller_dash_products")} ({myListings.length})
          </Text>
          {myListings.some((p) => isPersistedProductId(p.id)) ? (
            <TouchableOpacity onPress={deleteAllProducts}>
              <Text className="text-xs font-semibold" style={{ color: COLORS.destructive }}>
                {t(lang, "common_delete_all")}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {myListings.length === 0 ? (
          <Text style={{ color: textMuted }}>—</Text>
        ) : (
          myListings.map((p) => (
            <View
              key={p.id}
              className="rounded-2xl border p-3 mb-3"
              style={{ borderColor: border, backgroundColor: cardBg }}
            >
              <Text className="text-sm font-semibold" style={{ color: textMain }} numberOfLines={2}>
                {p.title}
              </Text>
              <Text className="text-xs mt-1" style={{ color: textMuted }}>
                {categoryLabel(lang, p.category)} · {p.city} · {p.view_count ?? 0}{" "}
                {t(lang, "seller_dash_views_n")}
              </Text>
              <View className="flex-row gap-x-2 mt-3">
                <TouchableOpacity
                  className="flex-1 py-2 rounded-xl border items-center"
                  style={{ borderColor: COLORS.primary }}
                  onPress={() =>
                    router.push({
                      pathname: "/product/edit/[id]",
                      params: { id: p.id },
                    } as any)
                  }
                >
                  <Text className="text-sm font-semibold" style={{ color: COLORS.primary }}>
                    {t(lang, "seller_dash_edit")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 py-2 rounded-xl items-center flex-row justify-center gap-x-1.5"
                  style={{ backgroundColor: "#FEE2E2" }}
                  onPress={() => deleteProduct(p.id)}
                >
                  <Trash2 size={14} color={COLORS.destructive} />
                  <Text className="text-sm font-semibold" style={{ color: COLORS.destructive }}>
                    {t(lang, "common_delete")}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
