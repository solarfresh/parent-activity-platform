import { beforeEach, describe, expect, it } from "vitest";

import {
  catalogEntries,
  catalogEntryOf,
  setCatalogEntries,
} from "@/state/catalog";
import type { CatalogEntry } from "@/state/catalog";

/**
 * Whole-item access (US-087 T02, D07): the catalog query
 * surface returns the full item for a key, data included;
 * derivations read the data fields they need off the item.
 */
const entries: CatalogEntry[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    key: "prop-zhuyin-card-cup",
    kind: "prop",
    name: "杯子卡",
    media: {},
    data: { zhuyin: { glyph: "ㄅ" } },
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    key: "prop-cup",
    kind: "prop",
    name: "杯子",
    media: {},
    data: {},
  },
];

describe("catalog entry access", () => {
  beforeEach(() => {
    setCatalogEntries(entries);
  });

  it("returns the whole item for a key, data included", () => {
    expect(catalogEntryOf("prop-zhuyin-card-cup")).toEqual(entries[0]);
    expect(catalogEntryOf("prop-zhuyin-card-cup").data).toEqual({
      zhuyin: { glyph: "ㄅ" },
    });
  });

  it("throws naming the key for an unknown key", () => {
    expect(() => catalogEntryOf("no-such-key")).toThrow(
      'unknown catalog key "no-such-key"',
    );
  });

  it("returns every held entry in load order", () => {
    expect(catalogEntries()).toEqual(entries);
  });
});
