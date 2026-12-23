// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import LayeredCartoon from "@/components/pages/LayeredCartoon.vue";
import type { ScriptData } from "@/interfaces/flow";
import { backgroundIds, characterIds, zhuyinCardIds } from "@/__tests__/seedCatalog";

function s1Script(): ScriptData {
  return {
    id: "519de1cb-f535-4e70-8858-f7eecbdc55f6",
    title: "大樹下聽音找卡",
    presentation: "layered",
    start: "s1-mimi",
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
          { kind: "picture", id: zhuyinCardIds.cup, x: 40, y: 88, height: 17, rotation: -8 },
        ],
        segments: [
          {
            id: "s1-mimi",
            type: "line",
            speaker: characterIds.cat,
            text: "巴茲兔！一陣風把我的注音卡片吹散了，幫我一起找，好嗎？",
            audio: "mimi-us069-s1",
            next: "s1-buzto",
          },
          {
            id: "s1-buzto",
            type: "line",
            speaker: characterIds.rabbit,
            text: "好，別擔心，我們一張一張撿回來。",
            audio: "buzto-us069-s1",
            next: "s1-end",
          },
          {
            id: "s1-end",
            type: "ending",
            speaker: characterIds.rabbit,
            text: "好，別擔心，我們一張一張撿回來。",
          } as never,
        ],
      },
    ],
  };
}

describe("LayeredCartoon (US-069 S1)", () => {
  it("renders the layered background, poses and scattered card with the first line", () => {
    const wrapper = mount(LayeredCartoon, { props: { script: s1Script() } });
    const images = wrapper.findAll("img");
    expect(images[0].attributes("alt")).toBe("校園中庭大樹下");
    expect(wrapper.findAll(".layered-layer")).toHaveLength(3);
    expect(wrapper.text()).toContain("巴茲兔！一陣風把我的注音卡片吹散了");
  });

  it("reports an unregistered layer picture instead of falling back", () => {
    const script = s1Script();
    script.scenes[0].layers = [
      { kind: "picture", id: "00000000-0000-0000-0000-000000000000", x: 50, y: 50, height: 20 },
    ];
    const wrapper = mount(LayeredCartoon, { props: { script } });
    expect(wrapper.text()).toContain("未登記的圖層圖片");
  });
});
