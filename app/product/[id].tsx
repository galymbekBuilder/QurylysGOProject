import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  Modal,
  TextInput,
  FlatList,
  Linking,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Share,
  useWindowDimensions,
} from "react-native";
import { useState, useEffect, useMemo } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import {
  ArrowLeft,
  Heart,
  Share2,
  Star,
  MapPin,
  Phone,
  Store,
  UserRound,
  Calculator,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  CheckCircle2,
  ShoppingCart,
  Check,
  Pencil,
  MessageCircle,
  Trash2,
} from "lucide-react-native";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import type { Product, Review } from "@/lib/types";
import {
  CITIES,
  COLORS,
  DELIVERY_COST,
  INSTALLMENT_MONTHS,
} from "@/lib/constants";
import { MOCK_REVIEWS } from "@/lib/mock-data";
import { paramToString } from "@/lib/router-params";
import { normalizeProductImages } from "@/lib/merge-products";
import { isPersistedProductId, isValidProductRouteId } from "@/lib/product-id";
import { loadProductById } from "@/lib/product-loaders";
import { deleteOwnedProduct } from "@/lib/product-delete";
import { t } from "@/lib/i18n";
import { formatMoney, makePalette, maskCardNumber } from "@/lib/ui";
import { DeliveryEstimateRow } from "@/components/DeliveryEstimateRow";
import { formatEstimatedDeliveryDate } from "@/lib/delivery-estimate";
import { estimateDeliveryForSingleProduct } from "@/lib/order-delivery";
import { insertOrderWithDelivery } from "@/lib/order-insert";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const imageMaxW = Math.min(windowWidth - 32, 520);

  const {
    favorites,
    toggleFavorite,
    addToCart,
    removeFromCart,
    removeProduct,
    profile,
    addOrder,
    userLocation,
  } = useStore();
  const lang = profile?.language;
  const isDark = useStore((s) => s.isDark);
  const p = makePalette(isDark);

  const productId = useMemo(() => paramToString(id), [id]);

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showInstallment, setShowInstallment] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const [orderCity, setOrderCity] = useState("Алматы");
  const [orderQty, setOrderQty] = useState(1);
  const [orderAddress, setOrderAddress] = useState("");
  const [orderPaymentMethod, setOrderPaymentMethod] = useState<"cash" | "card">("cash");
  const [orderDone, setOrderDone] = useState(false);
  const [orderReceipt, setOrderReceipt] = useState<{
    id: string;
    date: string;
    address: string;
    city: string;
    paymentMethod: "cash" | "card";
    total: number;
    estimatedDeliveryAt?: string | null;
  } | null>(null);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const isFav = product ? favorites.includes(product.id) : false;
  const isBusiness = product?.seller_type === "business";
  const isOwner = Boolean(product && profile?.id === product.seller_id);
  const displayAddress = product ? product.address?.trim() || product.city : "";
  const mapQuery = product
    ? [displayAddress, product.city].filter(Boolean).join(", ")
    : "";
  const mapUrl = mapQuery
    ? `https://2gis.kz/search/${encodeURIComponent(mapQuery)}`
    : "";

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setNotFound(false);
      setProduct(null);
      setReviews([]);
      setCurrentImageIndex(0);

      if (!productId) {
        if (!cancelled) {
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      if (!isValidProductRouteId(productId)) {
        const fromStoreBad = useStore.getState().products.find((x) => x.id === productId);
        if (fromStoreBad && !cancelled) {
          setProduct(normalizeProductImages(fromStoreBad));
          if (!cancelled) setLoading(false);
          return;
        }
        if (!cancelled) {
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      if (productId.startsWith("local-")) {
        const p = useStore
          .getState()
          .products.find((x) => x.id === productId);
        if (p && !cancelled) {
          setProduct(normalizeProductImages(p));
        } else if (!cancelled) {
          setNotFound(true);
        }
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const row = await loadProductById(productId);
        if (!cancelled) {
          setProduct(row);
        }

        void (async () => {
          try {
            await supabase.rpc("increment_product_view", { p_id: productId });
          } catch {
            /* RPC может отсутствовать до применения миграции */
          }
        })();

        const { data: revData } = await supabase
          .from("reviews")
          .select("*, user:profiles(name)")
          .eq("product_id", productId)
          .order("created_at", { ascending: false });

        if (!cancelled && revData) {
          setReviews(
            revData.map((r: any) => ({
              ...r,
              user_name: r.user?.name || t(lang, "messages_peer_fallback"),
            }))
          );
        }
        if (!cancelled) setLoading(false);
        return;
      } catch {
        // Fall back to in-memory products below.
      }

      const fromStore = useStore
        .getState()
        .products.find((x) => x.id === productId);
      if (fromStore && !cancelled) {
        setProduct(normalizeProductImages(fromStore));
        if (!cancelled) setLoading(false);
        return;
      }

      if (!cancelled) {
        setNotFound(true);
      }
      if (!cancelled) setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  useEffect(() => {
    if (showOrder && profile) {
      setOrderCity(profile.city || "Алматы");
      setOrderAddress(profile.delivery_address || "");
      setOrderPaymentMethod(profile.payment_method || "cash");
    }
  }, [showOrder, profile]);

  const orderEstimatedDelivery = useMemo(() => {
    if (!product) return null;
    return estimateDeliveryForSingleProduct(product, userLocation);
  }, [product, userLocation]);

  const handleFavorite = async () => {
    if (!profile) {
      router.push("/(auth)/" as any);
      return;
    }
    if (!product) return;
    if (!isPersistedProductId(product.id)) {
      Alert.alert(
        t(lang, "demo_listing_title"),
        t(lang, "demo_favorite_hint")
      );
      return;
    }
    toggleFavorite(product.id);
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

  const handleAddToCart = async () => {
    if (!product) return;
    if (!profile) {
      router.push("/(auth)/" as any);
      return;
    }
    if (!isPersistedProductId(product.id)) {
      Alert.alert(
        t(lang, "demo_listing_title"),
        t(lang, "demo_cart_hint")
      );
      return;
    }

    addToCart({
      id: `cart-${Date.now()}`,
      user_id: profile.id,
      product_id: product.id,
      quantity: 1,
      product,
    });

    const { error } = await supabase.from("cart_items").upsert(
      { user_id: profile.id, product_id: product.id, quantity: 1 },
      { onConflict: "user_id,product_id", ignoreDuplicates: false }
    );

    if (error) {
      removeFromCart(product.id);
      Alert.alert(t(lang, "common_error"), t(lang, "product_cart_save_error"));
      return;
    }

    Alert.alert(
      t(lang, "product_cart_added_title"),
      `«${product.title}» добавлен в корзину.`
    );
  };

  const handleOrder = async () => {
    if (!product || !profile) return;
    if (!isPersistedProductId(product.id)) {
      Alert.alert(
        t(lang, "demo_listing_title"),
        t(lang, "demo_order_hint")
      );
      return;
    }
    if (!orderAddress.trim()) {
      Alert.alert(t(lang, "common_error"), t(lang, "product_order_address"));
      return;
    }
    if (orderPaymentMethod === "card" && !profile.card_number) {
      Alert.alert(t(lang, "common_error"), t(lang, "product_payment_card_missing"));
      return;
    }

    const totalPrice = product.price * orderQty + DELIVERY_COST;
    const deliveryAt = estimateDeliveryForSingleProduct(product, userLocation);
    let receiptId = `local-${Date.now()}`;
    const receiptDate = new Date().toLocaleString(lang === "en" ? "en-US" : lang === "kz" ? "kk-KZ" : "ru-RU");

    try {
      const { data: order, error } = await insertOrderWithDelivery({
        user_id: profile.id,
        total_price: totalPrice,
        delivery_city: orderCity,
        delivery_cost: DELIVERY_COST,
        delivery_address: orderAddress,
        status: "processing",
        payment_method: orderPaymentMethod,
        estimated_delivery_at: deliveryAt,
      });

      if (!error && order) {
        receiptId = order.id;
        await supabase.from("order_items").insert({
          order_id: order.id,
          product_id: product.id,
          quantity: orderQty,
          price: product.price,
          product_title: product.title,
        });

        addOrder({
          ...order,
          items: [
            {
              id: "item-1",
              order_id: order.id,
              product_id: product.id,
              quantity: orderQty,
              price: product.price,
              product,
            },
          ],
        });
      } else {
        addOrder({
          id: `local-${Date.now()}`,
          user_id: profile.id,
          total_price: totalPrice,
          delivery_city: orderCity,
          delivery_cost: DELIVERY_COST,
          delivery_address: orderAddress,
          status: "processing",
          payment_method: orderPaymentMethod,
          estimated_delivery_at: deliveryAt,
          created_at: new Date().toISOString(),
        });
      }
    } catch {
      addOrder({
        id: `local-${Date.now()}`,
        user_id: profile?.id || "",
        total_price: product.price * orderQty + DELIVERY_COST,
        delivery_city: orderCity,
        delivery_cost: DELIVERY_COST,
        delivery_address: orderAddress,
        status: "processing",
        payment_method: orderPaymentMethod,
        estimated_delivery_at: deliveryAt,
        created_at: new Date().toISOString(),
      });
    }

    setOrderReceipt({
      id: receiptId,
      date: receiptDate,
      address: orderAddress,
      city: orderCity,
      paymentMethod: orderPaymentMethod,
      total: totalPrice,
      estimatedDeliveryAt: deliveryAt,
    });
    setShowOrder(false);
    setOrderDone(true);
  };

  const openMessageToSeller = () => {
    if (!product) return;
    if (!profile) {
      router.push("/(auth)/" as any);
      return;
    }
    if (!isPersistedProductId(product.id)) {
      Alert.alert(
        t(lang, "demo_listing_title"),
        t(lang, "demo_message_hint")
      );
      return;
    }
    if (product.seller_id === profile.id) {
      Alert.alert(t(lang, "product_own_listing_title"), t(lang, "product_own_listing_message"));
      return;
    }
    router.push(
      {
        pathname: "/messages/list",
        params: {
          sellerId: product.seller_id,
          productId: product.id,
        },
      } as any
    );
  };

  const openEditProduct = () => {
    if (!product) return;
    router.push({
      pathname: "/product/edit/[id]",
      params: { id: product.id },
    } as any);
  };

  const deleteProduct = () => {
    if (!product || !profile || !isOwner) return;
    Alert.alert(
      t(lang, "delete_listing_title"),
      t(lang, "delete_listing_hint"),
      [
        { text: t(lang, "alert_cancel"), style: "cancel" },
        {
          text: t(lang, "common_delete"),
          style: "destructive",
          onPress: async () => {
            try {
              await deleteOwnedProduct(product.id, profile.id);
              removeProduct(product.id);
              router.replace("/(tabs)/" as any);
            } catch (error: any) {
              Alert.alert(t(lang, "common_error"), error?.message || t(lang, "delete_listing_error"));
              return;
            }
          },
        },
      ]
    );
  };

  const openMap = () => {
    if (!product) return;
    const encoded = encodeURIComponent(mapQuery);
    Linking.openURL(mapUrl).catch(() => {
      const fallback = Platform.select({
        ios: `http://maps.apple.com/?q=${encoded}`,
        android: `geo:0,0?q=${encoded}`,
        default: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
      });
      if (fallback) Linking.openURL(fallback).catch(() => {});
    });
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center" style={{ backgroundColor: p.card }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="mt-3 text-sm" style={{ color: p.muted }}>{t(lang, "common_loading")}</Text>
      </SafeAreaView>
    );
  }

  if (notFound || !product) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center px-6" style={{ backgroundColor: p.card }}>
        <Text className="text-lg font-semibold text-center" style={{ color: p.text }}>
          {t(lang, "product_not_found_title")}
        </Text>
        <Text className="text-sm text-center mt-2" style={{ color: p.muted }}>
          {t(lang, "product_not_found_hint")}
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="mt-6 h-12 px-8 rounded-2xl items-center justify-center"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Text className="text-white font-semibold">{t(lang, "common_back")}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (orderDone) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center px-6 gap-y-4" style={{ backgroundColor: p.card }}>
        <CheckCircle2 size={80} color="#16A34A" />
        <Text className="text-2xl font-bold text-center" style={{ color: p.text }}>
          {t(lang, "product_order_done_title")}
        </Text>
        {orderReceipt ? (
          <View className="w-full rounded-2xl border p-4 gap-y-2" style={{ borderColor: p.border, backgroundColor: p.input }}>
            <Text className="text-base font-bold mb-1" style={{ color: p.text }}>
              {t(lang, "product_receipt_title")}
            </Text>
            <View className="flex-row justify-between gap-x-3">
              <Text className="text-sm" style={{ color: p.muted }}>{t(lang, "product_receipt_order")}</Text>
              <Text className="text-sm font-semibold flex-1 text-right" style={{ color: p.text }}>
                #{orderReceipt.id.slice(-8).toUpperCase()}
              </Text>
            </View>
            <View className="flex-row justify-between gap-x-3">
              <Text className="text-sm" style={{ color: p.muted }}>{t(lang, "product_receipt_date")}</Text>
              <Text className="text-sm font-semibold flex-1 text-right" style={{ color: p.text }}>
                {orderReceipt.date}
              </Text>
            </View>
            <View className="flex-row justify-between gap-x-3">
              <Text className="text-sm" style={{ color: p.muted }}>{t(lang, "product_receipt_address")}</Text>
              <Text className="text-sm font-semibold flex-1 text-right" style={{ color: p.text }}>
                {orderReceipt.city}, {orderReceipt.address}
              </Text>
            </View>
            <View className="flex-row justify-between gap-x-3">
              <Text className="text-sm" style={{ color: p.muted }}>{t(lang, "product_receipt_payment")}</Text>
              <Text className="text-sm font-semibold flex-1 text-right" style={{ color: p.text }}>
                {orderReceipt.paymentMethod === "card"
                  ? `${t(lang, "product_payment_card")} ${maskCardNumber(profile?.card_number)}`
                  : t(lang, "product_payment_cash")}
              </Text>
            </View>
            {orderReceipt.estimatedDeliveryAt ? (
              <DeliveryEstimateRow
                estimatedDeliveryAt={orderReceipt.estimatedDeliveryAt}
                lang={lang}
                textColor={p.text}
                mutedColor={p.muted}
              />
            ) : null}
            <View className="h-px my-1" style={{ backgroundColor: p.border }} />
            <View className="flex-row justify-between">
              <Text className="text-sm font-semibold" style={{ color: p.text }}>{t(lang, "common_total")}</Text>
              <Text className="text-base font-bold" style={{ color: COLORS.primary }}>
                {formatMoney(orderReceipt.total, lang)} ₸
              </Text>
            </View>
          </View>
        ) : (
          <Text className="text-sm text-center" style={{ color: p.muted }}>
            {t(lang, "product_order_done_hint")}
          </Text>
        )}
        <TouchableOpacity
          onPress={() => router.replace("/(tabs)/" as any)}
          className="mt-4 w-full h-14 rounded-2xl items-center justify-center"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Text className="text-white font-semibold text-base">
            {t(lang, "create_go_home")}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const totalOrderPrice = product.price * orderQty + DELIVERY_COST;
  const citiesWithoutAll = CITIES.filter((c) => c !== "Все города");
  const sortedImages = product.images?.length
    ? [...product.images].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      )
    : [];
  const bottomPad = Math.max(insets.bottom, 12) + 88;

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: p.card }} edges={["top"]}>
      <Modal
        visible={showCityPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCityPicker(false)}
      >
        <View
          className="flex-1 justify-end"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <View className="bg-white rounded-t-3xl">
            <View className="px-4 py-4 border-b border-gray-100 flex-row items-center justify-between">
              <Text className="text-base font-bold">Город доставки</Text>
              <TouchableOpacity onPress={() => setShowCityPicker(false)}>
                <Text
                  style={{ color: COLORS.primary }}
                  className="text-sm font-semibold"
                >
                  Готово
                </Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={citiesWithoutAll}
              keyExtractor={(item) => item}
              extraData={orderCity}
              style={{ maxHeight: 400 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setOrderCity(item);
                    setShowCityPicker(false);
                  }}
                  className="flex-row items-center justify-between px-4 py-3.5 border-b border-gray-50"
                >
                  <Text className="text-sm text-gray-900">{item}</Text>
                  {orderCity === item && (
                    <Check size={16} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={showOrder}
        transparent
        animationType="slide"
        onRequestClose={() => setShowOrder(false)}
      >
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
        >
          <View
            className="flex-1 justify-end"
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <View
              className="rounded-t-3xl"
              style={{ maxHeight: "90%", backgroundColor: p.card }}
            >
              <View className="px-4 py-4 border-b flex-row items-center justify-between" style={{ borderBottomColor: p.border }}>
                <Text className="text-lg font-bold" style={{ color: p.text }}>{t(lang, "product_order_title")}</Text>
                <TouchableOpacity onPress={() => setShowOrder(false)}>
                  <Text className="text-sm" style={{ color: p.muted }}>{t(lang, "common_close")}</Text>
                </TouchableOpacity>
              </View>
              <ScrollView
                className="px-4"
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                contentContainerStyle={{ paddingBottom: 24 }}
              >
                <View className="py-4 gap-y-4">
                  <View className="flex-row gap-x-3 border rounded-xl p-3" style={{ borderColor: p.border }}>
                    <View className="w-16 h-16 rounded-lg bg-gray-100 overflow-hidden items-center justify-center">
                      {sortedImages[0] ? (
                        <Image
                          source={{ uri: sortedImages[0].url }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <Store size={24} color={COLORS.mutedForeground} />
                      )}
                    </View>
                    <View className="flex-1">
                      <Text
                        className="text-sm font-medium"
                        style={{ color: p.text }}
                        numberOfLines={2}
                      >
                        {product.title}
                      </Text>
                      <Text className="text-sm font-bold mt-1" style={{ color: p.text }}>
                        {formatMoney(product.price, lang)} ₸
                      </Text>
                    </View>
                  </View>

                  <View>
                    <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>
                      {t(lang, "common_quantity")}
                    </Text>
                    <View className="flex-row items-center gap-x-4">
                      <TouchableOpacity
                        onPress={() =>
                          setOrderQty(Math.max(1, orderQty - 1))
                        }
                        className="w-9 h-9 rounded-lg border border-gray-200 items-center justify-center"
                      >
                        <Minus size={14} color={COLORS.foreground} />
                      </TouchableOpacity>
                      <Text className="text-base font-bold w-8 text-center" style={{ color: p.text }}>
                        {orderQty}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setOrderQty(orderQty + 1)}
                        className="w-9 h-9 rounded-lg border border-gray-200 items-center justify-center"
                      >
                        <Plus size={14} color={COLORS.foreground} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View>
                    <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>
                      {t(lang, "product_order_city")}
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowCityPicker(true)}
                      className="border rounded-xl px-4 py-3 flex-row items-center justify-between"
                      style={{ borderColor: p.border, backgroundColor: p.input }}
                    >
                      <Text className="text-sm font-medium" style={{ color: p.text }}>
                        {orderCity}
                      </Text>
                      <ChevronDown size={16} color={COLORS.mutedForeground} />
                    </TouchableOpacity>
                  </View>

                  <View>
                    <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>
                      {t(lang, "product_order_address")}
                    </Text>
                    <TextInput
                      value={orderAddress}
                      onChangeText={setOrderAddress}
                      placeholder={t(lang, "product_order_address_placeholder")}
                      className="border rounded-xl px-4 py-3 text-sm"
                      style={{ borderColor: p.border, backgroundColor: p.input, color: p.text }}
                      placeholderTextColor={COLORS.mutedForeground}
                    />
                  </View>

                  <View>
                    <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>
                      {t(lang, "product_payment_method")}
                    </Text>
                    <View className="flex-row gap-x-2">
                      {(["cash", "card"] as const).map((method) => {
                        const active = orderPaymentMethod === method;
                        return (
                          <TouchableOpacity
                            key={method}
                            onPress={() => setOrderPaymentMethod(method)}
                            className="flex-1 rounded-xl border p-3"
                            style={{
                              borderColor: active ? COLORS.primary : p.border,
                              backgroundColor: active ? `${COLORS.primary}18` : p.input,
                            }}
                          >
                            <Text className="text-sm font-semibold" style={{ color: active ? COLORS.primary : p.text }}>
                              {method === "card" ? t(lang, "product_payment_card") : t(lang, "product_payment_cash")}
                            </Text>
                            <Text className="text-xs mt-1" style={{ color: p.muted }} numberOfLines={1}>
                              {method === "card"
                                ? maskCardNumber(profile?.card_number) || t(lang, "product_payment_card_missing")
                                : t(lang, "profile_payment_cash_desc")}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View className="rounded-xl p-4" style={{ backgroundColor: p.input }}>
                    <View className="flex-row justify-between mb-2">
                      <Text className="text-sm" style={{ color: p.muted }}>
                        {t(lang, "common_item")} ({orderQty})
                      </Text>
                      <Text className="text-sm" style={{ color: p.text }}>
                        {formatMoney(product.price * orderQty, lang)} ₸
                      </Text>
                    </View>
                    <View className="flex-row justify-between mb-3">
                      <Text className="text-sm" style={{ color: p.muted }}>{t(lang, "common_delivery")}</Text>
                      <Text className="text-sm" style={{ color: p.text }}>
                        {formatMoney(DELIVERY_COST, lang)} ₸
                      </Text>
                    </View>
                    <DeliveryEstimateRow
                      estimatedDeliveryAt={orderEstimatedDelivery}
                      lang={lang}
                      textColor={p.text}
                      mutedColor={p.muted}
                      className="mb-3"
                    />
                    <View className="h-px bg-gray-200 mb-3" />
                    <View className="flex-row justify-between">
                      <Text className="text-base font-semibold" style={{ color: p.text }}>
                        {t(lang, "common_total")}
                      </Text>
                      <Text
                        className="text-lg font-bold"
                        style={{ color: COLORS.primary }}
                      >
                        {formatMoney(totalOrderPrice, lang)} ₸
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={handleOrder}
                    disabled={!orderAddress.trim()}
                    className="h-14 rounded-2xl items-center justify-center mb-4"
                    style={{
                      backgroundColor: orderAddress.trim()
                        ? COLORS.primary
                        : COLORS.mutedForeground,
                    }}
                  >
                    <Text className="text-white font-semibold text-base">
                      {t(lang, "product_checkout")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <View
        className="flex-row items-center justify-between px-4 py-3 border-b"
        style={{ backgroundColor: p.card, borderBottomColor: p.border }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full items-center justify-center"
          style={{ backgroundColor: p.chip }}
        >
          <ArrowLeft size={18} color={p.text} />
        </TouchableOpacity>
        <View className="flex-row items-center gap-x-2">
          <TouchableOpacity
            onPress={() => {
              Share.share({
                message: `${product.title}\n${product.city}`,
              }).catch(() => {});
            }}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            <Share2 size={18} color={COLORS.foreground} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleFavorite}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            <Heart
              size={18}
              color={isFav ? COLORS.primary : COLORS.foreground}
              fill={isFav ? COLORS.primary : "none"}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerStyle={{ paddingBottom: bottomPad }}
      >
        <View className="mx-4 mt-3 items-center">
          <View className="w-full" style={{ maxWidth: imageMaxW }}>
            <View className="w-full aspect-square rounded-2xl bg-gray-100 overflow-hidden items-center justify-center relative">
              {sortedImages[currentImageIndex] ? (
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(e) => {
                    const page = Math.round(
                      e.nativeEvent.contentOffset.x / imageMaxW
                    );
                    if (page >= 0 && page < sortedImages.length) {
                      setCurrentImageIndex(page);
                    }
                  }}
                  contentOffset={{
                    x: imageMaxW * currentImageIndex,
                    y: 0,
                  }}
                  style={{ width: imageMaxW }}
                >
                  {sortedImages.map((img, i) => (
                    <View key={`${img.id ?? "img-slide"}-${i}`} style={{ width: imageMaxW }}>
                      <Image
                        source={{ uri: img.url }}
                        className="w-full h-full"
                        style={{ width: imageMaxW, height: imageMaxW }}
                        resizeMode="cover"
                      />
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <View className="items-center gap-y-2">
                  <Store size={48} color={COLORS.mutedForeground} />
                  <Text className="text-sm text-gray-400">Фото товара</Text>
                </View>
              )}
              <View className="absolute top-3 left-3 flex-row gap-x-1.5">
                {product.condition === "rent" && (
                  <View
                    className="rounded-md px-2 py-0.5"
                    style={{ backgroundColor: `${COLORS.primary}CC` }}
                  >
                    <Text className="text-white text-xs font-medium">АРЕНДА</Text>
                  </View>
                )}
                {product.condition === "used" && (
                  <View className="bg-gray-700/80 rounded-md px-2 py-0.5">
                    <Text className="text-white text-xs font-medium">Б/У</Text>
                  </View>
                )}
                {product.wholesale && (
                  <View
                    className="rounded-md px-2 py-0.5"
                    style={{ backgroundColor: `${COLORS.primary}CC` }}
                  >
                    <Text className="text-white text-xs font-medium">ОПТ</Text>
                  </View>
                )}
                {product.is_free && (
                  <View className="rounded-md px-2 py-0.5 bg-green-600">
                    <Text className="text-white text-xs font-medium">ДАРОМ</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          {sortedImages.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mt-2 self-stretch"
            >
              {sortedImages.map((img, i) => (
                <TouchableOpacity
                  key={`${img.id ?? "img"}-${i}`}
                  onPress={() => setCurrentImageIndex(i)}
                  className="w-14 h-14 rounded-lg overflow-hidden mr-2"
                  style={{
                    borderWidth: 2,
                    borderColor:
                      currentImageIndex === i
                        ? COLORS.primary
                        : "transparent",
                  }}
                >
                  <Image
                    source={{ uri: img.url }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        <View className="px-4 pt-4">
          {product.is_free ? (
            <Text
              className="text-2xl font-bold"
              style={{ color: COLORS.success }}
            >
              Даром
            </Text>
          ) : product.condition === "rent" && product.rental_hourly_rate != null ? (
            <Text className="text-2xl font-bold" style={{ color: COLORS.primary }}>
              {Number(product.rental_hourly_rate).toLocaleString("ru-RU")} ₸
              <Text className="text-lg font-semibold text-gray-500"> /час</Text>
            </Text>
          ) : (
            <Text className="text-2xl font-bold text-gray-900">
              {product.price.toLocaleString("ru-RU")} ₸
            </Text>
          )}

          <Text className="text-lg font-semibold text-gray-900 mt-2 leading-tight">
            {product.title}
          </Text>

          <View className="flex-row items-center gap-x-2 mt-3">
            <View
              className="w-8 h-8 rounded-full items-center justify-center"
              style={{ backgroundColor: `${COLORS.primary}15` }}
            >
              {product.seller_type === "business" ? (
                <Store size={16} color={COLORS.primary} />
              ) : (
                <UserRound size={16} color={COLORS.primary} />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-sm font-medium text-gray-900">
                {product.seller_name || product.contact_person}
              </Text>
              <Text className="text-xs text-gray-500">
                {product.seller_type === "business"
                  ? t(lang, "product_seller_business_label")
                  : t(lang, "product_seller_private")}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-x-4 mt-2 flex-wrap">
            <TouchableOpacity
              onPress={openMap}
              className="flex-row items-center gap-x-1"
            >
              <MapPin size={12} color={COLORS.mutedForeground} />
              <Text className="text-xs text-gray-500">
                {displayAddress}
              </Text>
            </TouchableOpacity>
            <Text className="text-xs text-gray-400">
              Артикул: {product.article_number}
            </Text>
          </View>

          {mapUrl ? (
            <TouchableOpacity
              onPress={openMap}
              activeOpacity={0.88}
              className="mt-4 rounded-2xl border border-gray-100 bg-white p-3 flex-row items-center"
              style={{
                shadowColor: "#000",
                shadowOpacity: 0.05,
                shadowRadius: 10,
                elevation: 2,
              }}
            >
              <View className="w-11 h-11 rounded-full bg-gray-50 items-center justify-center mr-3">
                <MapPin size={26} color={COLORS.foreground} />
              </View>
              <View className="flex-1 pr-3">
                <Text
                  className="text-base font-bold text-gray-900 leading-tight"
                  numberOfLines={2}
                >
                  {displayAddress}
                </Text>
                <Text className="text-sm text-gray-500 mt-0.5" numberOfLines={1}>
                  {product.city}
                </Text>
                <Text className="text-xs text-gray-400 mt-3">
                  Открыть в 2ГИС
                </Text>
              </View>
              <View className="w-32 h-28 rounded-2xl overflow-hidden bg-gray-100">
                <View pointerEvents="none" className="flex-1">
                  <WebView
                    source={{ uri: mapUrl }}
                    style={{ flex: 1 }}
                    scrollEnabled={false}
                    javaScriptEnabled
                    domStorageEnabled
                    startInLoadingState
                    renderLoading={() => (
                      <View className="absolute inset-0 items-center justify-center bg-gray-100">
                        <ActivityIndicator color={COLORS.primary} />
                      </View>
                    )}
                  />
                </View>
              </View>
            </TouchableOpacity>
          ) : null}

          {product.rating > 0 && (
            <TouchableOpacity
              onPress={() => setShowReviews(!showReviews)}
              className="flex-row items-center gap-x-1.5 mt-3"
            >
              <View className="flex-row gap-x-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={14}
                    color="#F59E0B"
                    fill={
                      star <= Math.round(product.rating)
                        ? "#F59E0B"
                        : "none"
                    }
                  />
                ))}
              </View>
              <Text className="text-sm font-medium text-gray-800">
                {product.rating}
              </Text>
              <Text className="text-xs text-gray-400">
                ({product.reviews_count} отзывов)
              </Text>
              {showReviews ? (
                <ChevronUp size={14} color={COLORS.mutedForeground} />
              ) : (
                <ChevronDown size={14} color={COLORS.mutedForeground} />
              )}
            </TouchableOpacity>
          )}

          {showReviews && reviews.length > 0 && (
            <View className="mt-3 border border-gray-100 rounded-xl p-3 gap-y-3">
              {reviews.map((review) => (
                <View key={review.id}>
                  <View className="flex-row items-center gap-x-2 flex-wrap">
                    <View className="flex-row gap-x-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={11}
                          color="#F59E0B"
                          fill={
                            star <= review.rating ? "#F59E0B" : "none"
                          }
                        />
                      ))}
                    </View>
                    <Text className="text-xs font-medium text-gray-800">
                      {review.user_name}
                    </Text>
                    <Text className="text-[10px] text-gray-400">
                      {review.created_at?.slice(0, 10)}
                    </Text>
                  </View>
                  <Text className="text-xs text-gray-500 mt-1">
                    {review.text}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View className="h-px bg-gray-100 my-4" />

          <Text className="text-sm font-semibold text-gray-900 mb-2">
            {t(lang, "product_description")}
          </Text>
          <Text className="text-sm text-gray-500 leading-relaxed">
            {product.description}
          </Text>

          <View className="h-px bg-gray-100 my-4" />

          <Text className="text-sm font-semibold text-gray-900 mb-2">
            {t(lang, "product_contacts")}
          </Text>
          <View className="gap-y-2">
            <TouchableOpacity
              onPress={() => Linking.openURL(`tel:${product.phone}`)}
              className="flex-row items-center gap-x-2"
            >
              <Phone size={16} color={COLORS.primary} />
              <Text className="text-sm text-gray-600">{product.phone}</Text>
            </TouchableOpacity>
            <View className="flex-row items-center gap-x-2">
              <UserRound size={16} color={COLORS.mutedForeground} />
              <Text className="text-sm text-gray-600">
                {product.contact_person}
              </Text>
            </View>
          </View>

          {product.price > 0 && (
            <View className="mt-4">
              <TouchableOpacity
                onPress={() => setShowInstallment(!showInstallment)}
                className="flex-row items-center justify-between border border-gray-100 rounded-xl p-3"
              >
                <View className="flex-row items-center gap-x-2">
                  <Calculator size={16} color={COLORS.primary} />
                  <Text className="text-sm font-medium text-gray-900">
                    {t(lang, "product_installment")}
                  </Text>
                </View>
                {showInstallment ? (
                  <ChevronUp size={16} color={COLORS.mutedForeground} />
                ) : (
                  <ChevronDown size={16} color={COLORS.mutedForeground} />
                )}
              </TouchableOpacity>

              {showInstallment && (
                <View className="mt-2 border border-gray-100 rounded-xl p-3">
                  <Text className="text-xs text-gray-400 mb-3">
                    Примерный расчёт (без учёта процентов банка)
                  </Text>
                  <View className="gap-y-2">
                    {INSTALLMENT_MONTHS.map((months) => (
                      <View
                        key={months}
                        className="flex-row items-center justify-between bg-gray-50 rounded-lg px-3 py-2"
                      >
                        <Text className="text-sm text-gray-700">
                          {months} мес.
                        </Text>
                        <Text className="text-sm font-bold text-gray-900">
                          ~
                          {Math.round(product.price / months).toLocaleString(
                            "ru-RU"
                          )}{" "}
                          ₸/мес
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <View
        className="absolute left-0 right-0 bg-white border-t border-gray-100 px-4 pt-2"
        style={{
          bottom: 0,
          paddingBottom: Math.max(insets.bottom, 10),
        }}
      >
        {isOwner ? (
          <View className="flex-row gap-x-3">
            <TouchableOpacity
              onPress={openEditProduct}
              className="flex-1 h-12 rounded-xl border-2 items-center justify-center flex-row gap-x-2"
              style={{ borderColor: COLORS.primary }}
            >
              <Pencil size={18} color={COLORS.primary} />
              <Text className="text-sm font-semibold" style={{ color: COLORS.primary }}>
                Редактировать
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={deleteProduct}
              className="flex-1 h-12 rounded-xl items-center justify-center flex-row gap-x-2"
              style={{ backgroundColor: "#FEE2E2" }}
            >
              <Trash2 size={18} color={COLORS.destructive} />
              <Text className="text-sm font-semibold" style={{ color: COLORS.destructive }}>
                {t(lang, "product_delete")}
              </Text>
            </TouchableOpacity>
          </View>
        ) : isBusiness ? (
          <View className="flex-row gap-x-3">
            <TouchableOpacity
              onPress={handleAddToCart}
              className="flex-1 h-12 rounded-xl border-2 items-center justify-center flex-row gap-x-2"
              style={{ borderColor: COLORS.primary }}
            >
              <ShoppingCart size={18} color={COLORS.primary} />
              <Text
                className="text-sm font-semibold"
                style={{ color: COLORS.primary }}
              >
                В корзину
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (!profile) {
                  router.push("/(auth)/" as any);
                  return;
                }
                setShowOrder(true);
              }}
              className="flex-1 h-12 rounded-xl items-center justify-center"
              style={{ backgroundColor: COLORS.primary }}
            >
              <Text className="text-white font-semibold text-sm">
                Оформить
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={openMessageToSeller}
            className="h-12 rounded-xl items-center justify-center flex-row gap-x-2"
            style={{ backgroundColor: COLORS.primary }}
          >
            <MessageCircle size={20} color="#fff" />
            <Text className="text-white font-semibold text-base">
              {t(lang, "product_message_seller")}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}
