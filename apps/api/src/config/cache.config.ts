// ─── TTL Configuration ─────────────────────────────────────────────────────────
// All values are in seconds. Tune these per expected load and data freshness needs.

export const CacheTTL = {
  /** List of all / nearby restaurants — refreshed frequently as restaurants open/close */
  RESTAURANT_LIST: 60,

  /** Single restaurant detail + its full menu — changes less often */
  RESTAURANT_DETAIL: 120,

  /** Individual menu item — price/availability can change; moderate TTL */
  MENU_ITEM: 120,
} as const;

// ─── Cache Key Builders ────────────────────────────────────────────────────────
// Centralized key naming prevents collisions and makes bulk invalidation easy.

const PREFIX = "flavour";

/**
 * Key for the paginated/filtered restaurant list.
 * Includes lat/lng/radius so nearby queries are cached separately per location bucket.
 */
export function restaurantListKey(opts?: {
  lat?: number;
  lng?: number;
  radius?: number;
}): string {
  if (opts?.lat !== undefined && opts?.lng !== undefined) {
    // Round to 3 decimal places (~111m precision) to maximise cache hits for nearby queries
    const lat = opts.lat.toFixed(3);
    const lng = opts.lng.toFixed(3);
    const radius = opts.radius ?? 5000;
    return `${PREFIX}:restaurants:nearby:${lat}:${lng}:${radius}`;
  }
  return `${PREFIX}:restaurants:all`;
}

/**
 * Key for a single restaurant document (includes its menu items).
 */
export function restaurantByIdKey(id: string): string {
  return `${PREFIX}:restaurants:${id}`;
}

/**
 * Key for a single menu item document.
 */
export function menuItemByIdKey(id: string): string {
  return `${PREFIX}:menu-items:${id}`;
}
