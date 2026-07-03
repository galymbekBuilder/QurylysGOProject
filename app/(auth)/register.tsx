import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  UserRound,
  Store,
  Check,
  ChevronDown,
} from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { CITIES, COLORS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { useAppLang } from "@/lib/use-app-lang";
import { useStore } from "@/lib/store";
import { AuthLanguageSwitcher } from "@/components/AuthLanguageSwitcher";

type Step = "type" | "user" | "seller";

export default function RegisterScreen() {
  const router = useRouter();
  const lang = useAppLang();
  const setPreferredLanguage = useStore((s) => s.setPreferredLanguage);
  const [step, setStep] = useState<Step>("type");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);

  // Common fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("Алматы");

  // Seller fields
  const [businessName, setBusinessName] = useState("");
  const [businessInn, setBusinessInn] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeDesc, setStoreDesc] = useState("");

  const citiesWithoutAll = CITIES.filter((c) => c !== "Все города");

  const formatAuthError = (msg: string) => {
    const m = msg.toLowerCase();
    if (m.includes("rate limit") || (m.includes("too many") && m.includes("request"))) {
      return t(lang, "auth_error_rate_limit");
    }
    if (m.includes("email not confirmed")) {
      return t(lang, "auth_error_email_not_confirmed");
    }
    return msg;
  };

  const handleRegisterUser = async () => {
    if (!name.trim() || !phone.trim() || !email.trim() || !password.trim()) {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_fill_required"));
      return;
    }
    if (password.length < 6) {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_password_min"));
      return;
    }
    const emailTrimmed = email.trim().toLowerCase();
    if (!emailTrimmed.includes("@") || !emailTrimmed.includes(".")) {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_invalid_email"));
      return;
    }
    const preferredLanguage = useStore.getState().preferredLanguage;

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { name: name.trim(), phone: phone.trim() },
        },
      });

      if (error) {
        Alert.alert(t(lang, "auth_error_register"), formatAuthError(error.message));
        return;
      }

      if (data.user?.identities && data.user.identities.length === 0) {
        Alert.alert(
          t(lang, "auth_error_email_exists"),
          t(lang, "auth_error_email_exists_hint")
        );
        setLoading(false);
        return;
      }

      if (data.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          name: name.trim(),
          phone: phone.trim(),
          city,
          user_type: "user",
          language: preferredLanguage,
          theme: "light",
          payment_method: "cash",
        });
      }

      Alert.alert(
        t(lang, "auth_success_title"),
        t(lang, "auth_success_user_hint"),
        [{ text: t(lang, "common_ok") }]
      );
    } catch {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_generic"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSeller = async () => {
    if (
      !name.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !password.trim() ||
      !businessName.trim()
    ) {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_fill_required"));
      return;
    }
    if (password.length < 6) {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_password_min"));
      return;
    }
    const emailTrimmedSeller = email.trim().toLowerCase();
    if (!emailTrimmedSeller.includes("@") || !emailTrimmedSeller.includes(".")) {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_invalid_email"));
      return;
    }
    const preferredLanguage = useStore.getState().preferredLanguage;

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { name: name.trim(), phone: phone.trim() },
        },
      });

      if (error) {
        Alert.alert(t(lang, "auth_error_register"), formatAuthError(error.message));
        return;
      }

      if (data.user?.identities && data.user.identities.length === 0) {
        Alert.alert(
          t(lang, "auth_error_email_exists"),
          t(lang, "auth_error_email_exists_hint")
        );
        setLoading(false);
        return;
      }

      if (data.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          name: name.trim(),
          phone: phone.trim(),
          city,
          user_type: "seller",
          business_name: businessName.trim(),
          business_inn: businessInn.trim() || null,
          language: preferredLanguage,
          theme: "light",
          payment_method: "cash",
        });

        if (storeName.trim()) {
          await supabase.from("stores").insert({
            owner_id: data.user.id,
            name: storeName.trim(),
            description: storeDesc.trim(),
            city,
            phone: phone.trim(),
            email: email.trim().toLowerCase(),
          });
        }
      }

      Alert.alert(
        t(lang, "auth_success_business_title"),
        t(lang, "auth_success_business_hint"),
        [{ text: t(lang, "common_ok") }]
      );
    } catch {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_generic"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* City picker modal — inlined to avoid sub-component remount */}
      <Modal visible={showCityPicker} transparent animationType="slide">
        <View className="flex-1 justify-end" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <View className="bg-white rounded-t-3xl">
            <View className="px-4 py-4 border-b border-gray-100 flex-row items-center justify-between">
              <Text className="text-lg font-bold">{t(lang, "city_picker_title")}</Text>
              <TouchableOpacity onPress={() => setShowCityPicker(false)}>
                <Text style={{ color: COLORS.primary }} className="text-sm font-semibold">{t(lang, "common_done")}</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={citiesWithoutAll}
              keyExtractor={(item) => item}
              style={{ maxHeight: 400 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => { setCity(item); setShowCityPicker(false); }}
                  className="flex-row items-center justify-between px-4 py-3.5 border-b border-gray-50"
                >
                  <Text className="text-sm text-gray-800">{item}</Text>
                  {city === item && <Check size={16} color={COLORS.primary} />}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 py-3">
          <TouchableOpacity
            onPress={() => {
              if (step === "type") router.back();
              else setStep("type");
            }}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            <ArrowLeft size={18} color={COLORS.foreground} />
          </TouchableOpacity>
          <AuthLanguageSwitcher lang={lang} onChange={setPreferredLanguage} />
        </View>

        <ScrollView
          className="flex-1 px-6"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Step: Type Selection */}
          {step === "type" && (
            <View>
              <Text className="text-2xl font-bold text-gray-900 mt-4">
                {t(lang, "auth_register_title")}
              </Text>
              <Text className="text-sm text-gray-500 mt-1">
                {t(lang, "auth_register_choose_type")}
              </Text>

              <View className="mt-8 gap-y-4">
                <TouchableOpacity
                  onPress={() => setStep("user")}
                  className="flex-row items-center gap-x-4 rounded-2xl border-2 border-gray-100 bg-white p-5"
                  style={{ shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}
                >
                  <View
                    className="w-14 h-14 rounded-xl items-center justify-center"
                    style={{ backgroundColor: `${COLORS.primary}15` }}
                  >
                    <UserRound size={28} color={COLORS.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-base font-bold text-gray-900">
                      {t(lang, "auth_account_user")}
                    </Text>
                    <Text className="text-xs text-gray-500 mt-0.5">
                      {t(lang, "auth_account_user_desc")}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setStep("seller")}
                  className="flex-row items-center gap-x-4 rounded-2xl border-2 border-gray-100 bg-white p-5"
                  style={{ shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}
                >
                  <View
                    className="w-14 h-14 rounded-xl items-center justify-center"
                    style={{ backgroundColor: `${COLORS.primary}15` }}
                  >
                    <Store size={28} color={COLORS.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-base font-bold text-gray-900">
                      {t(lang, "auth_account_seller")}
                    </Text>
                    <Text className="text-xs text-gray-500 mt-0.5">
                      {t(lang, "auth_account_seller_desc")}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View className="flex-row justify-center mt-8 mb-4">
                <Text className="text-sm text-gray-500">{t(lang, "auth_has_account")} </Text>
                <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
                  <Text className="text-sm font-semibold" style={{ color: COLORS.primary }}>
                    {t(lang, "auth_login_prompt")}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Step: User Registration — fields inlined */}
          {step === "user" && (
            <View className="pb-8">
              <Text className="text-2xl font-bold text-gray-900 mt-4">
                {t(lang, "auth_register_title")}
              </Text>
              <Text className="text-sm text-gray-500 mt-1">
                {t(lang, "auth_register_form_hint")}
              </Text>

              <View className="mt-6 gap-y-4">
                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "auth_name_label")}</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder={t(lang, "auth_name_placeholder")}
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "auth_phone_label")}</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder={t(lang, "create_phone_placeholder")}
                    keyboardType="phone-pad"
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "common_email")} *</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="example@mail.kz"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "common_city")} *</Text>
                  <TouchableOpacity
                    onPress={() => setShowCityPicker(true)}
                    className="border border-gray-200 rounded-xl px-4 py-3.5 bg-gray-50 flex-row items-center justify-between"
                  >
                    <Text className="text-sm text-gray-900">{city}</Text>
                    <ChevronDown size={16} color={COLORS.mutedForeground} />
                  </TouchableOpacity>
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "auth_password_label")} *</Text>
                  <View>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder={t(lang, "auth_password_min_placeholder")}
                      secureTextEntry={!showPassword}
                      className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50 pr-12"
                      placeholderTextColor={COLORS.mutedForeground}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-3.5"
                    >
                      {showPassword ? (
                        <EyeOff size={20} color={COLORS.mutedForeground} />
                      ) : (
                        <Eye size={20} color={COLORS.mutedForeground} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleRegisterUser}
                disabled={loading}
                className="h-14 rounded-2xl items-center justify-center mt-6"
                style={{
                  backgroundColor: loading ? COLORS.mutedForeground : COLORS.primary,
                }}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white text-base font-semibold">
                    {t(lang, "auth_create_account_btn")}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Step: Seller Registration — fields inlined */}
          {step === "seller" && (
            <View className="pb-8">
              <Text className="text-2xl font-bold text-gray-900 mt-4">
                {t(lang, "auth_seller_title")}
              </Text>
              <Text className="text-sm text-gray-500 mt-1">
                {t(lang, "auth_seller_subtitle")}
              </Text>

              <View className="mt-6 gap-y-4">
                {/* Common fields inlined */}
                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "auth_name_label")}</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder={t(lang, "auth_name_placeholder")}
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "auth_phone_label")}</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder={t(lang, "create_phone_placeholder")}
                    keyboardType="phone-pad"
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "common_email")} *</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="example@mail.kz"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "common_city")} *</Text>
                  <TouchableOpacity
                    onPress={() => setShowCityPicker(true)}
                    className="border border-gray-200 rounded-xl px-4 py-3.5 bg-gray-50 flex-row items-center justify-between"
                  >
                    <Text className="text-sm text-gray-900">{city}</Text>
                    <ChevronDown size={16} color={COLORS.mutedForeground} />
                  </TouchableOpacity>
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">{t(lang, "auth_password_label")} *</Text>
                  <View>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder={t(lang, "auth_password_min_placeholder")}
                      secureTextEntry={!showPassword}
                      className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50 pr-12"
                      placeholderTextColor={COLORS.mutedForeground}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-3.5"
                    >
                      {showPassword ? (
                        <EyeOff size={20} color={COLORS.mutedForeground} />
                      ) : (
                        <Eye size={20} color={COLORS.mutedForeground} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <View className="border-t border-gray-100 my-2" />
                <Text className="text-sm font-semibold text-gray-700">
                  {t(lang, "auth_business_section")}
                </Text>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    {t(lang, "auth_business_name_label")}
                  </Text>
                  <TextInput
                    value={businessName}
                    onChangeText={setBusinessName}
                    placeholder={t(lang, "auth_business_name_placeholder")}
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    {t(lang, "auth_inn_label")}
                  </Text>
                  <TextInput
                    value={businessInn}
                    onChangeText={setBusinessInn}
                    placeholder={t(lang, "auth_inn_placeholder")}
                    keyboardType="numeric"
                    maxLength={12}
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View className="border-t border-gray-100 my-2" />
                <Text className="text-sm font-semibold text-gray-700">
                  {t(lang, "auth_store_section")}
                </Text>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    {t(lang, "auth_store_name_label")}
                  </Text>
                  <TextInput
                    value={storeName}
                    onChangeText={setStoreName}
                    placeholder={t(lang, "auth_store_name_placeholder")}
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                  />
                </View>

                <View>
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    {t(lang, "auth_store_desc_label")}
                  </Text>
                  <TextInput
                    value={storeDesc}
                    onChangeText={setStoreDesc}
                    placeholder={t(lang, "auth_store_desc_placeholder")}
                    multiline
                    numberOfLines={3}
                    className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                    placeholderTextColor={COLORS.mutedForeground}
                    style={{ textAlignVertical: "top", minHeight: 80 }}
                  />
                </View>
              </View>

              <TouchableOpacity
                onPress={handleRegisterSeller}
                disabled={loading}
                className="h-14 rounded-2xl items-center justify-center mt-6"
                style={{
                  backgroundColor: loading ? COLORS.mutedForeground : COLORS.primary,
                }}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white text-base font-semibold">
                    {t(lang, "auth_create_business_btn")}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
