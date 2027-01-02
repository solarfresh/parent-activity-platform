// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { defineComponent, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

import LayeredCartoon from "@/components/pages/LayeredCartoon.vue";
import { useChoiceSegment } from "@/composables/cartoon/useChoiceSegment";
import { useReactionSegment } from "@/composables/cartoon/useReactionSegment";
import { useSeekSegment } from "@/composables/cartoon/useSeekSegment";
import type {
  ChoiceSegmentHost,
  PlaybackLine,
  ReactionSegmentHost,
  SeekSegmentHost,
} from "@/interfaces/playback";
import { zhuyinSymbolForCardKey } from "@/services/zhuyinData";
import {
  LAYERED_PLAYER_SEGMENT_TYPES,
  SEGMENT_TYPES,
  type ChoiceSegment,
  type ReactionSegment,
  type ScriptData,
  type SeekSegment,
} from "@/interfaces/flow";
import {
  backgroundIds,
  characterIds,
  zhuyinCardIds,
} from "@/__tests__/seedCatalog";

/** Three-hook contract tests (US-080 T07a): a segment module
 *  meets the player core only at enter (the core hands it the
 *  segment), the end notice (the core writes records and
 *  advances) and leave (the module cleans up its in-progress
 *  state). These tests pin that shape for choice and seek —
 *  the shape US-090's reaction module will copy. */

describe("segment-type checklist (flow.ts)", () => {
  it("lists every segment type exactly once", () => {
    expect([...SEGMENT_TYPES].sort()).toEqual([
      "choice",
      "ending",
      "line",
      "material",
      "practice",
      "reaction",
      "seek",
    ]);
  });

  it("the layered player's implemented types are a subset", () => {
    expect([...LAYERED_PLAYER_SEGMENT_TYPES].sort()).toEqual([
      "choice",
      "ending",
      "line",
      "reaction",
      "seek",
    ]);
    for (const type of LAYERED_PLAYER_SEGMENT_TYPES) {
      expect(SEGMENT_TYPES).toContain(type);
    }
  });
});

const choiceSegment: ChoiceSegment = {
  id: "s2-pick",
  type: "choice",
  speaker: characterIds.cat,
  prompt: "你想先認識哪一張？",
  batchingStrategy: "zhuyin-grouped",
  parentPanelTitle: "家長指定：點一個注音符號",
  recordAs: "symbol",
  exhaustedLine: {
    speaker: characterIds.cat,
    text: "沒有其他卡片了，從這幾張挑一張吧！",
  },
  options: [
    { id: "cup", kind: "item", itemId: zhuyinCardIds.cup, text: "ㄅ", name: "杯子", next: "s3-seek" },
    { id: "door", kind: "item", itemId: zhuyinCardIds.door, text: "ㄇ", name: "門", next: "s3-seek" },
    {
      id: "sprout",
      kind: "item",
      itemId: zhuyinCardIds.sprout,
      text: "ㄚ",
      name: "芽",
      next: "s3-seek",
    },
  ],
};

function mountComposable<T>(setupFn: () => T): T {
  let api!: T;
  const Harness = defineComponent({
    setup() {
      api = setupFn();
      return () => null;
    },
  });
  mount(Harness);
  return api;
}

describe("choice module contract", () => {
  function choiceHost(endSegment: ChoiceSegmentHost["endSegment"]) {
    return {
      current: () => ({
        scene: {
          id: "courtyard-pick",
          backgroundId: backgroundIds.courtyardTree,
          stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
          characters: [],
          segments: [choiceSegment],
        },
        segment: choiceSegment,
      }),
      playSideLine: () => {},
      speakPrompt: () => {},
      endSegment,
      sideLineActive: () => false,
    } satisfies ChoiceSegmentHost;
  }

  it("a pick ends through the notice: it carries facts only, never a destination", () => {
    const endSegment = vi.fn();
    const choice = mountComposable(() => useChoiceSegment(choiceHost(endSegment)));
    choice.enter();
    choice.pick("cup");
    expect(endSegment).toHaveBeenCalledTimes(1);
    expect(endSegment).toHaveBeenCalledWith({
      recordAs: "symbol",
      optionId: "cup",
    });
  });

  it("leave cancels the pending card settle", () => {
    vi.useFakeTimers();
    try {
      const choice = mountComposable(() =>
        useChoiceSegment(choiceHost(vi.fn())),
      );
      choice.enter();
      expect(choice.cardsSettled.value).toBe(false);
      choice.leave();
      vi.advanceTimersByTime(CHOICE_SETTLE_MS + 500);
      expect(choice.cardsSettled.value).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

const CHOICE_SETTLE_MS = 950;

const seekSegment: SeekSegment = {
  id: "s3-seek",
  type: "seek",
  speaker: characterIds.cat,
  fromRecord: "symbol",
  wrongOnceText: "不是那裡，再找找看！",
  wrongOnceAudio: "mimi-courtyard-seek-try-again",
  wrongTwiceText: "它躲在亮亮的地方喔！",
  wrongTwiceAudio: "mimi-courtyard-seek-glow-hint",
  feedbackStrategy: "practice-ladder",
  swapLine: {
    speaker: characterIds.rabbit,
    text: "好，這張先放著，我們回去選卡片。",
    audio: "buzto-courtyard-swap-card",
  },
  next: "s3-done",
};

describe("seek module contract", () => {
  it("swap ends through the notice, naming the record to clear; its lines live with the core", () => {
    const endSegment = vi.fn();
    const afters: Array<(() => void) | undefined> = [];
    const playedLines: PlaybackLine[] = [];
    const host = {
      current: () => ({
        scene: {
          id: "courtyard-learn",
          backgroundId: backgroundIds.courtyardTree,
          stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
          characters: [],
          segments: [seekSegment],
        },
        segment: seekSegment,
      }),
      playLine: (line: PlaybackLine, after?: () => void) => {
        playedLines.push(line);
        afters.push(after);
      },
      showLine: (line: PlaybackLine) => {
        playedLines.push(line);
      },
      playRecording: () => {},
      records: () => ({ symbol: "cup" }),
      symbolForOption: (optionId: string) =>
        optionId === "cup"
          ? zhuyinSymbolForCardKey("prop-zhuyin-card-cup")
          : null,
      pictureRegistered: () => true,
      pictureFor: (key: string) => ({ src: `/media/${key}.webp`, label: key }),
      endSegment,
    } satisfies SeekSegmentHost;
    const seek = mountComposable(() => useSeekSegment(host));

    seek.enter();
    afters.shift()?.(); // reaction finished -> intro
    afters.shift()?.(); // intro finished -> seeking
    expect(seek.phase.value).toBe("seeking");

    // The module hands its lines to the core, which holds
    // what is on the bubble (US-080 T07d); the module keeps
    // no line of its own.
    expect(playedLines.map((l) => l.text).at(-1)).toContain(
      "就躲在這張卡裡面",
    );

    // Re-enter and run to done, then swap.
    seek.enter();
    afters.shift()?.();
    afters.shift()?.();
    seek.tapHotspot();
    afters.shift()?.(); // found finished -> guide
    afters.shift()?.(); // guide finished -> done
    expect(seek.phase.value).toBe("done");
    seek.swapCard();
    afters.shift()?.(); // swap line finished -> end notice
    expect(endSegment).toHaveBeenCalledTimes(1);
    expect(endSegment).toHaveBeenCalledWith({
      clearRecordKey: "symbol",
    });
  });

  it("leave drops a swap still marked as speaking", () => {
    const afters: Array<(() => void) | undefined> = [];
    const host = {
      current: () => ({
        scene: {
          id: "courtyard-learn",
          backgroundId: backgroundIds.courtyardTree,
          stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
          characters: [],
          segments: [seekSegment],
        },
        segment: seekSegment,
      }),
      playLine: (_line: PlaybackLine, after?: () => void) => {
        afters.push(after);
      },
      showLine: () => {},
      playRecording: () => {},
      records: () => ({ symbol: "cup" }),
      symbolForOption: (optionId: string) =>
        optionId === "cup"
          ? zhuyinSymbolForCardKey("prop-zhuyin-card-cup")
          : null,
      pictureRegistered: () => true,
      pictureFor: (key: string) => ({ src: `/media/${key}.webp`, label: key }),
      endSegment: vi.fn(),
    } satisfies SeekSegmentHost;
    const seek = mountComposable(() => useSeekSegment(host));

    seek.enter();
    afters.shift()?.();
    afters.shift()?.();
    seek.tapHotspot();
    afters.shift()?.();
    afters.shift()?.();
    expect(seek.phase.value).toBe("done");
    seek.swapCard();
    expect(seek.swapSpeaking.value).toBe(true);
    seek.leave();
    expect(seek.swapSpeaking.value).toBe(false);
  });
});

describe("reaction module contract", () => {
  const reactionSegment: ReactionSegment = {
    id: "r1",
    type: "reaction",
    speaker: characterIds.cat,
    text: "好！你想要{want}！",
    next: "r2",
  };

  function reactionHost(
    records: Record<string, string>,
    labels: Record<string, string>,
    setLine: (line: PlaybackLine) => void,
  ): ReactionSegmentHost {
    return {
      current: () => ({
        scene: {
          id: "room",
          backgroundId: backgroundIds.courtyardTree,
          stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
          characters: [],
          segments: [reactionSegment],
        },
        segment: reactionSegment,
      }),
      records: () => records,
      recordLabels: () => labels,
      setLine,
    };
  }

  it("enter resolves the text against the records and hands the core the line", () => {
    const setLine = vi.fn();
    const reaction = useReactionSegment(
      reactionHost({ want: "egg-tart" }, { want: "蛋塔" }, setLine),
    );
    reaction.enter();
    expect(setLine).toHaveBeenCalledTimes(1);
    expect(setLine.mock.calls[0][0]).toMatchObject({
      speakerId: characterIds.cat,
      text: "好！你想要蛋塔！",
    });
    // Leave is safe to call at any point (nothing of the
    // module's own is in progress).
    expect(() => reaction.leave()).not.toThrow();
  });

  // Discriminating test (US-090 brief): a reaction exists
  // because of the records — change the prior record and
  // the reaction's text must change. A line segment given
  // the same treatment would not move; that difference is
  // the line/reaction boundary.
  it("the same segment resolves differently under different records", () => {
    const tart = vi.fn();
    useReactionSegment(
      reactionHost({ want: "egg-tart" }, { want: "蛋塔" }, tart),
    ).enter();
    const pudding = vi.fn();
    useReactionSegment(
      reactionHost({ want: "pudding" }, { want: "奶酪" }, pudding),
    ).enter();
    expect(tart.mock.calls[0][0].text).toBe("好！你想要蛋塔！");
    expect(pudding.mock.calls[0][0].text).toBe("好！你想要奶酪！");
  });

  it("an audio key on the segment rides along on the line", () => {
    const setLine = vi.fn();
    const withAudio: ReactionSegment = {
      ...reactionSegment,
      audio: "mimi-reaction-want",
    };
    const host = reactionHost({}, {}, setLine);
    host.current = () => ({
      scene: {
        id: "room",
        backgroundId: backgroundIds.courtyardTree,
        stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
        characters: [],
        segments: [withAudio],
      },
      segment: withAudio,
    });
    useReactionSegment(host).enter();
    expect(setLine.mock.calls[0][0].audioKey).toBe(
      "mimi-reaction-want",
    );
  });
});

// --- End-to-end through the real player (speech parked) ---

const speakResolvers = vi.hoisted(
  () => [] as Array<(finished: boolean) => void>,
);
// jsdom has no canvas 2d, so the ink measurer cannot run here;
// it is stubbed with one fixed box. These tests assert the seek
// flow, not scale values — the derivation's numbers are pinned
// by services/revealScale's golden test (US-109 T03).
vi.mock("@/services/glyphInk", () => ({
  glyphInkBox: () => ({ width: 0.8, height: 0.85 }),
}));

vi.mock("@/composables/useSpeech", () => ({
  useSpeech: () => ({
    speak: () =>
      new Promise<boolean>((resolve) => {
        speakResolvers.push(resolve);
      }),
    cancel: () => {
      speakResolvers.pop()?.(false);
    },
  }),
}));

async function finishUntil(
  wrapper: { text: () => string },
  text: string,
) {
  for (let i = 0; i < 12 && !wrapper.text().includes(text); i++) {
    const resolve = speakResolvers.shift();
    if (!resolve) break;
    resolve(true);
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
  }
  expect(wrapper.text()).toContain(text);
}

async function passLeadIn(wrapper: {
  findAll: (s: string) => Array<{ element: Element }>;
}) {
  const firstCard = () =>
    wrapper.findAll(".layered-card")[0]?.element as
      | HTMLButtonElement
      | undefined;
  for (let i = 0; i < 24; i++) {
    if (firstCard() && !firstCard()!.disabled) return;
    const resolve = speakResolvers.shift();
    if (resolve) {
      resolve(true);
      await new Promise((r) => setTimeout(r, 0));
    } else {
      await new Promise((r) => setTimeout(r, 50));
    }
    await nextTick();
  }
  expect(firstCard()?.disabled).toBe(false);
}

function script(): ScriptData {
  return {
    id: "519de1cb-f535-4e70-8858-f7eecbdc55f6",
    title: "大樹下聽音找卡",
    presentation: "layered",
    start: "s2-pick",
    words: {},
    scenes: [
      {
        id: "courtyard-pick",
        backgroundId: backgroundIds.courtyardTree,
        stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
        characters: [characterIds.rabbit, characterIds.cat],
        layers: [
          { kind: "character", id: characterIds.rabbit, pose: "point-right", x: 13, y: 71, height: 44 },
          { kind: "character", id: characterIds.cat, pose: "ask-front", x: 87, y: 73, height: 40 },
          { kind: "picture", id: zhuyinCardIds.cup, x: 32, y: 44, height: 42 },
          { kind: "picture", id: zhuyinCardIds.door, x: 50, y: 44, height: 42 },
          { kind: "picture", id: zhuyinCardIds.sprout, x: 68, y: 44, height: 42 },
        ],
        segments: [choiceSegment],
      },
      {
        id: "courtyard-learn",
        backgroundId: backgroundIds.courtyardTree,
        stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
        characters: [characterIds.rabbit, characterIds.cat],
        layers: [
          { kind: "character", id: characterIds.rabbit, pose: "point-right", x: 10, y: 72, height: 42 },
          { kind: "character", id: characterIds.cat, pose: "ask-front", x: 89, y: 76, height: 34 },
        ],
        segments: [
          seekSegment,
          {
            id: "s3-done",
            type: "ending",
            speaker: characterIds.cat,
            text: "",
          },
        ],
      },
    ],
  };
}

describe("three hooks through the player", () => {
  it("pick ends through the core: the record is written and seek resolves the picked symbol", async () => {
    speakResolvers.length = 0;
    const wrapper = mount(LayeredCartoon, { props: { script: script() } });
    await passLeadIn(wrapper);
    await wrapper.findAll(".layered-card")[0].trigger("click");
    // The seek segment only resolves its symbol when the core
    // wrote the pick record on the end notice.
    await finishUntil(wrapper, "就躲在這張卡裡面");
  });

  it("swap ends through the core: back on the pick segment with a fresh prompt", async () => {
    speakResolvers.length = 0;
    const wrapper = mount(LayeredCartoon, { props: { script: script() } });
    await passLeadIn(wrapper);
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await finishUntil(wrapper, "就躲在這張卡裡面");
    // Finish the intro line so the seek phase opens for taps.
    const introDone = speakResolvers.shift();
    introDone?.(true);
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    await wrapper.find(".seek-hotspot").trigger("click");
    await finishUntil(wrapper, "還可以再聽一次喔");
    // Guide line finishing lands the done phase and its buttons.
    const resolve = speakResolvers.shift();
    resolve?.(true);
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    const swap = wrapper
      .findAll("button")
      .find((b) => b.text().includes("換一張卡"));
    expect(swap).toBeDefined();
    await swap!.trigger("click");
    await finishUntil(wrapper, "我們回去選卡片");
    // The swap line finishing fires the end notice: the core
    // clears the record and returns to the pick segment.
    const back = speakResolvers.shift();
    back?.(true);
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    await passLeadIn(wrapper);
    expect(wrapper.text()).toContain("你想先認識哪一張？");
    expect(wrapper.findAll(".layered-card")).toHaveLength(3);
  });
});
