import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  CHOICE_CONSTANTS,
  choiceLoadError,
  useChoiceSegment,
} from "@/composables/cartoon/useChoiceSegment";
import {
  choiceBatchingStrategies,
  choiceRoundStrategies,
  type ChoiceRoundStrategy,
} from "@/composables/cartoon/strategyRegistry";
import type {
  ChoiceSegment,
  ScriptScene,
} from "@/interfaces/flow";
import type { ChoiceSegmentHost } from "@/interfaces/playback";

function option(id: string) {
  return {
    id,
    kind: "item" as const,
    itemId: id,
    name: id,
    text: id,
    next: "done" as const,
  };
}

function choiceSegment(
  overrides: Partial<ChoiceSegment> = {},
): ChoiceSegment {
  return {
    id: "choice-1",
    type: "choice",
    speaker: "speaker-1",
    prompt: "選一個",
    batchingStrategy: "all",
    recordAs: "answer",
    options: [option("a"), option("b"), option("c")],
    ...overrides,
  };
}

function answeringSegment(
  overrides: Partial<ChoiceSegment> = {},
): ChoiceSegment {
  return choiceSegment({
    inSegmentAnswering: {
      answerOptionId: "b",
      wrongLine: { speaker: "speaker-1", text: "再想想看", audio: "wrong" },
      correctLine: { speaker: "speaker-1", text: "找到了", audio: "correct" },
      wrongEffects: [{ id: "shake" }],
      correctEffects: [{ id: "sparkle" }],
    },
    ...overrides,
  });
}

function makeHost(segment: ChoiceSegment) {
  const scene: ScriptScene = {
    id: "scene-1",
    backgroundId: "bg-1",
    stageMode: "mode-1",
    characters: [],
    segments: [segment],
  };
  const endSegment = vi.fn();
  const playSideLine = vi.fn();
  let sideActive = false;
  const host: ChoiceSegmentHost = {
    current: () => ({ scene, segment }),
    playSideLine,
    speakPrompt: vi.fn(),
    endSegment,
    sideLineActive: () => sideActive,
  };
  return {
    host,
    endSegment,
    playSideLine,
    setSideActive(value: boolean) {
      sideActive = value;
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useChoiceSegment pick (undeclared segment, regression)", () => {
  it("pick ends the segment at once with the recorded option", () => {
    const { host, endSegment } = makeHost(choiceSegment());
    const module = useChoiceSegment(host);
    module.pick("a");
    expect(endSegment).toHaveBeenCalledTimes(1);
    expect(endSegment).toHaveBeenCalledWith({
      recordAs: "answer",
      optionId: "a",
    });
  });

  it("pick of an unknown option and pick while a side line plays are ignored", () => {
    const { host, endSegment, setSideActive } = makeHost(choiceSegment());
    const module = useChoiceSegment(host);
    module.pick("nope");
    setSideActive(true);
    module.pick("a");
    expect(endSegment).not.toHaveBeenCalled();
  });
});

describe("useChoiceSegment in-segment answering (A19, US-069 S4 T05)", () => {
  it("wrong pick stays in the segment: no end, wrong line and effects exposed, then a correct pick still works", () => {
    const { host, endSegment, playSideLine } = makeHost(answeringSegment());
    const module = useChoiceSegment(host);
    module.enter();
    module.pick("a");
    expect(endSegment).not.toHaveBeenCalled();
    expect(playSideLine).toHaveBeenCalledWith({
      speakerId: "speaker-1",
      text: "再想想看",
      audioKey: "wrong",
    });
    expect(module.lastWrongOptionId.value).toBe("a");
    expect(module.answerEffects.value).toEqual([{ id: "shake" }]);
    expect(module.inSegmentAnswered.value).toBe(false);

    module.pick("b");
    expect(endSegment).not.toHaveBeenCalled();
    expect(module.inSegmentAnswered.value).toBe(true);
    expect(module.lastWrongOptionId.value).toBeNull();
  });

  it("correct pick stays in the segment: answered, correct line and effects exposed", () => {
    const { host, endSegment, playSideLine } = makeHost(answeringSegment());
    const module = useChoiceSegment(host);
    module.enter();
    module.pick("b");
    expect(endSegment).not.toHaveBeenCalled();
    expect(playSideLine).toHaveBeenCalledWith({
      speakerId: "speaker-1",
      text: "找到了",
      audioKey: "correct",
    });
    expect(module.inSegmentAnswered.value).toBe(true);
    expect(module.answerEffects.value).toEqual([{ id: "sparkle" }]);
  });

  it("finish after the correct pick ends the segment once, and it is the only recorded pick", () => {
    const { host, endSegment } = makeHost(answeringSegment());
    const module = useChoiceSegment(host);
    module.enter();
    module.pick("a");
    module.pick("c");
    module.pick("b");
    module.finish("continue");
    expect(endSegment).toHaveBeenCalledTimes(1);
    expect(endSegment).toHaveBeenCalledWith({
      recordAs: "answer",
      optionId: "continue",
    });
  });

  it("setCurrentAnswer moves the answer to the next round and resets the round state", () => {
    const { host, endSegment } = makeHost(
      answeringSegment({
        inSegmentAnswering: { wrongLine: undefined, correctLine: undefined },
      }),
    );
    const module = useChoiceSegment(host);
    module.enter();
    // No declared answer and none set yet: the first pick the
    // module cannot judge is a data/caller error, not a wrong.
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    module.pick("b");
    expect(endSegment).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();

    module.setCurrentAnswer("c");
    module.pick("b");
    expect(module.inSegmentAnswered.value).toBe(false);
    expect(module.lastWrongOptionId.value).toBe("b");
    module.pick("c");
    expect(module.inSegmentAnswered.value).toBe(true);

    module.setCurrentAnswer("a");
    expect(module.inSegmentAnswered.value).toBe(false);
    expect(module.lastWrongOptionId.value).toBeNull();
    expect(module.answerEffects.value).toEqual([]);
    module.pick("a");
    expect(module.inSegmentAnswered.value).toBe(true);
  });

  it("finish before the correct pick does not end the segment and reports the error", () => {
    const { host, endSegment } = makeHost(answeringSegment());
    const module = useChoiceSegment(host);
    module.enter();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    module.finish("continue");
    expect(endSegment).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it("parentPick on a declared segment ends at once with the designated option", () => {
    const { host, endSegment } = makeHost(answeringSegment());
    const module = useChoiceSegment(host);
    module.enter();
    module.parentPick("a");
    expect(endSegment).toHaveBeenCalledTimes(1);
    expect(endSegment).toHaveBeenCalledWith({
      recordAs: "answer",
      optionId: "a",
    });
  });

  it("leave clears the in-segment answering state", () => {
    const { host } = makeHost(answeringSegment());
    const module = useChoiceSegment(host);
    module.enter();
    module.pick("a");
    module.leave();
    expect(module.inSegmentAnswered.value).toBe(false);
    expect(module.lastWrongOptionId.value).toBeNull();
    expect(module.answerEffects.value).toEqual([]);
  });
});

describe("choiceLoadError in-segment answering (A19)", () => {
  it("an answerOptionId outside the options fails the load", () => {
    const segment = answeringSegment({
      inSegmentAnswering: { answerOptionId: "nope" },
    });
    expect(choiceLoadError(segment)).toContain("choice-1/nope");
  });

  it("a declared answer among the options loads cleanly", () => {
    expect(choiceLoadError(answeringSegment())).toBeNull();
  });

  it("a per-round declaration without answerOptionId loads cleanly", () => {
    const segment = answeringSegment({ inSegmentAnswering: {} });
    expect(choiceLoadError(segment)).toBeNull();
  });
});

describe("useChoiceSegment rounds (US-069 S4 T07)", () => {
  const testRounds: ChoiceRoundStrategy = {
    pickTarget: (options, rng) =>
      options[Math.floor(rng() * options.length)],
    promptRecordingKey: (_segment, target) => `rec-${target.id}`,
    wrongLine: (_segment, target) => ({
      speakerId: "speaker-1",
      text: `hint-${target.id}`,
    }),
    correctLine: (_segment, target) => ({
      speakerId: "speaker-1",
      text: `good-${target.id}`,
    }),
  };

  beforeEach(() => {
    choiceRoundStrategies["test-rounds"] = testRounds;
    choiceBatchingStrategies["test-pairs"] = {
      batches: true,
      deal: (options) => [
        [options[0], options[1]],
        [options[2]],
      ],
    };
  });

  afterEach(() => {
    delete choiceRoundStrategies["test-rounds"];
    delete choiceBatchingStrategies["test-pairs"];
    vi.useRealTimers();
  });

  function roundSegment(
    overrides: Partial<ChoiceSegment> = {},
  ): ChoiceSegment {
    return choiceSegment({
      batchingStrategy: "test-pairs",
      inSegmentAnswering: {},
      roundStrategy: "test-rounds",
      leadIn: { speaker: "speaker-1", text: "開場" },
      roundLeadIn: { speaker: "speaker-1", text: "聽好喔" },
      afterCorrectLine: { speaker: "speaker-1", text: "還要嗎" },
      ...overrides,
    });
  }

  function makeRoundHost(
    segment: ChoiceSegment,
    withRecording = true,
  ) {
    const scene: ScriptScene = {
      id: "scene-1",
      backgroundId: "bg-1",
      stageMode: "mode-1",
      characters: [],
      segments: [segment],
    };
    const endSegment = vi.fn();
    const playSideLine = vi.fn(
      (_line: unknown, after?: () => void) => after?.(),
    );
    const playRecording = vi.fn();
    const speakPrompt = vi.fn();
    const host: ChoiceSegmentHost = {
      current: () => ({ scene, segment }),
      playSideLine: playSideLine as ChoiceSegmentHost["playSideLine"],
      speakPrompt,
      endSegment,
      sideLineActive: () => false,
      ...(withRecording ? { playRecording } : {}),
    };
    return { host, endSegment, playSideLine, playRecording, speakPrompt };
  }

  function enterRound(
    segment: ChoiceSegment,
    rng: () => number = () => 0,
    withRecording = true,
  ) {
    const parts = makeRoundHost(segment, withRecording);
    const module = useChoiceSegment(parts.host, rng);
    vi.useFakeTimers();
    module.enter();
    vi.advanceTimersByTime(CHOICE_CONSTANTS.cardSettleMs);
    vi.useRealTimers();
    return { module, ...parts };
  }

  function sideTexts(playSideLine: ReturnType<typeof vi.fn>) {
    return playSideLine.mock.calls.map(
      (call) => (call[0] as { text: string }).text,
    );
  }

  it("starts the first round after the lead-in: target picked, round prompt played, segment prompt not spoken", () => {
    const { module, playSideLine, playRecording, speakPrompt } =
      enterRound(roundSegment());
    expect(module.roundTargetOptionId.value).toBe("a");
    expect(sideTexts(playSideLine)).toEqual(["開場", "聽好喔"]);
    expect(playRecording).toHaveBeenCalledWith("rec-a");
    expect(speakPrompt).not.toHaveBeenCalled();
  });

  it("starts a round at settle even without a lead-in", () => {
    const { module, playRecording } = enterRound(
      roundSegment({ leadIn: undefined }),
    );
    expect(module.roundTargetOptionId.value).toBe("a");
    expect(playRecording).toHaveBeenCalledWith("rec-a");
  });

  it("wrong pick plays the strategy's line for the target, correct pick plays its line then the after-correct line", () => {
    const { module, endSegment, playSideLine } = enterRound(roundSegment());
    playSideLine.mockClear();
    module.pick("b");
    expect(sideTexts(playSideLine)).toEqual(["hint-a"]);
    expect(endSegment).not.toHaveBeenCalled();
    expect(module.lastWrongOptionId.value).toBe("b");
    playSideLine.mockClear();
    module.pick("a");
    expect(sideTexts(playSideLine)).toEqual(["good-a", "還要嗎"]);
    expect(module.inSegmentAnswered.value).toBe(true);
    expect(endSegment).not.toHaveBeenCalled();
  });

  it("replayRoundPrompt replays the round lead-in and the same recording", () => {
    const { module, playSideLine, playRecording } = enterRound(roundSegment());
    playSideLine.mockClear();
    playRecording.mockClear();
    module.replayRoundPrompt();
    expect(sideTexts(playSideLine)).toEqual(["聽好喔"]);
    expect(playRecording).toHaveBeenCalledWith("rec-a");
  });

  it("nextRound walks the dealt batches, then redeals when they run out", () => {
    const { module, playRecording } = enterRound(roundSegment());
    module.pick("a");
    module.nextRound();
    expect(module.roundTargetOptionId.value).toBe("c");
    expect(playRecording).toHaveBeenLastCalledWith("rec-c");
    module.pick("c");
    module.nextRound();
    expect(module.roundTargetOptionId.value).toBe("a");
    expect(playRecording).toHaveBeenLastCalledWith("rec-a");
  });

  it("nextRound before the round is answered reports an error and does not move", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { module, playRecording } = enterRound(roundSegment());
    playRecording.mockClear();
    module.nextRound();
    expect(error).toHaveBeenCalled();
    expect(module.roundTargetOptionId.value).toBe("a");
    expect(playRecording).not.toHaveBeenCalled();
  });

  it("finishRound records the round's target, once", () => {
    const { module, endSegment } = enterRound(roundSegment());
    module.pick("a");
    module.finishRound();
    expect(endSegment).toHaveBeenCalledTimes(1);
    expect(endSegment).toHaveBeenCalledWith({
      recordAs: "answer",
      optionId: "a",
    });
  });

  it("finishRound before the round is answered reports an error and does not end", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { module, endSegment } = enterRound(roundSegment());
    module.finishRound();
    expect(error).toHaveBeenCalled();
    expect(endSegment).not.toHaveBeenCalled();
  });

  it("a host without playRecording is reported loudly, naming the segment; the round still stands", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { module } = enterRound(roundSegment(), () => 0, false);
    expect(module.roundTargetOptionId.value).toBe("a");
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining("playRecording"),
    );
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining("choice-1"),
    );
  });

  it("lastWrongPickSeq increments on every wrong pick, including the same card twice", () => {
    const { module } = enterRound(roundSegment());
    module.pick("b");
    expect(module.lastWrongPickSeq.value).toBe(1);
    module.pick("b");
    expect(module.lastWrongPickSeq.value).toBe(2);
    module.pick("a");
    expect(module.lastWrongPickSeq.value).toBe(2);
  });

  it("round segments never offer reshuffle; plain batching segments still do", () => {
    const round = enterRound(roundSegment());
    expect(round.module.canReshuffle.value).toBe(false);
    const { host } = makeHost(
      choiceSegment({ batchingStrategy: "test-pairs", exhaustedLine: { speaker: "speaker-1", text: "沒了" } }),
    );
    const plain = useChoiceSegment(host);
    plain.enter();
    expect(plain.canReshuffle.value).toBe(true);
  });
});

describe("choiceLoadError rounds (US-069 S4 T07)", () => {
  beforeEach(() => {
    choiceRoundStrategies["test-rounds"] = {
      pickTarget: (options) => options[0],
      promptRecordingKey: () => "rec",
      wrongLine: () => ({ speakerId: "s", text: "w" }),
      correctLine: () => ({ speakerId: "s", text: "c" }),
    };
  });

  afterEach(() => {
    delete choiceRoundStrategies["test-rounds"];
  });

  it("an unknown round strategy name fails the load", () => {
    const segment = choiceSegment({
      inSegmentAnswering: {},
      roundStrategy: "nope",
    });
    expect(choiceLoadError(segment)).toContain("未知的回合策略");
  });

  it("a round strategy without in-segment answering fails the load", () => {
    const segment = choiceSegment({ roundStrategy: "test-rounds" });
    expect(choiceLoadError(segment)).toContain("inSegmentAnswering");
  });

  it("round lines without a round strategy fail the load", () => {
    const segment = choiceSegment({
      inSegmentAnswering: {},
      roundLeadIn: { speaker: "speaker-1", text: "聽好喔" },
    });
    expect(choiceLoadError(segment)).toContain("roundStrategy");
  });

  it("a complete round declaration loads cleanly", () => {
    const segment = choiceSegment({
      inSegmentAnswering: {},
      roundStrategy: "test-rounds",
      roundLeadIn: { speaker: "speaker-1", text: "聽好喔" },
      afterCorrectLine: { speaker: "speaker-1", text: "還要嗎" },
    });
    expect(choiceLoadError(segment)).toBeNull();
  });
});
