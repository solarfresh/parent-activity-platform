import { catalogMediaUrl } from "@/state/catalog";

/**
 * Audio media lookup (US-097, decision D06): resolve a catalog
 * item's named audio to the URL the backend serves it at, from
 * the catalog data loaded at startup. Kept separate from the
 * picture lookup so audio consumers (US-098) and picture
 * consumers (US-079) each depend on their own piece;
 * state/media is the combined entry over both. Unknown keys or
 * names throw from the catalog state — no silent empty source.
 */
export function audioUrl(key: string, name: string): string {
  return catalogMediaUrl(key, name);
}
