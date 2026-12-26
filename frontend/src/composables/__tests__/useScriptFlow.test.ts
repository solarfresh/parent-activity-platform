import { describe, expect, it } from "vitest";

import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { validateScript } from "@/composables/useScriptFlow";
import type { ScriptData } from "@/interfaces/flow";
import {
  backgroundIds as backgroundCatalogIds,
  characterIds,
  propIds,
  stageModeIds,
} from "@/composables/__tests__/scriptFlowTestUtils";

import {
  makeFlow,
  play,
  snackLearningSituation as situation,
} from "./scriptFlowTestUtils";

/**
 * Flow resolution rules and load-time id validation (issue #54).
 * Per-situation playthroughs live in snackLearningSituationPlaythrough.test.ts
 * and parkLearningSituationPlaythrough.test.ts.
 */

/** Minimal synthetic script for resolution rules the seed situation
 *  does not exercise on its own. */
function syntheticScript(): ScriptData {
  return {
    id: "synthetic",
    title: "Synthetic",
    start: "a-choose",
    words: { ma: { word: "媽", symbols: ["ㄇ", "ㄚ"] } },
    derivations: [
      {
        recordAs: "product",
        fromRecord: "method",
        map: { bake: "egg-tart", chill: "milk-custard" },
        labels: { "egg-tart": "蛋塔", "milk-custard": "奶酪" },
      },
      // Second derivation feeds on the first one's outcome.
      {
        recordAs: "served",
        fromRecord: "product",
        map: { "egg-tart": "plated-egg-tart", "milk-custard": "plated-custard" },
        labels: {
          "plated-egg-tart": "擺好的蛋塔",
          "plated-custard": "擺好的奶酪",
        },
      },
    ],
    scenes: [
      {
        id: "only",
        backgroundId: backgroundCatalogIds.kitchen,
        stageMode: stageModeIds.warm,
        characters: [characterIds.rabbit],
        segments: [
          {
            id: "a-choose",
            type: "choice",
            speaker: characterIds.rabbit,
            prompt: "選做法",
            batchingStrategy: "all",
            recordAs: "method",
            prop: { id: propIds.mixingBowl },
            options: [
              {
                id: "bake",
                kind: "item",
                itemId: propIds.oven,
                name: "烤",
                text: "烤",
                next: "b-inherit",
              },
              {
                id: "chill",
                kind: "item",
                itemId: propIds.refrigerator,
                name: "冰",
                text: "冰",
                next: "b-inherit",
              },
            ],
          },
          {
            // No prop named: inherits the mixing bowl.
            id: "b-inherit",
            type: "line",
            speaker: characterIds.rabbit,
            text: "變成{product}，{served}！",
            next: "c-clear",
          },
          {
            // prop: null clears the centre stage.
            id: "c-clear",
            type: "line",
            speaker: characterIds.rabbit,
            text: "收起來了。",
            prop: null,
            next: "d-end",
          },
          {
            id: "d-end",
            type: "ending",
            speaker: characterIds.rabbit,
            text: "結束。",
          },
        ],
      },
    ],
  };
}

describe("resolution rules", () => {
  it("chains derivations and fills their labels into placeholders", () => {
    const run = play(syntheticScript(), { method: "bake" });
    expect(run.flow.records.value.product).toBe("egg-tart");
    expect(run.flow.records.value.served).toBe("plated-egg-tart");
    expect(run.bubbleBySegment.get("b-inherit")).toBe(
      "變成蛋塔，擺好的蛋塔！",
    );
  });

  it("inherits the centre prop when a segment names none, clears on null", () => {
    const run = play(syntheticScript(), { method: "chill" });
    expect(run.propBySegment.get("a-choose")?.id).toBe(propIds.mixingBowl);
    expect(run.propBySegment.get("b-inherit")?.id).toBe(propIds.mixingBowl);
    expect(run.propBySegment.get("c-clear")).toBeNull();
    expect(run.propBySegment.get("d-end")).toBeNull();
  });
});

describe("load-time validation", () => {
  function load(script: ScriptData) {
    return () => makeFlow(script).unmount();
  }

  it("rejects an unknown practice word id, naming it", () => {
    const script = syntheticScript();
    script.scenes[0].segments.splice(1, 0, {
      id: "x-practice",
      type: "practice",
      speaker: characterIds.rabbit,
      prompt: "滑",
      word: { wordId: "no-such-word" },
      mode: "demo",
      next: "b-inherit",
    });
    expect(load(script)).toThrow(/no-such-word/);
  });

  it("rejects an unknown option itemId, naming it", () => {
    const script = syntheticScript();
    const choice = script.scenes[0].segments[0];
    if (choice.type === "choice") {
      const firstOption = choice.options[0];
      if (firstOption.kind === "item") {
        firstOption.itemId = "no-such-picture";
      }
    }
    expect(load(script)).toThrow(/no-such-picture/);
  });

  it("rejects a jump to an unknown segment, naming it", () => {
    const script = syntheticScript();
    const line = script.scenes[0].segments[1];
    if (line.type === "line") line.next = "no-such-segment";
    expect(load(script)).toThrow(/no-such-segment/);
  });

  it("rejects an unknown backgroundId, naming it", () => {
    const script = syntheticScript();
    script.scenes[0].backgroundId = "no-such-background";
    expect(load(script)).toThrow(/no-such-background/);
  });

  // App validates before mounting (candidate 3), so the exported
  // validateScript is called directly, not only through the flow.
  it("accepts the seed situation when called directly", () => {
    expect(() =>
      validateScript(situation, propPictureIds, sceneBackgroundIds),
    ).not.toThrow();
  });

  it("rejects an unknown option itemId when called directly", () => {
    const script = syntheticScript();
    const choice = script.scenes[0].segments[0];
    if (choice.type === "choice") {
      const firstOption = choice.options[0];
      if (firstOption.kind === "item") {
        firstOption.itemId = "no-such-picture";
      }
    }
    expect(() =>
      validateScript(script, propPictureIds, sceneBackgroundIds),
    ).toThrow(/no-such-picture/);
  });

  it("lists every problem at once for the load-error screen", () => {
    const script = syntheticScript();
    script.scenes[0].backgroundId = "no-such-background";
    const choice = script.scenes[0].segments[0];
    if (choice.type === "choice") {
      const firstOption = choice.options[0];
      if (firstOption.kind === "item") {
        firstOption.itemId = "no-such-picture";
      }
    }
    let message = "";
    try {
      validateScript(script, propPictureIds, sceneBackgroundIds);
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    expect(message).toContain("no-such-background");
    expect(message).toContain("no-such-picture");
  });

  it("rejects a duplicate segment id, naming it", () => {
    const script = syntheticScript();
    script.scenes[0].segments.push({
      id: "b-inherit",
      type: "line",
      speaker: characterIds.rabbit,
      text: "重複。",
      next: "d-end",
    });
    expect(load(script)).toThrow(/duplicate segment id "b-inherit"/);
  });
});
