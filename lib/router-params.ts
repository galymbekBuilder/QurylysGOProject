/** Normalize expo-router dynamic params (string | string[] | undefined). */
export function paramToString(
  value: string | string[] | undefined
): string {
  if (value == null) return "";
  return Array.isArray(value) ? (value[0] ?? "") : value;
}
