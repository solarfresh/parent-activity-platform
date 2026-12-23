import { describe, expect, it } from "vitest";

import { backgroundKeys as backgroundVocabularyIds } from "@/constants/vocabularyKeys";
import { propIds } from "@/composables/__tests__/scriptFlowTestUtils";
import { rabbitAppearance } from "@/state/interactiveCartoonState";

import { play, snackLearningSituation as situation } from "./scriptFlowTestUtils";

/** Snack (zhuyin) situation playthroughs: four want/method paths. */

const wantWord = { "egg-tart": "塔", "milk-custard": "奶" } as const;
const methodWord = { bake: "烤", chill: "冰" } as const;
const productOf = { bake: propIds.eggTart, chill: propIds.milkCustard } as const;
const guessOf = { bake: "egg-tart", chill: "milk-custard" } as const;
const productWord = { [propIds.eggTart]: "塔", [propIds.milkCustard]: "奶" } as const;

describe("seed situation playthroughs", () => {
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
      const run = play(situation, {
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

