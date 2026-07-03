import type { AppLang } from "./i18n";

/** Расчёт ориентировочной даты доставки по расстоянию (км). */
export function computeEstimatedDeliveryAt(
  distanceKm: number,
  from: Date = new Date()
): string {
  const days =
    distanceKm < 5 ? 1 : distanceKm < 30 ? 2 : distanceKm < 150 ? 3 : distanceKm < 500 ? 5 : 7;
  const result = new Date(from);
  result.setDate(result.getDate() + days);
  result.setHours(18, 0, 0, 0);
  return result.toISOString();
}

export function formatEstimatedDeliveryDate(
  iso: string | null | undefined,
  lang?: AppLang
): string {
  if (!iso) return "—";
  const locale = lang === "en" ? "en-US" : lang === "kz" ? "kk-KZ" : "ru-RU";
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
