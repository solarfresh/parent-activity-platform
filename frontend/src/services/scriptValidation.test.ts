import { describe, expect, it } from "vitest";

import type {
  ScriptData,
  ScriptScene,
  ScriptSegment,
} from "@/interfaces/flow";
import type { LocatedSegment } from "@/interfaces/playback";
import type { ValidationLookups } from "@/interfaces/playerModules";
import { validateScript } from "@/services/scriptValidation";

/** Load validation (US-114 T01): each case feeds the pure
 *  function a minimal script plus fake catalog lookups and
 *  pins the exact error string the load screen shows — the
 *  strings are user-facing wording, moved unchanged from
 *  LayeredCartoon's layerError computed. Ids double as
 *  catalog keys here (the media resolution falls back to
 *  the id itself), so the fake hasMedia is keyed by the
 *  fixture ids. */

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

function lookups(carriedMedia: string[]): ValidationLookups {
  const carried = new Set(carriedMedia);
  return {
    kindOf: () => null,
    hasMedia: (key, name) => carried.has(`${key}|${name}`),
  };
}

const noLocated = new Map<string, LocatedSegment>();
const BG = "bg-1|image";

function choiceSegment(options: unknown[]): ScriptSegment {
  return {
    id: "choice-1",
    type: "choice",
    speaker: "rabbit",
    prompt: "選一個",
    recordAs: "pick",
    batchingStrategy: "all",
    options,
  } as unknown as ScriptSegment;
}

describe("validateScript (US-114 T01)", () => {
  it("a valid script returns null", () => {
    const s = script([
      scene({
        layers: [{ kind: "picture", id: "pic-1", x: 0, y: 0, height: 10 }],
      }),
    ]);
    expect(validateScript(s, noLocated, lookups([BG, "pic-1|image"]))).toBe(
      null,
    );
  });

  it("an unregistered background fails the load, naming the id", () => {
    const s = script([scene({})]);
    expect(validateScript(s, noLocated, lookups([]))).toBe(
      "未登記的圖層背景：bg-1",
    );
  });

  it("an unregistered picture layer fails, naming the layer", () => {
    const s = script([
      scene({
        layers: [{ kind: "picture", id: "pic-9", x: 0, y: 0, height: 10 }],
      }),
    ]);
    expect(validateScript(s, noLocated, lookups([BG]))).toBe(
      "未登記的圖層圖片：pic-9",
    );
  });

  it("an unregistered character pose fails, naming layer and pose", () => {
    const s = script([
      scene({
        layers: [
          { kind: "character", id: "rabbit", pose: "wave", x: 0, y: 0 },
        ],
      }),
    ]);
    expect(validateScript(s, noLocated, lookups([BG]))).toBe(
      "未登記的角色姿勢：rabbit／wave",
    );
  });

  it("a choice option without a kind is a script error", () => {
    const s = script([
      scene({
        segments: [choiceSegment([{ id: "o1", text: "甲" }])],
      }),
    ]);
    expect(validateScript(s, noLocated, lookups([BG]))).toBe(
      "選項 choice-1／o1 未宣告 kind（item／text）",
    );
  });

  it("an item option without itemId is a script error", () => {
    const s = script([
      scene({
        segments: [
          choiceSegment([{ id: "o1", kind: "item", text: "甲" }]),
        ],
      }),
    ]);
    expect(validateScript(s, noLocated, lookups([BG]))).toBe(
      "選項 choice-1／o1 是 item 選項但缺 itemId",
    );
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
    expect(validateScript(s, noLocated, lookups([BG]))).toBe(
      "選項 choice-1／o1 是 text 選項但帶了 itemId",
    );
  });

  it("an option picture outside the scene layers is a script error", () => {
    const s = script([
      scene({
        segments: [
          choiceSegment([
            {
              id: "o1",
              kind: "text",
              text: "甲",
              pictureId: "pic-7",
            },
          ]),
        ],
      }),
    ]);
    expect(validateScript(s, noLocated, lookups([BG, "pic-7|image"]))).toBe(
      "選項圖片不在場景圖層中：pic-7",
    );
  });

  it("a seek whose source choice mixes kinds is a script error", () => {
    const seek = {
      id: "seek-1",
      type: "seek",
      speaker: "rabbit",
      fromRecord: "pick",
      wrongOnceText: "再想想",
      wrongTwiceText: "看這裡",
      feedbackStrategy: "swap",
    } as unknown as ScriptSegment;
    const s = script([
      scene({
        segments: [
          choiceSegment([{ id: "o1", kind: "text", text: "甲" }]),
          seek,
        ],
      }),
    ]);
    expect(validateScript(s, noLocated, lookups([BG]))).toBe(
      "seek 段落 seek-1 的來源選項須全為 item：choice-1",
    );
  });
});
