import { readFileSync } from "node:fs";

import { createRenderer, defineComponent, h } from "vue";

import { describe, expect, it } from "vitest";

import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import {
  backgroundIds as backgroundVocabularyIds,
  characterIds,
  propIds,
  stageModeIds,
} from "@/vocabularyIds";
import {
  useScriptFlow,
  validateScript,
} from "@/composables/useScriptFlow";
import type {
  ResolvedProp,
  ScriptData,
  UseScriptFlowReturn,
} from "@/interfaces/flow";
import {
  bubbleText,
  rabbitAppearance,
  sceneBackgroundId,
  sceneStageMode,
} from "@/state/interactiveCartoonState";

/**
 * Flow-layer tests (issue #54), settled from the temporary harnesses
 * used during R2b/R5 delivery. The seed episode document is the
 * same one the backend imports and the player fetches through the
 * API, so these tests guard the real script data as well as the
 * flow resolution rules: record-mapped practice words, declared
 * derivations, placeholder labels, centre-prop inheritance, scene
 * state, and load-time id validation.
 */

const seed = JSON.parse(
  readFileSync(
    new URL(
      "../../../../backend/materials/data/episodes.json",
      import.meta.url,
    ),
    "utf-8",
  ),
) as { episodes: { script: ScriptData }[] };
const episode = seed.episodes[0].script;
const parkEpisode = seed.episodes[1].script;

interface Playthrough {
  flow: UseScriptFlowReturn;
  /** Segment ids in the order they became current. */
  visited: string[];
  /** Practised word per practice segment, in order. */
  practiceWords: string[];
  /** Bubble text per segment id, placeholders already filled. */
  bubbleBySegment: Map<string, string>;
  /** Centre prop per segment id (null = empty centre stage). */
  propBySegment: Map<string, ResolvedProp | null>;
  /** Stage modes seen across the playthrough. */
  stageModes: Set<string>;
  /** Background ids seen across the playthrough. */
  backgroundIds: Set<string>;
}

/** Create the flow inside a component setup (it registers an
 *  onBeforeUnmount cleanup), mounted on a no-op renderer so the
 *  tests need no DOM. Returns the flow and an unmount function. */
function makeFlow(script: ScriptData): {
  flow: UseScriptFlowReturn;
  unmount: () => void;
} {
  const renderer = createRenderer({
    patchProp() {},
    insert() {},
    remove() {},
    createElement: () => ({}),
    createText: () => ({}),
    createComment: () => ({}),
    setText() {},
    setElementText() {},
    parentNode: () => null,
    nextSibling: () => null,
    querySelector: () => null,
    setScopeId() {},
    cloneNode: (node: unknown) => node,
    insertStaticContent: () => [{}, {}],
  } as unknown as Parameters<typeof createRenderer>[0]);
  let flow!: UseScriptFlowReturn;
  let setupError: unknown;
  const app = renderer.createApp(
    defineComponent({
      setup() {
        try {
          flow = useScriptFlow({
            script,
            knownPictureIds: propPictureIds,
            knownBackgroundIds: sceneBackgroundIds,
          });
        } catch (error) {
          // Load-time validation throws here; rethrow after mount
          // so tests see the original error, not a Vue warning.
          setupError = error;
        }
        return () => h("div");
      },
    }),
  );
  app.mount({} as never);
  if (setupError) throw setupError;
  return { flow, unmount: () => app.unmount() };
}

/** Play a script to the end, answering each choice from `choices`
 *  (record key -> option id) and confirming every practice round
 *  the way the co-viewing parent does. */
function play(
  script: ScriptData,
  choices: Record<string, string>,
): Playthrough {
  const { flow, unmount } = makeFlow(script);
  const visited: string[] = [];
  const practiceWords: string[] = [];
  const bubbleBySegment = new Map<string, string>();
  const propBySegment = new Map<string, ResolvedProp | null>();
  const stageModes = new Set<string>();
  const backgroundIds = new Set<string>();

  flow.start();
  for (let guard = 0; guard < 200; guard += 1) {
    const segment = flow.current.value;
    if (!segment || flow.waitingFor.value === "ended") break;
    visited.push(segment.id);
    bubbleBySegment.set(
      segment.id,
      bubbleText(segment, flow.records.value, flow.recordLabels.value),
    );
    propBySegment.set(segment.id, flow.centreProp.value);
    stageModes.add(sceneStageMode(flow.scene.value));
    backgroundIds.add(sceneBackgroundId(flow.scene.value));

    switch (segment.type) {
      case "choice": {
        const optionId = choices[segment.recordAs];
        if (!optionId) {
          throw new Error(
            `no test choice for record "${segment.recordAs}" at ${segment.id}`,
          );
        }
        flow.select(optionId);
        break;
      }
      case "practice": {
        practiceWords.push(flow.practiceWord.value?.word ?? "<none>");
        if (flow.practicePhase.value === "demo") flow.speechDone();
        flow.press();
        flow.speechDone();
        break;
      }
      case "material": {
        flow.select(segment.items[0].id);
        flow.flightDone();
        break;
      }
      default:
        flow.speechDone();
    }
  }
  unmount();
  return {
    flow,
    visited,
    practiceWords,
    bubbleBySegment,
    propBySegment,
    stageModes,
    backgroundIds,
  };
}

const wantWord = { "egg-tart": "塔", "milk-custard": "奶" } as const;
const methodWord = { bake: "烤", chill: "冰" } as const;
const productOf = { bake: propIds.eggTart, chill: propIds.milkCustard } as const;
const guessOf = { bake: "egg-tart", chill: "milk-custard" } as const;
const productWord = { [propIds.eggTart]: "塔", [propIds.milkCustard]: "奶" } as const;

describe("seed episode playthroughs", () => {
  // Sauce, drink, and outfit vary across the four paths so both
  // variants of each record-mapped practice word are covered.
  const paths = [
    {
      want: "egg-tart",
      method: "bake",
      sauce: "strawberry",
      sauceWord: "莓",
      drink: "barley",
      drinkWord: "麥",
      appearance: "apron",
    },
    {
      want: "egg-tart",
      method: "chill",
      sauce: "caramel",
      sauceWord: "糖",
      drink: "black-tea",
      drinkWord: "紅",
      appearance: "dress",
    },
    {
      want: "milk-custard",
      method: "bake",
      sauce: "caramel",
      sauceWord: "糖",
      drink: "barley",
      drinkWord: "麥",
      appearance: "overalls",
    },
    {
      want: "milk-custard",
      method: "chill",
      sauce: "strawberry",
      sauceWord: "莓",
      drink: "black-tea",
      drinkWord: "紅",
      appearance: "apron",
    },
  ] as const;

  for (const path of paths) {
    it(`plays want=${path.want} method=${path.method} to the ending`, () => {
      const product = productOf[path.method];
      const run = play(episode, {
        appearance: path.appearance,
        want: path.want,
        method: path.method,
        guess: guessOf[path.method],
        sauce: path.sauce,
        drink: path.drink,
      });

      expect(run.flow.waitingFor.value).toBe("ended");
      expect(run.visited.at(-1)).toBe("s38-ending");

      // Nine practice rounds, each word following the record:
      // warm-up 媽, wanted snack, method, finished product, sauce,
      // plating 擺, drink, challenge product, challenge 媽.
      expect(run.practiceWords).toEqual([
        "媽",
        wantWord[path.want],
        methodWord[path.method],
        productWord[product],
        path.sauceWord,
        "擺",
        path.drinkWord,
        productWord[product],
        "媽",
      ]);

      // The finished product is derived from the method by the
      // script's derivation table, never hardcoded in the flow.
      expect(run.flow.records.value.product).toBe(product);

      // The appearance record drives the rabbit outfit (D11).
      expect(run.flow.records.value.appearance).toBe(path.appearance);
      expect(rabbitAppearance(run.flow.records.value)).toEqual({
        outfit: path.appearance,
      });

      // Stage modes: warm/magic/garden on every path; the cool
      // chilling scene only on the chill path.
      expect(run.stageModes).toContain("warm");
      expect(run.stageModes).toContain("magic");
      expect(run.stageModes).toContain("garden");
      expect(run.stageModes.has("cool")).toBe(path.method === "chill");

      // Backgrounds: the cooking scenes are the kitchen and the
      // ending scene is the garden (issue #56), on every path.
      expect(run.backgroundIds).toEqual(
        new Set([backgroundVocabularyIds.kitchen, backgroundVocabularyIds.garden]),
      );

      // Centre prop: the mixing bowl appears for stirring and is
      // inherited by the next segment, which names no prop.
      expect(run.propBySegment.get("s09-stir")?.id).toBe(propIds.mixingBowl);
      expect(run.propBySegment.get("s10-stir-done")?.id).toBe(
        propIds.mixingBowl,
      );
      // The reveal shows the finished snack, kind from the derived
      // product record.
      expect(run.propBySegment.get("s16-slogan")).toEqual({
        id: propIds.snack,
        params: { kind: product },
      });

      // Recap placeholders fill with the declared labels, and no
      // raw {key} survives into parent-facing text.
      const ending = run.bubbleBySegment.get("s38-ending") ?? "";
      expect(ending).not.toContain("{");
      expect(ending).toContain(product === propIds.eggTart ? "蛋塔" : "奶酪");
      const explain =
        run.bubbleBySegment.get("s18-explain-match") ??
        run.bubbleBySegment.get("s18-explain-transform") ??
        "";
      expect(explain).not.toContain("{");
      expect(explain).toContain(
        path.method === "bake" ? "倒進塔皮烤" : "倒進杯子冰",
      );
    });
  }
});

describe("park episode playthroughs", () => {
  const base = { appearance: "heart", clap1: "clap", clap2: "clap", clap3: "clap", clap4: "clap", clap5: "clap", goodbye: "wave" };
  const paths = [
    { watchReaction: "grab", joinReaction: "take", catReaction: "ignore", restReaction: "keep", trace: "慢慢來喔" },
    { watchReaction: "shout", joinReaction: "away", catReaction: "hide", restReaction: "shout", trace: "小小聲就好" },
    { watchReaction: "wave", joinReaction: "ask", catReaction: "greet", restReaction: "sit", trace: "謝謝你陪我" },
  ] as const;
  for (const path of paths) {
    it(`plays watch=${path.watchReaction} join=${path.joinReaction} cat=${path.catReaction} rest=${path.restReaction} to ending`, () => {
      const run = play(parkEpisode, { ...base, ...path });
      expect(run.flow.waitingFor.value).toBe("ended");
      expect(run.visited.at(-1)).toBe("p71-ending");
      expect(run.backgroundIds).toEqual(new Set([backgroundVocabularyIds.park]));
      expect(run.propBySegment.get("p06-bear-wall")?.id).toBe(propIds.ball);
      const allText = [...run.bubbleBySegment.values()].join("");
      expect(allText).toContain(path.trace);
      expect(allText).toContain("先看一看，再問一問；朋友累了，陪他休息");
      // Clap/count participation ran five times.
      expect(run.visited.filter((id) => id.includes("-count-"))).toHaveLength(5);
    });
  }
  it("validates park episode pictures and background", () => {
    expect(() => validateScript(parkEpisode, propPictureIds, sceneBackgroundIds)).not.toThrow();
  });
});

/** Minimal synthetic script for resolution rules the seed episode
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
        backgroundId: backgroundVocabularyIds.kitchen,
        stageMode: stageModeIds.warm,
        characters: [characterIds.rabbit],
        segments: [
          {
            id: "a-choose",
            type: "choice",
            speaker: characterIds.rabbit,
            prompt: "選做法",
            recordAs: "method",
            prop: { id: propIds.mixingBowl },
            options: [
              {
                id: "bake",
                pictureId: propIds.oven,
                name: "烤",
                next: "b-inherit",
              },
              {
                id: "chill",
                pictureId: propIds.refrigerator,
                name: "冰",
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

  it("rejects an unknown option pictureId, naming it", () => {
    const script = syntheticScript();
    const choice = script.scenes[0].segments[0];
    if (choice.type === "choice") {
      choice.options[0].pictureId = "no-such-picture";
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
  it("accepts the seed episode when called directly", () => {
    expect(() =>
      validateScript(episode, propPictureIds, sceneBackgroundIds),
    ).not.toThrow();
  });

  it("rejects an unknown option pictureId when called directly", () => {
    const script = syntheticScript();
    const choice = script.scenes[0].segments[0];
    if (choice.type === "choice") {
      choice.options[0].pictureId = "no-such-picture";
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
      choice.options[0].pictureId = "no-such-picture";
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
