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
import { zhuyinSymbolByCardKey } from "@/constants/zhuyinSymbols";
import type { ScriptData } from "@/interfaces/flow";
import { planZhuyinBatches } from "@/services/zhuyinBatches";
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";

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

  it("deals every pick-a-symbol batch onto distinct card slots", () => {
    // Card layers carry a fixed x, so the seed must place each
    // card at the slot its symbol deals into (29/50/71): when the
    // pool grew from the 3 trial cards to 37, the door kept its
    // trial slot (50, middle of ㄅㄇㄚ) while ㄆ dealt into the
    // same slot of the new first batch (ㄅㄆㄇ) — two cards
    // stacked exactly and only two showed.
    const situation = seed.situations.find((s) =>
      s.id.startsWith("519de1cb"),
    )!;
    const scene = situation.script.scenes.find(
      (s) => s.id === "courtyard-pick",
    )!;
    const segment = scene.segments.find((s) => s.id === "s2-pick")!;
    if (segment.type !== "choice") throw new Error("s2-pick not a choice");
    const symbols = segment.options
      .map((o) => zhuyinSymbolByCardKey.get(vocabularyKeyOrSelf(o.pictureId)))
      .filter((s) => s !== undefined);
    const layerX = new Map(
      (scene.layers ?? []).map((layer) => [layer.id, layer.x]),
    );
    for (const batch of planZhuyinBatches(symbols)) {
      const xs = batch.map((symbol) => {
        const option = segment.options.find(
          (o) => vocabularyKeyOrSelf(o.pictureId) === symbol.cardKey,
        )!;
        return layerX.get(option.pictureId);
      });
      expect(xs).toEqual([29, 50, 71].slice(0, batch.length));
    }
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
