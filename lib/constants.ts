export const CATEGORIES = [
  { id: "tools", name: "Инструменты сантехника", icon: "Wrench" },
  { id: "hand-tools", name: "Ручные инструменты", icon: "Hammer" },
  { id: "doors-windows", name: "Двери, окна, лестницы", icon: "DoorOpen" },
  { id: "electrical", name: "Электрика", icon: "Zap" },
  { id: "plumbing", name: "Водоснабжение", icon: "Droplets" },
  { id: "inventory", name: "Строительный инвентарь", icon: "HardHat" },
  { id: "materials", name: "Строительные материалы", icon: "Layers" },
  { id: "metal-rolling", name: "Металлопрокат и арматура", icon: "CircleDot" },
  { id: "finishing", name: "Отделочные материалы", icon: "PaintBucket" },
  { id: "security", name: "Системы безопасности", icon: "Shield" },
  { id: "fasteners", name: "Строительный крепеж", icon: "Nut" },
  { id: "heating", name: "Системы отопления", icon: "Flame" },
  { id: "paint", name: "Лакокрасочные материалы", icon: "Paintbrush" },
  { id: "ventilation", name: "Вентиляция", icon: "Wind" },
  { id: "equipment", name: "Строительные оборудования", icon: "Truck" },
  { id: "roofing", name: "Кровля, фасад, ворота", icon: "Home" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CITIES = [
  "Все города",
  "Алматы",
  "Астана",
  "Шымкент",
  "Караганда",
  "Актобе",
  "Тараз",
  "Павлодар",
  "Усть-Каменогорск",
  "Семей",
  "Атырау",
  "Костанай",
  "Кызылорда",
  "Петропавловск",
  "Актау",
  "Темиртау",
  "Талдыкорган",
  "Экибастуз",
  "Рудный",
  "Жанаозен",
  "Кокшетау",
  "Туркестан",
] as const;

export type City = (typeof CITIES)[number];

export const DELIVERY_COST = 2500;

export const INSTALLMENT_MONTHS = [3, 6, 9, 12, 24];

export const COLORS = {
  primary: "#2563EB",
  primaryForeground: "#FFFFFF",
  secondary: "#F1F5F9",
  secondaryForeground: "#1E293B",
  background: "#FFFFFF",
  foreground: "#1E293B",
  muted: "#F1F5F9",
  mutedForeground: "#64748B",
  card: "#FFFFFF",
  cardForeground: "#1E293B",
  border: "#E2E8F0",
  destructive: "#EF4444",
  destructiveForeground: "#FFFFFF",
  success: "#16A34A",
  // Dark theme
  darkBackground: "#0F172A",
  darkForeground: "#F8FAFC",
  darkCard: "#1E293B",
  darkBorder: "#334155",
  darkMuted: "#1E293B",
};
