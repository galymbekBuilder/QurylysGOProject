import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Home } from "lucide-react-native";
import { COLORS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { useAppLang } from "@/lib/use-app-lang";
import { useStore } from "@/lib/store";
import { AuthLanguageSwitcher } from "@/components/AuthLanguageSwitcher";

export default function WelcomeScreen() {
  const router = useRouter();
  const lang = useAppLang();
  const setPreferredLanguage = useStore((s) => s.setPreferredLanguage);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-2">
        <AuthLanguageSwitcher lang={lang} onChange={setPreferredLanguage} />
      </View>
      <View className="flex-1 items-center justify-center px-6">
        <View className="items-center mb-8">
          <View
            className="w-20 h-20 rounded-2xl items-center justify-center mb-4"
            style={{ backgroundColor: COLORS.primary }}
          >
            <Home size={40} color="#fff" />
          </View>
          <Text className="text-3xl font-bold text-gray-900">QurulysGO</Text>
          <Text className="text-sm text-gray-500 text-center mt-2 max-w-xs">
            {t(lang, "auth_welcome_tagline")}
          </Text>
        </View>

        <View className="w-full gap-y-3">
          <TouchableOpacity
            onPress={() => router.push("/(auth)/login")}
            className="w-full h-14 rounded-2xl items-center justify-center"
            style={{ backgroundColor: COLORS.primary }}
          >
            <Text className="text-white text-base font-semibold">
              {t(lang, "auth_login_btn")}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push("/(auth)/register")}
            className="w-full h-14 rounded-2xl items-center justify-center border-2"
            style={{ borderColor: COLORS.primary }}
          >
            <Text
              className="text-base font-semibold"
              style={{ color: COLORS.primary }}
            >
              {t(lang, "auth_register_btn")}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
