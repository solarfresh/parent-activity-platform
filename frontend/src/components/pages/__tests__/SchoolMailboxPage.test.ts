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
    await wrapper.find("button").trigger("click");
    expect(push).toHaveBeenCalledWith({ name: "map" });
  });
});
