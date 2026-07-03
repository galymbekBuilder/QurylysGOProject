import * as Location from "expo-location";
import type { GeoCoordinates } from "./geo";
import { detectCityFromDevice } from "./location-city";

export type LocationPermissionState = "granted" | "denied" | "unknown";

/** Текущие координаты устройства (WGS84). */
export async function getCurrentCoordinates(): Promise<GeoCoordinates | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
  } catch {
    return null;
  }
}

export async function getLocationPermissionState(): Promise<LocationPermissionState> {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status === "granted") return "granted";
    if (status === "denied") return "denied";
    return "unknown";
  } catch {
    return "unknown";
  }
}

export { detectCityFromDevice };
