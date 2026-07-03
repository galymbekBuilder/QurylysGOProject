import "../global.css";
import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { loadProductsByIds } from "@/lib/product-loaders";
import { sortStoresByDistance } from "@/lib/geo";
import { View, ActivityIndicator } from "react-native";
import type { Session } from "@supabase/supabase-js";

function AuthGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const {
    profile,
    setProfile,
    setFavorites,
    setOrders,
    setStores,
    setCart,
    setIsDark,
    setSearchHistory,
  } = useStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void useStore.getState().refreshUserLocation();

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        loadUserData(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        if (session) {
          await loadUserData(session.user.id);
        } else {
          setProfile(null);
          setFavorites([]);
          setOrders([]);
          setStores([]);
          setCart([]);
          setSearchHistory([]);
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const loadUserData = async (userId: string) => {
    try {
      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (profileError && profileError.code !== "PGRST116") {
        console.error("Profile load error:", profileError);
      }

      if (profileData) {
        const { data: { user } } = await supabase.auth.getUser();
        setProfile({
          ...profileData,
          email: user?.email || "",
        } as Profile);
        setIsDark(profileData.theme === "dark");
      }

      const { data: cartData } = await supabase
        .from("cart_items")
        .select("id,user_id,product_id,quantity")
        .eq("user_id", userId);

      if (cartData?.length) {
        const products = await loadProductsByIds(cartData.map((row) => row.product_id));
        const productsById = new Map(products.map((product) => [product.id, product]));
        const items = cartData.map((row: any) => ({
          id: row.id,
          user_id: row.user_id,
          product_id: row.product_id,
          quantity: row.quantity,
          product: productsById.get(row.product_id),
        }));
        setCart(items);
      } else {
        setCart([]);
      }

      // Load favorites
      const { data: favData } = await supabase
        .from("favorites")
        .select("product_id")
        .eq("user_id", userId);

      if (favData) {
        setFavorites(favData.map((f) => f.product_id));
      }

      const { data: searchData } = await supabase
        .from("search_history")
        .select("query,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(10);

      if (searchData) {
        setSearchHistory(searchData.map((item) => item.query));
      }

      // Load stores (for sellers)
      const { data: storesData } = await supabase
        .from("stores")
        .select("*")
        .eq("owner_id", userId);

      if (storesData) {
        const { userLocation } = useStore.getState();
        setStores(
          userLocation
            ? sortStoresByDistance(storesData as any, userLocation)
            : storesData
        );
      }

      // Load orders
      const { data: ordersData } = await supabase
        .from("orders")
        .select("*, items:order_items(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (ordersData) {
        setOrders(ordersData as any);
      }
    } catch (e) {
      console.error("Error loading user data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!session && !inAuthGroup) {
      router.replace("/(auth)/" as any);
    } else if (session && inAuthGroup) {
      router.replace("/(tabs)/" as any);
    }
  }, [session, loading, segments]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const isDark = useStore((s) => s.isDark);
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: isDark ? "#0f172a" : "#ffffff",
      }}
    >
      <AuthGate>
        <StatusBar style={isDark ? "light" : "dark"} />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="messages/list"
            options={{
              presentation: "card",
              animation: "slide_from_right",
            }}
          />
          <Stack.Screen
            name="seller-dashboard"
            options={{
              presentation: "card",
              animation: "slide_from_right",
            }}
          />
          <Stack.Screen
            name="messages/[conversationId]"
            options={{
              presentation: "card",
              animation: "slide_from_right",
            }}
          />
          <Stack.Screen
            name="product/[id]"
            options={{
              presentation: "card",
              animation: "slide_from_right",
            }}
          />
          <Stack.Screen
            name="product/edit/[id]"
            options={{
              presentation: "card",
              animation: "slide_from_right",
            }}
          />
        </Stack>
      </AuthGate>
    </View>
  );
}
