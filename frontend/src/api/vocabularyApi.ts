import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { CodedError } from "@/api/errors";
import type { VocabularyEntry } from "@/state/vocabularyCatalog";

/**
 * Vocabulary catalog API: the backend vocabulary table (id, key,
 * kind, name) the frontend binds pictures by key. Loaded once at
 * startup alongside the runtime config; a malformed payload is a
 * contract break and rejects instead of resolving ids wrongly.
 */
export async function fetchVocabularyCatalog(): Promise<VocabularyEntry[]> {
  const payload = (await apiClient.get(endpoints.vocabulary)).data as {
    results?: unknown;
  };
  if (!Array.isArray(payload.results)) {
    throw new CodedError(
      "api.invalid-shape",
      "vocabulary catalog payload has no results array",
    );
  }
  return payload.results.map((raw, index) => {
    const item = raw as Partial<VocabularyEntry>;
    for (const field of ["id", "key", "kind", "name"] as const) {
      if (typeof item[field] !== "string" || !item[field]) {
        throw new CodedError(
          "api.invalid-shape",
          `vocabulary catalog item ${index} field "${field}" is not a non-empty string`,
        );
      }
    }
    return item as VocabularyEntry;
  });
}
