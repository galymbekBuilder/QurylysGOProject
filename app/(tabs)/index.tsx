import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Modal,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useFocusEffect } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Search,
  SlidersHorizontal,
  MapPin,
  X,
  ChevronDown,
  Wrench,
  Hammer,
  Zap,
  Droplets,
  HardHat,
  Layers,
  PaintBucket,
  Shield,
  Flame,
  Paintbrush,
  Wind,
  Truck,
  Home,
  Tag,
  CircleDot,
  DoorOpen,
} from "lucide-react-native";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { CATEGORIES, CITIES, COLORS } from "@/lib/constants";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { HomeSearchModal } from "@/components/HomeSearchModal";
import { mergeProductsFromApi } from "@/lib/merge-products";
import { t, popularSearchQueries } from "@/lib/i18n";
import { categoryLabel } from "@/lib/category-i18n";
import { detectCityFromDevice } from "@/lib/location-city";
import {
  loadActiveProducts,
  loadProductsSortedByDistance,
  loadSellerProducts,
} from "@/lib/product-loaders";
import { sortProductsByDistance } from "@/lib/geo";
import { hasActiveEngineeringFilters, hasEngineeringCatalog } from "@/lib/engineering-filters";
import { filterProductsByEngineeringSpecs } from "@/lib/product-filters";
import { EngineeringSpecsFields } from "@/components/EngineeringSpecsFields";

const ICON_MAP: Record<string, any> = {
  Wrench,
  Hammer,
  DoorOpen,
  Zap,
  Droplets,
  HardHat,
  Layers,
  PaintBucket,
  Shield,
  Nut: CircleDot,
  Flame,
  Paintbrush,
  Wind,
  Truck,
  Home,
};


function listingPriceForFilter(p: Product): number {
  if (p.condition === "rent" && p.rental_hourly_rate != null) {
    return Number(p.rental_hourly_rate) || 0;
  }
  return Number(p.price) || 0;
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const {
    products,
    setProducts,
    searchHistory,
    addSearchHistory,
    clearSearchHistory,
    selectedCity,
    setSelectedCity,
    engineeringFilters,
    setEngineeringFilters,
    resetEngineeringFilters,
    fetchFilteredProducts,
    userLocation,
    refreshUserLocation,
    profile,
    isDark,
  } = useStore();
  const preferredLanguage = useStore((s) => s.preferredLanguage);
  const lang = profile?.language ?? preferredLanguage;
  const popularQueries = useMemo(() => popularSearchQueries(lang), [lang]);

  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [priceFrom, setPriceFrom] = useState("");
  const [priceTo, setPriceTo] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [conditionFilter, setConditionFilter] = useState<string>("all");
  const [sellerTypeFilter, setSellerTypeFilter] = useState<string>("all");
  const [wholesaleOnly, setWholesaleOnly] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [dbLoading, setDbLoading] = useState(true);
  const [engineeringServerIds, setEngineeringServerIds] = useState<string[] | null>(
    null
  );
  const [filtersLoading, setFiltersLoading] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const previous = useStore.getState().products;
      const coords = useStore.getState().userLocation ?? (await refreshUserLocation());
      let active: Product[] = [];
      if (coords) {
        try {
          active = await loadProductsSortedByDistance(
            coords.latitude,
            coords.longitude,
            null,
            500
          );
        } catch {
          active = await loadActiveProducts(500);
        }
      } else {
        active = await loadActiveProducts(500);
      }
      const sellerId = profile?.id;
      const mine = sellerId ? await loadSellerProducts(sellerId) : [];
      const byId = new Map<string, Product>();
      for (const p of [...active, ...mine]) {
        byId.set(p.id, p);
      }
      setProducts(mergeProductsFromApi(Array.from(byId.values()), previous));
    } catch {
      const previous = useStore.getState().products;
      setProducts(previous.length ? previous : []);
    } finally {
      setDbLoading(false);
    }
  }, [setProducts, profile?.id, refreshUserLocation]);

  useEffect(() => {
    loadProducts();
  }, [profile?.id, loadProducts]);

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [loadProducts])
  );

  const autoCityApplied = useRef(false);
  useEffect(() => {
    if (autoCityApplied.current) return;
    autoCityApplied.current = true;
    void detectCityFromDevice().then((city) => {
      if (city) setSelectedCity(city);
    });
  }, [setSelectedCity]);

  // Save search to Supabase
  const handleSearch = useCallback(async () => {
    if (searchQuery.trim()) {
      addSearchHistory(searchQuery.trim());
      setIsSearching(true);
      setShowSearch(false);

      if (profile) {
        await supabase
          .from("search_history")
          .insert({
            user_id: profile.id,
            query: searchQuery.trim(),
          })
          .throwOnError();
      }
    }
  }, [searchQuery, profile, addSearchHistory]);

  const clearPersistedSearchHistory = useCallback(async () => {
    clearSearchHistory();
    if (profile) {
      await supabase
        .from("search_history")
        .delete()
        .eq("user_id", profile.id);
    }
  }, [clearSearchHistory, profile?.id]);

  const clearSearch = () => {
    setSearchQuery("");
    setIsSearching(false);
  };

  const pickSearchQuery = useCallback(
    (q: string) => {
      setSearchQuery(q);
      addSearchHistory(q);
      setIsSearching(true);
      setShowSearch(false);
    },
    [addSearchHistory]
  );

  const closeSearchModal = useCallback(() => {
    setShowSearch(false);
    if (!searchQuery.trim()) {
      setSearchQuery("");
      setIsSearching(false);
    }
  }, [searchQuery]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    priceFrom !== "" ||
    priceTo !== "" ||
    freeOnly ||
    conditionFilter !== "all" ||
    sellerTypeFilter !== "all" ||
    wholesaleOnly ||
    hasActiveEngineeringFilters(engineeringFilters);

  const resetFilters = () => {
    setSelectedCategory("all");
    setPriceFrom("");
    setPriceTo("");
    setFreeOnly(false);
    setConditionFilter("all");
    setSellerTypeFilter("all");
    setWholesaleOnly(false);
    resetEngineeringFilters();
    setEngineeringServerIds(null);
  };

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    resetEngineeringFilters();
    setEngineeringServerIds(null);
  };

  const applyFilters = useCallback(async () => {
    setIsSearching(true);
    setShowFilters(false);

    if (!hasActiveEngineeringFilters(engineeringFilters)) {
      setEngineeringServerIds(null);
      return;
    }

    setFiltersLoading(true);
    try {
      const serverProducts = await fetchFilteredProducts({
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        city: selectedCity,
        priceFrom: priceFrom !== "" ? Number(priceFrom) : undefined,
        priceTo: priceTo !== "" ? Number(priceTo) : undefined,
        freeOnly,
        condition: conditionFilter,
        sellerType: sellerTypeFilter,
        wholesaleOnly,
        engineering: engineeringFilters,
      });
      setEngineeringServerIds(serverProducts.map((p) => p.id));
    } catch {
      setEngineeringServerIds(null);
    } finally {
      setFiltersLoading(false);
    }
  }, [
    engineeringFilters,
    fetchFilteredProducts,
    selectedCategory,
    selectedCity,
    priceFrom,
    priceTo,
    freeOnly,
    conditionFilter,
    sellerTypeFilter,
    wholesaleOnly,
  ]);

  const filteredProducts = useMemo(() => {
    let filtered = [...products];
    const searchTextActive = isSearching && Boolean(searchQuery.trim());

    if (!searchTextActive && selectedCity !== "Все города") {
      filtered = filtered.filter((p) => p.city === selectedCity);
    }

    if (isSearching && searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) => {
          const categoryName = categoryLabel(lang, p.category).toLowerCase();
          const address = `${p.city} ${p.address ?? ""}`.toLowerCase();
          return (
            p.title.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            categoryName.includes(q) ||
            address.includes(q)
          );
        }
      );
    }

    if (selectedCategory !== "all") {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }

    if (freeOnly) {
      filtered = filtered.filter((p) => p.is_free);
    } else {
      if (priceFrom !== "") {
        const from = Number(priceFrom);
        filtered = filtered.filter((p) => listingPriceForFilter(p) >= from);
      }
      if (priceTo !== "") {
        const to = Number(priceTo);
        filtered = filtered.filter((p) => listingPriceForFilter(p) <= to);
      }
    }

    if (conditionFilter !== "all") {
      filtered = filtered.filter((p) => p.condition === conditionFilter);
    }

    if (sellerTypeFilter !== "all") {
      filtered = filtered.filter((p) => p.seller_type === sellerTypeFilter);
    }

    if (wholesaleOnly) {
      filtered = filtered.filter((p) => p.wholesale);
    }

    if (hasActiveEngineeringFilters(engineeringFilters)) {
      if (engineeringServerIds) {
        const idSet = new Set(engineeringServerIds);
        filtered = filtered.filter((p) => idSet.has(p.id));
      }
      filtered = filterProductsByEngineeringSpecs(filtered, engineeringFilters);
    }

    if (userLocation && (conditionFilter === "rent" || isSearching)) {
      filtered = sortProductsByDistance(filtered, userLocation);
    }

    return filtered;
  }, [
    products,
    selectedCity,
    searchQuery,
    isSearching,
    selectedCategory,
    priceFrom,
    priceTo,
    freeOnly,
    conditionFilter,
    sellerTypeFilter,
    wholesaleOnly,
    engineeringFilters,
    engineeringServerIds,
    userLocation,
    lang,
  ]);

  const deals = products.filter((p) => p.is_free || p.price < 10000).slice(0, 6);
  const newArrivals = [...products]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 10);

  const citiesWithoutAll = CITIES.filter((c) => c !== "Все города");

  const p = {
    screen: isDark ? "#0f172a" : "#f9fafb",
    card: isDark ? "#1e293b" : "#ffffff",
    text: isDark ? "#f1f5f9" : "#111827",
    muted: isDark ? "#94a3b8" : "#6b7280",
    border: isDark ? "#334155" : "#e5e7eb",
    inputBg: isDark ? "#0f172a" : "#f9fafb",
  };

  // City Picker Modal
  const CityPickerModal = () => (
    <Modal visible={showCityPicker} transparent animationType="slide">
      <View
        className="flex-1 justify-end"
        style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
      >
        <View className="rounded-t-3xl max-h-4/5" style={{ backgroundColor: p.card }}>
          <View
            className="px-4 py-4 border-b flex-row items-center justify-between"
            style={{ borderBottomColor: p.border }}
          >
            <Text className="text-lg font-bold" style={{ color: p.text }}>
              {t(lang, "city_picker_title")}
            </Text>
            <TouchableOpacity onPress={() => setShowCityPicker(false)}>
              <X size={20} color={COLORS.mutedForeground} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: 500 }}>
            {/* All cities option */}
            <TouchableOpacity
              onPress={() => {
                setSelectedCity("Все города");
                setShowCityPicker(false);
              }}
              className="flex-row items-center justify-between px-4 py-3.5 border-b"
              style={{ borderBottomColor: p.border }}
            >
              <Text
                className="text-sm font-medium"
                style={{
                  color:
                    selectedCity === "Все города"
                      ? COLORS.primary
                      : p.text,
                }}
              >
                Все города
              </Text>
            </TouchableOpacity>
            {citiesWithoutAll.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => {
                  setSelectedCity(c);
                  setShowCityPicker(false);
                }}
                className="flex-row items-center px-4 py-3.5 border-b"
                style={{ borderBottomColor: p.border }}
              >
                <Text
                  className="text-sm"
                  style={{
                    color:
                      selectedCity === c ? COLORS.primary : p.text,
                    fontWeight: selectedCity === c ? "600" : "400",
                  }}
                >
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
            <View className="h-8" />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // Filters Modal
  const FiltersModal = () => {
    const filterChipStyle = (active: boolean) => ({
      backgroundColor: active ? COLORS.primary : isDark ? "#334155" : "#F1F5F9",
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 6,
      marginRight: 8,
      marginBottom: 8,
    });
    const filterChipText = (active: boolean) => ({
      fontSize: 12,
      fontWeight: active ? "600" : ("400" as any),
      color: active ? "#fff" : p.text,
    });

    return (
      <Modal visible={showFilters} transparent animationType="slide">
        <View className="flex-1 justify-end" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <View className="rounded-t-3xl" style={{ maxHeight: "88%", backgroundColor: p.card }}>
            {/* Header */}
            <View
              className="px-4 py-4 flex-row items-center justify-between border-b"
              style={{ borderBottomColor: p.border }}
            >
              <Text className="text-lg font-bold" style={{ color: p.text }}>
                {t(lang, "filters_title")}
              </Text>
              <View className="flex-row items-center gap-x-3">
                {hasActiveFilters && (
                  <TouchableOpacity onPress={resetFilters}>
                    <Text style={{ color: COLORS.primary }} className="text-sm font-semibold">
                      {t(lang, "filter_reset_all")}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setShowFilters(false)}>
                  <X size={20} color={COLORS.mutedForeground} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView className="px-4" showsVerticalScrollIndicator={false}>
              <View className="py-4 gap-y-6">
                {/* Price */}
                <View>
                  <Text className="text-sm font-semibold mb-3" style={{ color: p.text }}>
                    {t(lang, "filter_price_section")}
                  </Text>
                  <View className="flex-row gap-x-3 mb-3">
                    <View className="flex-1">
                      <TextInput
                        value={priceFrom}
                        onChangeText={setPriceFrom}
                        placeholder={t(lang, "filter_price_from")}
                        keyboardType="numeric"
                        editable={!freeOnly}
                        className="border rounded-xl px-3 py-2.5 text-sm"
                        style={{
                          borderColor: p.border,
                          backgroundColor: p.inputBg,
                          color: p.text,
                        }}
                        placeholderTextColor={COLORS.mutedForeground}
                      />
                    </View>
                    <View className="flex-1">
                      <TextInput
                        value={priceTo}
                        onChangeText={setPriceTo}
                        placeholder={t(lang, "filter_price_to")}
                        keyboardType="numeric"
                        editable={!freeOnly}
                        className="border rounded-xl px-3 py-2.5 text-sm"
                        style={{
                          borderColor: p.border,
                          backgroundColor: p.inputBg,
                          color: p.text,
                        }}
                        placeholderTextColor={COLORS.mutedForeground}
                      />
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => setFreeOnly(!freeOnly)}
                    className="flex-row items-center gap-x-2"
                  >
                    <View
                      className="w-5 h-5 rounded border-2 items-center justify-center"
                      style={{
                        borderColor: freeOnly ? COLORS.primary : COLORS.border,
                        backgroundColor: freeOnly ? COLORS.primary : p.card,
                      }}
                    >
                      {freeOnly && <Text className="text-white text-[10px] font-bold">✓</Text>}
                    </View>
                    <Text className="text-sm" style={{ color: p.text }}>
                      {t(lang, "label_free")}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Category */}
                <View>
                  <Text className="text-sm font-semibold mb-3" style={{ color: p.text }}>
                    {t(lang, "filter_category_section")}
                  </Text>
                  <View className="flex-row flex-wrap">
                    <TouchableOpacity
                      onPress={() => handleCategorySelect("all")}
                      style={filterChipStyle(selectedCategory === "all")}
                    >
                      <Text style={filterChipText(selectedCategory === "all")}>
                        {t(lang, "filter_condition_all")}
                      </Text>
                    </TouchableOpacity>
                    {CATEGORIES.map((cat) => (
                      <TouchableOpacity
                        key={cat.id}
                        onPress={() => handleCategorySelect(cat.id)}
                        style={filterChipStyle(selectedCategory === cat.id)}
                      >
                        <Text style={filterChipText(selectedCategory === cat.id)}>
                          {categoryLabel(lang, cat.id)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {hasEngineeringCatalog(selectedCategory) ? (
                  <EngineeringSpecsFields
                    category={selectedCategory}
                    specs={engineeringFilters}
                    onSpecsChange={(next) => useStore.setState({ engineeringFilters: next })}
                    lang={lang}
                    isDark={isDark}
                  />
                ) : null}

                {/* Condition */}
                <View>
                  <Text className="text-sm font-semibold mb-3" style={{ color: p.text }}>
                    {t(lang, "filter_condition_section")}
                  </Text>
                  <View className="flex-row flex-wrap">
                    {[
                      { value: "all", label: t(lang, "filter_condition_all") },
                      { value: "new", label: t(lang, "label_new") },
                      { value: "used", label: t(lang, "label_used") },
                      { value: "rent", label: t(lang, "create_condition_rent") },
                    ].map((opt) => (
                      <TouchableOpacity
                        key={opt.value}
                        onPress={() => setConditionFilter(opt.value)}
                        style={filterChipStyle(conditionFilter === opt.value)}
                      >
                        <Text style={filterChipText(conditionFilter === opt.value)}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Seller type */}
                <View>
                  <Text className="text-sm font-semibold mb-3" style={{ color: p.text }}>
                    {t(lang, "filter_seller_section")}
                  </Text>
                  <View className="flex-row flex-wrap">
                    {[
                      { value: "all", label: t(lang, "filter_seller_all") },
                      { value: "private", label: t(lang, "filter_seller_private") },
                      { value: "business", label: t(lang, "filter_seller_business") },
                    ].map((opt) => (
                      <TouchableOpacity
                        key={opt.value}
                        onPress={() => setSellerTypeFilter(opt.value)}
                        style={filterChipStyle(sellerTypeFilter === opt.value)}
                      >
                        <Text style={filterChipText(sellerTypeFilter === opt.value)}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Wholesale */}
                <TouchableOpacity
                  onPress={() => setWholesaleOnly(!wholesaleOnly)}
                  className="flex-row items-center gap-x-2"
                >
                  <View
                    className="w-5 h-5 rounded border-2 items-center justify-center"
                    style={{
                      borderColor: wholesaleOnly ? COLORS.primary : COLORS.border,
                      backgroundColor: wholesaleOnly ? COLORS.primary : p.card,
                    }}
                  >
                    {wholesaleOnly && (
                      <Text className="text-white text-[10px] font-bold">✓</Text>
                    )}
                  </View>
                  <Text className="text-sm font-medium" style={{ color: p.text }}>
                    {t(lang, "filter_wholesale_only")}
                  </Text>
                </TouchableOpacity>

                {/* Apply button */}
                <TouchableOpacity
                  onPress={() => void applyFilters()}
                  disabled={filtersLoading}
                  className="h-12 rounded-2xl items-center justify-center mb-6"
                  style={{ backgroundColor: COLORS.primary, opacity: filtersLoading ? 0.7 : 1 }}
                >
                  {filtersLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text className="text-white text-sm font-semibold">
                      {t(lang, "filter_apply")}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: p.screen }} edges={["top", "bottom"]}>
      <CityPickerModal />
      <FiltersModal />
      <HomeSearchModal
        visible={showSearch}
        searchQuery={searchQuery}
        onChangeQuery={setSearchQuery}
        onClose={closeSearchModal}
        onSubmitSearch={handleSearch}
        searchHistory={searchHistory}
        onClearHistory={clearPersistedSearchHistory}
        onPickQuery={pickSearchQuery}
        popularQueries={popularQueries}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 8) }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View
          className="px-4 pb-3 pt-4"
          style={{ backgroundColor: COLORS.primary }}
        >
          <View className="flex-row items-center mb-3">
            <View className="flex-row items-center gap-x-1.5 flex-1">
              <View className="w-8 h-8 rounded-lg bg-white/20 items-center justify-center">
                <Home size={16} color="#fff" />
              </View>
              <Text className="text-lg font-bold text-white">{t(lang, "home_title")}</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowCityPicker(true)}
              className="flex-row items-center gap-x-1 rounded-lg px-2.5 py-1.5"
              style={{ backgroundColor: "rgba(255,255,255,0.15)" }}
            >
              <MapPin size={12} color="#fff" />
              <Text className="text-xs text-white/90 max-w-24" numberOfLines={1}>
                {selectedCity}
              </Text>
              <ChevronDown size={12} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Search bar */}
          <View className="flex-row items-center gap-x-2">
            <TouchableOpacity
              onPress={() => setShowSearch(true)}
              className="flex-1 flex-row items-center gap-x-2 bg-white rounded-xl px-3 py-2.5"
            >
              <Search size={16} color={COLORS.mutedForeground} />
              {isSearching ? (
                <View className="flex-1 flex-row items-center gap-x-2">
                  <Text className="text-sm text-gray-800 flex-1" numberOfLines={1} style={{ color: "#1f2937" }}>
                    {searchQuery}
                  </Text>
                  <TouchableOpacity onPress={(e) => { clearSearch(); }}>
                    <X size={14} color={COLORS.mutedForeground} />
                  </TouchableOpacity>
                </View>
              ) : (
                <Text className="text-sm text-gray-400">{t(lang, "home_search_placeholder")}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowFilters(true)}
              className="w-10 h-10 rounded-xl bg-white items-center justify-center"
            >
              <SlidersHorizontal size={18} color={COLORS.foreground} />
              {hasActiveFilters && (
                <View
                  className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: "#EF4444" }}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Content */}
        {dbLoading ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : isSearching ? (
          <View className="px-4 pt-4">
            {filtersLoading && (
              <View className="items-center py-4">
                <ActivityIndicator size="small" color={COLORS.primary} />
              </View>
            )}
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-sm font-semibold" style={{ color: p.text }}>
                {t(lang, "home_results")}: {filteredProducts.length}
              </Text>
              {hasActiveFilters && (
                <TouchableOpacity onPress={resetFilters}>
                  <Text className="text-xs font-medium" style={{ color: COLORS.primary }}>
                    {t(lang, "home_filters_reset")}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {filteredProducts.length === 0 ? (
              <View className="items-center py-16">
                <Search size={48} color={COLORS.mutedForeground + "50"} />
                <Text className="text-sm mt-3" style={{ color: p.muted }}>
                  {t(lang, "home_no_results")}
                </Text>
                <Text className="text-xs mt-1" style={{ color: p.muted }}>
                  Попробуйте изменить запрос или фильтры
                </Text>
              </View>
            ) : (
              <View className="flex-row flex-wrap gap-3">
                {filteredProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <>
            {/* Deals Block */}
            <View className="pt-4">
              <View className="flex-row items-center gap-x-2 px-4 mb-3">
                <View
                  className="w-7 h-7 rounded-lg items-center justify-center"
                  style={{ backgroundColor: `${COLORS.primary}15` }}
                >
                  <Tag size={14} color={COLORS.primary} />
                </View>
                <Text className="text-base font-bold" style={{ color: p.text }}>
                  {t(lang, "home_deals")}
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  gap: 10,
                  alignItems: "center",
                }}
              >
                {deals.map((item) => (
                  <View key={item.id} style={{ width: 140 }}>
                    <ProductCard product={item} />
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* Categories */}
            <View className="px-4 pt-6">
              <Text className="text-base font-bold mb-3" style={{ color: p.text }}>
                {t(lang, "home_categories")}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const IconComp = ICON_MAP[cat.icon] || Wrench;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => {
                        handleCategorySelect(cat.id);
                        setIsSearching(true);
                      }}
                      className="border rounded-xl p-3 items-center"
                      style={{
                        width: (width - 48) / 3,
                        shadowColor: "#000",
                        shadowOpacity: isDark ? 0.25 : 0.03,
                        shadowRadius: 4,
                        elevation: 1,
                        backgroundColor: p.card,
                        borderColor: p.border,
                      }}
                    >
                      <View
                        className="w-10 h-10 rounded-lg items-center justify-center mb-1.5"
                        style={{ backgroundColor: `${COLORS.primary}15` }}
                      >
                        <IconComp size={20} color={COLORS.primary} />
                      </View>
                      <Text
                        className="text-center text-[10px] font-medium leading-tight"
                        style={{ color: p.muted }}
                        numberOfLines={2}
                      >
                        {categoryLabel(lang, cat.id)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Recommended */}
            <View className="px-4 pt-6 pb-6">
              <Text className="text-base font-bold mb-3" style={{ color: p.text }}>
                {t(lang, "home_recommended")}
              </Text>
              <View className="flex-row flex-wrap gap-3">
                {newArrivals.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
