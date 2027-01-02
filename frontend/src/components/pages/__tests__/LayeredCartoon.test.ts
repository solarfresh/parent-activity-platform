// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LayeredCartoon from "@/components/pages/LayeredCartoon.vue";
import { audioUrl } from "@/state/mediaAudio";
import type { ScriptData, SeekSegment } from "@/interfaces/flow";
import { backgroundIds, characterIds, propIds, zhuyinCardIds } from "@/__tests__/seedCatalog";

/** The recording resolver, spied through the real
 *  implementation (US-093, rewired by US-098): behavior is
 *  unchanged, but tests can now see which lines consult the
 *  catalog for a recording — a line without an audio key must
 *  never pay for it. */
// jsdom has no canvas 2d, so the ink measurer cannot run here;
// it is stubbed with one fixed box. These tests assert the seek
// flow, not scale values — the derivation's numbers are pinned
// by services/revealScale's golden test (US-109 T03).
vi.mock("@/services/glyphInk", () => ({
  glyphInkBox: () => ({ width: 0.8, height: 0.85 }),
}));

vi.mock("@/state/mediaAudio", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/state/mediaAudio")>();
  return { ...actual, audioUrl: vi.fn(actual.audioUrl) };
});

/** Speech is faked with manually finished lines: jsdom recordings
 *  fail instantly, which would cascade the S3 line sequence
 *  (reaction -> intro -> feedback -> found -> guide) past every
 *  intermediate bubble before a test can assert it. Each speak()
 *  parks a resolver here; finishNextLine() completes the oldest
 *  line so tests step the sequence one line at a time. */
const speakResolvers = vi.hoisted(
  () => [] as Array<(finished: boolean) => void>,
);
const speakCalls = vi.hoisted(() => [] as Array<true>);
const cancelCalls = vi.hoisted(() => [] as Array<true>);
vi.mock("@/composables/useSpeech", () => ({
  useSpeech: () => ({
    speak: () => {
      speakCalls.push(true);
      return new Promise<boolean>((resolve) => {
        speakResolvers.push(resolve);
      });
    },
    // The real cancel() settles the currently playing line as
    // failed: the newest parked resolver.
    cancel: () => {
      cancelCalls.push(true);
      speakResolvers.pop()?.(false);
    },
  }),
}));

/** Finish parked lines until the bubble shows the expected text
 *  (or the queue runs dry, which fails the assertion). Robust to
 *  however many lines earlier segments parked: assertions should
 *  key on what the child sees, not on speak() call counts. */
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

// Each test starts with an empty queue: lines parked by earlier
// tests' components must not absorb this test's finishes.
beforeEach(() => {
  speakResolvers.length = 0;
  speakCalls.length = 0;
  cancelCalls.length = 0;
});

/** Fail the oldest parked line, as useSpeech's cancel() does when
 *  a newer line cuts it off (and as an autoplay refusal does). */
async function failNextLine() {
  const resolve = speakResolvers.shift();
  expect(resolve).toBeDefined();
  resolve!(false);
  await new Promise((r) => setTimeout(r, 0));
  await nextTick();
}

/** The pick scene opens with Buzto's lead-in once the cards
 *  settle (~950ms): finish parked lines until this wrapper's
 *  cards unlock (Mimi's prompt has taken over). Draining by this
 *  wrapper's state, not by speak counts, keeps it robust when an
 *  earlier test's still-mounted component parks a late line into
 *  the shared queue. */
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

async function finishNextLine() {
  const resolve = speakResolvers.shift();
  expect(resolve).toBeDefined();
  resolve!(true);
  // A macrotask hop drains the speak().then(after) microtask chain
  // that starts the next line; nextTick alone does not.
  await new Promise((r) => setTimeout(r, 0));
  await nextTick();
}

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
            swapLine: {
              speaker: characterIds.rabbit,
              text: "好，這張先放著，我們回去選卡片。",
              audio: "buzto-courtyard-swap-card",
            },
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

describe("LayeredCartoon (US-069 S1)", () => {
  it("renders the layered background, poses and scattered card with the first line", () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script() } });
    const images = wrapper.findAll("img");
    expect(images[0].attributes("alt")).toBe("校園中庭大樹下");
    expect(wrapper.findAll(".layered-layer")).toHaveLength(3);
    expect(wrapper.text()).toContain("巴茲兔！一陣風把我的注音卡片吹散了");
  });

  it("reports an unregistered layer picture instead of falling back", () => {
    const s = script();
    s.scenes[0].layers = [
      { kind: "picture", id: "00000000-0000-0000-0000-000000000000", x: 50, y: 50, height: 20 },
    ];
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain("未登記的圖層圖片");
  });
});

describe("LayeredCartoon (US-069 S2 pick a symbol)", () => {
  it("shows three tappable anchor cards, reshuffle and parent picker", () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    expect(wrapper.text()).toContain("你想先認識哪一張？");
    expect(wrapper.findAll(".layered-card")).toHaveLength(3);
    expect(wrapper.text()).toContain("換一批");
    expect(wrapper.text()).toContain("家長指定");
  });

  it("positions the dealt batch by slot, not by the layers' own x", () => {
    // Regression: card layers carry a fixed x in the script, but
    // the deal is random (D06) — a card's slot changes per visit.
    // When the pool grew to 37, the door kept its trial x (50)
    // and stacked exactly under the grandma card dealt into the
    // same slot, so only two cards showed. The fixture's layers
    // deliberately use non-slot x values (32/50/68); the rendered
    // batch must still land on the three slots.
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    const lefts = wrapper
      .findAll(".layered-card")
      .map((card) => (card.element as HTMLElement).style.left)
      .sort();
    expect(lefts).toEqual(["29%", "50%", "71%"]);
  });

  it("lead-in: Buzto speaks after the cards settle, cards unlock for Mimi's prompt", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("看！三張卡在這裡。");
    });
    expect(wrapper.text()).toContain("巴茲兔");
    expect(
      (wrapper.findAll(".layered-card")[0].element as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    await passLeadIn(wrapper);
    expect(wrapper.text()).toContain("你想先認識哪一張？");
  });

  it("picking a card enters S3: glyph card beside the corner-free image card, Mimi reacts first", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    await passLeadIn(wrapper);
    await wrapper.findAll(".layered-card")[1].trigger("click");
    expect(wrapper.findAll(".layered-card")).toHaveLength(0);
    expect(wrapper.find(".seek-glyph-card").text()).toBe("ㄇ");
    expect(wrapper.find(".seek-image-card img").attributes("alt")).toBe(
      "注音卡 ㄇ 門",
    );
    expect(wrapper.text()).toContain("門！是我每天上學會經過的門！");
    await finishUntil(wrapper, "ㄇ 就躲在這張卡裡面");
  });

  it("reshuffle with no next batch keeps the cards and shows Mimi's message", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    const reshuffle = wrapper
      .findAll("button")
      .find((b) => b.text() === "換一批");
    await reshuffle!.trigger("click");
    expect(wrapper.text()).toContain("沒有其他卡片了，從這幾張挑一張吧！");
    // No next batch: the reshuffle line stays silent.
    expect(wrapper.text()).not.toContain("好，看看另外三張！");
    expect(wrapper.findAll(".layered-card")).toHaveLength(3);
  });

  it("parent picker lists every candidate and picks through the same choice", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    await passLeadIn(wrapper);
    const open = wrapper
      .findAll("button")
      .find((b) => b.text() === "家長指定");
    await open!.trigger("click");
    expect(wrapper.find(".layered-parent-title").text()).toBe(
      "家長指定：點一個注音符號",
    );
    const candidates = wrapper.findAll(".layered-parent-candidate");
    expect(candidates).toHaveLength(3);
    // US-105: the panel is a text surface — the parent picks by
    // the glyph (the option's text), the name is only a label.
    const door = candidates.find(
      (c) => c.find(".layered-parent-text").text() === "ㄇ",
    );
    expect(door).toBeDefined();
    await door!.trigger("click");
    expect(wrapper.find(".seek-glyph-card").text()).toBe("ㄇ");
  });
});

describe("LayeredCartoon (US-105 option shape load validation)", () => {
  function pickSegment(s: ScriptData) {
    for (const scene of s.scenes) {
      for (const segment of scene.segments) {
        if (segment.id === "s2-pick" && segment.type === "choice") {
          return segment;
        }
      }
    }
    throw new Error("fixture: no pick segment");
  }

  function rawOption(s: ScriptData): Record<string, unknown> {
    return pickSegment(s).options[0] as unknown as Record<
      string,
      unknown
    >;
  }

  it("an option without a kind fails the load, naming the option", () => {
    const s = script("s2-pick");
    delete rawOption(s).kind;
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain("未宣告 kind");
    wrapper.unmount();
  });


  it("an option without display text fails the load", () => {
    const s = script("s2-pick");
    rawOption(s).text = "";
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain("缺顯示文字");
    wrapper.unmount();
  });

  it("an item option carrying a pictureId fails the load", () => {
    const s = script("s2-pick");
    rawOption(s).pictureId = rawOption(s).itemId;
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain("是 item 選項但帶了 pictureId");
    wrapper.unmount();
  });

  it("a text option carrying an itemId fails the load", () => {
    const s = script("s2-pick");
    const option = rawOption(s);
    option.kind = "text";
    option.pictureId = option.itemId;
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain("是 text 選項但帶了 itemId");
    wrapper.unmount();
  });

  it("a seek source with a text option fails the load", () => {
    const s = script("s2-pick");
    const option = rawOption(s);
    option.kind = "text";
    option.pictureId = option.itemId;
    delete option.itemId;
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    expect(wrapper.text()).toContain("來源選項須全為 item");
    wrapper.unmount();
  });
});

describe("LayeredCartoon (US-069 S3 seek the symbol)", () => {
  async function enterSeek() {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    await passLeadIn(wrapper);
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await finishUntil(wrapper, "ㄅ 就躲在這張卡裡面");
    await finishNextLine(); // the intro line; the child may tap now
    return wrapper;
  }

  it("wrong taps: first gets the try-again line, second lights the hotspot with the hint", async () => {
    const wrapper = await enterSeek();
    await wrapper.find(".seek-card-tap").trigger("click");
    expect(wrapper.text()).toContain("不是那裡，再找找看！");
    expect(wrapper.find(".seek-hotspot").classes()).not.toContain(
      "seek-hotspot--glow",
    );
    await finishNextLine(); // try-again line done; intro is back
    expect(wrapper.text()).toContain("ㄅ 就躲在這張卡裡面");
    await wrapper.find(".seek-card-tap").trigger("click");
    expect(wrapper.text()).toContain("它躲在亮亮的地方喔！");
    expect(wrapper.find(".seek-hotspot").classes()).toContain(
      "seek-hotspot--glow",
    );
  });

  it("tapping the hotspot reveals the glyph, then Buzto's guide line and continue", async () => {
    const wrapper = await enterSeek();
    await wrapper.find(".seek-hotspot").trigger("click");
    expect(wrapper.find(".seek-revealed-glyph").text()).toBe("ㄅ");
    expect(wrapper.text()).toContain("找到啦！ㄅ，杯子的ㄅ！");
    await finishUntil(wrapper, "點一點 ㄅ，還可以再聽一次喔。");
    await finishNextLine();
    const cont = wrapper
      .findAll("button")
      .find((b) => b.text() === "繼續");
    expect(cont).toBeDefined();
    await cont!.trigger("click");
    expect(wrapper.text()).toContain("重播");
  });

  it("a card picked before the prompt finished does not restart S3 on the next tap", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: script("s2-pick") },
    });
    await passLeadIn(wrapper);
    // The prompt line is cut off (resolved as failed, as
    // useSpeech's cancel() resolves it): the tap-to-replay
    // recovery arms for the pick segment.
    await failNextLine();
    // Positive control: while still on the pick segment, the
    // first tap replays its line.
    const callsBefore = speakCalls.length;
    window.dispatchEvent(new Event("pointerdown"));
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    expect(speakCalls.length).toBe(callsBefore + 1);
    // The replayed prompt is cut off too, arming the recovery
    // again — then the child picks a card and S3 begins.
    await failNextLine();
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await nextTick();
    expect(wrapper.text()).toContain("這是我最喜歡的杯子");
    // The first tap inside S3 (on the image card) must not
    // restart the seek segment's opening lines.
    const callsAtSeek = speakCalls.length;
    window.dispatchEvent(new Event("pointerdown"));
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    expect(speakCalls.length).toBe(callsAtSeek);
    expect(wrapper.text()).toContain("這是我最喜歡的杯子");
  });

  it("a prompt cut off by the reshuffle line does not replay on the pick tap", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: script("s2-pick") },
    });
    await passLeadIn(wrapper);
    // The prompt is still speaking when the child hits reshuffle
    // (the fixture pool has one batch, so the no-more-cards line
    // plays): in the real speech layer that start cancels the
    // prompt, which resolves as failed. A superseded line must
    // not arm the tap-to-replay recovery.
    const reshuffleButton = wrapper
      .findAll("button")
      .find((b) => b.text() === "換一批");
    await reshuffleButton!.trigger("click");
    await failNextLine();
    await finishNextLine();
    const callsBefore = speakCalls.length;
    window.dispatchEvent(new Event("pointerdown"));
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    expect(speakCalls.length).toBe(callsBefore);
    // Picking a card then starts S3 with exactly the reaction
    // line — no prompt replay in between.
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await nextTick();
    expect(speakCalls.length).toBe(callsBefore + 1);
    expect(wrapper.text()).toContain("這是我最喜歡的杯子");
  });

  it("picking a card stops the prompt at the segment boundary", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: script("s2-pick") },
    });
    await passLeadIn(wrapper);
    // The prompt is still parked (playing) when the child picks:
    // the segment change must cancel it outright, not leave it
    // sounding until the reaction line starts.
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await nextTick();
    expect(cancelCalls.length).toBeGreaterThanOrEqual(1);
    expect(wrapper.text()).toContain("這是我最喜歡的杯子");
    // And the cancelled prompt must not arm the replay recovery:
    // the first tap inside S3 starts no extra line.
    const callsAtSeek = speakCalls.length;
    window.dispatchEvent(new Event("pointerdown"));
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    expect(speakCalls.length).toBe(callsAtSeek);
  });
});

describe("LayeredCartoon (US-083 swap the card at the seek done state)", () => {
  async function enterSeek(wrapper: ReturnType<typeof mount>) {
    await passLeadIn(wrapper);
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await finishUntil(wrapper, "ㄅ 就躲在這張卡裡面");
    await finishNextLine(); // the intro line; the child may tap now
  }

  async function finishSeek(wrapper: ReturnType<typeof mount>) {
    await wrapper.find(".seek-hotspot").trigger("click");
    await finishUntil(wrapper, "點一點 ㄅ，還可以再聽一次喔。");
    await finishNextLine(); // the guide line; the seek is done
  }

  function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
    return wrapper.findAll("button").find((b) => b.text() === text);
  }

  it("shows the swap button in the end bar next to continue only once the seek is done", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: script("s2-pick") },
    });
    await enterSeek(wrapper);
    // Still seeking: no swap button anywhere on the stage.
    expect(buttonByText(wrapper, "換一張卡")).toBeUndefined();
    await finishSeek(wrapper);
    // Bottom-right end bar, next to continue (owner decision
    // 2026-12-26 after the first local check, replacing the
    // US-083 top-right parent-bar placement).
    const swap = buttonByText(wrapper, "換一張卡");
    expect(swap).toBeDefined();
    expect(wrapper.find(".seek-end").text()).toContain("換一張卡");
    expect(buttonByText(wrapper, "繼續")).toBeDefined();
  });

  it("swap plays Buzto's line, returns to the pick and restarts the next seek from the top", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: script("s2-pick") },
    });
    await enterSeek(wrapper);
    await finishSeek(wrapper);
    await buttonByText(wrapper, "換一張卡")!.trigger("click");
    expect(wrapper.text()).toContain("好，這張先放著，我們回去選卡片。");
    await finishNextLine(); // the swap line; the flow returns to the pick
    await passLeadIn(wrapper);
    expect(wrapper.text()).toContain("你想先認識哪一張？");
    expect(wrapper.findAll(".layered-card")).toHaveLength(3);
    // The dropped card kept no progress: picking again starts a
    // fresh seek (its opening lines, no revealed glyph).
    await wrapper.findAll(".layered-card")[0].trigger("click");
    expect(wrapper.find(".seek-glyph-card").exists()).toBe(true);
    expect(wrapper.find(".seek-revealed-glyph").exists()).toBe(false);
    expect(buttonByText(wrapper, "換一張卡")).toBeUndefined();
  });

  it("a seek segment without a swapLine shows continue only", async () => {
    const s = script("s2-pick");
    const seekScene = s.scenes.find((scene) =>
      scene.segments.some((segment) => segment.type === "seek"),
    )!;
    const seek = seekScene.segments.find(
      (segment) => segment.type === "seek",
    ) as SeekSegment;
    delete seek.swapLine;
    const wrapper = mount(LayeredCartoon, { props: { script: s } });
    await enterSeek(wrapper);
    await finishSeek(wrapper);
    expect(buttonByText(wrapper, "換一張卡")).toBeUndefined();
    const cont = buttonByText(wrapper, "繼續");
    expect(cont).toBeDefined();
    await cont!.trigger("click");
    expect(wrapper.text()).toContain("重播");
  });
});

describe("LayeredCartoon (US-080 T06 seek feedback strategies)", () => {
  function scriptWithStrategy(strategy: string | undefined) {
    const data = script("s2-pick");
    const seek = data.scenes
      .flatMap((scene) => scene.segments)
      .find((segment) => segment.id === "s3-seek") as SeekSegment;
    if (strategy === undefined) {
      delete (seek as { feedbackStrategy?: string }).feedbackStrategy;
    } else {
      seek.feedbackStrategy = strategy;
    }
    return data;
  }

  async function enterSeek(data: ScriptData) {
    const wrapper = mount(LayeredCartoon, { props: { script: data } });
    await passLeadIn(wrapper);
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await finishUntil(wrapper, "ㄅ 就躲在這張卡裡面");
    await finishNextLine(); // the intro line; the child may tap now
    return wrapper;
  }

  it("quiz-no-hints: repeated wrong taps repeat the feedback line and never glow", async () => {
    const wrapper = await enterSeek(scriptWithStrategy("quiz-no-hints"));
    await wrapper.find(".seek-card-tap").trigger("click");
    expect(wrapper.text()).toContain("不是那裡，再找找看！");
    await finishNextLine(); // feedback done; intro is back
    await wrapper.find(".seek-card-tap").trigger("click");
    expect(wrapper.text()).toContain("不是那裡，再找找看！");
    expect(wrapper.text()).not.toContain("它躲在亮亮的地方喔！");
    expect(wrapper.find(".seek-hotspot").classes()).not.toContain(
      "seek-hotspot--glow",
    );
  });

  async function enterSeekExpectingError(data: ScriptData) {
    const wrapper = mount(LayeredCartoon, { props: { script: data } });
    await passLeadIn(wrapper);
    await wrapper.findAll(".layered-card")[0].trigger("click");
    await nextTick();
    return wrapper;
  }

  it("an unknown strategy name fails the load loudly, naming the strategy", async () => {
    const wrapper = await enterSeekExpectingError(
      scriptWithStrategy("no-such-strategy"),
    );
    expect(wrapper.text()).toContain("劇本載入失敗");
    expect(wrapper.text()).toContain("未知的點錯回饋策略：no-such-strategy");
  });

  it("a seek segment without a strategy name fails the load loudly", async () => {
    const wrapper = await enterSeekExpectingError(
      scriptWithStrategy(undefined),
    );
    expect(wrapper.text()).toContain("劇本載入失敗");
    expect(wrapper.text()).toContain("未帶點錯回饋策略");
  });
});

describe("LayeredCartoon (US-090 reaction segments)", () => {
  /** A kitchen script: a choice, the reaction it causes, a
   *  line in the same scene, then a line across the scene
   *  border. The reaction's text carries a {want} placeholder
   *  filled from the choice record's label. */
  function reactionScript(): ScriptData {
    return {
      id: "519de1cb-f535-4e70-8858-f7eecbdc55f6",
      title: "廚房反應測試",
      presentation: "layered",
      start: "c1-choose",
      words: {},
      scenes: [
        {
          id: "room",
          backgroundId: backgroundIds.courtyardTree,
          stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
          characters: [characterIds.rabbit, characterIds.cat],
          layers: [
            { kind: "character", id: characterIds.rabbit, pose: "point-right", x: 22, y: 66, height: 52 },
            { kind: "character", id: characterIds.cat, pose: "hold-box", x: 62, y: 62, height: 58 },
            { kind: "picture", id: zhuyinCardIds.cup, x: 32, y: 44, height: 42 },
            { kind: "picture", id: zhuyinCardIds.door, x: 50, y: 44, height: 42 },
          ],
          segments: [
            {
              id: "c1-choose",
              type: "choice",
              speaker: characterIds.cat,
              prompt: "你想要哪一個？",
              batchingStrategy: "all",
              recordAs: "want",
              options: [
                { id: "tart", kind: "item", itemId: zhuyinCardIds.cup, name: "蛋塔", text: "蛋塔", next: "r1-react" },
                { id: "pudding", kind: "item", itemId: zhuyinCardIds.door, name: "奶酪", text: "奶酪", next: "r1-react" },
              ],
            },
            {
              id: "r1-react",
              type: "reaction",
              speaker: characterIds.cat,
              text: "好！你想要{want}！",
              next: "l1-make",
            },
            {
              id: "l1-make",
              type: "line",
              speaker: characterIds.rabbit,
              text: "我們來做吧。",
              next: "l2-serve",
            },
          ],
        },
        {
          id: "table",
          backgroundId: backgroundIds.courtyardTree,
          stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
          characters: [characterIds.rabbit, characterIds.cat],
          layers: [
            { kind: "character", id: characterIds.rabbit, pose: "point-right", x: 22, y: 66, height: 52 },
          ],
          segments: [
            {
              id: "l2-serve",
              type: "line",
              speaker: characterIds.rabbit,
              text: "做好了，端上桌！",
              next: "e1-end",
            },
            { id: "e1-end", type: "ending", speaker: characterIds.rabbit, text: "下次再一起做點心。" },
          ],
        },
      ],
    };
  }

  async function pickAndReachReaction(optionIndex: number) {
    const wrapper = mount(LayeredCartoon, {
      props: { script: reactionScript() },
    });
    // The choice has no lead-in: the prompt plays at mount,
    // and the cards unlock once they settle (~950ms).
    await finishNextLine();
    const cards = wrapper.findAll(".layered-card");
    expect(cards.length).toBe(2);
    for (
      let i = 0;
      i < 30 &&
      (cards[optionIndex].element as HTMLButtonElement).disabled;
      i++
    ) {
      await new Promise((r) => setTimeout(r, 50));
      await nextTick();
    }
    await cards[optionIndex].trigger("click");
    await nextTick();
    return wrapper;
  }

  it("the reaction's text fills from the record the child just made", async () => {
    const wrapper = await pickAndReachReaction(0);
    expect(wrapper.text()).toContain("好！你想要蛋塔！");
  });

  // Discriminating pair (US-090 brief): the same reaction
  // segment under a different prior record must read
  // differently — that record-dependence is what makes it a
  // reaction and not a line.
  it("a different pick makes the same reaction read differently", async () => {
    const wrapper = await pickAndReachReaction(1);
    expect(wrapper.text()).toContain("好！你想要奶酪！");
    expect(wrapper.text()).not.toContain("好！你想要蛋塔！");
  });

  it("a finished reaction hands over inside the scene, then waits at the scene border", async () => {
    const wrapper = await pickAndReachReaction(0);
    await finishNextLine(); // reaction line finished
    // Same scene: the next line starts by itself after the beat.
    await new Promise((r) => setTimeout(r, 600));
    await nextTick();
    expect(wrapper.text()).toContain("我們來做吧。");
    await finishNextLine(); // l1-make finished
    // Across the scene border the flow waits for the tap.
    const cont = wrapper
      .findAll("button")
      .find((b) => b.text().includes("繼續"));
    expect(cont).toBeDefined();
    await cont!.trigger("click");
    await nextTick();
    expect(wrapper.text()).toContain("做好了，端上桌！");
  });

  it("tapping the bubble during a reaction replays its line, not the sequence", async () => {
    const wrapper = await pickAndReachReaction(0);
    const before = speakCalls.length;
    await wrapper.find(".speech-bubble").trigger("click");
    await nextTick();
    expect(speakCalls.length).toBe(before + 1);
    expect(wrapper.text()).toContain("好！你想要蛋塔！");
  });

  // The continuation half of the discriminating pair — a
  // reaction whose next is a branch rule evaluated from the
  // records — waits on US-089 (BranchRule evaluation in the
  // layered core); the text half is covered above.
  it.skip("a reaction with a branch-rule next continues by the records (US-089)", () => {});
});

describe("LayeredCartoon (US-098 recordings resolved from the catalog)", () => {
  const resolver = vi.mocked(audioUrl);

  beforeEach(() => {
    resolver.mockClear();
  });

  /** A script whose lines carry no audio at all — the shape
   *  a converted episode (US-074) starts with. */
  function silentScript(): ScriptData {
    return {
      id: "519de1cb-f535-4e70-8858-f7eecbdc55f6",
      title: "無錄音測試",
      presentation: "layered",
      start: "l1-open",
      words: {},
      scenes: [
        {
          id: "room",
          backgroundId: backgroundIds.courtyardTree,
          stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
          characters: [characterIds.rabbit, characterIds.cat],
          layers: [
            { kind: "character", id: characterIds.rabbit, pose: "point-right", x: 22, y: 66, height: 52 },
            { kind: "character", id: characterIds.cat, pose: "hold-box", x: 62, y: 62, height: 58 },
          ],
          segments: [
            { id: "l1-open", type: "line", speaker: characterIds.rabbit, text: "我們來做點心。", next: "r1-react" },
            { id: "r1-react", type: "reaction", speaker: characterIds.cat, text: "好啊，我最喜歡了！", next: "e1-end" },
            { id: "e1-end", type: "ending", speaker: characterIds.rabbit, text: "下次再一起玩。" },
          ],
        },
      ],
    };
  }

  it("a line with an audio key resolves its recording on the speaker's catalog item", async () => {
    mount(LayeredCartoon, { props: { script: script() } });
    await nextTick();
    expect(resolver).toHaveBeenCalledWith(
      "character-mimi",
      "mimi-courtyard-wind-scattered",
    );
  });

  it("lines and reactions without audio never touch the recording lookup", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: silentScript() },
    });
    await finishNextLine(); // l1-open (computer voice)
    await new Promise((r) => setTimeout(r, 600)); // chain beat
    await nextTick();
    expect(wrapper.text()).toContain("好啊，我最喜歡了！");
    await finishNextLine(); // r1-react (computer voice)
    await new Promise((r) => setTimeout(r, 600));
    await nextTick();
    expect(wrapper.text()).toContain("下次再一起玩。");
    expect(resolver).not.toHaveBeenCalled();
  });

  it("an audio key the catalog does not carry throws naming the item and key", async () => {
    const data = silentScript();
    const first = data.scenes[0].segments[0];
    if (first.type === "line") first.audio = "no-such-recording";
    expect(() =>
      mount(LayeredCartoon, { props: { script: data } }),
    ).toThrow('catalog item "character-buzto" has no media "no-such-recording"');
  });

  it("the resolver returns the catalog URL for a carried key and throws for an unknown one", () => {
    expect(
      audioUrl("character-mimi", "mimi-courtyard-wind-scattered"),
    ).toContain("mimi-courtyard-wind-scattered");
    expect(
      audioUrl("character-mimi", "mimi-courtyard-wind-scattered"),
    ).toContain(".mp3");
    expect(() => audioUrl("character-mimi", "no-such-recording")).toThrow(
      'catalog item "character-mimi" has no media "no-such-recording"',
    );
  });
});

describe("LayeredCartoon (US-069 S4 T08 round presentation)", () => {
  const resolver = vi.mocked(audioUrl);

  function roundScript(): ScriptData {
    return {
      id: "519de1cb-f535-4e70-8858-f7eecbdc55f6",
      title: "大樹下聽音找卡",
      presentation: "layered",
      start: "s4-pick",
      words: {},
      scenes: [
        {
          id: "courtyard-practice",
          backgroundId: backgroundIds.courtyardTree,
          stageMode: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
          characters: [characterIds.rabbit, characterIds.cat],
          layers: [
            { kind: "character", id: characterIds.rabbit, pose: "point-right", x: 13, y: 71, height: 44 },
            { kind: "character", id: characterIds.cat, pose: "ask-front", x: 87, y: 73, height: 40 },
            { kind: "picture", id: zhuyinCardIds.cup, x: 29, y: 42, height: 40 },
            { kind: "picture", id: zhuyinCardIds.door, x: 50, y: 42, height: 40 },
            { kind: "picture", id: zhuyinCardIds.sprout, x: 71, y: 42, height: 40 },
            { kind: "picture", id: propIds.symbolCardBox, x: 88, y: 86, height: 16 },
          ],
          segments: [
            {
              id: "s4-pick",
              type: "choice",
              speaker: characterIds.cat,
              prompt: "聽好喔。",
              batchingStrategy: "all",
              recordAs: "symbol",
              leadIn: {
                speaker: characterIds.cat,
                text: "坐好囉，我們來聽聲音找卡片。",
              },
              roundLeadIn: {
                speaker: characterIds.cat,
                text: "聽好喔。",
              },
              afterCorrectLine: {
                speaker: characterIds.cat,
                text: "還要再找一個嗎？",
              },
              inSegmentAnswering: {},
              roundStrategy: "zhuyin-listen",
              options: [
                { id: "cup", kind: "item", itemId: zhuyinCardIds.cup, text: "ㄅ", name: "杯子", next: "s4-done" },
                { id: "door", kind: "item", itemId: zhuyinCardIds.door, text: "ㄇ", name: "門", next: "s4-done" },
                { id: "sprout", kind: "item", itemId: zhuyinCardIds.sprout, text: "ㄚ", name: "芽", next: "s4-done" },
              ],
            },
            {
              id: "s4-done",
              type: "ending",
              speaker: characterIds.cat,
              text: "你聽得很仔細喔，我們繼續走吧。",
            },
          ],
        },
      ],
    };
  }

  /** Settle the cards and finish the opening and round
   *  lead-in lines until the cards are tappable (the prompt
   *  recording parks in the speech queue but does not lock
   *  the cards). */
  async function passRoundStart(wrapper: ReturnType<typeof mount>) {
    const firstCard = () =>
      wrapper.findAll(".layered-card")[0]?.element as
        | HTMLButtonElement
        | undefined;
    for (let i = 0; i < 60; i++) {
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

  beforeEach(() => {
    resolver.mockClear();
    // The module's rng is Math.random in the assembly: pin
    // it so the round target is the batch's first card (cup).
    vi.spyOn(Math, "random").mockReturnValue(0);
  });

  it("plays the round prompt recording through the choice host once the round starts", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: roundScript() },
    });
    await passRoundStart(wrapper);
    expect(resolver).toHaveBeenCalledWith(
      "character-mimi",
      "mimi-zhuyin-symbol-b",
    );
    // Round segments offer the replay control, never 換一批.
    expect(wrapper.text()).toContain("重聽");
    expect(wrapper.text()).not.toContain("換一批");
  });

  it("shakes the wrong card, collects the target into the box, and finish ends the segment", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: roundScript() },
    });
    await passRoundStart(wrapper);
    const cards = () => wrapper.findAll(".layered-card");
    // door (ㄇ) is wrong while the target is cup (ㄅ): the
    // hint that plays is the target's, and door's card shakes.
    await cards()[1].trigger("click");
    await nextTick();
    expect(wrapper.text()).toContain("彎出一個肚子");
    expect(cards()[1].classes()).toContain("layered-card-shake");
    expect(cards()[0].classes()).not.toContain("layered-card-shake");
    // Drain parked lines (the round prompt recording is still
    // parked ahead of the hint) until the hint has finished
    // and the cards are tappable again.
    for (let i = 0; i < 12; i++) {
      const first = cards()[0]?.element as HTMLButtonElement | undefined;
      if (first && !first.disabled) break;
      await finishNextLine();
    }
    // cup is correct: the reaction and the choice line play,
    // then the round choices show.
    await cards()[0].trigger("click");
    await finishUntil(wrapper, "還要再找一個嗎？");
    expect(cards()[0].classes()).toContain("layered-card-collected");
    expect(cards()[0].attributes("style")).toContain("--fly-left: 88%");
    expect(cards()[0].attributes("style")).toContain("--fly-top: 86%");
    expect(wrapper.text()).toContain("再來一回合");
    await finishNextLine(); // the choice line finishes; buttons enable
    // 繼續 ends the segment through the target's next.
    const buttons = wrapper.findAll("button");
    const finishButton = buttons.find((b) => b.text() === "繼續");
    expect(finishButton).toBeDefined();
    await finishButton!.trigger("click");
    await finishUntil(wrapper, "你聽得很仔細喔");
  });

  it("the replay button replays the round prompt pair", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: roundScript() },
    });
    await passRoundStart(wrapper);
    resolver.mockClear();
    const buttons = wrapper.findAll("button");
    const replay = buttons.find((b) => b.text() === "重聽");
    expect(replay).toBeDefined();
    await replay!.trigger("click");
    // The round lead-in replays first (a parked line), then
    // the recording resolves again; drain parked lines until
    // the resolver has been consulted for it.
    for (let i = 0; i < 6; i++) {
      if (resolver.mock.calls.length > 0) break;
      await finishNextLine();
    }
    expect(resolver).toHaveBeenCalledWith(
      "character-mimi",
      "mimi-zhuyin-symbol-b",
    );
  });
});
