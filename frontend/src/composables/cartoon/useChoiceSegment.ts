import { computed, onBeforeUnmount, ref } from "vue";

import { imageRefById, singlePictureById } from "@/services/catalogMedia";
import {
  choiceBatchingStrategies,
  choiceRoundStrategies,
  type ChoiceRoundStrategy,
} from "@/composables/cartoon/strategyRegistry";
import {
  choiceOptionPictureId,
  type ChoiceCandidate,
  type ChoiceSegment,
  type EffectRef,
} from "@/interfaces/flow";
import type {
  ChoiceSegmentHost,
  PlaybackLine,
} from "@/interfaces/playback";
import type { SegmentValidator } from "@/interfaces/playerModules";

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
  const answering = segment.inSegmentAnswering;
  if (
    answering?.answerOptionId &&
    !segment.options.some((o) => o.id === answering.answerOptionId)
  ) {
    return `段內作答段落的答案不在選項中（answerOptionId）：${segment.id}/${answering.answerOptionId}`;
  }
  if (segment.roundStrategy) {
    if (!choiceRoundStrategies[segment.roundStrategy]) {
      return `未知的回合策略：${segment.roundStrategy}（段落 ${segment.id}）`;
    }
    if (!answering) {
      return `回合段落未宣告段內作答（inSegmentAnswering）：${segment.id}`;
    }
  } else if (segment.roundLeadIn || segment.afterCorrectLine) {
    return `段落帶回合台詞但未宣告回合策略（roundStrategy）：${segment.id}`;
  }
  return null;
}

/** The choice module's load validator (US-114 T02): the
 *  choice-specific checks that used to sit inside the
 *  validation module — the options' raw kind shape (US-105),
 *  their pictures' registration and scene membership, and
 *  the module's own segment check above — registered with
 *  the validation module's dispatch table as this module's
 *  SegmentValidator (it moves into the host registration in
 *  US-117, body unchanged). */
export const choiceSegmentValidator: SegmentValidator = (located, lookups) => {
  const carried = (ref: { key: string; name: string }) =>
    lookups.hasMedia(ref.key, ref.name);
  for (const { scene, segment } of located.values()) {
    if (segment.type !== "choice") continue;
    for (const option of segment.options) {
      // US-105: the kind shape is data, checked on the raw
      // document — an option that mixes the two kinds'
      // fields up, or drops its display text, is a script
      // error and fails the load loudly. The checks read
      // the option as raw fields: the static types claim
      // the shape already holds, the load has to verify it.
      const raw = option as {
        kind?: string;
        text?: unknown;
        itemId?: string;
        pictureId?: string;
      };
      const optionLabel = `選項 ${segment.id}／${option.id}`;
      if (raw.kind !== "item" && raw.kind !== "text") {
        return `${optionLabel} 未宣告 kind（item／text）`;
      }
      if (typeof raw.text !== "string" || !raw.text) {
        return `${optionLabel} 缺顯示文字（text）`;
      }
      if (raw.kind === "item") {
        if (!raw.itemId) {
          return `${optionLabel} 是 item 選項但缺 itemId`;
        }
        if (raw.pictureId !== undefined) {
          return `${optionLabel} 是 item 選項但帶了 pictureId`;
        }
      } else if (raw.itemId !== undefined) {
        return `${optionLabel} 是 text 選項但帶了 itemId`;
      }
      const pictureId = choiceOptionPictureId(option);
      if (pictureId) {
        if (!carried(imageRefById(pictureId))) {
          return `未登記的選項圖片：${pictureId}`;
        }
        if (
          !(scene.layers ?? []).some((layer) => layer.id === pictureId)
        ) {
          return `選項圖片不在場景圖層中：${pictureId}`;
        }
      }
    }
    const loadError = choiceLoadError(segment);
    if (loadError) return loadError;
  }
  return null;
};

/** The round strategy a segment declares, or null when the
 *  segment plays no rounds. Load validation has already
 *  rejected unknown names, so a missing entry here can only
 *  be an undeclared segment. */
function roundStrategyOf(
  segment: ChoiceSegment,
): ChoiceRoundStrategy | null {
  if (!segment.roundStrategy) return null;
  return choiceRoundStrategies[segment.roundStrategy] ?? null;
}

export function useChoiceSegment(
  host: ChoiceSegmentHost,
  rng: () => number = Math.random,
) {
  const parentListOpen = ref(false);
  const batchIndex = ref(0);
  const cardsSettled = ref(false);
  /** The lead-in's place across the card-settle wait:
   *  "waiting" until the cards land, "playing" while it
   *  speaks, "done" once the prompt takes over. */
  const leadInState = ref<"waiting" | "playing" | "done">("done");
  const reshuffleSpeaking = ref(false);
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  /** In-segment answering state (A19, US-069 S4 T05), only
   *  live on segments that declare inSegmentAnswering: the
   *  current round's answer (the declared answerOptionId, or
   *  the one the round owner sets with setCurrentAnswer),
   *  whether the round has been answered, the last wrong pick,
   *  and the answer feedback effects the presentation layer
   *  renders. Attempts live here alone — the core records only
   *  ever see the finishing pick handed over by finish(). */
  const currentAnswerId = ref<string | null>(null);
  /** The current round's target option (round segments,
   *  US-069 S4 T07): picked by the round strategy at round
   *  start and the same option currentAnswerId judges by;
   *  kept separately because the finish notice and the
   *  presentation name the target itself. Null outside a
   *  round. */
  const roundTargetOptionId = ref<string | null>(null);
  /** A running count of wrong picks in this segment (both
   *  the plain answering path and rounds): the option id
   *  alone cannot retrigger the presentation's shake
   *  animation when the same card is picked wrong twice, so
   *  the assembly watches this sequence number (US-069 S4
   *  T08). */
  const lastWrongPickSeq = ref(0);
  const inSegmentAnswered = ref(false);
  const lastWrongOptionId = ref<string | null>(null);
  const answerEffects = ref<EffectRef[]>([]);

  function resetAnswerState() {
    const item = host.current();
    const segment = item?.segment;
    currentAnswerId.value =
      segment?.type === "choice"
        ? (segment.inSegmentAnswering?.answerOptionId ?? null)
        : null;
    roundTargetOptionId.value = null;
    inSegmentAnswered.value = false;
    lastWrongOptionId.value = null;
    answerEffects.value = [];
  }

  /** Set the current round's answer (per-round segments whose
   *  answer is dealt, not declared — US-069 S4): a fresh round
   *  also clears the answered flag, the last wrong pick and
   *  the previous round's feedback effects. */
  function setCurrentAnswer(optionId: string) {
    currentAnswerId.value = optionId;
    inSegmentAnswered.value = false;
    lastWrongOptionId.value = null;
    answerEffects.value = [];
  }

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

  /** Card layers of the current scene that are choice options.
   *  A picture layer's id is the catalog item it shows, so an
   *  option matches its layer by the picture it carries —
   *  its item for an item option, its decorative picture for
   *  a text option (US-105). Picture-less options have no
   *  layer. */
  const optionLayers = computed(() => {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return [];
    const pictureIds = new Set(
      item.segment.options
        .map((o) => choiceOptionPictureId(o))
        .filter((id) => id !== undefined),
    );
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
   *  cards) follow only once it finishes. A round segment
   *  starts its first round at that same point instead of
   *  speaking the segment prompt — the round's own prompt
   *  sequence (round lead-in, then the prompt recording) is
   *  the module's, like the seek module's enter sequence. */
  function onCardsSettled() {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    const segment = item.segment;
    const afterLeadIn = () => {
      if (roundStrategyOf(segment)) startRound();
      else host.speakPrompt();
    };
    if (segment.leadIn && leadInState.value === "waiting") {
      leadInState.value = "playing";
      const leadIn = segment.leadIn;
      host.playSideLine(
        { speakerId: leadIn.speaker, text: leadIn.text, audioKey: leadIn.audio },
        () => {
          leadInState.value = "done";
          afterLeadIn();
        },
      );
      return;
    }
    if (roundStrategyOf(segment)) startRound();
  }

  /** Start a round on the current batch (round segments):
   *  the strategy picks the target, the target becomes the
   *  round's answer, and the round prompt plays. Called on
   *  segment entry (through the settle path) and by
   *  nextRound; never for a segment without a round
   *  strategy. */
  function startRound() {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    const strategy = roundStrategyOf(item.segment);
    if (!strategy) return;
    const batch = visibleOptions.value;
    if (!batch.length) {
      console.error(
        `回合段落 ${item.segment.id} 沒有已發出的選項批次，無法開始回合`,
      );
      return;
    }
    const target = strategy.pickTarget(batch, rng);
    roundTargetOptionId.value = target.id;
    setCurrentAnswer(target.id);
    playRoundPrompt();
  }

  /** The round prompt: the round lead-in line when the
   *  segment carries one, then the target's prompt recording
   *  through the host. The recording wiring is the
   *  assembly's (T08); a host without it is reported loudly,
   *  naming the segment, and the round still stands — the
   *  child can keep playing and replay once wired. */
  function playRoundPrompt() {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    const segment = item.segment;
    const strategy = roundStrategyOf(segment);
    const target = segment.options.find(
      (o) => o.id === roundTargetOptionId.value,
    );
    if (!strategy || !target) return;
    const key = strategy.promptRecordingKey(segment, target);
    const playRecording = () => {
      if (host.playRecording) {
        host.playRecording(key);
      } else {
        console.error(
          `回合段落 ${segment.id} 的 host 未接 playRecording，出題錄音無法播放`,
        );
      }
    };
    const leadIn = segment.roundLeadIn;
    if (leadIn) {
      host.playSideLine(
        { speakerId: leadIn.speaker, text: leadIn.text, audioKey: leadIn.audio },
        playRecording,
      );
    } else {
      playRecording();
    }
  }

  /** Replay the current round's prompt, the same pair as at
   *  round start (the child's 重聽). Outside a started round
   *  this is a caller error and is reported loudly. */
  function replayRoundPrompt() {
    const item = host.current();
    if (
      !item ||
      item.segment.type !== "choice" ||
      !roundStrategyOf(item.segment) ||
      !roundTargetOptionId.value
    ) {
      console.error(
        `段落 ${item?.segment.id ?? "(none)"} 尚未開始回合，不能重播出題`,
      );
      return;
    }
    playRoundPrompt();
  }

  /** Advance to the next round (the child's 再練): only
   *  from the answered state. The next dealt batch becomes
   *  the round's batch; when the deal runs out, a fresh deal
   *  starts over — rounds are unlimited. */
  function nextRound() {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    if (!roundStrategyOf(item.segment)) {
      console.error(`段落 ${item.segment.id} 未宣告回合策略，不能開始下一回合`);
      return;
    }
    if (!inSegmentAnswered.value) {
      console.error(`回合段落 ${item.segment.id} 尚未答對，不能開始下一回合`);
      return;
    }
    if (batchIndex.value + 1 < batches.value.length) {
      batchIndex.value += 1;
    } else {
      dealForCurrent();
    }
    startRound();
  }

  /** End a round segment from the answered state (the
   *  child's 繼續): the finishing pick recorded is the
   *  round's target — the card the child actually found —
   *  through the same finish path as any in-segment
   *  answering segment. */
  function finishRound() {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    if (!roundStrategyOf(item.segment) || !roundTargetOptionId.value) {
      console.error(`段落 ${item.segment.id} 尚未開始回合，不能 finishRound`);
      return;
    }
    finish(roundTargetOptionId.value);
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
    resetAnswerState();
    armSettle();
  }

  function pick(optionId: string) {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    if (host.sideLineActive()) return;
    const option = item.segment.options.find((o) => o.id === optionId);
    if (!option) return;
    const answering = item.segment.inSegmentAnswering;
    if (!answering) {
      host.endSegment({
        recordAs: item.segment.recordAs,
        optionId: option.id,
      });
      return;
    }
    // Round segments (US-069 S4 T07): the round strategy
    // supplies the feedback lines — the wrong pick plays the
    // strategy's line for this round's target (for
    // zhuyin-listen, the target symbol's hint), the correct
    // pick plays its correct line and then the segment's
    // after-correct line, while the child chooses between
    // another round and finishing. The segment-level
    // wrongLine/correctLine of the plain answering path do
    // not apply here.
    const roundStrategy = roundStrategyOf(item.segment);
    if (roundStrategy) {
      if (inSegmentAnswered.value) return;
      if (currentAnswerId.value === null) {
        console.error(
          `回合段落 ${item.segment.id} 尚未開始回合（未設定本回合答案）`,
        );
        return;
      }
      const target = item.segment.options.find(
        (o) => o.id === currentAnswerId.value,
      );
      if (!target) {
        console.error(
          `回合段落 ${item.segment.id} 的本回合答案不在選項中：${currentAnswerId.value}`,
        );
        return;
      }
      if (option.id === currentAnswerId.value) {
        inSegmentAnswered.value = true;
        lastWrongOptionId.value = null;
        answerEffects.value = answering.correctEffects ?? [];
        const afterCorrect = item.segment.afterCorrectLine;
        host.playSideLine(
          roundStrategy.correctLine(item.segment, target),
          afterCorrect
            ? () =>
                host.playSideLine({
                  speakerId: afterCorrect.speaker,
                  text: afterCorrect.text,
                  audioKey: afterCorrect.audio,
                })
            : undefined,
        );
        return;
      }
      lastWrongOptionId.value = option.id;
      lastWrongPickSeq.value += 1;
      answerEffects.value = answering.wrongEffects ?? [];
      host.playSideLine(roundStrategy.wrongLine(item.segment, target));
      return;
    }
    // In-segment answering (A19): the pick is judged in the
    // segment and never ends it. Once the round is answered,
    // further card picks wait for the continuation (finish)
    // or the next round (setCurrentAnswer).
    if (inSegmentAnswered.value) return;
    if (currentAnswerId.value === null) {
      console.error(
        `段內作答段落 ${item.segment.id} 未設定本回合答案（answerOptionId／setCurrentAnswer）`,
      );
      return;
    }
    if (option.id === currentAnswerId.value) {
      inSegmentAnswered.value = true;
      lastWrongOptionId.value = null;
      answerEffects.value = answering.correctEffects ?? [];
      const line = answering.correctLine;
      if (line) {
        host.playSideLine({
          speakerId: line.speaker,
          text: line.text,
          audioKey: line.audio,
        });
      }
      return;
    }
    lastWrongOptionId.value = option.id;
    lastWrongPickSeq.value += 1;
    answerEffects.value = answering.wrongEffects ?? [];
    const line = answering.wrongLine;
    if (line) {
      host.playSideLine({
        speakerId: line.speaker,
        text: line.text,
        audioKey: line.audio,
      });
    }
  }

  /** End an in-segment answering segment (A19): the child
   *  picked the continuation the view offered after the correct
   *  pick. That finishing pick — passed by the view, not
   *  necessarily a card option — is the only one recorded, via
   *  the same endSegment notice as any other choice. Calling
   *  this before the round is answered, or on a segment that
   *  never declared in-segment answering, is a caller error
   *  and is reported loudly instead of ending the segment. */
  function finish(optionId: string) {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return;
    if (!item.segment.inSegmentAnswering || !inSegmentAnswered.value) {
      console.error(
        `段內作答段落 ${item.segment.id} 尚未答對，不能 finish`,
      );
      return;
    }
    host.endSegment({
      recordAs: item.segment.recordAs,
      optionId,
    });
  }

  /** Leave hook (the core calls this on every segment change
   *  away from a choice segment): drop what only belongs to
   *  the segment in progress — the pending card-settle timer,
   *  a reshuffle line still marked as speaking, and the
   *  in-segment answering state. Recorded picks are not module
   *  state: a pick lives in the core's records alone, and
   *  anything that presents it derives it from there. */
  function leave() {
    clearTimeout(settleTimer);
    reshuffleSpeaking.value = false;
    currentAnswerId.value = null;
    roundTargetOptionId.value = null;
    inSegmentAnswered.value = false;
    lastWrongOptionId.value = null;
    answerEffects.value = [];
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
    const item = host.current();
    // On an in-segment answering segment the parent panel is an
    // override: a parent designate ends the segment at once and
    // records the designated option, answered or not — the same
    // direct-pick meaning the panel has everywhere else.
    if (item?.segment.type === "choice" && item.segment.inSegmentAnswering) {
      if (host.sideLineActive()) return;
      const option = item.segment.options.find((o) => o.id === optionId);
      if (!option) return;
      host.endSegment({
        recordAs: item.segment.recordAs,
        optionId: option.id,
      });
      return;
    }
    pick(optionId);
  }

  /** Every option of the current segment as a view candidate:
   *  identity, display text and name, and the resolved picture
   *  when the option carries one. The parent panel lists
   *  these (text first, US-105); the view never sees segment
   *  data or the catalog. */
  const candidates = computed<ChoiceCandidate[]>(() => {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return [];
    return item.segment.options.map((option) => {
      const pictureId = choiceOptionPictureId(option);
      return {
        optionId: option.id,
        name: option.name,
        text: option.text,
        pictureUrl: pictureId
          ? singlePictureById(pictureId).src
          : undefined,
      };
    });
  });

  /** Whether the current segment's strategy deals batches:
   *  the pick bar offers 換一批 only then. Round segments
   *  never offer it — their batches advance by rounds, not
   *  by the reshuffle button. */
  const canReshuffle = computed(() => {
    const item = host.current();
    if (!item || item.segment.type !== "choice") return false;
    if (item.segment.roundStrategy) return false;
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
    inSegmentAnswered,
    lastWrongOptionId,
    answerEffects,
    roundTargetOptionId,
    lastWrongPickSeq,
    dealForCurrent,
    armSettle,
    enter,
    leave,
    pick,
    reshuffle,
    parentPick,
    setCurrentAnswer,
    finish,
    replayRoundPrompt,
    nextRound,
    finishRound,
  };
}
