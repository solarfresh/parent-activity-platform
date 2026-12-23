// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import LayeredCartoon from "@/components/pages/LayeredCartoon.vue";
import type { ScriptData } from "@/interfaces/flow";
import { backgroundIds, characterIds, zhuyinCardIds } from "@/__tests__/seedCatalog";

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
            recordAs: "symbol",
            options: [
              { id: "cup", pictureId: zhuyinCardIds.cup, name: "杯子", next: "s2-picked" },
              { id: "door", pictureId: zhuyinCardIds.door, name: "門", next: "s2-picked" },
              { id: "sprout", pictureId: zhuyinCardIds.sprout, name: "芽", next: "s2-picked" },
            ],
          },
          {
            id: "s2-picked",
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

  it("picking a card zooms it to the centre as the next scene's start", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    await vi.waitFor(() => {
      expect(
        (wrapper.findAll(".layered-card")[1].element as HTMLButtonElement)
          .disabled,
      ).toBe(false);
    });
    await wrapper.findAll(".layered-card")[1].trigger("click");
    const picked = wrapper.find(".layered-picked");
    expect(picked.exists()).toBe(true);
    expect(picked.attributes("alt")).toBe("注音卡 ㄇ 門");
    expect(wrapper.findAll(".layered-card")).toHaveLength(0);
    expect(wrapper.text()).toContain("重播");
  });

  it("reshuffle with no next batch keeps the cards and shows Mimi's message", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
    const reshuffle = wrapper
      .findAll("button")
      .find((b) => b.text() === "換一批");
    await reshuffle!.trigger("click");
    expect(wrapper.text()).toContain("沒有其他卡片了，從這幾張挑一張吧！");
    expect(wrapper.findAll(".layered-card")).toHaveLength(3);
  });

  it("parent picker lists all 37 glyphs and picks through the same choice", async () => {
    const wrapper = mount(LayeredCartoon, { props: { script: script("s2-pick") } });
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
    expect(wrapper.find(".layered-picked").attributes("alt")).toBe("注音卡 ㄇ 門");
  });
});
