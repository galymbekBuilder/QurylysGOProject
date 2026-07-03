import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  FlatList,
  Image,
  Switch,
  ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronRight,
  Eye,
  ImagePlus,
  Store,
  UserRound,
  X,
  Check,
} from "lucide-react-native";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { CATEGORIES, CITIES, COLORS } from "@/lib/constants";
import type { EngineeringFilterState, Product } from "@/lib/types";
import { useRouter } from "expo-router";
import { t } from "@/lib/i18n";
import { categoryLabel } from "@/lib/category-i18n";
import { makePalette } from "@/lib/ui";
import { EngineeringSpecsFields } from "@/components/EngineeringSpecsFields";
import {
  buildTechnicalSpecsPayload,
  EMPTY_ENGINEERING_FILTERS,
  getEngineeringPreviewLines,
  hasActiveEngineeringFilters,
  resetEngineeringSpecsForCategory,
} from "@/lib/engineering-filters";

type ListingType = null | "private" | "business";
type Step = "choose" | "form" | "preview" | "done";
type ListingPhoto = Pick<ImagePicker.ImagePickerAsset, "uri" | "fileName" | "mimeType">;
type SavedImage = { id?: string; product_id: string; url: string; order: number };

function photoExtension(photo: ListingPhoto) {
  const fromName = photo.fileName?.split(".").pop();
  const fromUri = photo.uri.split("?")[0].split(".").pop();
  const ext = (fromName || fromUri || "jpg").toLowerCase();
  return ext === "jpeg" ? "jpg" : ext;
}

export default function CreateScreen() {
  const router = useRouter();
  const { profile, stores, addProduct, isDark } = useStore();
  const lang = profile?.language;
  const p = makePalette(isDark);

  const [listingType, setListingType] = useState<ListingType>(null);
  const [step, setStep] = useState<Step>("choose");
  const [selectedStoreId, setSelectedStoreId] = useState<string>("");
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState<"new" | "used" | "rent">("new");
  const [rentalHourlyRate, setRentalHourlyRate] = useState("");
  const [city, setCity] = useState(profile?.city || "Алматы");
  const [address, setAddress] = useState(profile?.delivery_address || "");
  const [contactPerson, setContactPerson] = useState(profile?.name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [wholesale, setWholesale] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [photos, setPhotos] = useState<ListingPhoto[]>([]);
  const [engineeringSpecs, setEngineeringSpecs] = useState<EngineeringFilterState>({
    ...EMPTY_ENGINEERING_FILTERS,
  });

  const categoryName = category ? categoryLabel(profile?.language, category) : "";

  const handleCategoryChange = (categoryId: string) => {
    setCategory(categoryId);
    setEngineeringSpecs(resetEngineeringSpecsForCategory(categoryId));
  };
  const selectedStore = stores.find((s) => s.id === selectedStoreId);
  const isFormValid =
    title.trim() &&
    category &&
    (isFree
      ? true
      : condition === "rent"
        ? rentalHourlyRate.trim() !== "" && Number(rentalHourlyRate) > 0
        : price.trim() !== "" && Number(price) > 0) &&
    description.trim() &&
    address.trim();

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPrice("");
    setCategory("");
    setCondition("new");
    setRentalHourlyRate("");
    setCity(profile?.city || "Алматы");
    setAddress(profile?.delivery_address || "");
    setContactPerson(profile?.name || "");
    setPhone(profile?.phone || "");
    setWholesale(false);
    setIsFree(false);
    setPhotos([]);
    setEngineeringSpecs({ ...EMPTY_ENGINEERING_FILTERS });
    setListingType(null);
    setStep("choose");
    setSelectedStoreId("");
  };

  const addPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(t(lang, "create_photo_access_title"), t(lang, "create_photo_access_hint"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPhotos((prev) => [
        ...prev,
        {
          uri: asset.uri,
          fileName: asset.fileName,
          mimeType: asset.mimeType,
        },
      ]);
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!profile) {
      router.push("/(auth)/" as any);
      return;
    }

    setLoading(true);
    try {
      const articleNumber = `ART-${Date.now().toString().slice(-6)}`;
      const technicalSpecs = buildTechnicalSpecsPayload(category, engineeringSpecs);
      const productData: Record<string, unknown> = {
        seller_id: profile.id,
        store_id: listingType === "business" ? selectedStoreId || null : null,
        title: title.trim(),
        description: description.trim(),
        price: isFree ? 0 : condition === "rent" ? 0 : Number(price),
        category,
        condition,
        seller_type: listingType as "private" | "business",
        city: listingType === "business" ? (selectedStore?.city || profile.city) : city,
        address: address.trim(),
        phone: listingType === "business" ? (selectedStore?.phone || profile.phone) : phone,
        contact_person: listingType === "business" ? (profile.name || "") : contactPerson,
        wholesale,
        article_number: articleNumber,
        rating: 0,
        reviews_count: 0,
        is_free: isFree,
        is_active: true,
        rental_hourly_rate:
          condition === "rent" && rentalHourlyRate.trim() !== ""
            ? Number(rentalHourlyRate)
            : null,
        ...(technicalSpecs ? { technical_specs: technicalSpecs } : {}),
      };

      let { data: product, error } = await supabase
        .from("products")
        .insert(productData as any)
        .select()
        .single();

      if (error) {
        const message = String(error.message ?? "").toLowerCase();
        const retryPayload = { ...productData };
        let needsRetry = false;

        if (message.includes("address")) {
          delete retryPayload.address;
          needsRetry = true;
        }
        if (message.includes("technical_specs")) {
          delete retryPayload.technical_specs;
          needsRetry = true;
        }

        if (needsRetry) {
          const retry = await supabase
            .from("products")
            .insert(retryPayload as any)
            .select()
            .single();
          product = retry.data;
          error = retry.error;
        }
      }

      if (error) {
        Alert.alert(
          t(lang, "create_publish_error_title"),
          error.message || t(lang, "create_publish_error_hint")
        );
        return;
      } else if (product) {
        // Upload photos to Supabase Storage
        const imageInserts = [];
        let photoUploadFailed = false;
        for (let i = 0; i < photos.length; i++) {
          const photo = photos[i];
          const ext = photoExtension(photo);
          const fileName = `${profile.id}/${product.id}/${i}.${ext}`;
          const contentType = photo.mimeType || `image/${ext === "jpg" ? "jpeg" : ext}`;
          const fileBody = await new FileSystem.File(photo.uri).arrayBuffer();

          const { data: uploadData, error: uploadError } = await supabase.storage
            .from("product-images")
            .upload(fileName, fileBody, { contentType, upsert: true });

          if (!uploadError && uploadData) {
            const { data: { publicUrl } } = supabase.storage
              .from("product-images")
              .getPublicUrl(fileName);
            imageInserts.push({
              product_id: product.id,
              url: publicUrl,
              order: i,
            });
          } else {
            photoUploadFailed = true;
          }
        }

        let savedImages: SavedImage[] = imageInserts;
        if (imageInserts.length > 0) {
          const { data: rows, error: imageInsertError } = await supabase
            .from("product_images")
            .insert(imageInserts)
            .select("*");
          if (imageInsertError) {
            photoUploadFailed = true;
            savedImages = [];
          } else if (rows) {
            savedImages = rows;
          }
        }

        if (photos.length > 0 && (photoUploadFailed || savedImages.length === 0)) {
          Alert.alert(
            t(lang, "create_photo_upload_failed_title"),
            t(lang, "create_photo_upload_failed_hint")
          );
        }

        addProduct({
          ...(product as Product),
          seller_name: profile.name,
          store_name: selectedStore?.name,
          images: savedImages.map((img, i) => ({
            id: img.id || `img-${i}`,
            product_id: product.id,
            url: img.url,
            order: i,
          })),
        });
      }

      setStep("done");
    } catch (e) {
      Alert.alert(t(lang, "common_error"), t(lang, "create_publish_error_hint"));
    } finally {
      setLoading(false);
    }
  };

  // Done screen
  if (step === "done") {
    return (
      <SafeAreaView className="flex-1 items-center justify-center px-6 gap-y-4" style={{ backgroundColor: p.card }}>
        <CheckCircle2 size={80} color="#16A34A" />
        <Text className="text-2xl font-bold text-center" style={{ color: p.text }}>
          {t(lang, "create_success_title")}
        </Text>
        <Text className="text-sm text-center" style={{ color: p.muted }}>
          {t(lang, "create_success_hint")}
        </Text>
        <TouchableOpacity
          onPress={resetForm}
          className="mt-4 w-full h-14 rounded-2xl items-center justify-center"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Text className="text-white font-semibold text-base">
            {t(lang, "create_create_more")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => { resetForm(); router.push("/(tabs)/" as any); }}>
          <Text style={{ color: COLORS.primary }} className="text-sm font-medium">
            {t(lang, "create_go_home")}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Preview screen
  if (step === "preview") {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: p.card }}>
        <View className="flex-row items-center gap-x-3 px-4 py-3 border-b border-gray-100">
          <TouchableOpacity
            onPress={() => setStep("form")}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            <ArrowLeft size={18} color={COLORS.foreground} />
          </TouchableOpacity>
          <Text className="text-lg font-bold" style={{ color: p.text }}>{t(lang, "common_preview")}</Text>
        </View>

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Photo preview */}
          <View className="mx-4 mt-3 aspect-square rounded-2xl bg-gray-100 overflow-hidden items-center justify-center">
            {photos.length > 0 ? (
              <Image source={{ uri: photos[0].uri }} className="w-full h-full" resizeMode="cover" />
            ) : (
              <View className="items-center gap-y-2">
                <Camera size={40} color={COLORS.mutedForeground} />
                <Text className="text-sm" style={{ color: p.subtle }}>{t(lang, "create_no_photo")}</Text>
              </View>
            )}
          </View>

          <View className="px-4 pt-4">
            {/* Badges */}
            <View className="flex-row gap-x-2 mb-2">
              {condition === "rent" && (
                <View className="rounded-md px-2 py-0.5" style={{ backgroundColor: `${COLORS.primary}22` }}>
                  <Text className="text-xs font-medium" style={{ color: COLORS.primary }}>
                    {t(profile?.language, "create_condition_rent").toUpperCase()}
                  </Text>
                </View>
              )}
              {condition === "used" && (
                <View className="bg-gray-200 rounded-md px-2 py-0.5">
                  <Text className="text-xs font-medium text-gray-700">Б/У</Text>
                </View>
              )}
              {wholesale && (
                <View className="rounded-md px-2 py-0.5" style={{ backgroundColor: `${COLORS.primary}20` }}>
                  <Text className="text-xs font-medium" style={{ color: COLORS.primary }}>{t(lang, "label_wholesale").toUpperCase()}</Text>
                </View>
              )}
              {isFree && (
                <View className="bg-green-100 rounded-md px-2 py-0.5">
                  <Text className="text-xs font-medium text-green-700">{t(lang, "label_free").toUpperCase()}</Text>
                </View>
              )}
            </View>

            <Text className="text-lg font-bold" style={{ color: p.text }}>{title || t(lang, "create_title_label")}</Text>
            {isFree ? (
              <Text className="text-xl font-bold mt-1" style={{ color: COLORS.success }}>{t(lang, "label_free")}</Text>
            ) : condition === "rent" ? (
              <Text className="text-xl font-bold mt-1" style={{ color: COLORS.primary }}>
                {Number(rentalHourlyRate || 0).toLocaleString("ru-RU")} ₸
                <Text className="text-base font-semibold" style={{ color: p.muted }}> {t(lang, "product_per_hour")}</Text>
              </Text>
            ) : (
              <Text className="text-xl font-bold mt-1" style={{ color: p.text }}>
                {Number(price || 0).toLocaleString("ru-RU")} ₸
              </Text>
            )}
            <Text className="text-sm mt-1" style={{ color: p.subtle }}>{categoryName}</Text>
            {category && hasActiveEngineeringFilters(engineeringSpecs) ? (
              <View className="mt-2 gap-y-0.5">
                {getEngineeringPreviewLines(category, engineeringSpecs, lang).map((line) => (
                  <Text key={line} className="text-xs" style={{ color: p.muted }}>
                    {line}
                  </Text>
                ))}
              </View>
            ) : null}

            <View className="h-px bg-gray-100 my-3" />
            <Text className="text-sm leading-relaxed" style={{ color: p.muted }}>
              {description || t(lang, "create_desc_label")}
            </Text>

            <View className="h-px bg-gray-100 my-3" />
            <View className="gap-y-1">
              <Text className="text-xs text-gray-400">
                {t(lang, "common_city")}: {listingType === "business" ? (selectedStore?.city || profile?.city || "—") : city}
              </Text>
              <Text className="text-xs text-gray-400">
                {t(lang, "common_address")}: {address || "—"}
              </Text>
              <Text className="text-xs text-gray-400">
                {t(lang, "common_contact")}: {listingType === "business" ? (profile?.name || "—") : contactPerson}
              </Text>
              <Text className="text-xs text-gray-400">
                {t(lang, "common_phone")}: {listingType === "business" ? (selectedStore?.phone || profile?.phone || "—") : phone}
              </Text>
            </View>
          </View>

          <View className="px-4 mt-6 pb-8">
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              className="w-full h-14 rounded-2xl items-center justify-center"
              style={{ backgroundColor: loading ? COLORS.mutedForeground : COLORS.primary }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-semibold text-base">{t(lang, "common_publish")}</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Form screen
  if (step === "form") {
    return (
      <SafeAreaView className="flex-1 bg-white">
        {/* Category Picker Modal */}
        <Modal visible={showCategoryPicker} transparent animationType="slide">
          <View className="flex-1 justify-end" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
            <View className="bg-white rounded-t-3xl" style={{ maxHeight: "75%" }}>
              <View className="px-4 py-4 border-b border-gray-100 flex-row items-center justify-between">
                <Text className="text-lg font-bold" style={{ color: p.text }}>{t(lang, "create_category_picker")}</Text>
                <TouchableOpacity onPress={() => setShowCategoryPicker(false)}>
                  <X size={20} color={COLORS.mutedForeground} />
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
                    className="flex-row items-center justify-between px-4 py-3.5 border-b border-gray-50"
                  >
                    <Text className="text-sm" style={{ color: category === item.id ? COLORS.primary : COLORS.foreground, fontWeight: category === item.id ? "600" : "400" }}>
                      {categoryLabel(profile?.language, item.id)}
                    </Text>
                    {category === item.id && <Check size={16} color={COLORS.primary} />}
                  </TouchableOpacity>
                )}
              />
            </View>
          </View>
        </Modal>

        {/* City Picker Modal */}
        <Modal visible={showCityPicker} transparent animationType="slide">
          <View className="flex-1 justify-end" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
            <View className="bg-white rounded-t-3xl" style={{ maxHeight: "70%" }}>
              <View className="px-4 py-4 border-b border-gray-100 flex-row items-center justify-between">
                <Text className="text-lg font-bold" style={{ color: p.text }}>{t(lang, "common_city")}</Text>
                <TouchableOpacity onPress={() => setShowCityPicker(false)}>
                  <X size={20} color={COLORS.mutedForeground} />
                </TouchableOpacity>
              </View>
              <FlatList
                data={CITIES.filter((c) => c !== "Все города")}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => { setCity(item); setShowCityPicker(false); }}
                    className="flex-row items-center justify-between px-4 py-3.5 border-b border-gray-50"
                  >
                    <Text className="text-sm" style={{ color: city === item ? COLORS.primary : COLORS.foreground }}>
                      {item}
                    </Text>
                    {city === item && <Check size={16} color={COLORS.primary} />}
                  </TouchableOpacity>
                )}
              />
            </View>
          </View>
        </Modal>

        {/* Header */}
        <View className="flex-row items-center gap-x-3 px-4 py-3 border-b border-gray-100">
          <TouchableOpacity
            onPress={() => setStep("choose")}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            <ArrowLeft size={18} color={COLORS.foreground} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-gray-900">
            {listingType === "private"
              ? t(profile?.language, "create_title_private")
              : t(profile?.language, "create_title_business")}
          </Text>
        </View>

        <ScrollView
          className="flex-1 px-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="py-4 gap-y-5">
            {/* Store selection */}
            {listingType === "business" && stores.length > 0 && (
              <View>
                <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>{t(lang, "create_store")}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {stores.map((store) => (
                    <TouchableOpacity
                      key={store.id}
                      onPress={() => setSelectedStoreId(store.id)}
                      className="mr-2 px-4 py-2.5 rounded-xl border-2"
                      style={{
                        borderColor: selectedStoreId === store.id ? COLORS.primary : COLORS.border,
                        backgroundColor: selectedStoreId === store.id ? `${COLORS.primary}10` : "#fff",
                      }}
                    >
                      <Text
                        className="text-sm font-medium"
                        style={{ color: selectedStoreId === store.id ? COLORS.primary : COLORS.foreground }}
                      >
                        {store.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Photos */}
            <View>
              <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>{t(lang, "create_photos")}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  onPress={addPhoto}
                  className="w-24 h-24 rounded-xl border-2 border-dashed items-center justify-center mr-2"
                  style={{ borderColor: COLORS.border }}
                >
                  <ImagePlus size={24} color={COLORS.mutedForeground} />
                  <Text className="text-[10px] mt-1" style={{ color: p.subtle }}>{t(lang, "create_add_photo")}</Text>
                </TouchableOpacity>
                {photos.map((photo, i) => (
                  <View key={i} className="relative mr-2">
                    <Image
                      source={{ uri: photo.uri }}
                      className="w-24 h-24 rounded-xl"
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      onPress={() => removePhoto(i)}
                      className="absolute -top-1 -right-1 w-5 h-5 rounded-full items-center justify-center"
                      style={{ backgroundColor: COLORS.destructive }}
                    >
                      <X size={10} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* Title */}
            <View>
              <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>{t(lang, "create_title_label")}</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t(lang, "create_title_placeholder")}
                maxLength={100}
                className="border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 text-gray-900"
                placeholderTextColor={COLORS.mutedForeground}
              />
              <Text className="text-right text-[10px] text-gray-400 mt-1">{title.length}/100</Text>
            </View>

            {/* Category */}
            <View>
              <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>{t(lang, "filter_category_section")} *</Text>
              <TouchableOpacity
                onPress={() => setShowCategoryPicker(true)}
                className="border border-gray-200 rounded-xl px-4 py-3 flex-row items-center justify-between bg-gray-50"
              >
                <Text
                  className="text-sm"
                  style={{ color: category ? COLORS.foreground : COLORS.mutedForeground }}
                >
                  {categoryName || t(lang, "create_category_placeholder")}
                </Text>
                <ChevronRight size={16} color={COLORS.mutedForeground} />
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

            {/* Price / rent */}
            <View>
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-sm font-medium text-gray-700">
                  {condition === "rent" && !isFree
                    ? t(profile?.language, "create_hourly_rate")
                    : t(profile?.language, "create_price_label")}
                </Text>
                <View className="flex-row items-center gap-x-2">
                  <Switch
                    value={isFree}
                    onValueChange={(v) => {
                      setIsFree(v);
                      if (v) setCondition("new");
                    }}
                    trackColor={{ false: COLORS.border, true: COLORS.primary }}
                    thumbColor="#fff"
                  />
                  <Text className="text-xs text-gray-500">{t(profile?.language, "label_free")}</Text>
                </View>
              </View>
              {!isFree && condition !== "rent" && (
                <View className="flex-row items-center gap-x-2">
                  <TextInput
                    value={price}
                    onChangeText={setPrice}
                    placeholder="0"
                    keyboardType="numeric"
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 text-gray-900"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                  <Text className="text-sm text-gray-400">₸</Text>
                </View>
              )}
              {!isFree && condition === "rent" && (
                <View className="flex-row items-center gap-x-2">
                  <TextInput
                    value={rentalHourlyRate}
                    onChangeText={setRentalHourlyRate}
                    placeholder="0"
                    keyboardType="numeric"
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 text-gray-900"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                  <Text className="text-sm text-gray-400">₸/час</Text>
                </View>
              )}
            </View>

            {/* Condition */}
            <View>
              <Text className="text-sm font-medium text-gray-700 mb-2">
                {t(profile?.language, "create_condition_label")}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {(["new", "used", "rent"] as const).map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => {
                      setCondition(c);
                      if (c === "rent") setIsFree(false);
                    }}
                    className="px-4 py-2 rounded-2xl border"
                    style={{
                      backgroundColor: condition === c ? COLORS.primary : "#fff",
                      borderColor: condition === c ? COLORS.primary : COLORS.border,
                    }}
                  >
                    <Text
                      className="text-sm font-medium"
                      style={{ color: condition === c ? "#fff" : COLORS.foreground }}
                    >
                      {c === "new"
                        ? t(profile?.language, "label_new")
                        : c === "used"
                          ? t(profile?.language, "label_used")
                          : t(profile?.language, "create_condition_rent")}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Wholesale */}
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-medium text-gray-700">
                {t(profile?.language, "create_wholesale_label")}
              </Text>
              <Switch
                value={wholesale}
                onValueChange={setWholesale}
                trackColor={{ false: COLORS.border, true: COLORS.primary }}
                thumbColor="#fff"
              />
            </View>

            {/* Description */}
            <View>
              <Text className="text-sm font-medium text-gray-700 mb-2">
                {t(profile?.language, "create_desc_label")}
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={t(profile?.language, "create_desc_placeholder")}
                multiline
                numberOfLines={5}
                maxLength={2000}
                className="border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 text-gray-900"
                placeholderTextColor={COLORS.mutedForeground}
                style={{ textAlignVertical: "top", minHeight: 120 }}
              />
              <Text className="text-right text-[10px] text-gray-400 mt-1">
                {description.length}/2000
              </Text>
            </View>

            {/* Contacts for private */}
            {listingType === "private" && (
              <>
                <View className="h-px bg-gray-100" />
                <Text className="text-sm font-semibold" style={{ color: p.text }}>{t(lang, "create_contact_section")}</Text>
                <View>
                  <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>{t(lang, "common_city")}</Text>
                  <TouchableOpacity
                    onPress={() => setShowCityPicker(true)}
                    className="border border-gray-200 rounded-xl px-4 py-3 flex-row items-center justify-between bg-gray-50"
                  >
                    <Text className="text-sm text-gray-900">{city}</Text>
                    <ChevronRight size={16} color={COLORS.mutedForeground} />
                  </TouchableOpacity>
                </View>
                <View>
                  <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>{t(lang, "create_contact_person")}</Text>
                  <TextInput
                    value={contactPerson}
                    onChangeText={setContactPerson}
                    placeholder={t(lang, "create_contact_person_placeholder")}
                    className="border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 text-gray-900"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>
                <View>
                  <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>{t(lang, "common_phone")}</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder={t(lang, "create_phone_placeholder")}
                    keyboardType="phone-pad"
                    className="border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 text-gray-900"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>
              </>
            )}

            <View>
              <Text className="text-sm font-medium mb-2" style={{ color: p.text }}>{t(lang, "create_address_label")}</Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder={t(lang, "create_address_placeholder")}
                className="border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 text-gray-900"
                placeholderTextColor={COLORS.mutedForeground}
              />
              <Text className="text-[10px] text-gray-400 mt-1">
                {t(lang, "create_address_hint")}
              </Text>
            </View>

            {listingType === "business" && (
              <View className="rounded-xl bg-gray-50 p-3">
                <Text className="text-xs text-gray-500">
                  {t(lang, "create_business_contacts_hint")}
                </Text>
              </View>
            )}

            {/* Action buttons */}
            <View className="flex-row gap-x-3 pb-6">
              <TouchableOpacity
                onPress={() => setStep("preview")}
                disabled={!isFormValid}
                className="flex-1 h-12 rounded-xl border-2 items-center justify-center flex-row gap-x-2"
                style={{
                  borderColor: isFormValid ? COLORS.primary : COLORS.border,
                  opacity: isFormValid ? 1 : 0.5,
                }}
              >
                <Eye size={16} color={isFormValid ? COLORS.primary : COLORS.mutedForeground} />
                <Text
                  className="text-sm font-semibold"
                  style={{ color: isFormValid ? COLORS.primary : COLORS.mutedForeground }}
                >
                  {t(lang, "common_preview")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={!isFormValid || loading}
                className="flex-1 h-12 rounded-xl items-center justify-center"
                style={{
                  backgroundColor: isFormValid && !loading ? COLORS.primary : COLORS.mutedForeground,
                }}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-semibold text-sm">{t(lang, "common_publish")}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Choose type screen
  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: p.card }}>
      <View className="flex-1 items-center px-6 pt-12 pb-8">
        <Text className="text-2xl font-bold text-center" style={{ color: p.text }}>
          {t(lang, "create_main_title")}
        </Text>
        <Text className="text-sm text-center mt-2" style={{ color: p.muted }}>
          {t(lang, "create_main_hint")}
        </Text>

        <View className="mt-8 w-full gap-y-4">
          <TouchableOpacity
            onPress={() => {
              setListingType("private");
              setStep("form");
            }}
            className="flex-row items-center gap-x-4 rounded-2xl border-2 border-gray-100 p-5"
            style={{ shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}
          >
            <View
              className="w-14 h-14 rounded-xl items-center justify-center"
              style={{ backgroundColor: `${COLORS.primary}15` }}
            >
              <UserRound size={28} color={COLORS.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold" style={{ color: p.text }}>{t(lang, "create_private_type")}</Text>
              <Text className="text-xs mt-0.5" style={{ color: p.muted }}>
                {t(lang, "create_private_desc")}
              </Text>
            </View>
            <ChevronRight size={20} color={COLORS.mutedForeground} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              if (profile?.user_type !== "seller") {
                Alert.alert(
                  t(lang, "create_sellers_only_title"),
                  t(lang, "create_sellers_only_hint"),
                  [
                    { text: t(lang, "alert_cancel") },
                    {
                      text: t(lang, "create_as_private"),
                      onPress: () => { setListingType("private"); setStep("form"); },
                    },
                  ]
                );
                return;
              }
              setListingType("business");
              setStep("form");
            }}
            className="flex-row items-center gap-x-4 rounded-2xl border-2 border-gray-100 p-5"
            style={{ shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}
          >
            <View
              className="w-14 h-14 rounded-xl items-center justify-center"
              style={{ backgroundColor: `${COLORS.primary}15` }}
            >
              <Store size={28} color={COLORS.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold" style={{ color: p.text }}>{t(lang, "create_business_type")}</Text>
              <Text className="text-xs mt-0.5" style={{ color: p.muted }}>
                {t(lang, "create_business_desc")}
              </Text>
            </View>
            <ChevronRight size={20} color={COLORS.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
