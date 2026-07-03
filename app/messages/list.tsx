import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, MessageCircle, Store, UserRound } from "lucide-react-native";
import { COLORS } from "@/lib/constants";
import {
  ensureConversation,
  groupConversationsByPeer,
  listConversations,
  type PeerChatPreview,
} from "@/lib/chat";
import { useStore } from "@/lib/store";
import { paramToString } from "@/lib/router-params";
import { t } from "@/lib/i18n";
import { isPersistedProductId } from "@/lib/product-id";

type UiPalette = {
  bg: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  chip: string;
};

function usePalette(isDark: boolean): UiPalette {
  return useMemo(
    () => ({
      bg: isDark ? "#0f172a" : "#f9fafb",
      card: isDark ? "#1e293b" : "#ffffff",
      text: isDark ? "#f1f5f9" : "#111827",
      muted: isDark ? "#94a3b8" : "#6b7280",
      border: isDark ? "#334155" : "#f3f4f6",
      chip: isDark ? "#334155" : "#f3f4f6",
    }),
    [isDark]
  );
}

function PeerRow({
  item,
  palette,
  isDark,
  lang,
  onOpen,
}: {
  item: PeerChatPreview;
  palette: UiPalette;
  isDark: boolean;
  lang: "ru" | "kz" | "en" | undefined;
  onOpen: (conversationId: string) => void;
}) {
  const { peer, preview } = item;
  const { conversation, product } = preview;
  const peerName = peer?.name || t(lang, "messages_peer_fallback");
  const initial = (peerName.trim().charAt(0) || "?").toUpperCase();
  const image = product?.images?.[0]?.url;

  return (
    <TouchableOpacity
      onPress={() => onOpen(conversation.id)}
      className="rounded-2xl p-3 mb-3 flex-row border"
      style={{
        backgroundColor: palette.card,
        borderColor: palette.border,
        shadowColor: "#000",
        shadowOpacity: isDark ? 0.2 : 0.03,
        shadowRadius: 6,
        elevation: 1,
      }}
    >
      <View
        className="w-14 h-14 rounded-full items-center justify-center mr-3 overflow-hidden"
        style={{ backgroundColor: `${COLORS.primary}22` }}
      >
        {peer?.id ? (
          <Text className="text-lg font-bold" style={{ color: COLORS.primary }}>
            {initial}
          </Text>
        ) : (
          <UserRound size={22} color={palette.muted} />
        )}
      </View>
      <View className="flex-1 min-w-0">
        <View className="flex-row items-start justify-between gap-x-2">
          <Text
            className="text-base font-semibold flex-1"
            style={{ color: palette.text }}
            numberOfLines={1}
          >
            {peerName}
          </Text>
          {image ? (
            <View className="w-10 h-10 rounded-lg overflow-hidden border" style={{ borderColor: palette.border }}>
              <Image source={{ uri: image }} className="w-full h-full" resizeMode="cover" />
            </View>
          ) : null}
        </View>
        <View className="flex-row items-center mt-1">
          <Store size={11} color={palette.muted} />
          <Text className="text-xs ml-1 flex-1" style={{ color: palette.muted }} numberOfLines={1}>
            {product?.title || t(lang, "messages_listing_fallback")}
          </Text>
        </View>
        <Text className="text-xs mt-1" style={{ color: palette.muted }} numberOfLines={2}>
          {conversation.last_message || "—"}
        </Text>
        <Text className="text-[10px] mt-1 self-end" style={{ color: palette.muted }}>
          {conversation.last_message_at?.slice(11, 16) || ""}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function MessagesListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    sellerId?: string | string[];
    productId?: string | string[];
  }>();
  const sellerId = paramToString(params.sellerId);
  const productId = paramToString(params.productId);
  const profile = useStore((s) => s.profile);
  const lang = profile?.language;
  const isDark = useStore((s) => s.isDark);
  const palette = usePalette(isDark);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [peerRows, setPeerRows] = useState<PeerChatPreview[]>([]);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const rows = await listConversations(profile.id);
      setPeerRows(groupConversationsByPeer(rows, profile.id));
    } catch {
      setPeerRows([]);
    }
  }, [profile?.id]);

  useFocusEffect(
    useCallback(() => {
      if (!profile) return;
      load();
    }, [profile?.id, load])
  );

  useEffect(() => {
    if (!profile) return;
    let active = true;
    const boot = async () => {
      setLoading(true);
      try {
        if (
          sellerId &&
          productId &&
          sellerId !== profile.id &&
          isPersistedProductId(productId)
        ) {
          const conversation = await ensureConversation({
            currentUserId: profile.id,
            peerUserId: sellerId,
            productId,
          });
          if (active) {
            router.replace(
              {
                pathname: "/messages/[conversationId]",
                params: { conversationId: conversation.id },
              } as any
            );
            return;
          }
        }
        await load();
      } catch {
        if (active) await load();
      } finally {
        if (active) setLoading(false);
      }
    };
    boot();
    return () => {
      active = false;
    };
  }, [profile?.id, sellerId, productId, load, router]);

  const openChat = useCallback(
    (conversationId: string) => {
      router.push({
        pathname: "/messages/[conversationId]",
        params: { conversationId },
      } as any);
    },
    [router]
  );

  if (!profile) {
    return (
      <SafeAreaView
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: palette.bg }}
      >
        <Text className="text-lg font-semibold" style={{ color: palette.text }}>
          {t(lang, "auth_required_title")}
        </Text>
        <TouchableOpacity
          onPress={() => router.replace("/(auth)/" as any)}
          className="mt-4 h-11 px-6 rounded-xl items-center justify-center"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Text className="text-white font-semibold">{t(lang, "auth_login")}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: palette.bg }} edges={["top", "bottom"]}>
      <View
        className="px-4 py-3 flex-row items-center border-b"
        style={{ borderBottomColor: palette.border, backgroundColor: palette.card }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full items-center justify-center"
          style={{ backgroundColor: palette.chip }}
        >
          <ArrowLeft size={18} color={palette.text} />
        </TouchableOpacity>
        <Text className="text-lg font-bold ml-3" style={{ color: palette.text }}>
          {t(lang, "messages_title")}
        </Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={peerRows}
          keyExtractor={(item) => item.preview.conversation.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                try {
                  await load();
                } finally {
                  setRefreshing(false);
                }
              }}
            />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-24 px-6">
              <MessageCircle size={52} color={palette.muted} />
              <Text className="text-lg font-semibold mt-5 text-center" style={{ color: palette.text }}>
                {t(lang, "messages_empty_title")}
              </Text>
              <Text className="text-sm mt-3 text-center leading-6" style={{ color: palette.muted }}>
                {t(lang, "messages_empty_hint")}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <PeerRow
              item={item}
              palette={palette}
              isDark={isDark}
              lang={lang}
              onOpen={openChat}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
