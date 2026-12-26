import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import type { CatalogMediaValue } from "@/state/catalog";

/**
 * Seed media for tests (US-079 T05): build each catalog item's
 * media map from the real import package — the files under
 * backend/materials/data/media/<key>/<name>.<ext> plus the
 * labels in its labels.json — so tests see the same media the
 * catalog API serves after an import. URLs are stand-ins with
 * the served shape (the content-hash segment is a fixed word);
 * labels are the real ones.
 */
export function seedMediaByKey(
  mediaDir: string,
): Map<string, Record<string, CatalogMediaValue>> {
  const labels = JSON.parse(
    readFileSync(join(mediaDir, "labels.json"), "utf-8"),
  ) as Record<string, string>;
  const byKey = new Map<string, Record<string, CatalogMediaValue>>();
  for (const key of readdirSync(mediaDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)) {
    const media: Record<string, CatalogMediaValue> = {};
    for (const file of readdirSync(join(mediaDir, key))) {
      const dot = file.lastIndexOf(".");
      if (dot < 1) continue;
      const name = file.slice(0, dot);
      const extension = file.slice(dot + 1);
      media[name] = {
        url: `media/catalog/${key}/${name}/test.${extension}`,
        label: labels[`${key}/${name}`] ?? null,
      };
    }
    byKey.set(key, media);
  }
  return byKey;
}
