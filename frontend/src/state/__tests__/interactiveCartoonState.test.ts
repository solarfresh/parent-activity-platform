import { describe, expect, it } from "vitest";

import {
  getSceneBackground,
  sceneBackgroundIds,
} from "@/components/organisms/scene/sceneBackgrounds";
import type { ScriptScene } from "@/interfaces/flow";
import { backgroundIds, characterIds, stageModeIds } from "@/composables/__tests__/scriptFlowTestUtils";
import { backgroundKeys } from "@/constants/vocabularyKeys";
import {
  fillRecord,
  rabbitAppearance,
  sceneBackgroundKey,
  sceneStageMode,
} from "@/state/interactiveCartoonState";

/**
 * Pure state-mapping tests (issue #54): placeholder filling and
 * the vocabulary-to-prop mappings the assembly page relies on.
 * Playthrough-level coverage lives in useScriptFlow.test.ts.
 */

describe("fillRecord", () => {
  it("fills placeholders with the declared label when one is tracked", () => {
    expect(
      fillRecord(
        "你想要{want}，變成{product}了！",
        { want: "egg-tart", product: "milk-custard" },
        { want: "蛋塔", product: "奶酪" },
      ),
    ).toBe("你想要蛋塔，變成奶酪了！");
  });

  it("falls back to the raw record value without a label", () => {
    expect(fillRecord("選了{method}", { method: "bake" })).toBe("選了bake");
  });

  it("fills an unset record with empty text, never a raw placeholder", () => {
    expect(fillRecord("配{drink}。", {})).toBe("配。");
  });
});

describe("sceneStageMode", () => {
  const scene = (stageMode: string): ScriptScene => ({
    id: "s",
    backgroundId: backgroundIds.kitchen,
    stageMode,
    characters: [characterIds.rabbit],
    segments: [],
  });

  it("passes the known stage modes through", () => {
    expect(sceneStageMode(scene(stageModeIds.warm))).toBe("warm");
    expect(sceneStageMode(scene(stageModeIds.cool))).toBe("cool");
    expect(sceneStageMode(scene(stageModeIds.magic))).toBe("magic");
    expect(sceneStageMode(scene(stageModeIds.garden))).toBe("garden");
  });

  it("keeps the warm kitchen for unknown modes and no scene", () => {
    expect(sceneStageMode(scene("underwater"))).toBe("warm");
    expect(sceneStageMode(null)).toBe("warm");
  });
});

describe("rabbitAppearance", () => {
  it("maps the appearance record to the outfit", () => {
    expect(rabbitAppearance({ appearance: "dress" })).toEqual({
      outfit: "dress",
    });
  });

  it("keeps the default outfit for missing or unknown values", () => {
    expect(rabbitAppearance({})).toEqual({});
    expect(rabbitAppearance({ appearance: "spacesuit" })).toEqual({});
  });
});

describe("sceneBackgroundKey and the background registry", () => {
  const scene = (backgroundId: string): ScriptScene => ({
    id: "s",
    backgroundId,
    stageMode: stageModeIds.warm,
    characters: [characterIds.rabbit],
    segments: [],
  });

  it("resolves kitchen and garden to distinct registered backgrounds", () => {
    expect(sceneBackgroundKey(scene(backgroundIds.kitchen))).toBe(backgroundKeys.kitchen);
    expect(sceneBackgroundKey(scene(backgroundIds.garden))).toBe(backgroundKeys.garden);
    expect(sceneBackgroundIds).toEqual([
      backgroundKeys.kitchen,
      backgroundKeys.garden,
      backgroundKeys.park,
    ]);
    const kitchen = getSceneBackground(backgroundKeys.kitchen);
    const garden = getSceneBackground(backgroundKeys.garden);
    expect(kitchen?.label).toBe("廚房");
    expect(garden?.label).toBe("花園");
    expect(kitchen?.component).toBeDefined();
    expect(garden?.component).toBeDefined();
    expect(garden?.component).not.toBe(kitchen?.component);
    const park = getSceneBackground(backgroundKeys.park);
    expect(park?.label).toBe("公園");
    expect(park?.component).toBeDefined();
    expect(park?.component).not.toBe(garden?.component);
  });

  it("shows the kitchen before a scene is entered", () => {
    expect(sceneBackgroundKey(null)).toBe(backgroundKeys.kitchen);
  });

  it("passes unknown ids through for validation, never a fallback", () => {
    expect(sceneBackgroundKey(scene("underwater"))).toBe("underwater");
    expect(getSceneBackground("underwater")).toBeUndefined();
  });
});
