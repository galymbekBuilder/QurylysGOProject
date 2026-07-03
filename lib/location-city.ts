import * as Location from "expo-location";
import { CITIES } from "./constants";

const cities = CITIES.filter((c) => c !== "Все города");

/** Match reverse-geocode result to our city list (KZ names). */
function matchCityFromGeocode(
  place: Location.LocationGeocodedAddress | null
): string | null {
  if (!place) return null;
  const candidates = [
    place.city,
    place.subregion,
    place.region,
    place.district,
  ]
    .filter(Boolean)
    .map((s) => String(s).trim());

  for (const raw of candidates) {
    if (!raw) continue;
    const lower = raw.toLowerCase();
    for (const c of cities) {
      if (c.toLowerCase() === lower) return c;
      if (lower.includes(c.toLowerCase()) || c.toLowerCase().includes(lower))
        return c;
    }
    if (lower.includes("astana") || lower.includes("нұр-сұлтан"))
      return cities.find((x) => x.includes("Астана")) ?? "Астана";
    if (lower.includes("almaty")) return "Алматы";
    if (lower.includes("shymkent")) return "Шымкент";
  }
  return null;
}

/** Returns a city from `CITIES` or `null` if permission denied / no match. */
export async function detectCityFromDevice(): Promise<string | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const geo = await Location.reverseGeocodeAsync({
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    });
    const place = geo[0] ?? null;
    return matchCityFromGeocode(place);
  } catch {
    return null;
  }
}
