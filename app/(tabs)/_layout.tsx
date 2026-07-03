import { Tabs } from "expo-router";
import { View, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Home, Heart, Plus, ShoppingCart, User } from "lucide-react-native";
import { useStore } from "@/lib/store";
import { COLORS } from "@/lib/constants";
import { t } from "@/lib/i18n";

function TabBarIcon({
  Icon,
  color,
  size,
}: {
  Icon: any;
  color: string;
  size: number;
}) {
  return <Icon size={size} color={color} />;
}

function CartTabIcon({ color, size }: { color: string; size: number }) {
  const { cart } = useStore();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <View>
      <ShoppingCart size={size} color={color} />
      {count > 0 && (
        <View
          className="absolute -top-1 -right-1 min-w-4 h-4 rounded-full items-center justify-center px-1"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Text className="text-white text-[10px] font-bold">{count > 99 ? "99+" : count}</Text>
        </View>
      )}
    </View>
  );
}

function CreateIcon({ color, size }: { color: string; size: number }) {
  return (
    <View
      className="w-12 h-12 rounded-full items-center justify-center -mt-4"
      style={{ backgroundColor: COLORS.primary }}
    >
      <Plus size={size + 4} color="#fff" />
    </View>
  );
}

export default function TabsLayout() {
  const isDark = useStore((s) => s.isDark);
  const lang = useStore((s) => s.profile?.language);
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: isDark ? "#94a3b8" : COLORS.mutedForeground,
        tabBarStyle: {
          backgroundColor: isDark ? "#1e293b" : "#fff",
          borderTopColor: isDark ? "#334155" : COLORS.border,
          borderTopWidth: 1,
          paddingBottom: Math.max(insets.bottom, 4),
          paddingTop: 4,
          height: 56 + Math.max(insets.bottom, 4),
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "500",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t(lang, "tab_home"),
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon Icon={Home} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: t(lang, "tab_favorites"),
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon Icon={Heart} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "",
          tabBarIcon: ({ color, size }) => (
            <CreateIcon color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: t(lang, "tab_cart"),
          tabBarIcon: ({ color, size }) => (
            <CartTabIcon color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t(lang, "tab_profile"),
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon Icon={User} color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
