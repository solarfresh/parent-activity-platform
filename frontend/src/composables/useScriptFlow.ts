import { computed, onBeforeUnmount, ref } from "vue";

import type {
  ChoiceOptionSegmentData,
  ChoiceRecord,
  NextTarget,
  PracticePhase,
  ScriptSegment,
  UseScriptFlowOptions,
  UseScriptFlowReturn,
  WaitingSignal,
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
 */
export function useScriptFlow({
  script,
  noResponseMs = 8000,
  reduceAfterReasks = 2,
  maxReasks = 0,
  onSegment,
  onReplay,
  onEnd,
}: UseScriptFlowOptions): UseScriptFlowReturn {
  // Scenes flatten into one segment map; scene settings are stage
  // state for the assembly, not flow state (R2a shape migration).
  const byId = new Map(
    script.scenes.flatMap((scene) =>
      scene.segments.map((segment) => [segment.id, segment] as const),
    ),
  );

  const current = ref<ScriptSegment | null>(null);
  const records = ref<ChoiceRecord>({});
  const waitingFor = ref<WaitingSignal | null>(null);
  const practicePhase = ref<PracticePhase>(null);
  const reaskCount = ref(0);
  const materials = ref<string[]>([]);
  const pendingMaterial = ref<string | null>(null);

  let noResponseTimer: ReturnType<typeof setTimeout> | undefined;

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
    materials.value = [];
    const first = byId.get(script.start);
    if (first) enter(first);
  }

  function reset() {
    clearNoResponse();
    current.value = null;
    records.value = {};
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
      records.value = { ...records.value, [segment.recordAs]: id };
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
      records.value = {
        ...records.value,
        [segment.recordAs]: pendingMaterial.value,
      };
      pendingMaterial.value = null;
    }
    advance(segment.next);
  }

  onBeforeUnmount(clearNoResponse);

  return {
    current,
    records,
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
