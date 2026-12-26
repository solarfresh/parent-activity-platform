import { catalogMediaUrl } from "@/state/catalog";

/**
 * Picture media lookup (US-097, decision D06): resolve a catalog
 * item's named picture to the URL the backend serves it at, from
 * the catalog data loaded at startup. Kept separate from the
 * audio lookup so picture consumers (US-079) and audio consumers
 * (US-098) each depend on their own piece; state/media is the
 * combined entry over both. Unknown keys or names throw from the
 * catalog state — no fallback picture.
 */
export function pictureUrl(key: string, name: string): string {
  return catalogMediaUrl(key, name);
}
