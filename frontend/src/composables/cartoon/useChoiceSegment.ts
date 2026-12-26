import { computed, onBeforeUnmount, ref } from "vue";

import { catalogKeyOrSelf } from "@/state/catalog";
import { pictureUrl } from "@/state/mediaPictures";
import { choiceBatchingStrategies } from "@/composables/cartoon/strategyRegistry";
import type {
  ChoiceCandidate,
  ChoiceSegment,
  ScriptScene,
  ScriptSegment,
} from "@/interfaces/flow";

/** Choice module constants (US-080 T04): the choice segment's
 *  own timing and layout values live with the module, not
 *  scattered through the player. */
export const CHOICE_CONSTANTS = {
  /** Ms after entering a pick scene before its cards settle
   *  and become tappable (the characters move first, the cards
   *  fly in after them — design revision 2026-12-23). */
  cardSettleMs: 950,
  /** X positions (%) of the pick cards in their scene slots,
   *  batch order left to right. */
  cardSlotX: [29, 50, 71],
  /** Options per dealt batch; mirrors the batch planner's
   *  cap in services/zhuyinBatches. */
  batchSize: 3,
} as const;

/** A line the choice module asks the player core to play on
 *  the bubble (a segment's lead-in, reshuffle or exhausted
 *  line). Playback itself — speech, the line-generation guard —
 *  stays with the core's playback head. */
export interface ChoicePlaybackLine {
  speakerId: string;
  text: string;
  audioKey?: string;
}

interface LocatedLike {
  scene: ScriptScene;
  segment: ScriptSegment;
}

/** What the player core lends the choice module. The module
 *  meets the core only at the manual's three hooks (US-080
 *  T07a): enter() when the core hands it the segment, the
 *  endSegment notice when it finishes, and leave() when the
 *  core takes the segment away. Inside those hooks the module
 *  owns the choice segment's state and handlers; records and
 *  advancement belong to the core and are only ever requested
 *  through the end notice — the module never navigates or
 *  writes records itself. */
export interface ChoiceSegmentHost {
  current: () => LocatedLike | null;
  playSideLine: (line: ChoicePlaybackLine, after?: () => void) => void;
  /** Speak the current segment's prompt; the module calls
   *  this once a lead-in finishes. */
  speakPrompt: () => void;
  /** The end notice carries facts only — which option was
   *  picked, under which record key. Where the flow goes next
   *  is the core's business: it reads the continuation from
   *  the segment data itself (a plain next advances; a branch
   *  rule is evaluated by the core, US-089). */
  endSegment: (end: { recordAs: string; optionId: string }) => void;
  /** Whether a side line is currently on the bubble; option
   *  cards stay untappable while one plays. */
  sideLineActive: () => boolean;
}

/** Load-time data check for one choice segment: the segment
 *  must name a known batching strategy, and a segment whose
 *  strategy deals more than one batch must carry the line
 *  that plays when 換一批 runs out. A missing line is a
 *  script error and fails the load loudly — there is no
 *  built-in fallback message in the player (US-082 item 2).
 *  A non-batching segment never offers 換一批, so it needs
 *  no exhausted line (US-080 T07b). */
export function choiceLoadError(segment: ChoiceSegment): string | null {
  if (!segment.batchingStrategy) {
    return `選卡段落未帶組批策略（batchingStrategy）：${segment.id}`;
  }
  const strategy = choiceBatchingStrategies[segment.batchingStrategy];
  if (!strategy) {
    return `未知的組批策略：${segment.batchingStrategy}`;
  }
  if (strategy.batches && !segment.exhaustedLine) {
    return `選卡段落缺換批用完台詞（exhaustedLine）：${segment.id}`;
  }
  return null;
}

export function useChoiceSegment(host: ChoiceSegmentHost) {
  const parentListOpen = ref(false);
  const batchIndex = ref(0);
  const cardsSettled = ref(false);
  /** The lead-in's place across the card-settle wait:
   *  "waiting" until the cards land, "playing" while it
   *  speaks, "done" once the prompt takes over. */
  const leadInState = ref<"waiting" | "playing" | "done">("done");
  const reshuffleSpeaking = ref(false);
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  /** Batches are dealt when the choice segment is entered,
   *  not derived: a batching strategy may deal randomly
   *  (zhuyin-grouped deals a random three each visit, US-069
   *  D06), so the deal is state, redealt on every entry. The
   *  reshuffle button then walks the dealt batches in order
   *  until they run out. */
  const dealtBatches = ref<ChoiceSegment["options"][]>([]);
  const dealtSegmentId = ref<string | null>(null);

  function dealForCurrent() {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    const strategy =
      choiceBatchingStrategies[item.segment.batchingStrategy];
    if (!strategy) return;
    dealtBatches.value = strategy.deal(item.segment.options);
    dealtSegmentId.value = item.segment.id;
    batchIndex.value = 0;
  }

  const batches = computed(() => {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return [];
    return dealtSegmentId.value === item.segment.id ? dealtBatches.value : [];
  });

  const visibleOptions = computed(
    () => batches.value[batchIndex.value] ?? [],
  );

  /** Card layers of the current scene that are choice options. */
  const optionLayers = computed(() => {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return [];
    const pictureIds = new Set(item.segment.options.map((o) => o.pictureId));
    return (item.scene.layers ?? []).filter((layer) =>
      pictureIds.has(layer.id),
    );
  });

  /** The core holds the prompt back while a lead-in is still
   *  owed: the lead-in plays first, the prompt follows. */
  const leadInPending = computed(() => {
    const item = host.current();
    return (
      !!item &&
      item.segment.type === "choice" &&
      !!item.segment.leadIn &&
      leadInState.value !== "done"
    );
  });

  /** The pick scene's cards have landed: a choice with a
   *  lead-in plays it now, and the prompt (and tappable
   *  cards) follow only once it finishes. */
  function onCardsSettled() {
    const item = host.current();
    if (!item || item.segment.type !== "choice" || !item.segment.leadIn) {
      return;
    }
    if (leadInState.value !== "waiting") return;
    leadInState.value = "playing";
    const leadIn = item.segment.leadIn;
    host.playSideLine(
      { speakerId: leadIn.speaker, text: leadIn.text, audioKey: leadIn.audio },
      () => {
        leadInState.value = "done";
        host.speakPrompt();
      },
    );
  }

  function armSettle() {
    // Entering the pick scene: the characters are already at
    // their new spots; the cards fly in after them and become
    // tappable only once they settle (design revision
    // 2026-12-23: do not crowd the move and the flight into
    // one moment).
    clearTimeout(settleTimer);
    const item = host.current();
    const segment = item?.segment;
    leadInState.value =
      segment?.type === "choice" && segment.leadIn ? "waiting" : "done";
    cardsSettled.value = segment?.type !== "choice";
    if (!cardsSettled.value) {
      settleTimer = setTimeout(() => {
        cardsSettled.value = true;
        onCardsSettled();
      }, CHOICE_CONSTANTS.cardSettleMs);
    }
  }

  /** Segment entry (the core's goTo calls this after the
   *  current segment changes): a fresh deal, per-entry state
   *  reset, and the card-settle wait for a pick scene. */
  function enter() {
    dealForCurrent();
    parentListOpen.value = false;
    reshuffleSpeaking.value = false;
    armSettle();
  }

  function pick(optionId: string) {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    if (host.sideLineActive()) return;
    const option = item.segment.options.find((o) => o.id === optionId);
    if (!option) return;
    host.endSegment({
      recordAs: item.segment.recordAs,
      optionId: option.id,
    });
  }

  /** Leave hook (the core calls this on every segment change
   *  away from a choice segment): drop what only belongs to
   *  the segment in progress — the pending card-settle timer
   *  and a reshuffle line still marked as speaking. The module
   *  holds no pick state: the pick lives in the core's records
   *  alone, and anything that presents it derives it from
   *  there. */
  function leave() {
    clearTimeout(settleTimer);
    reshuffleSpeaking.value = false;
  }

  function reshuffle() {
    if (reshuffleSpeaking.value) return;
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    const segment = item.segment;
    if (batchIndex.value < batches.value.length - 1) {
      if (segment.reshuffleLine) {
        // Mimi announces the swap before the new cards land;
        // with no next batch this line stays silent and the
        // reshuffle goes straight to its exhausted line below.
        reshuffleSpeaking.value = true;
        const line = segment.reshuffleLine;
        host.playSideLine(
          { speakerId: line.speaker, text: line.text, audioKey: line.audio },
          () => {
            batchIndex.value += 1;
            reshuffleSpeaking.value = false;
          },
        );
        return;
      }
      batchIndex.value += 1;
      return;
    }
    // No next batch: the cards stay and the segment's own
    // exhausted line says so — the same rule as the mailbox
    // reshuffle running out (US-066/US-069). Load validation
    // guarantees the line on batching segments; a missing one
    // is a data error, reported loudly, never replaced by a
    // built-in message.
    const line = segment.exhaustedLine;
    if (!line) {
      console.error(
        `選卡段落 ${segment.id} 沒有換批用完台詞（exhaustedLine）`,
      );
      return;
    }
    host.playSideLine({
      speakerId: line.speaker,
      text: line.text,
      audioKey: line.audio,
    });
  }

  function parentPick(optionId: string) {
    pick(optionId);
  }

  /** Every option of the current segment as a view candidate:
   *  identity, display name and resolved picture. The parent
   *  panel lists these; the view never sees segment data or
   *  the catalog. */
  const candidates = computed<ChoiceCandidate[]>(() => {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return [];
    return item.segment.options.map((option) => ({
      optionId: option.id,
      name: option.name,
      pictureUrl: pictureUrl(
        catalogKeyOrSelf(option.pictureId),
        "image",
      ),
    }));
  });

  /** Whether the current segment's strategy deals batches:
   *  the pick bar offers 換一批 only then. */
  const canReshuffle = computed(() => {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return false;
    return (
      choiceBatchingStrategies[item.segment.batchingStrategy]
        ?.batches ?? false
    );
  });

  /** The parent panel's title, from the segment data; null
   *  when the segment carries none — the panel and its
   *  button exist only then. */
  const parentPanelTitle = computed<string | null>(() => {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return null;
    return item.segment.parentPanelTitle ?? null;
  });

  onBeforeUnmount(() => {
    clearTimeout(settleTimer);
  });

  return {
    parentListOpen,
    batchIndex,
    cardsSettled,
    leadInState,
    reshuffleSpeaking,
    batches,
    visibleOptions,
    optionLayers,
    leadInPending,
    candidates,
    canReshuffle,
    parentPanelTitle,
    dealForCurrent,
    armSettle,
    enter,
    leave,
    pick,
    reshuffle,
    parentPick,
  };
}
