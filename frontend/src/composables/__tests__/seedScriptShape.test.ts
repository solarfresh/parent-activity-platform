import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * T04c: the script document uses the same camelCase naming set as
 * the API and the flow interfaces (interfaces/flow.ts). The seed
 * envelope carries `formatVersion`, vocabulary kinds use
 * `stageMode`, and no key anywhere in the seed document is
 * snake_case. Record keys and option ids are values, not keys.
 */
const seed = JSON.parse(
  readFileSync(
    new URL(
      "../../../../backend/materials/data/situations.json",
      import.meta.url,
    ),
    "utf-8",
  ),
) as {
  vocabulary: { kind: string }[];
  situations: { formatVersion: string; script: unknown }[];
};

function snakeCaseKeys(node: unknown, found: string[] = []): string[] {
  if (Array.isArray(node)) {
    for (const value of node) snakeCaseKeys(value, found);
  } else if (node !== null && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      if (/^[a-z]+(_[a-z]+)+$/.test(key)) found.push(key);
      snakeCaseKeys(value, found);
    }
  }
  return found;
}

describe("seed script document shape (T04c)", () => {
  it("contains no snake_case keys", () => {
    expect(snakeCaseKeys(seed)).toEqual([]);
  });

  it("carries formatVersion on every situation envelope", () => {
    expect(seed.situations.map((situation) => situation.formatVersion)).toEqual([
      "1",
      "1",
      "1",
    ]);
  });

  it("uses the stageMode vocabulary kind", () => {
    const kinds = new Set(seed.vocabulary.map((item) => item.kind));
    expect(kinds.has("stageMode")).toBe(true);
    expect(kinds.has("stage_mode")).toBe(false);
  });
});
