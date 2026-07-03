import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { memo } from "react";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Search, X, Clock } from "lucide-react-native";
import { COLORS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { makePalette } from "@/lib/ui";

type Props = {
  visible: boolean;
  searchQuery: string;
  onChangeQuery: (q: string) => void;
  onClose: () => void;
  onSubmitSearch: () => void;
  searchHistory: string[];
  onClearHistory: () => void;
  onPickQuery: (q: string) => void;
  popularQueries: string[];
};

function HomeSearchModalInner({
  visible,
  searchQuery,
  onChangeQuery,
  onClose,
  onSubmitSearch,
  searchHistory,
  onClearHistory,
  onPickQuery,
  popularQueries,
}: Props) {
  const insets = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const isDark = useStore((s) => s.isDark);
  const lang = profile?.language;
  const p = makePalette(isDark);
  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={insets.top}
      >
      <SafeAreaView className="flex-1" style={{ backgroundColor: p.card }} edges={["top", "bottom"]}>
        <View
          className="flex-row items-center gap-x-3 px-4 py-3 border-b"
          style={{ borderBottomColor: p.border }}
        >
          <Search size={16} color={COLORS.mutedForeground} />
          <TextInput
            autoFocus={visible}
            value={searchQuery}
            onChangeText={onChangeQuery}
            onSubmitEditing={onSubmitSearch}
            returnKeyType="search"
            placeholder={t(lang, "home_search_placeholder")}
            className="flex-1 text-sm"
            style={{ color: p.text }}
            placeholderTextColor={COLORS.mutedForeground}
          />
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <X size={20} color={COLORS.mutedForeground} />
          </TouchableOpacity>
        </View>

        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          {searchHistory.length > 0 && (
            <View className="px-4 py-3">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-sm font-semibold" style={{ color: p.text }}>
                  {t(lang, "search_history_title")}
                </Text>
                <TouchableOpacity onPress={onClearHistory}>
                  <Text
                    className="text-xs font-medium"
                    style={{ color: COLORS.primary }}
                  >
                    {t(lang, "search_history_clear")}
                  </Text>
                </TouchableOpacity>
              </View>
              {searchHistory.map((q, i) => (
                <TouchableOpacity
                  key={`${q}-${i}`}
                  onPress={() => onPickQuery(q)}
                  className="flex-row items-center gap-x-2 py-2.5"
                >
                  <Clock size={14} color={COLORS.mutedForeground} />
                  <Text className="text-sm" style={{ color: p.text }}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View className="px-4 py-3">
            <Text className="text-sm font-semibold mb-2" style={{ color: p.text }}>
              {t(lang, "search_popular_title")}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {popularQueries.map((q) => (
                <TouchableOpacity
                  key={q}
                  onPress={() => onPickQuery(q)}
                  className="border rounded-2xl px-3 py-1.5"
                  style={{ borderColor: p.border, backgroundColor: p.input }}
                >
                  <Text className="text-xs" style={{ color: p.text }}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const HomeSearchModal = memo(HomeSearchModalInner);
