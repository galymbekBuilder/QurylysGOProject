import { View, Text } from "react-native";
import { Truck } from "lucide-react-native";
import { COLORS } from "@/lib/constants";
import { formatEstimatedDeliveryDate } from "@/lib/delivery-estimate";
import { t, type AppLang } from "@/lib/i18n";

type Props = {
  estimatedDeliveryAt?: string | null;
  lang?: AppLang;
  textColor?: string;
  mutedColor?: string;
  className?: string;
};

export function DeliveryEstimateRow({
  estimatedDeliveryAt,
  lang,
  textColor = "#111827",
  mutedColor = "#6b7280",
  className = "",
}: Props) {
  if (!estimatedDeliveryAt) return null;

  return (
    <View className={`flex-row items-center gap-x-2 ${className}`}>
      <Truck size={16} color={COLORS.primary} />
      <View className="flex-1">
        <Text className="text-xs" style={{ color: mutedColor }}>
          {t(lang, "delivery_estimate_label")}
        </Text>
        <Text className="text-sm font-semibold" style={{ color: textColor }}>
          {formatEstimatedDeliveryDate(estimatedDeliveryAt, lang)}
        </Text>
      </View>
    </View>
  );
}
