// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import ChoiceSegmentView from "@/components/organisms/cartoon/ChoiceSegmentView.vue";
import type { ChoiceCandidate } from "@/interfaces/flow";

/** US-080 T07b generality checks: the choice view renders
 *  whatever candidates the module hands it — nothing about
 *  any one script's content — and the pick bar follows the
 *  segment's shape: no batches, no 換一批; no panel title,
 *  no parent panel. */
const candidates: ChoiceCandidate[] = [
  { optionId: "bake", name: "杯子", text: "ㄅ", pictureUrl: "/media/cup.webp" },
  { optionId: "chill", name: "門", text: "ㄇ", pictureUrl: "/media/door.webp" },
];

function mountView(props: Record<string, unknown> = {}) {
  return mount(ChoiceSegmentView, {
    props: {
      candidates,
      panelOpen: false,
      panelTitle: null,
      canReshuffle: false,
      reshuffleDisabled: false,
      ...props,
    },
  });
}

describe("ChoiceSegmentView (US-080 T07b)", () => {
  it("a plain choice shows neither 換一批 nor 家長指定", () => {
    const wrapper = mountView();
    const labels = wrapper.findAll("button").map((b) => b.text());
    expect(labels).not.toContain("換一批");
    expect(labels).not.toContain("家長指定");
  });

  it("a batching segment shows 換一批 and emits reshuffle", async () => {
    const wrapper = mountView({ canReshuffle: true });
    const button = wrapper
      .findAll("button")
      .find((b) => b.text() === "換一批");
    expect(button).toBeDefined();
    await button!.trigger("click");
    expect(wrapper.emitted("reshuffle")).toHaveLength(1);
  });

  it("the panel lists the candidates under the segment's own title and reports option ids", async () => {
    const wrapper = mountView({
      panelOpen: true,
      panelTitle: "家長指定：點一個注音符號",
    });
    expect(wrapper.find(".layered-parent-title").text()).toBe(
      "家長指定：點一個注音符號",
    );
    const items = wrapper.findAll(".layered-parent-candidate");
    // US-105: the panel is a text surface — the display text
    // leads, the name is a small label, and no picture renders
    // here (pictures stay on the stage).
    expect(
      items.map((i) => i.find(".layered-parent-text").text()),
    ).toEqual(["ㄅ", "ㄇ"]);
    expect(
      items.map((i) => i.find(".layered-parent-name").text()),
    ).toEqual(["杯子", "門"]);
    expect(items[0].find("img").exists()).toBe(false);
    await items[1].trigger("click");
    expect(wrapper.emitted("parentPick")).toEqual([["chill"]]);
  });
});
