import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Check, ChevronRight, Trash2, X } from "lucide-react-native";
import { CATEGORIES, CITIES, COLORS } from "@/lib/constants";
import { categoryLabel } from "@/lib/category-i18n";
import { paramToString } from "@/lib/router-params";
import { isPersistedProductId } from "@/lib/product-id";
import { loadProductById } from "@/lib/product-loaders";
import { deleteOwnedProduct } from "@/lib/product-delete";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import type { EngineeringFilterState, Product } from "@/lib/types";
import { t } from "@/lib/i18n";
import { EngineeringSpecsFields } from "@/components/EngineeringSpecsFields";
import {
  buildTechnicalSpecsPayload,
  EMPTY_ENGINEERING_FILTERS,
  resetEngineeringSpecsForCategory,
  specsToFilterState,
} from "@/lib/engineering-filters";

export default function EditProductScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const productId = useMemo(() => paramToString(params.id), [params.id]);
  const { profile, updateProduct, removeProduct, isDark } = useStore();
  const lang = profile?.language;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState<"new" | "used" | "rent">("new");
  const [rentalHourlyRate, setRentalHourlyRate] = useState("");
  const [city, setCity] = useState("Алматы");
  const [address, setAddress] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [wholesale, setWholesale] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [engineeringSpecs, setEngineeringSpecs] = useState<EngineeringFilterState>({
    ...EMPTY_ENGINEERING_FILTERS,
  });

  const handleCategoryChange = (categoryId: string) => {
    setCategory(categoryId);
    setEngineeringSpecs(resetEngineeringSpecsForCategory(categoryId));
  };

  const bg = isDark ? "#0f172a" : "#ffffff";
  const card = isDark ? "#1e293b" : "#ffffff";
  const text = isDark ? "#f1f5f9" : "#111827";
  const muted = isDark ? "#94a3b8" : "#6b7280";
  const border = isDark ? "#334155" : "#e5e7eb";

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!profile || !isPersistedProductId(productId)) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const row = await loadProductById(productId);
        if (!active) return;
        if (row.seller_id !== profile.id) {
          Alert.alert(t(lang, "alert_not_available"), t(lang, "edit_no_access"));
          router.back();
          return;
        }
        setProduct(row);
        setTitle(row.title);
        setDescription(row.description);
        setPrice(String(row.price ?? ""));
        setCategory(row.category);
        setCondition(row.condition);
        setRentalHourlyRate(row.rental_hourly_rate != null ? String(row.rental_hourly_rate) : "");
        setCity(row.city);
        setAddress(row.address || "");
        setContactPerson(row.contact_person || "");
        setPhone(row.phone || "");
        setWholesale(Boolean(row.wholesale));
        setIsFree(Boolean(row.is_free));
        setEngineeringSpecs(specsToFilterState(row.technical_specs));
      } catch {
        Alert.alert(t(lang, "common_error"), t(lang, "edit_load_error"));
      } finally {
        if (active) setLoading(false);
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [productId, profile?.id, router]);

  const isValid =
    title.trim() &&
    category &&
    description.trim() &&
    address.trim() &&
    phone.trim() &&
    contactPerson.trim() &&
    (isFree ||
      (condition === "rent"
        ? rentalHourlyRate.trim() !== "" && Number(rentalHourlyRate) > 0
        : price.trim() !== "" && Number(price) >= 0));

  const save = async () => {
    if (!profile || !product || !isValid) return;
    setSaving(true);
    const technicalSpecs = buildTechnicalSpecsPayload(category, engineeringSpecs);
    const patch: Partial<Product> = {
      title: title.trim(),
      description: description.trim(),
      price: isFree || condition === "rent" ? 0 : Number(price),
      category,
      condition,
      rental_hourly_rate:
        condition === "rent" && rentalHourlyRate.trim()
          ? Number(rentalHourlyRate)
          : null,
      city,
      address: address.trim(),
      phone: phone.trim(),
      contact_person: contactPerson.trim(),
      wholesale,
      is_free: isFree,
      technical_specs: technicalSpecs ?? {},
    };

    let { error } = await supabase
      .from("products")
      .update(patch as any)
      .eq("id", product.id)
      .eq("seller_id", profile.id);

    if (error) {
      const message = String(error.message ?? "").toLowerCase();
      const retryPatch = { ...patch };
      let needsRetry = false;
      if (message.includes("address")) {
        delete retryPatch.address;
        needsRetry = true;
      }
      if (message.includes("technical_specs")) {
        delete retryPatch.technical_specs;
        needsRetry = true;
      }
      if (needsRetry) {
        const retry = await supabase
          .from("products")
          .update(retryPatch as any)
          .eq("id", product.id)
          .eq("seller_id", profile.id);
        error = retry.error;
      }
    }

    setSaving(false);
    if (error) {
      Alert.alert(t(lang, "common_error"), error.message || t(lang, "error_try_again"));
      return;
    }

    updateProduct(product.id, patch);
    Alert.alert(t(lang, "common_done"), t(lang, "edit_saved"), [
      { text: t(lang, "common_ok"), onPress: () => router.back() },
    ]);
  };

  const deleteListing = () => {
    if (!profile || !product) return;
    Alert.alert(
      t(lang, "delete_listing_title"),
      t(lang, "delete_listing_hint"),
      [
        { text: t(lang, "alert_cancel"), style: "cancel" },
        {
          text: t(lang, "common_delete"),
          style: "destructive",
          onPress: async () => {
            setSaving(true);
            try {
              await deleteOwnedProduct(product.id, profile.id);
              removeProduct(product.id);
              router.replace("/(tabs)/" as any);
            } catch (error: any) {
              Alert.alert(t(lang, "common_error"), error?.message || t(lang, "delete_listing_error"));
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const FieldLabel = ({ children }: { children: React.ReactNode }) => (
    <Text className="text-sm font-medium mb-2" style={{ color: text }}>
      {children}
    </Text>
  );

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center" style={{ backgroundColor: bg }}>
        <ActivityIndicator color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center px-6" style={{ backgroundColor: bg }}>
        <Text className="text-center" style={{ color: muted }}>
          {t(lang, "edit_not_found")}
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="mt-4 h-11 px-6 rounded-xl items-center justify-center"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Text className="text-white font-semibold">{t(lang, "common_back")}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: bg }} edges={["top", "bottom"]}>
      <Modal visible={showCategoryPicker} transparent animationType="slide">
        <View className="flex-1 justify-end" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <View className="rounded-t-3xl" style={{ backgroundColor: card, maxHeight: "75%" }}>
            <View className="px-4 py-4 border-b flex-row items-center justify-between" style={{ borderBottomColor: border }}>
              <Text className="text-lg font-bold" style={{ color: text }}>{t(lang, "filter_category_section")}</Text>
              <TouchableOpacity onPress={() => setShowCategoryPicker(false)}>
                <X size={20} color={muted} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={CATEGORIES}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    handleCategoryChange(item.id);
                    setShowCategoryPicker(false);
                  }}
                  className="px-4 py-3.5 border-b flex-row items-center justify-between"
                  style={{ borderBottomColor: border }}
                >
                  <Text style={{ color: category === item.id ? COLORS.primary : text }}>
                    {categoryLabel(lang, item.id)}
                  </Text>
                  {category === item.id ? <Check size={16} color={COLORS.primary} /> : null}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={showCityPicker} transparent animationType="slide">
        <View className="flex-1 justify-end" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <View className="rounded-t-3xl" style={{ backgroundColor: card, maxHeight: "70%" }}>
            <View className="px-4 py-4 border-b flex-row items-center justify-between" style={{ borderBottomColor: border }}>
              <Text className="text-lg font-bold" style={{ color: text }}>{t(lang, "common_city")}</Text>
              <TouchableOpacity onPress={() => setShowCityPicker(false)}>
                <X size={20} color={muted} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={CITIES.filter((c) => c !== "Все города")}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setCity(item);
                    setShowCityPicker(false);
                  }}
                  className="px-4 py-3.5 border-b flex-row items-center justify-between"
                  style={{ borderBottomColor: border }}
                >
                  <Text style={{ color: city === item ? COLORS.primary : text }}>{item}</Text>
                  {city === item ? <Check size={16} color={COLORS.primary} /> : null}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <View className="px-4 py-3 flex-row items-center border-b" style={{ borderBottomColor: border, backgroundColor: card }}>
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full items-center justify-center"
          style={{ backgroundColor: isDark ? "#334155" : "#f3f4f6" }}
        >
          <ArrowLeft size={18} color={text} />
        </TouchableOpacity>
        <Text className="text-lg font-bold ml-3 flex-1" style={{ color: text }}>
          {t(lang, "edit_listing_title")}
        </Text>
      </View>

      <ScrollView className="flex-1 px-4" keyboardShouldPersistTaps="handled">
        <View className="py-4 gap-y-5">
          <View>
            <FieldLabel>{t(lang, "create_title_label")}</FieldLabel>
            <TextInput
              value={title}
              onChangeText={setTitle}
              className="border rounded-xl px-4 py-3 text-sm"
              style={{ borderColor: border, color: text, backgroundColor: isDark ? "#0f172a" : "#f9fafb" }}
              placeholderTextColor={muted}
            />
          </View>

          <View>
            <FieldLabel>{t(lang, "filter_category_section")} *</FieldLabel>
            <TouchableOpacity
              onPress={() => setShowCategoryPicker(true)}
              className="border rounded-xl px-4 py-3 flex-row items-center justify-between"
              style={{ borderColor: border, backgroundColor: isDark ? "#0f172a" : "#f9fafb" }}
            >
              <Text style={{ color: text }}>{categoryLabel(lang, category)}</Text>
              <ChevronRight size={16} color={muted} />
            </TouchableOpacity>
          </View>

          {category ? (
            <EngineeringSpecsFields
              category={category}
              specs={engineeringSpecs}
              onSpecsChange={setEngineeringSpecs}
              lang={lang}
              isDark={isDark}
            />
          ) : null}

          <View>
            <View className="flex-row items-center justify-between mb-2">
              <FieldLabel>{t(lang, "filter_price_section")}</FieldLabel>
              <View className="flex-row items-center gap-x-2">
                <Switch value={isFree} onValueChange={setIsFree} />
                <Text className="text-xs" style={{ color: muted }}>{t(lang, "label_free")}</Text>
              </View>
            </View>
            {!isFree && condition !== "rent" ? (
              <TextInput
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
                className="border rounded-xl px-4 py-3 text-sm"
                style={{ borderColor: border, color: text, backgroundColor: isDark ? "#0f172a" : "#f9fafb" }}
                placeholderTextColor={muted}
              />
            ) : null}
            {!isFree && condition === "rent" ? (
              <TextInput
                value={rentalHourlyRate}
                onChangeText={setRentalHourlyRate}
                keyboardType="numeric"
                className="border rounded-xl px-4 py-3 text-sm"
                style={{ borderColor: border, color: text, backgroundColor: isDark ? "#0f172a" : "#f9fafb" }}
                placeholder={t(lang, "create_hourly_rate")}
                placeholderTextColor={muted}
              />
            ) : null}
          </View>

          <View>
            <FieldLabel>{t(lang, "create_condition_label")}</FieldLabel>
            <View className="flex-row flex-wrap gap-2">
              {[
                ["new", t(lang, "common_new")],
                ["used", t(lang, "common_used")],
                ["rent", t(lang, "common_rent")],
              ].map(([value, label]) => (
                <TouchableOpacity
                  key={value}
                  onPress={() => {
                    setCondition(value as Product["condition"]);
                    if (value === "rent") setIsFree(false);
                  }}
                  className="px-4 py-2 rounded-2xl border"
                  style={{
                    borderColor: condition === value ? COLORS.primary : border,
                    backgroundColor: condition === value ? COLORS.primary : card,
                  }}
                >
                  <Text style={{ color: condition === value ? "#fff" : text }}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium" style={{ color: text }}>{t(lang, "label_wholesale")}</Text>
            <Switch value={wholesale} onValueChange={setWholesale} />
          </View>

          <View>
            <FieldLabel>{t(lang, "create_desc_label")}</FieldLabel>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              className="border rounded-xl px-4 py-3 text-sm"
              style={{
                borderColor: border,
                color: text,
                backgroundColor: isDark ? "#0f172a" : "#f9fafb",
                minHeight: 120,
                textAlignVertical: "top",
              }}
              placeholderTextColor={muted}
            />
          </View>

          <View>
            <FieldLabel>{t(lang, "common_city")} *</FieldLabel>
            <TouchableOpacity
              onPress={() => setShowCityPicker(true)}
              className="border rounded-xl px-4 py-3 flex-row items-center justify-between"
              style={{ borderColor: border, backgroundColor: isDark ? "#0f172a" : "#f9fafb" }}
            >
              <Text style={{ color: text }}>{city}</Text>
              <ChevronRight size={16} color={muted} />
            </TouchableOpacity>
          </View>

          <View>
            <FieldLabel>{t(lang, "create_address_label")}</FieldLabel>
            <TextInput
              value={address}
              onChangeText={setAddress}
              className="border rounded-xl px-4 py-3 text-sm"
              style={{ borderColor: border, color: text, backgroundColor: isDark ? "#0f172a" : "#f9fafb" }}
              placeholder={t(lang, "create_address_placeholder")}
              placeholderTextColor={muted}
            />
          </View>

          <View>
            <FieldLabel>{t(lang, "create_contact_person")} *</FieldLabel>
            <TextInput
              value={contactPerson}
              onChangeText={setContactPerson}
              className="border rounded-xl px-4 py-3 text-sm"
              style={{ borderColor: border, color: text, backgroundColor: isDark ? "#0f172a" : "#f9fafb" }}
              placeholderTextColor={muted}
            />
          </View>

          <View>
            <FieldLabel>{t(lang, "common_phone")} *</FieldLabel>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              className="border rounded-xl px-4 py-3 text-sm"
              style={{ borderColor: border, color: text, backgroundColor: isDark ? "#0f172a" : "#f9fafb" }}
              placeholderTextColor={muted}
            />
          </View>

          <TouchableOpacity
            onPress={save}
            disabled={!isValid || saving}
            className="h-14 rounded-2xl items-center justify-center"
            style={{ backgroundColor: isValid && !saving ? COLORS.primary : COLORS.mutedForeground }}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-semibold text-base">{t(lang, "common_save")}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={deleteListing}
            disabled={saving}
            className="h-12 rounded-2xl items-center justify-center flex-row gap-x-2 mb-8"
            style={{ backgroundColor: "#FEE2E2" }}
          >
            <Trash2 size={18} color={COLORS.destructive} />
            <Text className="font-semibold" style={{ color: COLORS.destructive }}>
              {t(lang, "product_delete")}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
