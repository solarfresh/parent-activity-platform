/**
 * Catalog catalog: the backend catalog table served by
 * GET /api/v1/catalog, loaded once at startup (config store)
 * before any page renders. It resolves script UUIDs to stable
 * catalog keys; picture registries key on the key, so the
 * frontend never copies UUIDs. An unknown id is a data error and
 * throws naming the id — no silent fallback picture.
 *
 * Entries also carry the item's media by name (US-097), each
 * value holding the file URL and the media's optional label
 * (US-079 D08); the media lookups in state/mediaPictures and
 * state/mediaAudio resolve through the accessors below.
 *
 * Entries carry the item's data object as the backend serves
 * it (US-087): the query surface is the whole item — look an
 * item up by key and read the fields of its data you need.
 * Domain derivations over data live with the behaviour that
 * owns them (e.g. services/zhuyinData), not in this state.
 */
export interface CatalogMediaValue {
  url: string;
  label: string | null;
}

export interface CatalogEntry {
  id: string;
  key: string;
  kind: string;
  name: string;
  media: Record<string, CatalogMediaValue>;
  /*
   * Prop definitions take effect only once published: content changes must
   * go through publishing and are picked up on the next load after
   * publishing; there is no mid-playback update mechanism — within a single
   * playback the definition stays fixed, state changes occur only inside
   * that playback and reset on replay, so no state continuation across a
   * mid-playback definition change needs to be handled. Revisit if a mid-
   * playback update mechanism is introduced (architecture issue A20-4).
   */
  data: Record<string, unknown>;
}

const keyById = new Map<string, string>();
const idByKey = new Map<string, string>();
const entryByKey = new Map<string, CatalogEntry>();
const mediaByKey = new Map<string, Record<string, CatalogMediaValue>>();
let heldEntries: readonly CatalogEntry[] = [];

export function setCatalogEntries(entries: readonly CatalogEntry[]): void {
  keyById.clear();
  idByKey.clear();
  entryByKey.clear();
  mediaByKey.clear();
  heldEntries = entries;
  for (const entry of entries) {
    keyById.set(entry.id, entry.key);
    idByKey.set(entry.key, entry.id);
    entryByKey.set(entry.key, entry);
    mediaByKey.set(entry.key, entry.media);
  }
}

/** The whole catalog item for a key, data included. An
 *  unknown key is a data error and throws naming the key,
 *  like every lookup here. */
export function catalogEntryOf(key: string): CatalogEntry {
  const entry = entryByKey.get(key);
  if (!entry) throw new Error(`unknown catalog key "${key}"`);
  return entry;
}

/** Every held catalog entry, in load order — the scan surface
 *  for derivations that resolve by a data field rather than
 *  by key (e.g. a zhuyin glyph). */
export function catalogEntries(): readonly CatalogEntry[] {
  return heldEntries;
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

/** The kind of the item an id names, or null when no such
 *  item is held — the non-throwing lookup the validation
 *  module's injected kind lookup is assembled from
 *  (US-114 T01). */
export function catalogKindOf(id: string): string | null {
  const key = keyById.get(id);
  if (!key) return null;
  return entryByKey.get(key)?.kind ?? null;
}

export function catalogIdOf(key: string): string {
  const id = idByKey.get(key);
  if (!id) throw new Error(`unknown catalog key "${key}"`);
  return id;
}

function catalogMediaValue(key: string, name: string): CatalogMediaValue {
  const media = mediaByKey.get(key);
  if (!media) throw new Error(`unknown catalog key "${key}"`);
  const value = media[name];
  if (!value) {
    throw new Error(`catalog item "${key}" has no media "${name}"`);
  }
  return value;
}

/** Media URL for one named media of a catalog item, as a
 *  root-relative path on the backend origin (the API is
 *  same-origin, like the endpoints in api/endpoints). An unknown
 *  key or media name is a data error and throws naming both —
 *  no fallback picture or silent empty source. */
export function catalogMediaUrl(key: string, name: string): string {
  const path = catalogMediaValue(key, name).url;
  return path.startsWith("/") ? path : `/${path}`;
}

/** Label of one named media of a catalog item — the media's own
 *  description (US-079 D08), or null when nobody wrote one.
 *  Unknown keys and names throw exactly like catalogMediaUrl:
 *  asking about media that does not exist is a data error, while
 *  an existing media without a label is a normal state. */
export function catalogMediaLabel(key: string, name: string): string | null {
  return catalogMediaValue(key, name).label;
}

/** Whether a catalog item carries a media under the name — the
 *  existence check behind script validation (US-079 T05), where
 *  an unknown key simply means "not there", not an error. */
export function catalogHasMedia(key: string, name: string): boolean {
  return mediaByKey.get(key)?.[name] !== undefined;
}

/** Keys of catalog items that carry a picture (an "image"
 *  media), backgrounds excluded — the known-picture list script
 *  validation checks layered picture ids against (US-079 T05). */
export function catalogPictureKeys(): string[] {
  return heldEntries
    .filter((entry) => entry.kind !== "background" && entry.media.image)
    .map((entry) => entry.key);
}

/** Keys of background items that carry a picture — the
 *  known-background list script validation checks layered
 *  background ids against (US-079 T05). */
export function catalogBackgroundKeys(): string[] {
  return heldEntries
    .filter((entry) => entry.kind === "background" && entry.media.image)
    .map((entry) => entry.key);
}
