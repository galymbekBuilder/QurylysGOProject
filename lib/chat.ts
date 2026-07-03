import { supabase } from "./supabase";
import type { DirectConversation, DirectMessage, Product, Profile } from "./types";
import { isPersistedProductId } from "./product-id";
import { loadProductsByIds } from "./product-loaders";

function sortPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export type ConversationPreview = {
  conversation: DirectConversation;
  product: Pick<Product, "id" | "title" | "city" | "images"> | null;
  peer: Pick<Profile, "id" | "name"> | null;
};

export async function ensureConversation(params: {
  currentUserId: string;
  peerUserId: string;
  productId: string;
}) {
  const { currentUserId, peerUserId, productId } = params;
  if (!isPersistedProductId(productId)) {
    throw new Error("Сообщения доступны только для опубликованных объявлений");
  }
  const [userA, userB] = sortPair(currentUserId, peerUserId);

  const existing = await supabase
    .from("direct_conversations")
    .select("*")
    .eq("product_id", productId)
    .eq("user_a", userA)
    .eq("user_b", userB)
    .maybeSingle();

  if (existing.data) {
    return existing.data as DirectConversation;
  }

  const inserted = await supabase
    .from("direct_conversations")
    .insert({
      product_id: productId,
      user_a: userA,
      user_b: userB,
      created_by: currentUserId,
      last_message_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (inserted.data) {
    return inserted.data as DirectConversation;
  }

  const fallback = await supabase
    .from("direct_conversations")
    .select("*")
    .eq("product_id", productId)
    .eq("user_a", userA)
    .eq("user_b", userB)
    .single();

  if (fallback.error || !fallback.data) {
    throw fallback.error ?? new Error("Не удалось создать диалог");
  }
  return fallback.data as DirectConversation;
}

export async function listConversations(currentUserId: string) {
  const [aRes, bRes] = await Promise.all([
    supabase
      .from("direct_conversations")
      .select("*")
      .eq("user_a", currentUserId)
      .order("last_message_at", { ascending: false }),
    supabase
      .from("direct_conversations")
      .select("*")
      .eq("user_b", currentUserId)
      .order("last_message_at", { ascending: false }),
  ]);

  const map = new Map<string, DirectConversation>();
  [...(aRes.data ?? []), ...(bRes.data ?? [])].forEach((c) => map.set(c.id, c));
  const conversations = Array.from(map.values()).sort((x, y) =>
    String(y.last_message_at ?? "").localeCompare(String(x.last_message_at ?? ""))
  );

  if (!conversations.length) return [] as ConversationPreview[];

  const productIds = Array.from(new Set(conversations.map((c) => c.product_id)));
  const peerIds = Array.from(
    new Set(
      conversations.map((c) => (c.user_a === currentUserId ? c.user_b : c.user_a))
    )
  );

  const [productRows, peersRes] = await Promise.all([
    loadProductsByIds(productIds).catch(() => []),
    supabase.from("profiles").select("id,name").in("id", peerIds),
  ]);

  const products = new Map(productRows.map((p) => [p.id, p]));
  const peers = new Map((peersRes.data ?? []).map((p: any) => [p.id, p]));

  return conversations.map((conversation) => {
    const peerId =
      conversation.user_a === currentUserId ? conversation.user_b : conversation.user_a;
    return {
      conversation,
      product: (products.get(conversation.product_id) ?? null) as any,
      peer: (peers.get(peerId) ?? null) as any,
    } satisfies ConversationPreview;
  });
}

/** One row per person: latest thread with that peer (by last_message_at). */
export type PeerChatPreview = {
  peer: Pick<Profile, "id" | "name"> | null;
  preview: ConversationPreview;
};

export function groupConversationsByPeer(
  items: ConversationPreview[],
  currentUserId: string
): PeerChatPreview[] {
  const byPeer = new Map<string, ConversationPreview>();
  for (const item of items) {
    const peerId =
      item.conversation.user_a === currentUserId
        ? item.conversation.user_b
        : item.conversation.user_a;
    const existing = byPeer.get(peerId);
    if (
      !existing ||
      String(item.conversation.last_message_at ?? "") >
        String(existing.conversation.last_message_at ?? "")
    ) {
      byPeer.set(peerId, item);
    }
  }
  return Array.from(byPeer.values())
    .sort((a, b) =>
      String(b.conversation.last_message_at ?? "").localeCompare(
        String(a.conversation.last_message_at ?? "")
      )
    )
    .map((preview) => ({
      peer: preview.peer,
      preview,
    }));
}

export async function listMessages(conversationId: string) {
  const { data, error } = await supabase
    .from("direct_messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as DirectMessage[];
}

export async function sendMessage(params: {
  conversationId: string;
  senderId: string;
  body: string;
}) {
  const { conversationId, senderId, body } = params;
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("direct_messages")
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      body: body.trim(),
    })
    .select("*")
    .single();
  if (error) throw error;

  await supabase
    .from("direct_conversations")
    .update({
      last_message: body.trim(),
      last_message_at: now,
    })
    .eq("id", conversationId);

  return data as DirectMessage;
}
