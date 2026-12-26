import { computed, onBeforeUnmount, ref } from "vue";
import { catalogKeyOrSelf } from "@/state/catalog";

import {
  choiceOptionPictureId,
  resolvePracticeWord,
  type ChoiceOptionSegmentData,
  type ChoiceRecord,
  type NextTarget,
  type PracticePhase,
  type PropParamValue,
  type ResolvedEffect,
  type ResolvedProp,
  type ScriptData,
  type ScriptScene,
  type ScriptSegment,
  type UseScriptFlowOptions,
  type UseScriptFlowReturn,
  type WaitingSignal,
  type WordEntry,
} from "@/interfaces/flow";

/**
 * The player's state machine (T24). Owns the current segment, the
 * choice record, and the rhythm: advance only on events (voice
 * finished, action finished, flight finished, child selected,
 * parent confirmed), never on guessed time. Re-asking after no
 * response, retrying practice, and replaying a voice line are
 * callbacks handled here — script data stays a forward segment
 * list with no back-edges.
 *
 * Segment-level state is derived here (current segment, records,
 * waiting signal, practice phase, visible options); mapping that
 * state onto each component's props belongs to the assembling page.
 *
 * Resolution is centralised here (R2b, decided 2026-12-16): the
 * flow interprets script references against the choice record —
 * record-mapped practice words, prop and effect parameters,
 * placeholder labels, declared derivations, scene state, and
 * centre-prop inheritance — so components and the assembly page
 * only receive resolved state and later situations reuse the same
 * interpretation. Load-time validation rejects unknown word,
 * picture, and background ids explicitly instead of playing blank
 * or silently substituting another background.
 */

/** Every jump target a NextTarget names. */
function jumpTargets(target: NextTarget): string[] {
  return typeof target === "string"
    ? [target]
    : target.map((rule) => rule.next);
}

/** Load-time validation (R2b): a script referencing a word or
 *  picture the frontend cannot render fails loudly at load, with
 *  every problem listed, instead of silently playing blank. The
 *  backend import validation already guarantees DB catalog;
 *  this checks the frontend-renderable subset — the script word
 *  table and the propPictures registry ids the page passes in.
 *  Exported so App can validate before mounting the player and
 *  show the load-error screen instead of a blank page (candidate
 *  3); useScriptFlow still runs it as its own guard. */
export function validateScript(
  script: ScriptData,
  knownPictureIds?: readonly string[],
  knownBackgroundIds?: readonly string[],
): void {
  const problems: string[] = [];
  if (knownBackgroundIds) {
    const knownBackgrounds = new Set(knownBackgroundIds);
    for (const scene of script.scenes) {
      if (!knownBackgrounds.has(catalogKeyOrSelf(scene.backgroundId))) {
        problems.push(
          `scene "${scene.id}" references unknown background id "${scene.backgroundId}"`,
        );
      }
    }
  }
  const segmentIds = new Set<string>();
  for (const scene of script.scenes) {
    for (const segment of scene.segments) {
      if (segmentIds.has(segment.id)) {
        problems.push(`duplicate segment id "${segment.id}"`);
      }
      segmentIds.add(segment.id);
    }
  }
  if (!segmentIds.has(script.start)) {
    problems.push(`start segment "${script.start}" does not exist`);
  }
  const knownPictures = knownPictureIds
    ? new Set(knownPictureIds)
    : undefined;
  if (knownPictures) {
    // Practice pictures render since R4b, so word-table picture
    // ids are validated like option and centre-prop ids.
    for (const [wordId, entry] of Object.entries(script.words)) {
      if (entry.pictureId && !knownPictures.has(catalogKeyOrSelf(entry.pictureId))) {
        problems.push(
          `word "${wordId}" references unknown picture id "${entry.pictureId}"`,
        );
      }
    }
  }
  for (const scene of script.scenes) {
    for (const segment of scene.segments) {
      const targets =
        segment.type === "choice"
          ? segment.options.flatMap((option) => jumpTargets(option.next))
          : segment.type === "ending"
            ? []
            : jumpTargets(segment.next);
      for (const target of targets) {
        if (!segmentIds.has(target)) {
          problems.push(
            `segment "${segment.id}" jumps to unknown segment "${target}"`,
          );
        }
      }
      if (segment.type === "practice") {
        const wordIds =
          "wordId" in segment.word
            ? [segment.word.wordId]
            : Object.values(segment.word.map);
        for (const wordId of wordIds) {
          if (!script.words[wordId]) {
            problems.push(
              `segment "${segment.id}" practises unknown word id "${wordId}"`,
            );
          }
        }
      }
      if (knownPictures) {
        if (segment.type === "choice") {
          for (const option of segment.options) {
            // US-105: the picture an option shows comes from its
            // item (itemId) or its decorative picture (pictureId);
            // a picture-less text option references nothing.
            const pictureId = choiceOptionPictureId(option);
            if (pictureId && !knownPictures.has(catalogKeyOrSelf(pictureId))) {
              problems.push(
                `segment "${segment.id}" option "${option.id}" references unknown picture id "${pictureId}"`,
              );
            }
          }
        }
        if (segment.prop && !knownPictures.has(catalogKeyOrSelf(segment.prop.id))) {
          problems.push(
            `segment "${segment.id}" centre prop references unknown picture id "${segment.prop.id}"`,
          );
        }
      }
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `Invalid script "${script.id}":\n- ${problems.join("\n- ")}`,
    );
  }
}
export function useScriptFlow({
  script,
  knownPictureIds,
  knownBackgroundIds,
  noResponseMs = 8000,
  reduceAfterReasks = 2,
  maxReasks = 0,
  onSegment,
  onReplay,
  onEnd,
}: UseScriptFlowOptions): UseScriptFlowReturn {
  validateScript(script, knownPictureIds, knownBackgroundIds);

  // Scenes flatten into one segment map for jumping; the scene a
  // segment belongs to stays reachable for stage state (R2b).
  const byId = new Map(
    script.scenes.flatMap((scene) =>
      scene.segments.map((segment) => [segment.id, segment] as const),
    ),
  );
  const sceneBySegmentId = new Map(
    script.scenes.flatMap((scene) =>
      scene.segments.map((segment) => [segment.id, scene] as const),
    ),
  );

  const current = ref<ScriptSegment | null>(null);
  const records = ref<ChoiceRecord>({});
  const recordLabels = ref<ChoiceRecord>({});
  const centreProp = ref<ResolvedProp | null>(null);
  const effects = ref<ResolvedEffect[]>([]);
  const waitingFor = ref<WaitingSignal | null>(null);
  const practicePhase = ref<PracticePhase>(null);
  const reaskCount = ref(0);
  const materials = ref<string[]>([]);
  const pendingMaterial = ref<string | null>(null);

  let noResponseTimer: ReturnType<typeof setTimeout> | undefined;

  const scene = computed<ScriptScene | null>(() =>
    current.value
      ? (sceneBySegmentId.get(current.value.id) ?? null)
      : null,
  );

  const practiceWord = computed<WordEntry | undefined>(() =>
    current.value?.type === "practice"
      ? resolvePracticeWord(script.words, current.value, records.value)
      : undefined,
  );

  const visibleOptions = computed<ChoiceOptionSegmentData[]>(() => {
    const segment = current.value;
    if (segment?.type !== "choice") return [];
    return reaskCount.value >= reduceAfterReasks
      ? segment.options.slice(0, 2)
      : segment.options;
  });

  function clearNoResponse() {
    clearTimeout(noResponseTimer);
    noResponseTimer = undefined;
  }

  /** No-response callback: re-ask the same question. The segment
   *  does not change and nothing is recorded; after enough re-asks
   *  the options reduce to two (visibleOptions). Automatic re-asks
   *  are capped by the reserved maxReasks setting (US-020, default
   *  0 = never re-ask automatically): once the count reaches the
   *  setting no timer is armed and the segment simply waits.
   *  Manual replay() is not capped. The count resets when a new
   *  segment is entered. */
  function armNoResponse() {
    clearNoResponse();
    if (reaskCount.value >= maxReasks) return;
    if (waitingFor.value !== "select" && practicePhase.value !== "practise") {
      return;
    }
    noResponseTimer = setTimeout(() => {
      reaskCount.value += 1;
      if (current.value) onReplay?.(current.value);
      armNoResponse();
    }, noResponseMs);
  }

  /** Write one record (and its spoken label), then compute every
   *  declared derivation the new record completes (R2b). Derivations
   *  chain: an outcome can feed another derivation, so repeat
   *  until nothing changes. The finished-product logic lives in
   *  the script's derivation table, never in this code. */
  function setRecord(key: string, value: string, label?: string) {
    records.value = { ...records.value, [key]: value };
    if (label !== undefined) {
      recordLabels.value = { ...recordLabels.value, [key]: label };
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const derivation of script.derivations ?? []) {
        const source = records.value[derivation.fromRecord];
        const outcome = source ? derivation.map[source] : undefined;
        if (outcome && records.value[derivation.recordAs] !== outcome) {
          records.value = {
            ...records.value,
            [derivation.recordAs]: outcome,
          };
          const outcomeLabel = derivation.labels?.[outcome];
          if (outcomeLabel !== undefined) {
            recordLabels.value = {
              ...recordLabels.value,
              [derivation.recordAs]: outcomeLabel,
            };
          }
          changed = true;
        }
      }
    }
  }

  /** Resolve prop/effect parameters: literals pass through, record
   *  references fill from the choice record; a reference whose
   *  record is not set yet is omitted rather than filled blank. */
  function resolveParams(
    params?: Record<string, PropParamValue>,
  ): Record<string, string> {
    const resolved: Record<string, string> = {};
    for (const [key, value] of Object.entries(params ?? {})) {
      if (typeof value === "string") {
        resolved[key] = value;
      } else if (records.value[value.fromRecord] !== undefined) {
        resolved[key] = records.value[value.fromRecord];
      }
    }
    return resolved;
  }

  function resolveNext(target: NextTarget): string | null {
    if (typeof target === "string") return target;
    for (const rule of target) {
      if (!rule.when) return rule.next;
      const matches = Object.entries(rule.when).every(
        ([key, value]) => records.value[key] === value,
      );
      if (matches) return rule.next;
    }
    return null;
  }

  function enter(segment: ScriptSegment) {
    current.value = segment;
    // Centre prop: omitted keeps the previous segment's prop,
    // null clears the centre stage (D05). Effects trigger on
    // entering the segment (D09); rendering them is R5.
    if (segment.prop !== undefined) {
      centreProp.value = segment.prop
        ? { id: segment.prop.id, params: resolveParams(segment.prop.params) }
        : null;
    }
    effects.value = (segment.effects ?? []).map((effect) => ({
      id: effect.id,
      params: resolveParams(effect.params),
    }));
    reaskCount.value = 0;
    pendingMaterial.value = null;
    practicePhase.value = null;
    switch (segment.type) {
      case "line":
      case "reaction":
      case "ending":
        waitingFor.value = "speech";
        break;
      case "choice":
      case "material":
        waitingFor.value = "select";
        break;
      case "practice":
        practicePhase.value = segment.mode === "demo" ? "demo" : "practise";
        waitingFor.value = segment.mode === "demo" ? "speech" : "press";
        break;
    }
    onSegment?.(segment, records.value);
    armNoResponse();
  }

  function advance(target: NextTarget) {
    clearNoResponse();
    const nextId = resolveNext(target);
    const next = nextId ? byId.get(nextId) : undefined;
    if (!next) {
      waitingFor.value = "ended";
      onEnd?.(records.value);
      return;
    }
    enter(next);
  }

  function start() {
    records.value = {};
    recordLabels.value = {};
    centreProp.value = null;
    effects.value = [];
    materials.value = [];
    const first = byId.get(script.start);
    if (first) enter(first);
  }

  function reset() {
    clearNoResponse();
    current.value = null;
    records.value = {};
    recordLabels.value = {};
    centreProp.value = null;
    effects.value = [];
    materials.value = [];
    waitingFor.value = null;
    practicePhase.value = null;
    reaskCount.value = 0;
  }

  function select(id: string) {
    const segment = current.value;
    if (!segment || waitingFor.value !== "select") return;
    if (segment.type === "choice") {
      const option = visibleOptions.value.find((item) => item.id === id);
      if (!option) return;
      setRecord(segment.recordAs, id, option.name);
      advance(option.next);
    } else if (segment.type === "material") {
      if (!segment.items.some((item) => item.id === id)) return;
      // State updates only after the flight finishes (flightDone).
      pendingMaterial.value = id;
      waitingFor.value = "flight";
      clearNoResponse();
    }
  }

  function press() {
    const segment = current.value;
    if (segment?.type !== "practice" || practicePhase.value !== "practise") {
      return;
    }
    // Parent confirms the child practised; story reacts, then next.
    practicePhase.value = "reaction";
    waitingFor.value = "speech";
    clearNoResponse();
  }

  function replay() {
    if (!current.value) return;
    onReplay?.(current.value);
  }

  function speechDone() {
    const segment = current.value;
    if (!segment || waitingFor.value !== "speech") return;
    if (segment.type === "practice") {
      if (practicePhase.value === "demo") {
        practicePhase.value = "practise";
        waitingFor.value = "press";
        armNoResponse();
      } else if (practicePhase.value === "reaction") {
        advance(segment.next);
      }
      return;
    }
    if (segment.type === "ending") {
      waitingFor.value = "ended";
      clearNoResponse();
      onEnd?.(records.value);
      return;
    }
    if (segment.type === "line" || segment.type === "reaction") {
      advance(segment.next);
    }
  }

  function actionDone() {
    // Action completion is an advance signal only where a segment
    // waits for it; today segments wait for voice, selection,
    // confirmation, or flight. Kept as an explicit handler so the
    // assembling page wires every component event into the flow.
    if (waitingFor.value !== "action" || !current.value) return;
    const segment = current.value;
    if (
      segment.type === "line" ||
      segment.type === "reaction" ||
      segment.type === "practice" ||
      segment.type === "material"
    ) {
      advance(segment.next);
    }
  }

  function flightDone() {
    const segment = current.value;
    if (segment?.type !== "material" || waitingFor.value !== "flight") return;
    if (pendingMaterial.value) {
      materials.value = [...materials.value, pendingMaterial.value];
      const item = segment.items.find(
        (entry) => entry.id === pendingMaterial.value,
      );
      setRecord(segment.recordAs, pendingMaterial.value, item?.name);
      pendingMaterial.value = null;
    }
    advance(segment.next);
  }

  onBeforeUnmount(clearNoResponse);

  return {
    current,
    scene,
    records,
    recordLabels,
    practiceWord,
    centreProp,
    effects,
    waitingFor,
    practicePhase,
    reaskCount,
    visibleOptions,
    materials,
    start,
    reset,
    select,
    press,
    replay,
    actionDone,
    flightDone,
    speechDone,
  };
}
