// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LayeredCartoon from "@/components/pages/LayeredCartoon.vue";
import type { ScriptData, SeekSegment } from "@/interfaces/flow";
import { backgroundIds, characterIds, zhuyinCardIds } from "@/__tests__/seedCatalog";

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
              { id: "cup", pictureId: zhuyinCardIds.cup, name: "杯子", next: "s3-seek" },
              { id: "door", pictureId: zhuyinCardIds.door, name: "門", next: "s3-seek" },
              { id: "sprout", pictureId: zhuyinCardIds.sprout, name: "芽", next: "s3-seek" },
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
            guideSpeaker: characterIds.rabbit,
            fromRecord: "symbol",
            introTemplate: "我跟你說喔，{glyph} 就躲在這張卡裡面。你找得到它躲在哪裡嗎？",
            foundTemplate: "找到啦！{glyph}，{word}的{glyph}！",
            guideTemplate: "點一點 {glyph}，還可以再聽一次喔。",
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
      "注音卡 ㄇ 門（無角標）",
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

  it("parent picker lists all 37 glyphs and picks through the same choice", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    await passLeadIn(wrapper);
    const open = wrapper
      .findAll("button")
      .find((b) => b.text() === "家長指定");
    await open!.trigger("click");
    const glyphs = wrapper.findAll(".layered-parent-glyph");
    expect(glyphs).toHaveLength(37);
    const door = glyphs.find((g) => g.text() === "ㄇ");
    expect(door!.element.tagName).toBe("BUTTON");
    const notYet = glyphs.find((g) => g.text() === "ㄆ");
    expect(notYet!.element.tagName).toBe("SPAN");
    await vi.waitFor(() => {
      expect((door!.element as HTMLButtonElement).disabled).toBe(false);
    });
    await door!.trigger("click");
    expect(wrapper.find(".seek-glyph-card").text()).toBe("ㄇ");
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

  it("shows the swap button in the parent bar only once the seek is done", async () => {
    const wrapper = mount(LayeredCartoon, {
      props: { script: script("s2-pick") },
    });
    await enterSeek(wrapper);
    // Still seeking: no swap button anywhere on the stage.
    expect(buttonByText(wrapper, "換一張卡")).toBeUndefined();
    await finishSeek(wrapper);
    // Parent control area, not the child's end-state bar (design
    // 2026-12-25: the swap is the parent's call, kept out of the
    // child's view next to continue).
    const swap = buttonByText(wrapper, "換一張卡");
    expect(swap).toBeDefined();
    expect(wrapper.find(".layered-parent-bar").exists()).toBe(true);
    expect(
      wrapper.find(".layered-parent-bar").text(),
    ).toContain("換一張卡");
    expect(wrapper.find(".layered-end").text()).not.toContain("換一張卡");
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
