// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import BusShelter from "@/components/organisms/entrance/BusShelter.vue";

describe("BusShelter", () => {
  it("expands providers and emits login", async () => {
    const wrapper = mount(BusShelter, { props: { userName: null } });
    await wrapper.find("button").trigger("click");
    const buttons = wrapper.findAll("button");
    expect(buttons.map((b) => b.text())).toContain("Google 登入");
    await buttons[1].trigger("click");
    expect(wrapper.emitted("login")).toEqual([["google"]]);
  });

  it("shows name and emits logout when logged in", async () => {
    const wrapper = mount(BusShelter, { props: { userName: "Huang" } });
    expect(wrapper.text()).toContain("Huang");
    await wrapper.find("button").trigger("click");
    expect(wrapper.emitted("logout")).toHaveLength(1);
  });
});
