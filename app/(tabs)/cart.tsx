import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  Store,
} from "lucide-react-native";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { COLORS, DELIVERY_COST } from "@/lib/constants";
import { useRouter } from "expo-router";
import { t } from "@/lib/i18n";
import type { Product, RelatedProduct } from "@/lib/types";
import { isPersistedProductId } from "@/lib/product-id";
import { loadProductById } from "@/lib/product-loaders";
import { formatMoney, maskCardNumber } from "@/lib/ui";
import { ForemanRecommendations } from "@/components/ForemanRecommendations";
import { DeliveryEstimateRow } from "@/components/DeliveryEstimateRow";
import { formatEstimatedDeliveryDate } from "@/lib/delivery-estimate";
import { estimateDeliveryForProducts } from "@/lib/order-delivery";
import { insertOrderWithDelivery } from "@/lib/order-insert";

function unitPrice(product: Product | undefined): number {
  if (!product) return 0;
  if (product.condition === "rent" && product.rental_hourly_rate != null) {
    return Number(product.rental_hourly_rate);
  }
  return product.price || 0;
}

export default function CartScreen() {
  const {
    cart,
    products,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    profile,
    addOrder,
    isDark,
    foremanRecommendations,
    refreshForemanRecommendations,
    userLocation,
  } = useStore();
  const router = useRouter();
  const lang = profile?.language;
  const [foremanLoading, setForemanLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setForemanLoading(true);
    void refreshForemanRecommendations().finally(() => {
      if (active) setForemanLoading(false);
    });
    return () => {
      active = false;
    };
  }, [cart, refreshForemanRecommendations]);

  const p = {
    screen: isDark ? "#0f172a" : "#f9fafb",
    card: isDark ? "#1e293b" : "#ffffff",
    text: isDark ? "#f1f5f9" : "#111827",
    muted: isDark ? "#94a3b8" : "#6b7280",
    border: isDark ? "#334155" : "#f3f4f6",
  };

  const cartProducts = cart.map((item) => ({
    ...item,
    product: products.find((pr) => pr.id === item.product_id) || item.product,
  }));

  const subtotal = cartProducts.reduce(
    (sum, item) => sum + unitPrice(item.product) * item.quantity,
    0
  );
  const total = subtotal + (cartProducts.length > 0 ? DELIVERY_COST : 0);

  const estimatedDeliveryAt = useMemo(() => {
    const items = cartProducts
      .map((item) => item.product)
      .filter((p): p is Product => Boolean(p));
    if (!items.length) return null;
    return estimateDeliveryForProducts(items, userLocation);
  }, [cartProducts, userLocation]);

  const handleRemove = async (productId: string) => {
    removeFromCart(productId);
    if (profile && isPersistedProductId(productId)) {
      await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", profile.id)
        .eq("product_id", productId);
    }
  };

  const handleUpdateQty = async (productId: string, qty: number) => {
    updateCartQuantity(productId, qty);
    if (profile && isPersistedProductId(productId)) {
      if (qty <= 0) {
        await supabase
          .from("cart_items")
          .delete()
          .eq("user_id", profile.id)
          .eq("product_id", productId);
      } else {
        await supabase
          .from("cart_items")
          .update({ quantity: qty })
          .eq("user_id", profile.id)
          .eq("product_id", productId);
      }
    }
  };

  const resolveProductForRecommendation = async (
    item: RelatedProduct
  ): Promise<Product | null> => {
    const cached = products.find((p) => p.id === item.id);
    if (cached) return cached;

    try {
      const loaded = await loadProductById(item.id);
      return loaded;
    } catch {
      return {
        id: item.id,
        seller_id: "",
        title: item.title,
        description: "",
        price: item.price,
        category: "materials",
        condition: "new",
        seller_type: "private",
        city: "Алматы",
        phone: "",
        contact_person: "",
        wholesale: false,
        article_number: "",
        rating: 0,
        reviews_count: 0,
        is_free: false,
        created_at: new Date().toISOString(),
        images: item.image_url
          ? [{ id: `img-${item.id}`, product_id: item.id, url: item.image_url, order: 0 }]
          : [],
      };
    }
  };

  const handleQuickAddRecommendation = async (item: RelatedProduct) => {
    if (!profile) {
      router.push("/(auth)/" as any);
      return;
    }
    if (!isPersistedProductId(item.id)) {
      Alert.alert(t(lang, "demo_listing_title"), t(lang, "demo_cart_hint"));
      return;
    }

    const product = await resolveProductForRecommendation(item);
    if (!product) {
      Alert.alert(t(lang, "common_error"), t(lang, "product_cart_save_error"));
      return;
    }

    const existing = cart.find((c) => c.product_id === item.id);
    const nextQty = (existing?.quantity ?? 0) + 1;

    addToCart({
      id: existing?.id ?? `cart-${Date.now()}`,
      user_id: profile.id,
      product_id: product.id,
      quantity: 1,
      product,
    });

    const { error } = await supabase.from("cart_items").upsert(
      { user_id: profile.id, product_id: product.id, quantity: nextQty },
      { onConflict: "user_id,product_id" }
    );

    if (error) {
      if (!existing) removeFromCart(product.id);
      else updateCartQuantity(product.id, existing.quantity);
      Alert.alert(t(lang, "common_error"), t(lang, "product_cart_save_error"));
      return;
    }

    Alert.alert(t(lang, "product_cart_added_title"), `«${product.title}»`);
  };

  const handleOpenRecommendation = (item: RelatedProduct) => {
    router.push({
      pathname: "/product/[id]",
      params: { id: item.id },
    });
  };

  const handleCheckout = async () => {
    if (!profile) {
      router.push("/(auth)/" as any);
      return;
    }

    if (cartProducts.some((item) => !isPersistedProductId(item.product_id))) {
      Alert.alert(
        t(lang, "cart_demo_alert_title"),
        t(lang, "cart_demo_alert_hint")
      );
      return;
    }

    const placeOrder = async (paymentMethod: "cash" | "card") => {
      if (paymentMethod === "card" && !profile.card_number) {
        Alert.alert(t(lang, "common_error"), t(lang, "product_payment_card_missing"));
        return;
      }
            try {
              const deliveryAt = estimatedDeliveryAt ?? undefined;
              const { data: order, error } = await insertOrderWithDelivery({
                user_id: profile.id,
                total_price: total,
                delivery_city: profile.city || "Алматы",
                delivery_cost: DELIVERY_COST,
                delivery_address: profile.delivery_address || "",
                status: "processing",
                payment_method: paymentMethod,
                estimated_delivery_at: deliveryAt,
              });

              if (!error && order) {
                const items = cartProducts.map((item) => ({
                  order_id: order.id,
                  product_id: item.product_id,
                  quantity: item.quantity,
                  price: unitPrice(item.product),
                  product_title: item.product?.title || "",
                }));
                await supabase.from("order_items").insert(items);

                await supabase
                  .from("cart_items")
                  .delete()
                  .eq("user_id", profile.id);

                addOrder({ ...order, items: cartProducts as any });
                clearCart();

                const deliveryLine = order.estimated_delivery_at
                  ? `\n${t(lang, "delivery_estimate_label")}: ${formatEstimatedDeliveryDate(order.estimated_delivery_at, lang)}`
                  : deliveryAt
                    ? `\n${t(lang, "delivery_estimate_label")}: ${formatEstimatedDeliveryDate(deliveryAt, lang)}`
                    : "";
                Alert.alert(
                  t(lang, "product_receipt_title"),
                  `${t(lang, "product_receipt_order")}: #${order.id.slice(-6).toUpperCase()}\n${t(lang, "product_receipt_address")}: ${profile.city || "Алматы"}, ${profile.delivery_address || "—"}${deliveryLine}\n${t(lang, "product_receipt_payment")}: ${
                    paymentMethod === "card"
                      ? `${t(lang, "product_payment_card")} ${maskCardNumber(profile.card_number)}`
                      : t(lang, "product_payment_cash")
                  }\n${t(lang, "common_total")}: ${formatMoney(total, lang)} ₸`,
                  [{ text: t(lang, "common_ok"), onPress: () => router.push("/(tabs)/" as any) }]
                );
              } else {
                Alert.alert(
                  t(lang, "common_error"),
                  error?.message ||
                    t(lang, "create_publish_error_hint")
                );
              }
            } catch (e) {
              const orderId = `local-${Date.now()}`;
              addOrder({
                id: orderId,
                user_id: profile.id,
                total_price: total,
                delivery_city: profile.city || "Алматы",
                delivery_cost: DELIVERY_COST,
                delivery_address: profile.delivery_address || "",
                status: "processing",
                payment_method: paymentMethod,
                estimated_delivery_at: estimatedDeliveryAt,
                created_at: new Date().toISOString(),
              });
              clearCart();
              Alert.alert(
                t(lang, "product_receipt_title"),
                `${t(lang, "product_receipt_address")}: ${profile.city || "Алматы"}, ${profile.delivery_address || "—"}\n${t(lang, "product_receipt_payment")}: ${
                  paymentMethod === "card"
                    ? `${t(lang, "product_payment_card")} ${maskCardNumber(profile.card_number)}`
                    : t(lang, "product_payment_cash")
                }\n${t(lang, "common_total")}: ${formatMoney(total, lang)} ₸`,
                [{ text: t(lang, "common_ok"), onPress: () => router.push("/(tabs)/" as any) }]
              );
            }
    };

    Alert.alert(
      t(lang, "product_payment_method"),
      `${t(lang, "common_total")}: ${formatMoney(total, lang)} ₸\n${t(lang, "common_delivery")}: ${formatMoney(DELIVERY_COST, lang)} ₸`,
      [
        { text: t(lang, "alert_cancel"), style: "cancel" },
        {
          text: t(lang, "product_payment_cash"),
          onPress: () => placeOrder("cash"),
        },
        {
          text: `${t(lang, "product_payment_card")} ${maskCardNumber(profile.card_number) || ""}`.trim(),
          onPress: () => placeOrder("card"),
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: p.screen }}>
      <View
        className="px-4 py-4 border-b"
        style={{ backgroundColor: p.card, borderBottomColor: p.border }}
      >
        <Text className="text-xl font-bold" style={{ color: p.text }}>
          {t(lang, "cart_title")}
        </Text>
      </View>

      {cartProducts.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-y-3 px-6">
          <View
            className="w-20 h-20 rounded-full items-center justify-center"
            style={{ backgroundColor: `${COLORS.primary}10` }}
          >
            <ShoppingCart size={40} color={COLORS.primary} />
          </View>
          <Text className="text-lg font-bold" style={{ color: p.text }}>
            {t(lang, "cart_empty_title")}
          </Text>
          <Text className="text-sm text-center" style={{ color: p.muted }}>
            {t(lang, "cart_empty_hint")}
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/" as any)}
            className="mt-2 h-12 px-8 rounded-2xl items-center justify-center"
            style={{ backgroundColor: COLORS.primary }}
          >
            <Text className="text-white font-semibold">{t(lang, "cart_go_home")}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="flex-1">
          <FlatList
            data={cartProducts}
            keyExtractor={(item) => item.product_id}
            contentContainerStyle={{ padding: 16, gap: 12 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const up = unitPrice(item.product);
              const isRent = item.product?.condition === "rent";
              return (
                <View
                  className="rounded-2xl p-3 flex-row gap-x-3 border"
                  style={{
                    backgroundColor: p.card,
                    borderColor: p.border,
                    shadowColor: "#000",
                    shadowOpacity: isDark ? 0.2 : 0.04,
                    shadowRadius: 8,
                    elevation: 2,
                  }}
                >
                  <View className="w-20 h-20 rounded-xl bg-gray-100 items-center justify-center overflow-hidden">
                    {item.product?.images?.[0] ? (
                      <Image
                        source={{ uri: item.product.images[0].url }}
                        className="w-full h-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <Store size={24} color={COLORS.mutedForeground} />
                    )}
                  </View>

                  <View className="flex-1">
                    <Text
                      className="text-sm font-medium leading-tight"
                      style={{ color: p.text }}
                      numberOfLines={2}
                    >
                      {item.product?.title || t(lang, "common_item")}
                    </Text>
                    <Text className="text-sm font-bold mt-1" style={{ color: COLORS.primary }}>
                      {up.toLocaleString("ru-RU")} ₸
                      {isRent ? (
                        <Text className="text-xs font-medium" style={{ color: p.muted }}>
                          {" "}
                          /час
                        </Text>
                      ) : null}
                    </Text>

                    <View className="flex-row items-center gap-x-3 mt-2">
                      <TouchableOpacity
                        onPress={() =>
                          handleUpdateQty(item.product_id, item.quantity - 1)
                        }
                        className="w-8 h-8 rounded-lg border items-center justify-center"
                        style={{ borderColor: p.border }}
                      >
                        <Minus size={14} color={p.text} />
                      </TouchableOpacity>
                      <Text className="text-sm font-bold w-6 text-center" style={{ color: p.text }}>
                        {item.quantity}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          handleUpdateQty(item.product_id, item.quantity + 1)
                        }
                        className="w-8 h-8 rounded-lg border items-center justify-center"
                        style={{ borderColor: p.border }}
                      >
                        <Plus size={14} color={p.text} />
                      </TouchableOpacity>

                      <View className="flex-1" />

                      <TouchableOpacity
                        onPress={() => handleRemove(item.product_id)}
                      >
                        <Trash2 size={18} color={COLORS.destructive} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            }}
            ListFooterComponent={
              <ForemanRecommendations
                visible={cartProducts.some((item) =>
                  isPersistedProductId(item.product_id)
                )}
                items={foremanRecommendations}
                loading={foremanLoading}
                lang={lang}
                palette={p}
                isDark={isDark}
                onQuickAdd={(item) => void handleQuickAddRecommendation(item)}
                onOpenProduct={handleOpenRecommendation}
              />
            }
          />

          <View
            className="border-t px-4 pb-4 pt-3"
            style={{
              backgroundColor: p.card,
              borderTopColor: p.border,
              shadowColor: "#000",
              shadowOpacity: 0.05,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <View className="flex-row justify-between mb-2">
              <Text className="text-sm" style={{ color: p.muted }}>
                {t(lang, "cart_items_label")} ({cartProducts.length})
              </Text>
              <Text className="text-sm" style={{ color: p.text }}>
                {subtotal.toLocaleString("ru-RU")} ₸
              </Text>
            </View>
            <View className="flex-row justify-between mb-3">
              <Text className="text-sm" style={{ color: p.muted }}>
                {t(lang, "common_delivery")}
              </Text>
              <Text className="text-sm" style={{ color: p.text }}>
                {DELIVERY_COST.toLocaleString("ru-RU")} ₸
              </Text>
            </View>
            <DeliveryEstimateRow
              estimatedDeliveryAt={estimatedDeliveryAt}
              lang={lang}
              textColor={p.text}
              mutedColor={p.muted}
              className="mb-3"
            />
            <View className="h-px mb-3" style={{ backgroundColor: p.border }} />
            <View className="flex-row justify-between mb-4">
              <Text className="text-base font-semibold" style={{ color: p.text }}>
                {t(lang, "common_total")}
              </Text>
              <Text className="text-lg font-bold" style={{ color: COLORS.primary }}>
                {total.toLocaleString("ru-RU")} ₸
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleCheckout}
              className="h-14 rounded-2xl items-center justify-center"
              style={{ backgroundColor: COLORS.primary }}
            >
              <Text className="text-white text-base font-semibold">{t(lang, "cart_checkout_button")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
