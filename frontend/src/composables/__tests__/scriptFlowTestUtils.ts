import { readFileSync } from "node:fs";

import { createRenderer, defineComponent, h } from "vue";

import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { useScriptFlow } from "@/composables/useScriptFlow";
import type {
  ResolvedProp,
  ScriptData,
  UseScriptFlowReturn,
} from "@/interfaces/flow";
import {
  bubbleText,
  sceneBackgroundId,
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
) as { situations: { script: ScriptData }[] };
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

