import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Send } from "lucide-react-native";
import { COLORS } from "@/lib/constants";
import { listMessages, sendMessage } from "@/lib/chat";
import { useStore } from "@/lib/store";
import { paramToString } from "@/lib/router-params";
import type { DirectMessage } from "@/lib/types";
import { supabase } from "@/lib/supabase";
import { t } from "@/lib/i18n";

export default function ConversationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ conversationId?: string | string[] }>();
  const conversationId = useMemo(
    () => paramToString(params.conversationId),
    [params.conversationId]
  );
  const profile = useStore((s) => s.profile);
  const lang = profile?.language;
  const isDark = useStore((s) => s.isDark);

  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");

  const load = useCallback(async () => {
    if (!conversationId) return;
    const rows = await listMessages(conversationId);
    setMessages(rows);
  }, [conversationId]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!conversationId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const rows = await listMessages(conversationId);
        if (active) setMessages(rows);
      } finally {
        if (active) setLoading(false);
      }
    };
    run();

    const channel = supabase
      .channel(`direct-messages-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "direct_messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          load().catch(() => {});
        }
      )
      .subscribe();

    const poll = setInterval(() => {
      if (active && conversationId) load().catch(() => {});
    }, 5000);

    return () => {
      active = false;
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [conversationId, load]);

  const screenBg = isDark ? "#0f172a" : "#f9fafb";
  const headerBg = isDark ? "#1e293b" : "#ffffff";
  const border = isDark ? "#334155" : "#f3f4f6";
  const textMain = isDark ? "#f1f5f9" : "#111827";
  const bubbleOther = isDark ? "#334155" : "#ffffff";

  if (!profile) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center" style={{ backgroundColor: screenBg }}>
        <Text style={{ color: isDark ? "#94a3b8" : "#6b7280" }}>{t(lang, "auth_required_title")}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: screenBg }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
      >
        <View
          className="px-4 py-3 flex-row items-center border-b"
          style={{ borderBottomColor: border, backgroundColor: headerBg }}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-9 h-9 rounded-full items-center justify-center"
            style={{ backgroundColor: isDark ? "#334155" : "#f3f4f6" }}
          >
            <ArrowLeft size={18} color={textMain} />
          </TouchableOpacity>
          <Text className="text-lg font-bold ml-3" style={{ color: textMain }}>
            {t(lang, "chat_title")}
          </Text>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <ScrollView
            className="flex-1 px-4 py-3"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 16 }}
          >
            {messages.map((m) => {
              const mine = m.sender_id === profile.id;
              return (
                <View
                  key={m.id}
                  className={`max-w-[82%] mb-2 px-3 py-2 rounded-2xl ${
                    mine ? "self-end" : "self-start"
                  }`}
                  style={{
                    backgroundColor: mine ? COLORS.primary : bubbleOther,
                    borderWidth: mine ? 0 : 1,
                    borderColor: border,
                  }}
                >
                  <Text
                    className={`text-sm ${mine ? "text-white" : ""}`}
                    style={!mine ? { color: textMain } : undefined}
                  >
                    {m.body}
                  </Text>
                  <Text
                    className={`text-[10px] mt-1 ${
                      mine ? "text-white/80" : ""
                    }`}
                    style={!mine ? { color: isDark ? "#94a3b8" : "#9ca3af" } : undefined}
                  >
                    {m.created_at?.slice(11, 16)}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        )}

        <View
          className="px-3 pt-2 border-t"
          style={{
            borderTopColor: border,
            backgroundColor: headerBg,
            paddingBottom: Math.max(insets.bottom, 8),
          }}
        >
          <View className="flex-row items-center gap-x-2">
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={t(lang, "chat_placeholder")}
              className="flex-1 min-h-11 max-h-28 rounded-xl px-3 py-2 text-sm border"
              style={{
                color: textMain,
                borderColor: border,
                backgroundColor: isDark ? "#0f172a" : "#fff",
              }}
              multiline
              placeholderTextColor={COLORS.mutedForeground}
            />
            <TouchableOpacity
              disabled={!draft.trim() || sending}
              onPress={async () => {
                const text = draft.trim();
                if (!text || !conversationId || !profile) return;
                setDraft("");
                setSending(true);
                try {
                  const sent = await sendMessage({
                    conversationId,
                    senderId: profile.id,
                    body: text,
                  });
                  setMessages((prev) => {
                    if (prev.some((m) => m.id === sent.id)) return prev;
                    return [...prev, sent];
                  });
                } catch (error: any) {
                  setDraft(text);
                  Alert.alert(
                    t(lang, "common_error"),
                    error?.message || t(lang, "messages_send_error")
                  );
                } finally {
                  setSending(false);
                }
              }}
              className="w-11 h-11 rounded-xl items-center justify-center"
              style={{
                backgroundColor:
                  draft.trim() && !sending ? COLORS.primary : COLORS.mutedForeground,
              }}
            >
              <Send size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
