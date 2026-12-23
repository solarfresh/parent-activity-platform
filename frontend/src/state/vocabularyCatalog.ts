/**
 * Vocabulary catalog: the backend vocabulary table served by
 * GET /api/v1/vocabulary, loaded once at startup (config store)
 * before any page renders. It resolves script UUIDs to stable
 * vocabulary keys; picture registries key on the key, so the
 * frontend never copies UUIDs. An unknown id is a data error and
 * throws naming the id — no silent fallback picture.
 */
export interface VocabularyEntry {
  id: string;
  key: string;
  kind: string;
  name: string;
}

const keyById = new Map<string, string>();
const idByKey = new Map<string, string>();

export function setVocabularyCatalog(entries: readonly VocabularyEntry[]): void {
  keyById.clear();
  idByKey.clear();
  for (const entry of entries) {
    keyById.set(entry.id, entry.key);
    idByKey.set(entry.key, entry.id);
  }
}

export function vocabularyKeyOf(id: string): string {
  const key = keyById.get(id);
  if (!key) throw new Error(`unknown vocabulary id "${id}"`);
  return key;
}

/** Key for an id when one is registered, else the id itself
 *  (validation paths report the raw id in their message). */
export function vocabularyKeyOrSelf(id: string): string {
  return keyById.get(id) ?? id;
}

export function vocabularyIdOf(key: string): string {
  const id = idByKey.get(key);
  if (!id) throw new Error(`unknown vocabulary key "${key}"`);
  return id;
}
