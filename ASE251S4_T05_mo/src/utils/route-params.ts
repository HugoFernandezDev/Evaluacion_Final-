/**
 * Normalizes a dynamic Expo Router param into a single trimmed string or null.
 * Missing values, empty strings and blank strings all become null; arrays use their first item.
 */
export function normalizeRouteParam(param: string | string[] | undefined): string | null {
  const value = Array.isArray(param) ? param[0] : param;
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
