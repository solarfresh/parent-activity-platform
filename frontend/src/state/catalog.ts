/**
 * Catalog catalog: the backend catalog table served by
 * GET /api/v1/catalog, loaded once at startup (config store)
 * before any page renders. It resolves script UUIDs to stable
 * catalog keys; picture registries key on the key, so the
 * frontend never copies UUIDs. An unknown id is a data error and
 * throws naming the id — no silent fallback picture.
 *
 * Entries also carry the item's media URLs by name (US-097);
 * the media lookups in state/mediaPictures and state/mediaAudio
 * resolve through catalogMediaUrl below.
 */
export interface CatalogEntry {
  id: string;
  key: string;
  kind: string;
  name: string;
  media: Record<string, string>;
}

const keyById = new Map<string, string>();
const idByKey = new Map<string, string>();
const mediaByKey = new Map<string, Record<string, string>>();

export function setCatalogEntries(entries: readonly CatalogEntry[]): void {
  keyById.clear();
  idByKey.clear();
  mediaByKey.clear();
  for (const entry of entries) {
    keyById.set(entry.id, entry.key);
    idByKey.set(entry.key, entry.id);
    mediaByKey.set(entry.key, entry.media);
  }
}

export function catalogKeyOf(id: string): string {
  const key = keyById.get(id);
  if (!key) throw new Error(`unknown catalog id "${id}"`);
  return key;
}

/** Key for an id when one is registered, else the id itself
 *  (validation paths report the raw id in their message). */
export function catalogKeyOrSelf(id: string): string {
  return keyById.get(id) ?? id;
}

export function catalogIdOf(key: string): string {
  const id = idByKey.get(key);
  if (!id) throw new Error(`unknown catalog key "${key}"`);
  return id;
}

/** Media URL for one named media of a catalog item, as a
 *  root-relative path on the backend origin (the API is
 *  same-origin, like the endpoints in api/endpoints). An unknown
 *  key or media name is a data error and throws naming both —
 *  no fallback picture or silent empty source. */
export function catalogMediaUrl(key: string, name: string): string {
  const media = mediaByKey.get(key);
  if (!media) throw new Error(`unknown catalog key "${key}"`);
  const path = media[name];
  if (!path) {
    throw new Error(`catalog item "${key}" has no media "${name}"`);
  }
  return path.startsWith("/") ? path : `/${path}`;
}
