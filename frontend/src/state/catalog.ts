/**
 * Catalog catalog: the backend catalog table served by
 * GET /api/v1/catalog, loaded once at startup (config store)
 * before any page renders. It resolves script UUIDs to stable
 * catalog keys; picture registries key on the key, so the
 * frontend never copies UUIDs. An unknown id is a data error and
 * throws naming the id — no silent fallback picture.
 */
export interface CatalogEntry {
  id: string;
  key: string;
  kind: string;
  name: string;
}

const keyById = new Map<string, string>();
const idByKey = new Map<string, string>();

export function setCatalogEntries(entries: readonly CatalogEntry[]): void {
  keyById.clear();
  idByKey.clear();
  for (const entry of entries) {
    keyById.set(entry.id, entry.key);
    idByKey.set(entry.key, entry.id);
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
