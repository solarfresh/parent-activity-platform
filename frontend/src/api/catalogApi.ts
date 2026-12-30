import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { CodedError } from "@/api/errors";
import type { CatalogEntry } from "@/state/catalog";

/**
 * Catalog catalog API: the backend catalog table (id, key,
 * kind, name) the frontend binds pictures by key. Loaded once at
 * startup alongside the runtime config; a malformed payload is a
 * contract break and rejects instead of resolving ids wrongly.
 */
export async function fetchCatalogEntries(): Promise<CatalogEntry[]> {
  const payload = (await apiClient.get(endpoints.catalog)).data as {
    results?: unknown;
  };
  if (!Array.isArray(payload.results)) {
    throw new CodedError(
      "api.invalid-shape",
      "catalog catalog payload has no results array",
    );
  }
  return payload.results.map((raw, index) => {
    const item = raw as Partial<CatalogEntry>;
    for (const field of ["id", "key", "kind", "name"] as const) {
      if (typeof item[field] !== "string" || !item[field]) {
        throw new CodedError(
          "api.invalid-shape",
          `catalog catalog item ${index} field "${field}" is not a non-empty string`,
        );
      }
    }
    // Data (US-087): the item's free-form data object, which
    // the backend always sends (empty when the item carries
    // none). The entry point checks only that it is a plain
    // object — readable shape, per D09; what the fields inside
    // mean is each derivation's own check at the point of use,
    // and content correctness is the backend validator's job.
    if (
      typeof item.data !== "object" || item.data === null ||
      Array.isArray(item.data)
    ) {
      throw new CodedError(
        "api.invalid-shape",
        `catalog catalog item ${index} field "data" is not an object`,
      );
    }
    // Media (US-097, shape extended by US-079 D08): an object
    // from media name to {url, label} that the backend always
    // sends (empty when the item has no media; label is the
    // media's optional description, null when none). Anything
    // else is a contract break, like a malformed identity field.
    const media = item.media;
    if (
      typeof media !== "object" || media === null ||
      Array.isArray(media) ||
      Object.values(media).some((value) => {
        if (
          typeof value !== "object" || value === null ||
          Array.isArray(value)
        ) {
          return true;
        }
        const entry = value as { url?: unknown; label?: unknown };
        return (
          typeof entry.url !== "string" ||
          (entry.label !== null && typeof entry.label !== "string")
        );
      })
    ) {
      throw new CodedError(
        "api.invalid-shape",
        `catalog catalog item ${index} field "media" is not a name-to-{url, label} object`,
      );
    }
    return item as CatalogEntry;
  });
}
