import type { Product, Store } from "./types";

export type GeoCoordinates = {
  latitude: number;
  longitude: number;
};

/** Центры городов KZ для fallback, если у товара нет lat/lng в БД */
export const CITY_GEO_CENTERS: Record<string, GeoCoordinates> = {
  Алматы: { latitude: 43.238949, longitude: 76.889709 },
  Астана: { latitude: 51.160523, longitude: 71.470356 },
  Шымкент: { latitude: 42.341737, longitude: 69.5901 },
  Караганда: { latitude: 49.804683, longitude: 73.109439 },
  Актобе: { latitude: 50.283933, longitude: 57.166978 },
  Тараз: { latitude: 42.899664, longitude: 71.365601 },
  Павлодар: { latitude: 52.287054, longitude: 76.97333 },
  "Усть-Каменогорск": { latitude: 49.948616, longitude: 82.627829 },
  Семей: { latitude: 50.404902, longitude: 80.249235 },
  Атырау: { latitude: 47.106799, longitude: 51.916874 },
  Костанай: { latitude: 53.214438, longitude: 63.624624 },
  Кызылорда: { latitude: 44.848831, longitude: 65.509316 },
  Петропавловск: { latitude: 54.875284, longitude: 69.162968 },
  Актау: { latitude: 43.635604, longitude: 51.168212 },
  Темиртау: { latitude: 50.054356, longitude: 72.964567 },
  Талдыкорган: { latitude: 45.015717, longitude: 78.379364 },
  Экибастуз: { latitude: 51.725927, longitude: 75.326629 },
  Рудный: { latitude: 52.966667, longitude: 63.116667 },
  Жанаозен: { latitude: 43.3412, longitude: 52.8619 },
  Кокшетау: { latitude: 53.283086, longitude: 69.382858 },
  Туркестан: { latitude: 43.297222, longitude: 68.251667 },
};

export function haversineDistanceKm(
  from: GeoCoordinates,
  to: GeoCoordinates
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to.latitude - from.latitude);
  const dLng = toRad(to.longitude - from.longitude);
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function resolveProductCoordinates(product: Product): GeoCoordinates | null {
  if (product.latitude != null && product.longitude != null) {
    return { latitude: Number(product.latitude), longitude: Number(product.longitude) };
  }
  return CITY_GEO_CENTERS[product.city] ?? null;
}

export function resolveStoreCoordinates(store: Store): GeoCoordinates | null {
  if (store.latitude != null && store.longitude != null) {
    return { latitude: Number(store.latitude), longitude: Number(store.longitude) };
  }
  return CITY_GEO_CENTERS[store.city] ?? null;
}

export function sortProductsByDistance(
  products: Product[],
  userLocation: GeoCoordinates
): Product[] {
  return [...products].sort((a, b) => {
    const aCoords = resolveProductCoordinates(a);
    const bCoords = resolveProductCoordinates(b);
    const aDist = aCoords
      ? haversineDistanceKm(userLocation, aCoords)
      : Number.POSITIVE_INFINITY;
    const bDist = bCoords
      ? haversineDistanceKm(userLocation, bCoords)
      : Number.POSITIVE_INFINITY;
    return aDist - bDist;
  });
}

export function sortStoresByDistance(
  stores: Store[],
  userLocation: GeoCoordinates
): Store[] {
  return [...stores].sort((a, b) => {
    const aCoords = resolveStoreCoordinates(a);
    const bCoords = resolveStoreCoordinates(b);
    const aDist = aCoords
      ? haversineDistanceKm(userLocation, aCoords)
      : Number.POSITIVE_INFINITY;
    const bDist = bCoords
      ? haversineDistanceKm(userLocation, bCoords)
      : Number.POSITIVE_INFINITY;
    return aDist - bDist;
  });
}

export function maxDistanceKmForProducts(
  products: Product[],
  userLocation: GeoCoordinates
): number {
  let max = 0;
  for (const product of products) {
    const coords = resolveProductCoordinates(product);
    if (!coords) continue;
    max = Math.max(max, haversineDistanceKm(userLocation, coords));
  }
  return max;
}
