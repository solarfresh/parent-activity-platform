// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import SchoolMailboxPage from "@/components/pages/SchoolMailboxPage.vue";

const push = vi.fn();
vi.mock("vue-router", () => ({
  useRouter: () => ({ push }),
}));

describe("SchoolMailboxPage", () => {
  it("shows the school gate background and returns to the map", async () => {
    const wrapper = mount(SchoolMailboxPage);
    expect(wrapper.find("img").attributes("alt")).toBe("學校校門口");
    const buttons = wrapper.findAll("button");
    expect(buttons.map((b) => b.text())).toContain("信箱");
    await buttons.find((b) => b.text() === "回地圖")!.trigger("click");
    expect(push).toHaveBeenCalledWith({ name: "map" });
  });

  it("spreads three same invitation cards when the mailbox opens", async () => {
    const wrapper = mount(SchoolMailboxPage);
    expect(wrapper.findAll(".scene-card")).toHaveLength(0);
    await wrapper.find("button.mailbox").trigger("click");
    expect(wrapper.findAll(".scene-card")).toHaveLength(3);
    await wrapper.find("button.mailbox").trigger("click");
    expect(wrapper.findAll(".scene-card")).toHaveLength(0);
  });
});
