import { computed, ref } from "vue";
import { describe, expect, it } from "vitest";

import type { LocatedSegment } from "@/interfaces/playback";
import type {
  PlaybackFlow,
  SegmentHostCore,
  SegmentHostDeps,
  SegmentHostFactory,
  SharedPlaybackState,
  SpeechHead,
  ValidateScript,
} from "@/interfaces/playerModules";

/** Type smoke test for the player module contracts
 *  (US-113 T01): fake implementations are assembled against
 *  the contract types so the contracts are proven to fit
 *  together — a contract nothing has ever been assigned to
 *  is a dead type, and the modules of US-114 to US-118 are
 *  built against these shapes. The runtime assertions are
 *  deliberately trivial; the assembly itself, checked by
 *  vue-tsc, is the test. */

const fakeValidate: ValidateScript = (script, located, lookups) => {
  if (!lookups.kindOf(script.start)) return "missing start";
  return located.has(script.start) ? null : "start not located";
};

const fakeHead: SpeechHead = {
  speak: async () => "finished",
  playModuleLine: () => {},
  setLine: () => {},
  clearLine: () => {},
  invalidate: () => {},
  replayCurrent: () => {},
  armTapReplay: () => {},
  disarmTapReplay: () => {},
  handleFirstTap: () => {},
  lineDone: ref(false),
  bubbleText: computed(() => ""),
  bubbleSpeaker: computed(() => ""),
};

const fakeFlow: PlaybackFlow = {
  start: () => {},
  goTo: () => {},
  writeRecord: () => {},
  clearRecord: () => {},
  current: computed<LocatedSegment | null>(() => null),
  showContinue: computed(() => false),
  recordLabels: ref({}),
};

const fakeHostFactory: SegmentHostFactory = (
  deps: SegmentHostDeps,
): SegmentHostCore => {
  void deps.flow;
  void deps.head;
  return { enter: () => {}, leave: () => {} };
};

describe("player module contracts (US-113 T01)", () => {
  it("assemble against each other: host deps carry the flow and the head", () => {
    const host = fakeHostFactory({ flow: fakeFlow, head: fakeHead });
    expect(typeof host.enter).toBe("function");
    expect(typeof host.leave).toBe("function");
  });

  it("the validation contract runs as a pure function of its three inputs", () => {
    const located = new Map<string, LocatedSegment>();
    const error = fakeValidate(
      {
        id: "s",
        title: "t",
        presentation: "layered",
        start: "nowhere",
        words: {},
        scenes: [],
      },
      located,
      { kindOf: () => null, hasMedia: () => false },
    );
    expect(error).toBe("missing start");
  });

  it("the shared state assembles from plain refs and computeds", () => {
    const currentId = ref("seg-1");
    const state: SharedPlaybackState = {
      located: computed(() => new Map<string, LocatedSegment>()),
      currentId,
      current: computed(() => null),
      records: ref({}),
      recordLabels: ref({}),
      moduleLine: ref(null),
      lineDone: ref(false),
    };
    expect(state.currentId.value).toBe("seg-1");
    expect(state.located.value.size).toBe(0);
  });

  it("the head reports one of the three speech outcomes", async () => {
    await expect(fakeHead.speak({ speakerId: "x", text: "hi" })).resolves.toBe(
      "finished",
    );
  });
});
