import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import "@/__tests__/seedCatalog";
import { propPictureIds } from "@/components/molecules/props/propPictures";
import {
  layerBackgrounds,
  layerPictures,
} from "@/components/organisms/scene/layerPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { validateScript } from "@/composables/useScriptFlow";
import type { ScriptData } from "@/interfaces/flow";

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
  situations: { id: string; formatVersion: string; script: ScriptData }[];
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

  it("every seed script passes the player's load-time validation", () => {
    // Same known-id lists as useSituationScriptQuery: a seed
    // script the loader would reject must fail here, not on the
    // owner's machine (US-069 S2 anchor cards are layered
    // pictures, not component props).
    for (const situation of seed.situations) {
      expect(() =>
        validateScript(
          situation.script,
          [...propPictureIds, ...Object.keys(layerPictures)],
          [...sceneBackgroundIds, ...Object.keys(layerBackgrounds)],
        ),
      ).not.toThrow();
    }
  });
});
