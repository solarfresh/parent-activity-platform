import { beforeEach, describe, expect, it } from "vitest";

import type { SceneLayer, ScriptScene } from "@/interfaces/flow";
import type { CatalogEntry } from "@/state/catalog";
import { setCatalogEntries } from "@/state/catalog";
import { layerHeight } from "@/services/layerHeight";

/**
 * Presented layer height (A20 / US-109 T03): a written height
 * presents as-is; a missing one derives from the item's
 * baseHeight times the scene's framingScale, and every missing
 * input is a named error — there is no default height.
 */

function entry(
  key: string,
  data: Record<string, unknown>,
): CatalogEntry {
  return { id: `id-${key}`, key, kind: "prop", name: key, media: {}, data };
}

const SCENE: ScriptScene = {
  id: "classroom",
  backgroundId: "bg-1",
  stageMode: "mode-1",
  characters: [],
  framingScale: 0.44,
  segments: [],
};

function layer(partial: Partial<SceneLayer>): SceneLayer {
  return { kind: "picture", id: "id-prop-block", x: 50, y: 50, ...partial };
}

describe("layerHeight", () => {
  beforeEach(() => {
    setCatalogEntries([
      entry("prop-block", { baseHeight: 100 }),
      entry("prop-plain", {}),
      entry("prop-bad", { baseHeight: -5 }),
    ]);
  });

  it("a written height presents as-is, no derivation consulted", () => {
    expect(layerHeight(SCENE, layer({ height: 44 }))).toBe(44);
    expect(
      layerHeight({ ...SCENE, framingScale: undefined }, layer({ height: 30 })),
    ).toBe(30);
  });

  it("a missing height derives baseHeight × framingScale", () => {
    expect(layerHeight(SCENE, layer({}))).toBe(44);
    expect(layerHeight({ ...SCENE, framingScale: 0.5 }, layer({}))).toBe(50);
  });

  it("a non-positive written height is a named error", () => {
    expect(() => layerHeight(SCENE, layer({ height: 0 }))).toThrow(
      /layer id-prop-block height must be a positive number/,
    );
  });

  it("derivation without a framingScale is a named error", () => {
    expect(() =>
      layerHeight({ ...SCENE, framingScale: undefined }, layer({})),
    ).toThrow(/no framingScale to derive/);
  });

  it("derivation from an item without baseHeight is a named error", () => {
    expect(() =>
      layerHeight(SCENE, layer({ id: "id-prop-plain" })),
    ).toThrow(/prop-plain carries no baseHeight/);
    expect(() => layerHeight(SCENE, layer({ id: "id-prop-bad" }))).toThrow(
      /prop-bad carries no baseHeight/,
    );
  });
});
