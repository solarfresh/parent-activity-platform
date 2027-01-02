import { afterEach, describe, expect, it, vi } from "vitest";

import {
  choiceLoadError,
  useChoiceSegment,
} from "@/composables/cartoon/useChoiceSegment";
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
