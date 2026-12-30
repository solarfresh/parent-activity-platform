import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { createRenderer, defineComponent, h } from "vue";

import { seedMediaByKey } from "@/__tests__/seedMedia";

import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { useScriptFlow } from "@/composables/useScriptFlow";
import { setCatalogEntries } from "@/state/catalog";
import type {
  ResolvedProp,
  ScriptData,
  UseScriptFlowReturn,
} from "@/interfaces/flow";
import {
  bubbleText,
  sceneBackgroundKey,
  sceneStageMode,
} from "@/state/interactiveCartoonState";

/**
 * Shared helpers for the per-situation playthrough tests and the
 * flow resolution/validation tests. The seed situation documents are
 * the same ones the backend imports and the player fetches through
 * the API, so playthroughs guard the real script data.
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
  situations: { script: ScriptData }[];
  catalog: {
    id: string;
    key: string;
    kind: string;
    name: string;
    data: Record<string, unknown>;
  }[];
};

// Tests resolve script catalog ids through the real seed
// catalog, exactly like the app does through the catalog API.
// Media comes from the seed import package, mirroring what the
// API serves after an import (US-079 T05).
const mediaByKey = seedMediaByKey(
  fileURLToPath(
    new URL("../../../../backend/materials/data/media", import.meta.url),
  ),
);
setCatalogEntries(
  seed.catalog.map((item) => ({
    ...item,
    media: mediaByKey.get(item.key) ?? {},
  })),
);
const seedIdByKey = new Map(seed.catalog.map((item) => [item.key, item.id]));
function seedId(key: string): string {
  const id = seedIdByKey.get(key);
  if (!id) throw new Error(`seed catalog has no key "${key}"`);
  return id;
}

/** Seed catalog UUIDs by the member names the old frontend
 *  constants used, for tests that build or assert script data. */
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
export const stageModeIds = {
  warm: seedId("stage-warm"),
  cool: seedId("stage-cool"),
  magic: seedId("stage-magic"),
  garden: seedId("stage-garden"),
};
export const effectIds = {
  slogan: seedId("effect-chant"),
  hearts: seedId("effect-hearts"),
  confetti: seedId("effect-confetti"),
  snow: seedId("effect-snow"),
  heat: seedId("effect-steam"),
};
export const actionIds = {
  stirring: seedId("action-stir"),
  happy: seedId("action-happy"),
  eating: seedId("action-eat"),
  waving: seedId("action-wave"),
  pointing: seedId("action-point"),
  receiving: seedId("action-catch"),
  clapping: seedId("action-clap"),
  sitting: seedId("action-sit"),
  coveringEars: seedId("action-cover-ears"),
  tired: seedId("action-tired"),
};
export const propIds = {
  eggTart: seedId("prop-egg-tart"),
  symbolCardBox: seedId("prop-symbol-card-box"),
  milkCustard: seedId("prop-panna-cotta"),
  oven: seedId("prop-oven"),
  refrigerator: seedId("prop-fridge"),
  strawberrySauce: seedId("prop-strawberry-sauce"),
  caramelSauce: seedId("prop-caramel-sauce"),
  milk: seedId("prop-milk"),
  juice: seedId("prop-juice"),
  outfitApron: seedId("prop-apron"),
  outfitDress: seedId("prop-pink-dress"),
  outfitOveralls: seedId("prop-overalls"),
  barleyTea: seedId("prop-barley-tea"),
  blackTea: seedId("prop-black-tea"),
  mixingBowl: seedId("prop-mixing-bowl"),
  dome: seedId("prop-lid"),
  plate: seedId("prop-plate"),
  rabbit: seedId("prop-rabbit"),
  snack: seedId("prop-snack"),
  platedSnack: seedId("prop-snack-plated"),
  ball: seedId("prop-ball"),
  grabBall: seedId("prop-run-in-grab-ball"),
  waveHand: seedId("prop-wave-wait"),
  shout: seedId("prop-shout-stop"),
  ask: seedId("prop-ask"),
  walkAway: seedId("prop-turn-away"),
  ignore: seedId("prop-ignore-her"),
  greetMove: seedId("prop-greet-move"),
  hideBall: seedId("prop-hide-ball"),
  keepThrow: seedId("prop-keep-throwing"),
  shoutWake: seedId("prop-shout-wake"),
  sitTogether: seedId("prop-sit-with-her"),
  outfitHeart: seedId("prop-red-heart-shirt"),
  outfitStar: seedId("prop-blue-star-shirt"),
};
export const zhuyinCardIds = {
  blank: seedId("prop-blank-card"),
  cup: seedId("prop-zhuyin-card-cup"),
  door: seedId("prop-zhuyin-card-door"),
  sprout: seedId("prop-zhuyin-card-sprout"),
};
export const snackLearningSituation = seed.situations[0].script;
export const parkLearningSituation = seed.situations[1].script;

export interface Playthrough {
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
export function makeFlow(script: ScriptData): {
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
export function play(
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
    backgroundIds.add(sceneBackgroundKey(flow.scene.value));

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

