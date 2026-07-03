import { computeEstimatedDeliveryAt } from "./delivery-estimate";
import {
  haversineDistanceKm,
  maxDistanceKmForProducts,
  resolveProductCoordinates,
  type GeoCoordinates,
} from "./geo";
import type { Product } from "./types";

export function estimateDeliveryForProducts(
  products: Product[],
  userLocation: GeoCoordinates | null
): string {
  const km = userLocation
    ? maxDistanceKmForProducts(products, userLocation)
    : 50;
  return computeEstimatedDeliveryAt(km);
}

export function estimateDeliveryForSingleProduct(
  product: Product,
  userLocation: GeoCoordinates | null
): string {
  if (!userLocation) {
    return computeEstimatedDeliveryAt(50);
  }
  const coords = resolveProductCoordinates(product);
  const km = coords ? haversineDistanceKm(userLocation, coords) : 50;
  return computeEstimatedDeliveryAt(km);
}
