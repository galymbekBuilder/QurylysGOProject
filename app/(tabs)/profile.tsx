import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  Alert,
  Modal,
  FlatList,
} from "react-native";
import { useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  CreditCard,
  Globe,
  HelpCircle,
  LogOut,
  MapPin,
  Moon,
  Package,
  Palette,
  Phone,
  Mail,
  Settings,
  Store,
  Sun,
  UserRound,
  Wallet,
  Pencil,
  Check,
  Truck,
  Plus,
  MessageCircle,
  LayoutDashboard,
} from "lucide-react-native";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/lib/constants";
import { useRouter } from "expo-router";
import { t } from "@/lib/i18n";
import { DeliveryEstimateRow } from "@/components/DeliveryEstimateRow";
import {
  formatCardExpiryInput,
  formatCardNumberInput,
  formatCvvInput,
  makePalette,
  maskCardNumber,
} from "@/lib/ui";

type Section =
  | "main"
  | "personal"
  | "address"
  | "payment"
  | "orders"
  | "store"
  | "notifications"
  | "help"
  | "settings";

export default function ProfileScreen() {
  const router = useRouter();
  const {
    profile,
    updateProfile,
    orders,
    products,
    stores,
    isDark,
    setIsDark,
    setProfile,
    setFavorites,
    setOrders,
    setStores,
    clearCart,
  } = useStore();

  const p = makePalette(isDark);
  const screenBg = p.screen;
  const cardBg = p.card;
  const textMain = p.text;
  const textMuted = p.muted;
  const border = p.border;

  const [section, setSection] = useState<Section>("main");

  // Edit states
  const [editPhone, setEditPhone] = useState(false);
  const [editEmail, setEditEmail] = useState(false);
  const [phoneVal, setPhoneVal] = useState(profile?.phone || "");
  const [emailVal, setEmailVal] = useState(profile?.email || "");
  const [addressVal, setAddressVal] = useState(profile?.delivery_address || "");
  const [editAddress, setEditAddress] = useState(false);
  const [cardNumber, setCardNumber] = useState(profile?.card_number || "");
  const [cardExpiry, setCardExpiry] = useState(profile?.card_expiry || "");
  const [cardCvv, setCardCvv] = useState(profile?.card_cvv || "");
  const [editCard, setEditCard] = useState(false);

  // Notification prefs (local only for MVP)
  const [notifMessages, setNotifMessages] = useState(true);
  const [notifOrders, setNotifOrders] = useState(true);
  const [notifDeals, setNotifDeals] = useState(false);

  const myProducts = products.filter((p) => p.seller_id === profile?.id);

  const handleLogout = async () => {
    Alert.alert(t(lang, "profile_logout"), t(lang, "profile_logout_confirm"), [
      { text: t(lang, "alert_cancel"), style: "cancel" },
      {
        text: t(lang, "profile_logout"),
        style: "destructive",
        onPress: async () => {
          await supabase.auth.signOut();
          setProfile(null);
          setFavorites([]);
          setOrders([]);
          setStores([]);
          clearCart();
        },
      },
    ]);
  };

  const saveField = async (field: string, value: any) => {
    if (!profile) return;
    updateProfile({ [field]: value });
    await supabase.from("profiles").update({ [field]: value }).eq("id", profile.id);
  };

  const saveCardDetails = async () => {
    if (!profile) return;
    const cardPatch = {
      payment_method: "card" as const,
      card_number: cardNumber.trim(),
      card_expiry: cardExpiry.trim(),
      card_cvv: cardCvv.trim(),
    };
    updateProfile(cardPatch);
    const { error } = await supabase
      .from("profiles")
      .update(cardPatch)
      .eq("id", profile.id);

    if (error && String(error.message ?? "").toLowerCase().includes("card_")) {
      await supabase
        .from("profiles")
        .update({
          payment_method: "card",
          card_number: cardPatch.card_number,
        })
        .eq("id", profile.id);
    }
  };

  const lang = profile?.language ?? "ru";
  const menuItems = useMemo(
    () => {
      if (!profile) return [];
      return [
        {
          id: "personal" as const,
          icon: UserRound,
          label: t(lang, "profile_menu_personal"),
          desc: t(lang, "profile_menu_personal_desc"),
        },
        {
          id: "address" as const,
          icon: MapPin,
          label: t(lang, "profile_menu_address"),
          desc: profile.delivery_address || t(lang, "profile_menu_address_empty"),
        },
        {
          id: "payment" as const,
          icon: Wallet,
          label: t(lang, "profile_menu_payment"),
          desc:
            profile.payment_method === "card"
              ? t(lang, "profile_menu_payment_card")
              : t(lang, "profile_menu_payment_cash"),
        },
        {
          id: "orders" as const,
          icon: Package,
          label: t(lang, "profile_menu_orders"),
          desc: `${orders.length} ${t(lang, "profile_menu_orders_desc")}`,
          badge: orders.filter((o) => o.status === "in_transit").length,
        },
        ...(profile.user_type === "seller"
          ? [
              {
                id: "store" as const,
                icon: Store,
                label: t(lang, "profile_menu_store"),
                desc: profile.business_name || t(lang, "profile_menu_store_desc"),
              },
            ]
          : []),
        {
          id: "notifications" as const,
          icon: Bell,
          label: t(lang, "profile_menu_notifications"),
          desc: t(lang, "profile_menu_notifications_desc"),
        },
        {
          id: "help" as const,
          icon: HelpCircle,
          label: t(lang, "profile_menu_help"),
          desc: t(lang, "profile_menu_help_desc"),
        },
        {
          id: "settings" as const,
          icon: Settings,
          label: t(lang, "profile_menu_settings"),
          desc: t(lang, "profile_menu_settings_desc"),
        },
      ];
    },
    [lang, profile, orders]
  );

  if (!profile) {
    return (
      <SafeAreaView
        className="flex-1 items-center justify-center px-6 gap-y-4"
        style={{ backgroundColor: screenBg }}
      >
        <View
          className="w-20 h-20 rounded-full items-center justify-center"
          style={{ backgroundColor: COLORS.secondary }}
        >
          <UserRound size={40} color={COLORS.mutedForeground} />
        </View>
        <Text
          className="text-xl font-bold text-center"
          style={{ color: textMain }}
        >
          {t(lang, "auth_required_title")}
        </Text>
        <Text
          className="text-sm text-center max-w-xs"
          style={{ color: textMuted }}
        >
          {t(lang, "auth_required_hint")}
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/(auth)/" as any)}
          className="mt-2 w-full max-w-xs h-12 rounded-2xl items-center justify-center"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Text className="text-white font-semibold">
            {t(lang, "auth_login_register")}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Sub-section view
  if (section !== "main") {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: screenBg }}>
        <View
          className="flex-row items-center gap-x-3 px-4 py-3 border-b"
          style={{
            borderBottomColor: isDark ? "#334155" : "#f3f4f6",
            backgroundColor: cardBg,
          }}
        >
          <TouchableOpacity
            onPress={() => setSection("main")}
            className="w-9 h-9 rounded-full items-center justify-center"
            style={{ backgroundColor: isDark ? "#334155" : "#f3f4f6" }}
          >
            <ArrowLeft size={18} color={COLORS.foreground} />
          </TouchableOpacity>
          <Text className="text-lg font-bold" style={{ color: textMain }}>
            {section === "personal" && t(lang, "profile_personal_title")}
            {section === "address" && t(lang, "profile_address_title")}
            {section === "payment" && t(lang, "profile_payment_title")}
            {section === "orders" && t(lang, "profile_orders_title")}
            {section === "store" && t(lang, "profile_store_title")}
            {section === "notifications" && t(lang, "profile_notifications_title")}
            {section === "help" && t(lang, "profile_help_title")}
            {section === "settings" && t(lang, "profile_settings_title")}
          </Text>
        </View>

        <ScrollView
          className="flex-1 px-4"
          showsVerticalScrollIndicator={false}
          style={{ backgroundColor: screenBg }}
        >
          <View className="py-4 gap-y-3">
            {/* PERSONAL */}
            {section === "personal" && (
              <>
                <View className="border border-gray-100 rounded-xl p-4">
                  <Text className="text-xs mb-1" style={{ color: textMuted }}>{t(lang, "common_name")}</Text>
                  <Text className="text-sm font-medium" style={{ color: textMain }}>{profile.name}</Text>
                </View>

                <View className="border border-gray-100 rounded-xl p-4">
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="text-xs" style={{ color: textMuted }}>{t(lang, "common_phone")}</Text>
                    <TouchableOpacity onPress={() => {
                      if (editPhone) {
                        saveField("phone", phoneVal);
                        updateProfile({ phone: phoneVal });
                      }
                      setEditPhone(!editPhone);
                    }}>
                      {editPhone
                        ? <Check size={16} color={COLORS.primary} />
                        : <Pencil size={14} color={COLORS.mutedForeground} />}
                    </TouchableOpacity>
                  </View>
                  {editPhone ? (
                    <TextInput
                      value={phoneVal}
                      onChangeText={setPhoneVal}
                      className="text-sm text-gray-900 border-b border-gray-200 pb-1"
                      keyboardType="phone-pad"
                    />
                  ) : (
                    <View className="flex-row items-center gap-x-2">
                      <Phone size={14} color={COLORS.mutedForeground} />
                      <Text className="text-sm font-medium text-gray-900">{profile.phone}</Text>
                    </View>
                  )}
                </View>

                <View className="border border-gray-100 rounded-xl p-4">
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="text-xs" style={{ color: textMuted }}>{t(lang, "common_email")}</Text>
                    <TouchableOpacity onPress={() => {
                      if (editEmail) {
                        updateProfile({ email: emailVal });
                      }
                      setEditEmail(!editEmail);
                    }}>
                      {editEmail
                        ? <Check size={16} color={COLORS.primary} />
                        : <Pencil size={14} color={COLORS.mutedForeground} />}
                    </TouchableOpacity>
                  </View>
                  {editEmail ? (
                    <TextInput
                      value={emailVal}
                      onChangeText={setEmailVal}
                      className="text-sm text-gray-900 border-b border-gray-200 pb-1"
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  ) : (
                    <View className="flex-row items-center gap-x-2">
                      <Mail size={14} color={COLORS.mutedForeground} />
                      <Text className="text-sm font-medium text-gray-900">{profile.email}</Text>
                    </View>
                  )}
                </View>

                <View className="border border-gray-100 rounded-xl p-4">
                  <Text className="text-xs mb-1" style={{ color: textMuted }}>{t(lang, "profile_account_type")}</Text>
                  <View className="flex-row items-center gap-x-2">
                    {profile.user_type === "seller" ? (
                      <Store size={16} color={COLORS.primary} />
                    ) : (
                      <UserRound size={16} color={COLORS.primary} />
                    )}
                    <Text className="text-sm font-medium text-gray-900">
                      {profile.user_type === "seller" ? t(lang, "profile_role_seller") : t(lang, "profile_role_user")}
                    </Text>
                  </View>
                </View>

                {profile.user_type === "seller" && profile.business_name && (
                  <View className="border border-gray-100 rounded-xl p-4">
                    <Text className="text-xs mb-1" style={{ color: textMuted }}>{t(lang, "profile_business")}</Text>
                    <Text className="text-sm font-medium text-gray-900">{profile.business_name}</Text>
                    {profile.business_inn && (
                      <Text className="text-xs mt-0.5" style={{ color: textMuted }}>{t(lang, "profile_inn")}: {profile.business_inn}</Text>
                    )}
                  </View>
                )}
              </>
            )}

            {/* ADDRESS */}
            {section === "address" && (
              <View className="border border-gray-100 rounded-xl p-4">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-sm font-medium" style={{ color: textMain }}>{t(lang, "profile_address_title")}</Text>
                  <TouchableOpacity onPress={() => {
                    if (editAddress) {
                      saveField("delivery_address", addressVal);
                    }
                    setEditAddress(!editAddress);
                  }}>
                    {editAddress
                      ? <Check size={16} color={COLORS.primary} />
                      : <Pencil size={14} color={COLORS.mutedForeground} />}
                  </TouchableOpacity>
                </View>
                {editAddress ? (
                  <TextInput
                    value={addressVal}
                    onChangeText={setAddressVal}
                    placeholder={t(lang, "profile_address_placeholder")}
                    multiline
                    className="text-sm text-gray-900 border border-gray-200 rounded-lg p-3"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                ) : (
                  <Text className="text-sm text-gray-500">
                    {profile.delivery_address || t(lang, "profile_address_empty_hint")}
                  </Text>
                )}
              </View>
            )}

            {/* PAYMENT */}
            {section === "payment" && (
              <>
                <TouchableOpacity
                  onPress={() => saveField("payment_method", "cash")}
                  className="flex-row items-center gap-x-3 border rounded-xl p-4"
                  style={{
                    borderColor: profile.payment_method === "cash" ? COLORS.primary : border,
                    backgroundColor: profile.payment_method === "cash" ? `${COLORS.primary}18` : cardBg,
                  }}
                >
                  <Wallet size={20} color={COLORS.primary} />
                  <View className="flex-1">
                    <Text className="text-sm font-medium" style={{ color: textMain }}>{t(lang, "common_cash")}</Text>
                    <Text className="text-xs" style={{ color: textMuted }}>{t(lang, "profile_payment_cash_desc")}</Text>
                  </View>
                  {profile.payment_method === "cash" && <Check size={16} color={COLORS.primary} />}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => saveField("payment_method", "card")}
                  className="flex-row items-center gap-x-3 border rounded-xl p-4"
                  style={{
                    borderColor: profile.payment_method === "card" ? COLORS.primary : border,
                    backgroundColor: profile.payment_method === "card" ? `${COLORS.primary}18` : cardBg,
                  }}
                >
                  <CreditCard size={20} color={COLORS.primary} />
                  <View className="flex-1">
                    <Text className="text-sm font-medium" style={{ color: textMain }}>{t(lang, "common_card")}</Text>
                    <Text className="text-xs" style={{ color: textMuted }}>
                      {maskCardNumber(profile.card_number) || t(lang, "profile_payment_card_empty")}
                    </Text>
                  </View>
                  {profile.payment_method === "card" && <Check size={16} color={COLORS.primary} />}
                </TouchableOpacity>

                {profile.payment_method === "card" && (
                  <View className="border rounded-xl p-4" style={{ borderColor: border, backgroundColor: cardBg }}>
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-sm font-medium" style={{ color: textMain }}>{t(lang, "profile_card_number")}</Text>
                      <TouchableOpacity onPress={() => {
                        if (editCard) saveCardDetails();
                        setEditCard(!editCard);
                      }}>
                        {editCard
                          ? <Check size={16} color={COLORS.primary} />
                          : <Pencil size={14} color={COLORS.mutedForeground} />}
                      </TouchableOpacity>
                    </View>
                    {editCard ? (
                      <TextInput
                        value={cardNumber}
                        onChangeText={(value) => setCardNumber(formatCardNumberInput(value))}
                        placeholder={t(lang, "profile_card_placeholder")}
                        keyboardType="numeric"
                        maxLength={19}
                        className="text-sm border rounded-lg p-3"
                        style={{ color: textMain, borderColor: border, backgroundColor: p.input }}
                        placeholderTextColor={COLORS.mutedForeground}
                      />
                    ) : (
                      <Text className="text-sm" style={{ color: textMuted }}>
                        {maskCardNumber(profile.card_number) || t(lang, "common_not_set")}
                      </Text>
                    )}

                    <View className="flex-row gap-x-3 mt-3">
                      <View className="flex-1">
                        <Text className="text-xs mb-1" style={{ color: textMuted }}>{t(lang, "profile_card_expiry")}</Text>
                        {editCard ? (
                          <TextInput
                            value={cardExpiry}
                            onChangeText={(value) => setCardExpiry(formatCardExpiryInput(value))}
                            placeholder={t(lang, "profile_card_expiry_placeholder")}
                            keyboardType="numeric"
                            maxLength={5}
                            className="text-sm border rounded-lg p-3"
                            style={{ color: textMain, borderColor: border, backgroundColor: p.input }}
                            placeholderTextColor={COLORS.mutedForeground}
                          />
                        ) : (
                          <Text className="text-sm" style={{ color: textMuted }}>
                            {profile.card_expiry || t(lang, "common_not_set")}
                          </Text>
                        )}
                      </View>
                      <View className="flex-1">
                        <Text className="text-xs mb-1" style={{ color: textMuted }}>{t(lang, "profile_card_cvv")}</Text>
                        {editCard ? (
                          <TextInput
                            value={cardCvv}
                            onChangeText={(value) => setCardCvv(formatCvvInput(value))}
                            placeholder={t(lang, "profile_card_cvv_placeholder")}
                            keyboardType="numeric"
                            maxLength={3}
                            secureTextEntry
                            className="text-sm border rounded-lg p-3"
                            style={{ color: textMain, borderColor: border, backgroundColor: p.input }}
                            placeholderTextColor={COLORS.mutedForeground}
                          />
                        ) : (
                          <Text className="text-sm" style={{ color: textMuted }}>
                            {profile.card_cvv ? "•••" : t(lang, "common_not_set")}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>
                )}
              </>
            )}

            {/* ORDERS */}
            {section === "orders" && (
              orders.length === 0 ? (
                <View className="items-center py-16 gap-y-3">
                  <Package size={48} color={COLORS.mutedForeground + "50"} />
                  <Text className="text-sm" style={{ color: textMuted }}>{t(lang, "profile_no_orders")}</Text>
                </View>
              ) : (
                orders.map((order) => (
                  <View key={order.id} className="border border-gray-100 rounded-xl p-4">
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-xs text-gray-400">
                        #{order.id.slice(-8).toUpperCase()}
                      </Text>
                      <View
                        className="px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor:
                            order.status === "delivered"
                              ? "#DCFCE7"
                              : order.status === "in_transit"
                              ? `${COLORS.primary}15`
                              : "#FEF9C3",
                        }}
                      >
                        <Text
                          className="text-[10px] font-semibold"
                          style={{
                            color:
                              order.status === "delivered"
                                ? "#15803D"
                                : order.status === "in_transit"
                                ? COLORS.primary
                                : "#92400E",
                          }}
                        >
                          {order.status === "processing" && t(lang, "profile_status_processing")}
                          {order.status === "in_transit" && t(lang, "profile_status_transit")}
                          {order.status === "delivered" && t(lang, "profile_status_delivered")}
                        </Text>
                      </View>
                    </View>
                    {order.items?.map((item: any) => (
                      <View key={item.id} className="flex-row items-center gap-x-2 mt-1">
                        <Truck size={12} color={COLORS.mutedForeground} />
                        <Text className="text-sm text-gray-700 flex-1" numberOfLines={1}>
                          {item.product?.title || item.product_title || t(lang, "common_item")}
                        </Text>
                        <Text className="text-xs text-gray-400">x{item.quantity}</Text>
                      </View>
                    ))}
                    <DeliveryEstimateRow
                      estimatedDeliveryAt={order.estimated_delivery_at}
                      lang={lang}
                      textColor="#111827"
                      mutedColor="#9ca3af"
                      className="mt-2"
                    />
                    <View className="h-px bg-gray-100 my-2" />
                    <View className="flex-row items-center justify-between">
                      <Text className="text-xs text-gray-400">{order.delivery_city}</Text>
                      <Text className="text-sm font-bold text-gray-900">
                        {order.total_price.toLocaleString("ru-RU")} ₸
                      </Text>
                    </View>
                  </View>
                ))
              )
            )}

            {/* STORE */}
            {section === "store" && profile.user_type === "seller" && (
              <>
                <View className="border border-gray-100 rounded-xl p-4">
                  <Text className="text-sm font-semibold mb-2" style={{ color: textMain }}>{t(lang, "profile_business_info")}</Text>
                  <View className="gap-y-1.5">
                    <View className="flex-row justify-between">
                      <Text className="text-xs" style={{ color: textMuted }}>{t(lang, "profile_business_name")}</Text>
                      <Text className="text-xs font-medium text-gray-800">{profile.business_name}</Text>
                    </View>
                    {profile.business_inn && (
                      <View className="flex-row justify-between">
                        <Text className="text-xs" style={{ color: textMuted }}>{t(lang, "profile_inn")}</Text>
                        <Text className="text-xs font-medium text-gray-800">{profile.business_inn}</Text>
                      </View>
                    )}
                  </View>
                </View>

                {stores.map((store) => (
                  <View key={store.id} className="border border-gray-100 rounded-xl p-4">
                    <View className="flex-row items-center gap-x-2 mb-2">
                      <Store size={16} color={COLORS.primary} />
                      <Text className="text-sm font-semibold text-gray-900">{store.name}</Text>
                    </View>
                    {store.description && (
                      <Text className="text-xs text-gray-500 mb-2">{store.description}</Text>
                    )}
                    <View className="gap-y-1">
                      <Text className="text-xs" style={{ color: textMuted }}>{t(lang, "common_city")}: {store.city}</Text>
                      <Text className="text-xs" style={{ color: textMuted }}>{t(lang, "common_phone")}: {store.phone}</Text>
                      <Text className="text-xs text-gray-400">Email: {store.email}</Text>
                    </View>
                  </View>
                ))}

                <View className="bg-gray-50 rounded-xl p-4">
                  <Text className="text-sm font-semibold mb-1" style={{ color: textMain }}>{t(lang, "profile_my_products")}</Text>
                  <Text className="text-3xl font-bold" style={{ color: COLORS.primary }}>
                    {myProducts.length}
                  </Text>
                  <Text className="text-xs" style={{ color: textMuted }}>{t(lang, "profile_active_listings")}</Text>
                </View>
              </>
            )}

            {/* NOTIFICATIONS */}
            {section === "notifications" && (
              <>
                {[
                  { label: t(lang, "profile_notif_messages"), desc: t(lang, "profile_notif_messages_desc"), val: notifMessages, set: setNotifMessages },
                  { label: t(lang, "profile_notif_orders"), desc: t(lang, "profile_notif_orders_desc"), val: notifOrders, set: setNotifOrders },
                  { label: t(lang, "profile_notif_deals"), desc: t(lang, "profile_notif_deals_desc"), val: notifDeals, set: setNotifDeals },
                ].map((item) => (
                  <View key={item.label} className="flex-row items-center justify-between border border-gray-100 rounded-xl p-4">
                    <View className="flex-1 mr-3">
                      <Text className="text-sm font-medium" style={{ color: textMain }}>{item.label}</Text>
                      <Text className="text-xs" style={{ color: textMuted }}>{item.desc}</Text>
                    </View>
                    <Switch
                      value={item.val}
                      onValueChange={item.set}
                      trackColor={{ false: COLORS.border, true: COLORS.primary }}
                      thumbColor="#fff"
                    />
                  </View>
                ))}
              </>
            )}

            {/* HELP */}
            {section === "help" && (
              <>
                {[
                  { q: t(lang, "profile_faq_order_q"), a: t(lang, "profile_faq_order_a") },
                  { q: t(lang, "profile_faq_create_q"), a: t(lang, "profile_faq_create_a") },
                  { q: t(lang, "profile_faq_seller_q"), a: t(lang, "profile_faq_seller_a") },
                  { q: t(lang, "profile_faq_support_q"), a: t(lang, "profile_faq_support_a") },
                ].map((faq, i) => (
                  <FaqItem key={i} q={faq.q} a={faq.a} />
                ))}
              </>
            )}

            {/* SETTINGS */}
            {section === "settings" && (
              <>
                {/* Theme */}
                <View
                  className="border rounded-xl p-4"
                  style={{ borderColor: isDark ? "#334155" : "#f3f4f6" }}
                >
                  <View className="flex-row items-center gap-x-2 mb-3">
                    <Palette size={16} color={COLORS.primary} />
                    <Text className="text-sm font-medium" style={{ color: textMain }}>
                      {t(lang, "common_theme")}
                    </Text>
                  </View>
                  <View className="flex-row gap-x-2">
                    <TouchableOpacity
                      onPress={() => {
                        setIsDark(false);
                        saveField("theme", "light");
                        updateProfile({ theme: "light" });
                      }}
                      className="flex-1 flex-row items-center justify-center gap-x-2 rounded-xl p-3 border-2"
                      style={{
                        borderColor: !isDark ? COLORS.primary : COLORS.border,
                        backgroundColor: !isDark
                          ? `${COLORS.primary}18`
                          : isDark
                            ? "#334155"
                            : "#fff",
                      }}
                    >
                      <Sun size={16} color={!isDark ? COLORS.primary : COLORS.mutedForeground} />
                      <Text className="text-sm" style={{ color: !isDark ? COLORS.primary : COLORS.mutedForeground }}>{t(lang, "common_light")}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setIsDark(true);
                        saveField("theme", "dark");
                        updateProfile({ theme: "dark" });
                      }}
                      className="flex-1 flex-row items-center justify-center gap-x-2 rounded-xl p-3 border-2"
                      style={{
                        borderColor: isDark ? COLORS.primary : COLORS.border,
                        backgroundColor: isDark
                          ? `${COLORS.primary}18`
                          : "#fff",
                      }}
                    >
                      <Moon size={16} color={isDark ? COLORS.primary : COLORS.mutedForeground} />
                      <Text className="text-sm" style={{ color: isDark ? COLORS.primary : COLORS.mutedForeground }}>{t(lang, "common_dark")}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Language */}
                <View
                  className="border rounded-xl p-4"
                  style={{ borderColor: isDark ? "#334155" : "#f3f4f6" }}
                >
                  <View className="flex-row items-center gap-x-2 mb-3">
                    <Globe size={16} color={COLORS.primary} />
                    <Text className="text-sm font-medium" style={{ color: textMain }}>
                      {t(lang, "common_language")}
                    </Text>
                  </View>
                  <View className="flex-row gap-x-2">
                    {(["ru", "kz", "en"] as const).map((lng) => (
                      <TouchableOpacity
                        key={lng}
                        onPress={() => {
                          saveField("language", lng);
                          updateProfile({ language: lng });
                        }}
                        className="flex-1 items-center py-2 rounded-xl border"
                        style={{
                          borderColor: profile.language === lng ? COLORS.primary : COLORS.border,
                          backgroundColor:
                            profile.language === lng
                              ? `${COLORS.primary}18`
                              : isDark
                                ? "#334155"
                                : "#fff",
                        }}
                      >
                        <Text className="text-sm" style={{ color: profile.language === lng ? COLORS.primary : COLORS.foreground, fontWeight: profile.language === lng ? "600" : "400" }}>
                          {lng === "ru" ? "Рус" : lng === "kz" ? "Қаз" : "Eng"}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: screenBg }} edges={["top", "bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* User card */}
        <View className="mx-4 mt-4 mb-2 rounded-2xl p-5" style={{ backgroundColor: COLORS.primary }}>
          <View className="flex-row items-center gap-x-4">
            <View className="w-14 h-14 rounded-full bg-white/20 items-center justify-center">
              <Text className="text-xl font-bold text-white">
                {profile.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-white">{profile.name}</Text>
              <View
                className="self-start mt-1 px-2 py-0.5 rounded-full"
                style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
              >
                <Text className="text-[10px] text-white/90 font-medium">
                  {profile.user_type === "seller"
                    ? t(lang, "profile_role_seller")
                    : t(lang, "profile_role_user")}
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/messages/list" as any)}
            className="mt-4 h-11 rounded-xl items-center justify-center flex-row gap-x-2"
            style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
          >
            <MessageCircle size={16} color="#fff" />
            <Text className="text-white text-sm font-semibold">
              {t(lang, "profile_messages_all")}
            </Text>
          </TouchableOpacity>
        </View>

        {profile.user_type === "seller" && (
          <TouchableOpacity
            onPress={() => router.push("/seller-dashboard" as any)}
            className="mx-4 mb-2 rounded-2xl border p-4 flex-row items-center gap-x-3"
            style={{
              backgroundColor: cardBg,
              borderColor: isDark ? "#334155" : "#e2e8f0",
            }}
          >
            <View
              className="w-11 h-11 rounded-xl items-center justify-center"
              style={{ backgroundColor: `${COLORS.primary}18` }}
            >
              <LayoutDashboard size={20} color={COLORS.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-semibold" style={{ color: textMain }}>
                {t(lang, "seller_cabinet_title")}
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: textMuted }}>
                {t(lang, "seller_cabinet_subtitle")}
              </Text>
            </View>
            <ChevronRight size={18} color={COLORS.mutedForeground} />
          </TouchableOpacity>
        )}

        {/* Menu */}
        <View
          className="mx-4 mb-2 rounded-2xl overflow-hidden border"
          style={{
            backgroundColor: cardBg,
            borderColor: isDark ? "#334155" : "#f1f5f9",
          }}
        >
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => setSection(item.id)}
                className="flex-row items-center gap-x-3 px-4 py-3.5"
                style={{
                  borderBottomWidth: index < menuItems.length - 1 ? 1 : 0,
                  borderBottomColor: isDark ? "#334155" : "#F1F5F9",
                }}
              >
                <View
                  className="w-9 h-9 rounded-lg items-center justify-center"
                  style={{ backgroundColor: `${COLORS.primary}12` }}
                >
                  <Icon size={16} color={COLORS.primary} />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="text-sm font-medium" style={{ color: textMain }}>
                    {item.label}
                  </Text>
                  <Text
                    className="text-xs truncate"
                    style={{ color: textMuted }}
                    numberOfLines={1}
                  >
                    {item.desc}
                  </Text>
                </View>
                <View className="flex-row items-center gap-x-2">
                  {"badge" in item && typeof item.badge === "number" && item.badge > 0 && (
                    <View
                      className="min-w-5 h-5 rounded-full items-center justify-center px-1"
                      style={{ backgroundColor: COLORS.primary }}
                    >
                      <Text className="text-white text-[10px] font-bold">{item.badge}</Text>
                    </View>
                  )}
                  <ChevronRight size={16} color={COLORS.mutedForeground} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          className="mx-4 flex-row items-center gap-x-3 rounded-2xl border px-4 py-3.5 mb-8"
          style={{
            backgroundColor: cardBg,
            borderColor: isDark ? "#334155" : "#f1f5f9",
          }}
        >
          <View className="w-9 h-9 rounded-lg items-center justify-center bg-red-50">
            <LogOut size={16} color={COLORS.destructive} />
          </View>
          <Text className="text-sm font-medium" style={{ color: COLORS.destructive }}>
            {t(lang, "profile_logout")}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <TouchableOpacity
      onPress={() => setOpen(!open)}
      className="border border-gray-100 rounded-xl p-4"
    >
      <View className="flex-row items-start justify-between">
        <Text className="text-sm font-medium text-gray-900 flex-1 mr-2">{q}</Text>
        <ChevronRight
          size={16}
          color={COLORS.mutedForeground}
          style={{ transform: [{ rotate: open ? "90deg" : "0deg" }] }}
        />
      </View>
      {open && <Text className="text-sm text-gray-500 mt-2">{a}</Text>}
    </TouchableOpacity>
  );
}
