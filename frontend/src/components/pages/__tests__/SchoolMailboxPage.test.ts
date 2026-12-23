// @vitest-environment jsdom
import "@/__tests__/seedCatalog";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import SchoolMailboxPage from "@/components/pages/SchoolMailboxPage.vue";

const push = vi.fn();
vi.mock("vue-router", () => ({
  useRouter: () => ({ push }),
  useRoute: () => ({ query: {} }),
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

  it("shows the S1 arrival line in a speech bubble", () => {
    const wrapper = mount(SchoolMailboxPage);
    const bubble = wrapper.find(".arrival-bubble");
    expect(bubble.exists()).toBe(true);
    expect(bubble.text()).toContain("到學校了！看看今天信箱裡有什麼。");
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
