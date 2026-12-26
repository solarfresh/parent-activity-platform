import { catalogMediaLabel, catalogMediaUrl } from "@/state/catalog";

/**
 * Picture media lookup (US-097, decision D06): resolve a catalog
 * item's named picture to the URL the backend serves it at, from
 * the catalog data loaded at startup. Kept separate from the
 * audio lookup so picture consumers (US-079) and audio consumers
 * (US-098) each depend on their own piece; state/media is the
 * combined entry over both. Unknown keys or names throw from the
 * catalog state — no fallback picture.
 * Consumer note (US-098 T03): surfaces do not call this
 * lookup directly — catalog media resolution goes through
 * src/services/catalogMedia, which composes these lookups
 * with the placement rules. This module is a building block
 * for that service and for state-internal use.
 */
export function pictureUrl(key: string, name: string): string {
  return catalogMediaUrl(key, name);
}

/**
 * Picture label for use as img alt text (US-079 D08/D09): the
 * media's own description. A picture whose media carries no
 * label gets an empty string — no alt text at all, rather than a
 * borrowed item name. The media itself missing still throws from
 * the catalog state, like pictureUrl.
 */
export function pictureLabel(key: string, name: string): string {
  return catalogMediaLabel(key, name) ?? "";
}
