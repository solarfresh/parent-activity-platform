import { describe, expect, it } from "vitest";

import { choiceSegmentValidator } from "@/composables/cartoon/useChoiceSegment";
import { seekSegmentValidator } from "@/composables/cartoon/useSeekSegment";
import type {
  ScriptData,
  ScriptScene,
  ScriptSegment,
} from "@/interfaces/flow";
import type { LocatedSegment } from "@/interfaces/playback";
import type { ValidationLookups } from "@/interfaces/playerModules";
import { validateScript } from "@/services/scriptValidation";

/** Load validation (US-114 T01/T02): each case feeds the
 *  pure function a minimal script plus fake catalog
 *  lookups and pins the exact error string the load screen
 *  shows — the strings are user-facing wording, moved
 *  unchanged from LayeredCartoon's layerError computed.
 *  Segment-specific cases route through the dispatch table
 *  into the segment modules' own validators (T02). Ids
 *  double as catalog keys here (the media resolution falls
 *  back to the id itself), so the fake hasMedia is keyed
 *  by the fixture ids. */

const line: ScriptSegment = {
  id: "line-1",
  type: "line",
  speaker: "rabbit",
  text: "嗨",
  next: "line-1",
} as ScriptSegment;

function scene(overrides: Partial<ScriptScene>): ScriptScene {
  return {
    id: "scene-1",
    backgroundId: "bg-1",
    stageMode: "warm",
    characters: [],
    segments: [line],
    ...overrides,
  } as ScriptScene;
}

function script(scenes: ScriptScene[]): ScriptData {
  return {
    id: "script-1",
    title: "測試",
    presentation: "layered",
    start: "line-1",
    words: {},
    scenes,
  } as ScriptData;
}

function locatedOf(s: ScriptData): Map<string, LocatedSegment> {
  const map = new Map<string, LocatedSegment>();
  for (const sc of s.scenes) {
    for (const segment of sc.segments) {
      map.set(segment.id, { scene: sc, segment });
    }
  }
  return map;
}

function lookups(carriedMedia: string[]): ValidationLookups {
  const carried = new Set(carriedMedia);
  return {
    kindOf: () => null,
    hasMedia: (key, name) => carried.has(`${key}|${name}`),
  };
}

const BG = "bg-1|image";

function choiceSegment(options: unknown[], extra: object = {}): ScriptSegment {
  return {
    id: "choice-1",
    type: "choice",
    speaker: "rabbit",
    prompt: "選一個",
    recordAs: "pick",
    batchingStrategy: "all",
    options,
    ...extra,
  } as unknown as ScriptSegment;
}

function run(s: ScriptData, carriedMedia: string[]) {
  return validateScript(s, locatedOf(s), lookups(carriedMedia));
}

describe("validateScript global checks (US-114 T01)", () => {
  it("a valid script returns null", () => {
    const s = script([
      scene({
        layers: [{ kind: "picture", id: "pic-1", x: 0, y: 0, height: 10 }],
      }),
    ]);
    expect(run(s, [BG, "pic-1|image"])).toBe(null);
  });

  it("an unregistered background fails the load, naming the id", () => {
    expect(run(script([scene({})]), [])).toBe("未登記的圖層背景：bg-1");
  });

  it("an unregistered picture layer fails, naming the layer", () => {
    const s = script([
      scene({
        layers: [{ kind: "picture", id: "pic-9", x: 0, y: 0, height: 10 }],
      }),
    ]);
    expect(run(s, [BG])).toBe("未登記的圖層圖片：pic-9");
  });

  it("an unregistered character pose fails, naming layer and pose", () => {
    const s = script([
      scene({
        layers: [
          { kind: "character", id: "rabbit", pose: "wave", x: 0, y: 0 },
        ],
      }),
    ]);
    expect(run(s, [BG])).toBe("未登記的角色姿勢：rabbit／wave");
  });
});

describe("choice validator through the dispatch (US-114 T02)", () => {
  it("a choice option without a kind is a script error", () => {
    const s = script([
      scene({ segments: [choiceSegment([{ id: "o1", text: "甲" }])] }),
    ]);
    expect(run(s, [BG])).toBe("選項 choice-1／o1 未宣告 kind（item／text）");
  });

  it("an item option without itemId is a script error", () => {
    const s = script([
      scene({
        segments: [choiceSegment([{ id: "o1", kind: "item", text: "甲" }])],
      }),
    ]);
    expect(run(s, [BG])).toBe("選項 choice-1／o1 是 item 選項但缺 itemId");
  });

  it("a text option carrying itemId is a script error", () => {
    const s = script([
      scene({
        segments: [
          choiceSegment([
            { id: "o1", kind: "text", text: "甲", itemId: "item-1" },
          ]),
        ],
      }),
    ]);
    expect(run(s, [BG])).toBe("選項 choice-1／o1 是 text 選項但帶了 itemId");
  });

  it("an unregistered option picture is a script error", () => {
    const s = script([
      scene({
        segments: [
          choiceSegment([
            { id: "o1", kind: "text", text: "甲", pictureId: "pic-7" },
          ]),
        ],
      }),
    ]);
    expect(run(s, [BG])).toBe("未登記的選項圖片：pic-7");
  });

  it("an option picture outside the scene layers is a script error", () => {
    const s = script([
      scene({
        segments: [
          choiceSegment([
            { id: "o1", kind: "text", text: "甲", pictureId: "pic-7" },
          ]),
        ],
      }),
    ]);
    expect(run(s, [BG, "pic-7|image"])).toBe(
      "選項圖片不在場景圖層中：pic-7",
    );
  });

  it("the module's own segment check fires through the dispatch", () => {
    const s = script([
      scene({
        segments: [
          choiceSegment([{ id: "o1", kind: "text", text: "甲" }], {
            batchingStrategy: undefined,
          }),
        ],
      }),
    ]);
    expect(run(s, [BG])).toBe(
      "選卡段落未帶組批策略（batchingStrategy）：choice-1",
    );
  });

  it("the choice validator also answers when called directly", () => {
    const s = script([
      scene({ segments: [choiceSegment([{ id: "o1", text: "甲" }])] }),
    ]);
    expect(choiceSegmentValidator(locatedOf(s), lookups([BG]))).toBe(
      "選項 choice-1／o1 未宣告 kind（item／text）",
    );
  });
});

describe("seek validator through the dispatch (US-114 T02)", () => {
  const seek = {
    id: "seek-1",
    type: "seek",
    speaker: "rabbit",
    fromRecord: "pick",
    wrongOnceText: "再想想",
    wrongTwiceText: "看這裡",
    feedbackStrategy: "swap",
  } as unknown as ScriptSegment;

  it("a seek whose source choice mixes kinds is a script error", () => {
    const s = script([
      scene({
        segments: [
          choiceSegment([{ id: "o1", kind: "text", text: "甲" }]),
          seek,
        ],
      }),
    ]);
    expect(run(s, [BG])).toBe(
      "seek 段落 seek-1 的來源選項須全為 item：choice-1",
    );
  });

  it("the seek validator also answers when called directly", () => {
    const s = script([
      scene({
        segments: [
          choiceSegment([{ id: "o1", kind: "text", text: "甲" }]),
          seek,
        ],
      }),
    ]);
    expect(seekSegmentValidator(locatedOf(s), lookups([BG]))).toBe(
      "seek 段落 seek-1 的來源選項須全為 item：choice-1",
    );
  });
});
