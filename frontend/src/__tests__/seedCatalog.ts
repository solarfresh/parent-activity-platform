import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { setCatalogEntries } from "@/state/catalog";

/**
 * Seed catalog catalog for DOM-environment tests (the flow
 * test utils read the same file through import.meta.url, which
 * jsdom rewrites). Sets the catalog from the real seed and
 * exports seed UUIDs by the member names tests use.
 */
const seed = JSON.parse(
  readFileSync(
    resolve(process.cwd(), "../backend/materials/data/situations.json"),
    "utf-8",
  ),
) as {
  catalog: { id: string; key: string; kind: string; name: string }[];
};

// Seed JSON predates catalog media; entries carry an empty
// media set, as an API item without media files would.
setCatalogEntries(seed.catalog.map((item) => ({ ...item, media: {} })));
const byKey = new Map(seed.catalog.map((item) => [item.key, item.id]));
function seedId(key: string): string {
  const id = byKey.get(key);
  if (!id) throw new Error(`seed catalog has no key "${key}"`);
  return id;
}

export const characterIds = {
  rabbit: seedId("character-buzto"),
  mother: seedId("character-rabbit-mom"),
  bear: seedId("character-bear"),
  cat: seedId("character-mimi"),
};
export const backgroundIds = {
  kitchen: seedId("background-kitchen"),
  garden: seedId("background-garden"),
  park: seedId("background-park"),
  courtyardTree: seedId("background-courtyard-tree"),
};
export const propIds = {
  symbolCardBox: seedId("prop-symbol-card-box"),
};
export const zhuyinCardIds = {
  blank: seedId("prop-blank-card"),
  cup: seedId("prop-zhuyin-card-cup"),
  door: seedId("prop-zhuyin-card-door"),
  sprout: seedId("prop-zhuyin-card-sprout"),
};
