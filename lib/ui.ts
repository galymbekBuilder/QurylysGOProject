import type { AppLang } from "./i18n";

export function makePalette(isDark: boolean) {
  return {
    screen: isDark ? "#0f172a" : "#f9fafb",
    card: isDark ? "#1e293b" : "#ffffff",
    input: isDark ? "#0f172a" : "#f9fafb",
    chip: isDark ? "#334155" : "#f3f4f6",
    text: isDark ? "#f1f5f9" : "#111827",
    muted: isDark ? "#94a3b8" : "#6b7280",
    subtle: isDark ? "#64748b" : "#9ca3af",
    border: isDark ? "#334155" : "#e5e7eb",
    dangerBg: isDark ? "#451a1a" : "#fee2e2",
  };
}

export function localeForLang(lang: AppLang | undefined) {
  if (lang === "kz") return "kk-KZ";
  if (lang === "en") return "en-US";
  return "ru-RU";
}

export function formatMoney(value: number, lang: AppLang | undefined) {
  return Number(value || 0).toLocaleString(localeForLang(lang));
}

export function formatCardNumberInput(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

export function formatCardExpiryInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function formatCvvInput(value: string) {
  return value.replace(/\D/g, "").slice(0, 3);
}

export function maskCardNumber(value?: string) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length < 4) return "";
  return `•••• ${digits.slice(-4)}`;
}
