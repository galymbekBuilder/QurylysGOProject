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
} from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Eye, EyeOff } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { useAppLang } from "@/lib/use-app-lang";
import { useStore } from "@/lib/store";
import { AuthLanguageSwitcher } from "@/components/AuthLanguageSwitcher";

export default function LoginScreen() {
  const router = useRouter();
  const lang = useAppLang();
  const setPreferredLanguage = useStore((s) => s.setPreferredLanguage);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_login_fill_email_password"));
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        let msg = t(lang, "auth_login_wrong_credentials");
        if (error.message.includes("Email not confirmed")) {
          msg = t(lang, "auth_login_confirm_email");
        }
        Alert.alert(t(lang, "auth_login_error_title"), msg);
      }
    } catch {
      Alert.alert(t(lang, "common_error"), t(lang, "auth_error_generic"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-row items-center justify-between px-4 py-3">
          <TouchableOpacity
            onPress={() => router.back()}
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
          <Text className="text-2xl font-bold text-gray-900 mt-4">
            {t(lang, "auth_login_title")}
          </Text>
          <Text className="text-sm text-gray-500 mt-1">
            {t(lang, "auth_login_subtitle")}
          </Text>

          <View className="mt-8 gap-y-4">
            <View>
              <Text className="text-sm font-medium text-gray-700 mb-2">
                {t(lang, "common_email")}
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="example@mail.kz"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                className="border border-gray-200 rounded-xl px-4 py-3.5 text-sm text-gray-900 bg-gray-50"
                placeholderTextColor={COLORS.mutedForeground}
              />
            </View>

            <View>
              <Text className="text-sm font-medium text-gray-700 mb-2">
                {t(lang, "auth_password_label")}
              </Text>
              <View className="relative">
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t(lang, "auth_password_placeholder")}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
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

            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              className="h-14 rounded-2xl items-center justify-center mt-4"
              style={{ backgroundColor: loading ? COLORS.mutedForeground : COLORS.primary }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white text-base font-semibold">
                  {t(lang, "auth_login_btn")}
                </Text>
              )}
            </TouchableOpacity>

            <View className="flex-row justify-center mt-4">
              <Text className="text-sm text-gray-500">{t(lang, "auth_no_account")} </Text>
              <TouchableOpacity onPress={() => router.push("/(auth)/register")}>
                <Text className="text-sm font-semibold" style={{ color: COLORS.primary }}>
                  {t(lang, "auth_register_prompt")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
