// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import SeekSegmentView from "@/components/organisms/cartoon/SeekSegmentView.vue";
import type { SeekPresentation } from "@/interfaces/flow";

/** US-080 T07c generality checks: the seek view renders a
 *  neutral presentation — a picture, a hotspot, state
 *  flags — with no knowledge of what is being looked for.
 *  The reference and reveal content arrive through slots;
 *  the done-state controls follow the props. */
const presentation: SeekPresentation = {
  picture: { src: "/media/kitchen.webp", label: "廚房" },
  hotspot: { x: 40, y: 30, w: 20, h: 25 },
  hotspotLabel: "藏在這裡",
  reveal: { x: 50, y: 42, scaleX: 1, scaleY: 1.4 },
  glow: false,
  found: false,
};

function mountView(
  props: Record<string, unknown> = {},
  slots: Record<string, string> = {},
) {
  return mount(SeekSegmentView, {
    props: {
      presentation,
      done: false,
      canSwap: false,
      controlsDisabled: false,
      ...props,
    },
    slots,
  });
}

describe("SeekSegmentView (US-080 T07c)", () => {
  it("renders the picture and the hotspot at the given geometry, and reports taps", async () => {
    const wrapper = mountView();
    const img = wrapper.find(".seek-image-card img");
    expect(img.attributes("src")).toBe("/media/kitchen.webp");
    const hotspot = wrapper.find(".seek-hotspot");
    expect(hotspot.attributes("style")).toContain("left: 40%");
    expect(hotspot.attributes("style")).toContain("width: 20%");
    expect(hotspot.attributes("aria-label")).toBe("藏在這裡");
    await hotspot.trigger("click");
    expect(wrapper.emitted("tapHotspot")).toHaveLength(1);
    await wrapper.find(".seek-card-tap").trigger("click");
    expect(wrapper.emitted("tapWrong")).toHaveLength(1);
  });

  it("the reference and reveal slots render the usage's own content", () => {
    const wrapper = mountView(
      { presentation: { ...presentation, found: true } },
      {
        reference: "<div class='my-reference'>?</div>",
        reveal: "<div class='my-reveal'>!</div>",
      },
    );
    expect(wrapper.find(".seek-reference-slot .my-reference").exists()).toBe(
      true,
    );
    const revealSlot = wrapper.find(".seek-reveal-slot");
    expect(revealSlot.exists()).toBe(true);
    expect(revealSlot.find(".my-reveal").exists()).toBe(true);
    expect(revealSlot.attributes("style")).toContain("left: 50%");
  });

  it("no reveal slot before the find", () => {
    const wrapper = mountView({}, { reveal: "<div>!</div>" });
    expect(wrapper.find(".seek-reveal-slot").exists()).toBe(false);
  });

  it("done-state controls follow done and canSwap, and report presses", async () => {
    const wrapper = mountView({ done: true, canSwap: true });
    const swap = wrapper
      .findAll("button")
      .find((b) => b.text() === "換一張卡");
    expect(swap).toBeDefined();
    await swap!.trigger("click");
    expect(wrapper.emitted("swap")).toHaveLength(1);
    const advance = wrapper
      .findAll("button")
      .find((b) => b.text() === "繼續");
    await advance!.trigger("click");
    expect(wrapper.emitted("advance")).toHaveLength(1);
  });

  it("no swap button when the segment offers none", () => {
    const wrapper = mountView({ done: true, canSwap: false });
    const labels = wrapper.findAll("button").map((b) => b.text());
    expect(labels).not.toContain("換一張卡");
    expect(labels).toContain("繼續");
  });
});
