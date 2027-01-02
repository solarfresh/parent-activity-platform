// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LayeredCartoon from "@/components/pages/LayeredCartoon.vue";
import type { ScriptData } from "@/interfaces/flow";
import { backgroundIds, characterIds, zhuyinCardIds } from "@/__tests__/seedCatalog";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** Characterization tests for US-080 T02: these pin the layered
 *  player's current observable behavior before the module split
 *  (T03–T06) moves code around, so a move that changes behavior
 *  fails here first. Assertions key on what the child sees —
 *  bubble text, rendered cards and buttons, speak() calls —
 *  never on internal state, so the split may rearrange internals
 *  without touching these tests. Cases already covered by
 *  LayeredCartoon.test.ts (S1 render, pick basics, seek ladder,
 *  segment-boundary stops) and by zhuyinBatches.test.ts (the
 *  batching algorithm itself) are not duplicated here.
 *
 *  Speech is faked with manually finished lines, the same harness
 *  as LayeredCartoon.test.ts: each speak() parks a resolver;
 *  finishNextLine() completes the oldest line. */
const speakResolvers = vi.hoisted(
  () => [] as Array<(finished: boolean) => void>,
);
const speakCalls = vi.hoisted(() => [] as Array<true>);
const cancelCalls = vi.hoisted(() => [] as Array<true>);
// jsdom has no canvas 2d, so the ink measurer cannot run here;
// it is stubbed with one fixed box. These tests assert the seek
// flow, not scale values — the derivation's numbers are pinned
// by services/revealScale's golden test (US-109 T03).
vi.mock("@/services/glyphInk", () => ({
  glyphInkBox: () => ({ width: 0.8, height: 0.85 }),
}));

vi.mock("@/composables/useSpeech", () => ({
  useSpeech: () => ({
    speak: () => {
      speakCalls.push(true);
      return new Promise<boolean>((resolve) => {
        speakResolvers.push(resolve);
      });
    },
    cancel: () => {
      cancelCalls.push(true);
      speakResolvers.pop()?.(false);
    },
  }),
}));

beforeEach(() => {
  speakResolvers.length = 0;
  speakCalls.length = 0;
  cancelCalls.length = 0;
});

async function finishNextLine() {
  const resolve = speakResolvers.shift();
  expect(resolve).toBeDefined();
  resolve!(true);
  await new Promise((r) => setTimeout(r, 0));
  await nextTick();
}

async function failNextLine() {
  const resolve = speakResolvers.shift();
  expect(resolve).toBeDefined();
  resolve!(false);
  await new Promise((r) => setTimeout(r, 0));
  await nextTick();
}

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

/** Seed catalog ids for anchor cards beyond the three that
 *  seedCatalog exports, read from the same seed file. */
const seedCatalogEntries = (
  JSON.parse(
    readFileSync(
      resolve(process.cwd(), "../backend/materials/data/situations.json"),
      "utf-8",
    ),
  ) as {
    catalog: {
      id: string;
      key: string;
      data: { zhuyin?: { glyph: string } };
    }[];
  }
).catalog;
function cardId(key: string): string {
  const item = seedCatalogEntries.find((v) => v.key === key);
  if (!item) throw new Error(`seed catalog has no key "${key}"`);
  return item.id;
}

/** Glyph per anchor card key, from the seed items' teaching
 *  data (US-087) — the same data the player derives at runtime. */
const glyphByCardKey = new Map(
  seedCatalogEntries
    .filter((item) => item.data.zhuyin)
    .map((item) => [item.key, item.data.zhuyin!.glyph]),
);

function script(start = "s1-mimi"): ScriptData {
  return {
    id: "519de1cb-f535-4e70-8858-f7eecbdc55f6",
    title: "大樹下聽音找卡",
    presentation: "layered",
    start,
    words: {},
    scenes: [
      {
        id: "courtyard",
        backgroundId: backgroundIds.courtyardTree,
        stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
        characters: [characterIds.rabbit, characterIds.cat],
        layers: [
          { kind: "character", id: characterIds.cat, pose: "hold-box", x: 62, y: 62, height: 58 },
          { kind: "character", id: characterIds.rabbit, pose: "point-right", x: 22, y: 66, height: 52 },
          { kind: "picture", id: zhuyinCardIds.blank, x: 40, y: 88, height: 9, rotation: -8 },
        ],
        segments: [
          {
            id: "s1-mimi",
            type: "line",
            speaker: characterIds.cat,
            text: "巴茲兔！一陣風把我的注音卡片吹散了，幫我一起找，好嗎？",
            audio: "mimi-courtyard-wind-scattered",
            next: "s1-buzto",
          },
          {
            id: "s1-buzto",
            type: "line",
            speaker: characterIds.rabbit,
            text: "好，別擔心，我們一張一張撿回來。",
            audio: "buzto-courtyard-lets-pick-up",
            next: "s1-mimi-magic",
          },
          {
            id: "s1-mimi-magic",
            type: "line",
            speaker: characterIds.cat,
            text: "這些卡片有魔法喔！要先認識它、陪它過小考驗，它才肯回卡盒。",
            audio: "mimi-courtyard-magic-cards",
            next: "s2-pick",
          },
        ],
      },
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
        segments: [
          {
            id: "s2-pick",
            type: "choice",
            speaker: characterIds.cat,
            prompt: "你想先認識哪一張？",
            batchingStrategy: "zhuyin-grouped",
            parentPanelTitle: "家長指定：點一個注音符號",
            audio: "mimi-courtyard-meet-card",
            leadIn: {
              speaker: characterIds.rabbit,
              text: "看！三張卡在這裡。",
              audio: "buzto-courtyard-three-cards-here",
            },
            reshuffleLine: {
              speaker: characterIds.cat,
              text: "好，看看另外三張！",
              audio: "mimi-courtyard-reshuffle-look",
            },
            exhaustedLine: {
              speaker: characterIds.cat,
              text: "沒有其他卡片了，從這幾張挑一張吧！",
              audio: "mimi-courtyard-no-more-cards",
            },
            recordAs: "symbol",
            options: [
              { id: "cup", kind: "item", itemId: zhuyinCardIds.cup, text: "ㄅ", name: "杯子", next: "s3-seek" },
              { id: "door", kind: "item", itemId: zhuyinCardIds.door, text: "ㄇ", name: "門", next: "s3-seek" },
              { id: "sprout", kind: "item", itemId: zhuyinCardIds.sprout, text: "ㄚ", name: "芽", next: "s3-seek" },
            ],
          },
        ],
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
          {
            id: "s3-seek",
            type: "seek",
            speaker: characterIds.cat,
            fromRecord: "symbol",
            wrongOnceText: "不是那裡，再找找看！",
            wrongOnceAudio: "mimi-courtyard-seek-try-again",
            wrongTwiceText: "它躲在亮亮的地方喔！",
            wrongTwiceAudio: "mimi-courtyard-seek-glow-hint",
            feedbackStrategy: "practice-ladder",
            next: "s3-done",
          },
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

/** A pick segment with six options whose glyphs are pairwise
 *  dissimilar (ㄅ ㄆ ㄇ ㄈ ㄊ ㄋ), so the deal is always exactly
 *  two batches of three, whichever way the shuffle falls. */
function sixOptionScript(): ScriptData {
  const s = script("s2-pick");
  const pickScene = s.scenes[1];
  const cards = [
    { id: "cup", key: "prop-zhuyin-card-cup", name: "杯子" },
    { id: "grandma", key: "prop-zhuyin-card-grandma", name: "婆婆" },
    { id: "door", key: "prop-zhuyin-card-door", name: "門" },
    { id: "spilled", key: "prop-zhuyin-card-spilled-cup", name: "水杯" },
    { id: "soccer", key: "prop-zhuyin-card-soccer", name: "足球" },
    { id: "bird", key: "prop-zhuyin-card-bird", name: "鳥" },
  ];
  pickScene.layers = [
    { kind: "character", id: characterIds.rabbit, pose: "point-right", x: 13, y: 71, height: 44 },
    { kind: "character", id: characterIds.cat, pose: "ask-front", x: 87, y: 73, height: 40 },
    ...cards.map((card, i) => ({
      kind: "picture" as const,
      id: cardId(card.key),
      x: 20 + i * 12,
      y: 44,
      height: 42,
    })),
  ];
  const segment = pickScene.segments[0];
  if (segment.type !== "choice") throw new Error("fixture: not a choice");
  segment.options = cards.map((card) => ({
    id: card.id,
    kind: "item" as const,
    itemId: cardId(card.key),
    text: glyphByCardKey.get(card.key) ?? "",
    name: card.name,
    next: "s3-seek",
  }));
  return s;
}

/** The dealt cards are identified by their artwork URL: the
 *  card images render with an empty alt, and the catalog media
 *  URL carries the card key (…/prop-zhuyin-card-cup/image/…). */
const glyphByCardSlug = new Map(
  [...glyphByCardKey].map(([cardKey, glyph]) => [
    cardKey.replace("prop-zhuyin-card-", ""),
    glyph,
  ]),
);

function dealtGlyphs(wrapper: {
  findAll: (s: string) => Array<{ find: (s: string) => { element: Element } }>;
}): string[] {
  return wrapper
    .findAll(".layered-card")
    .map((card) => {
      const src = card.find("img").element.getAttribute("src") ?? "";
      const match = /prop-zhuyin-card-([a-z-]+)\//.exec(src);
      const glyph = match ? glyphByCardSlug.get(match[1]) : undefined;
      if (!glyph) throw new Error(`card src has no glyph: ${src}`);
      return glyph;
    })
    .sort();
}

describe("LayeredCartoon characterization: line playback (US-080 T02)", () => {
  it("line segments auto-advance within the scene, with no continue button between lines", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script() } });
    expect(wrapper.text()).toContain("一陣風把我的注音卡片吹散了");
    await finishNextLine();
    // The next line follows on its own after the inter-line gap.
    await vi.waitFor(
      () => {
        expect(wrapper.text()).toContain("我們一張一張撿回來");
      },
      { timeout: 3000 },
    );
    expect(
      wrapper.findAll("button").some((b) => b.text() === "繼續"),
    ).toBe(false);
    await finishNextLine();
    await vi.waitFor(
      () => {
        expect(wrapper.text()).toContain("這些卡片有魔法喔");
      },
      { timeout: 3000 },
    );
    await finishNextLine();
    // The next segment lives in another scene, so the chain does
    // NOT auto-advance here (only same-scene line chains do): a
    // continue button appears, and clicking it crosses over.
    const cont = await vi.waitFor(
      () => {
        const button = wrapper
          .findAll("button")
          .find((b) => b.text() === "繼續");
        expect(button).toBeDefined();
        return button!;
      },
      { timeout: 3000 },
    );
    await cont.trigger("click");
    await vi.waitFor(
      () => {
        expect(wrapper.findAll(".layered-card")).toHaveLength(3);
      },
      { timeout: 3000 },
    );
  });

  it("a line cut off mid-way replays on tap and stays on the same line", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script() } });
    await failNextLine();
    const callsBefore = speakCalls.length;
    window.dispatchEvent(new Event("pointerdown"));
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    expect(speakCalls.length).toBe(callsBefore + 1);
    expect(wrapper.text()).toContain("一陣風把我的注音卡片吹散了");
  });
});

describe("LayeredCartoon characterization: choice batches (US-080 T02)", () => {
  it("reshuffle with a next batch plays the reshuffle line and deals the other batch", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: sixOptionScript() },
    });
    await passLeadIn(wrapper);
    const firstBatch = dealtGlyphs(wrapper);
    expect(firstBatch).toHaveLength(3);
    const reshuffle = wrapper
      .findAll("button")
      .find((b) => b.text() === "換一批");
    await reshuffle!.trigger("click");
    expect(wrapper.text()).toContain("好，看看另外三張！");
    // The new batch lands when the reshuffle line finishes; the
    // prompt may still be parked ahead of it, so finish lines
    // until the dealt glyphs change.
    for (let i = 0; i < 6; i++) {
      if (dealtGlyphs(wrapper).join() !== firstBatch.join()) break;
      await finishNextLine();
      await nextTick();
    }
    const secondBatch = dealtGlyphs(wrapper);
    expect(secondBatch).not.toEqual(firstBatch);
    expect(secondBatch).toHaveLength(3);
    // The two batches partition the six-option pool.
    expect(new Set([...firstBatch, ...secondBatch]).size).toBe(6);
  });

});

describe("LayeredCartoon characterization: seek replay (US-080 T02)", () => {
  it("tapping the revealed glyph replays the symbol line", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    await passLeadIn(wrapper);
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await finishUntil(wrapper, "ㄅ 就躲在這張卡裡面");
    await finishNextLine(); // the intro line; the child may tap now
    await wrapper.find(".seek-hotspot").trigger("click");
    await finishUntil(wrapper, "點一點 ㄅ，還可以再聽一次喔。");
    await finishNextLine(); // the guide line
    const callsBefore = speakCalls.length;
    await wrapper.find(".seek-revealed-glyph").trigger("click");
    await nextTick();
    expect(speakCalls.length).toBe(callsBefore + 1);
  });
});

describe("LayeredCartoon characterization: load validation (US-080 T02)", () => {
  it("reports an unregistered background instead of rendering the scene", () => {
    const s = script();
    s.scenes[0].backgroundId = "00000000-0000-0000-0000-000000000000";
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain("未登記的圖層背景");
  });

  it("reports an unregistered choice option picture", () => {
    const s = script("s2-pick");
    const segment = s.scenes[1].segments[0];
    if (segment.type !== "choice") throw new Error("fixture: not a choice");
    const firstOption = segment.options[0];
    if (firstOption.kind !== "item") throw new Error("fixture: not an item option");
    firstOption.itemId = "00000000-0000-0000-0000-000000000000";
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain("未登記的選項圖片");
  });

  it("reports a seek segment whose recorded pick is missing", () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s3-seek") } });
    expect(wrapper.text()).toContain("找不到先前選的符號");
  });

  it("a line pointing at a missing next segment dead-ends silently", async () => {
    // Current behavior, pinned as-is: load validation does not
    // check that a segment's next exists, and the continue button
    // only appears for a resolvable next — a dangling next leaves
    // the player parked on the finished line with nothing logged.
    // (The missing load-time check is listed as a follow-up in
    // the T02 delivery report; adding it would change behavior
    // and is out of scope for characterization.)
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const s = script();
      const first = s.scenes[0].segments[0];
      if (first.type !== "line") throw new Error("fixture: not a line");
      first.next = "missing-segment";
      const wrapper = mount(LayeredCartoon, { props: { script: s } });
      await finishNextLine();
      await new Promise((r) => setTimeout(r, 700));
      await nextTick();
      expect(
        wrapper.findAll("button").some((b) => b.text() === "繼續"),
      ).toBe(false);
      expect(wrapper.text()).toContain("一陣風把我的注音卡片吹散了");
      expect(errorSpy).not.toHaveBeenCalledWith(
        expect.stringContaining("劇本跳到不存在的段落"),
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});

describe("LayeredCartoon: the reshuffle-exhausted line lives in the data (US-080 T04)", () => {
  it("a choice segment without an exhaustedLine fails the load, naming the segment", () => {
    const s = sixOptionScript();
    const segment = s.scenes[1].segments[0];
    if (segment.type !== "choice") throw new Error("fixture: not a choice");
    delete segment.exhaustedLine;
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain(
      "選卡段落缺換批用完台詞（exhaustedLine）：s2-pick",
    );
  });

  it("running out of batches plays the segment's own exhaustedLine", async () => {
    const s = sixOptionScript();
    const segment = s.scenes[1].segments[0];
    if (segment.type !== "choice") throw new Error("fixture: not a choice");
    // A text that exists nowhere in the player: seeing it on
    // the bubble proves the line came from the script data.
    segment.exhaustedLine = {
      speaker: characterIds.cat,
      text: "示範用：卡片都看完了，從這幾張挑一張吧！",
    };
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    await passLeadIn(wrapper);
    const firstBatch = dealtGlyphs(wrapper);
    const reshuffleButton = () =>
      wrapper.findAll("button").find((b) => b.text() === "換一批");
    await reshuffleButton()!.trigger("click");
    // The reshuffle line plays first; finish lines until the
    // second batch lands.
    for (let i = 0; i < 6; i++) {
      if (dealtGlyphs(wrapper).join() !== firstBatch.join()) break;
      await finishNextLine();
      await nextTick();
    }
    expect(dealtGlyphs(wrapper)).not.toEqual(firstBatch);
    await reshuffleButton()!.trigger("click");
    await nextTick();
    expect(wrapper.text()).toContain("示範用：卡片都看完了");
    // The line is a side line: once it finishes, the bubble
    // returns to the prompt.
    await finishNextLine();
    expect(wrapper.text()).toContain("你想先認識哪一張？");
    expect(wrapper.text()).not.toContain("示範用：卡片都看完了");
  });
});
