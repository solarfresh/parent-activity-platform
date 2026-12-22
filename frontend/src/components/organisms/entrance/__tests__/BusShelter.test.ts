// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import BusShelter from "@/components/organisms/entrance/BusShelter.vue";

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  const button = wrapper.findAll("button").find((b) => b.text() === text);
  if (!button) throw new Error(`button not found: ${text}`);
  return button;
}

describe("BusShelter", () => {
  it("expands providers from the parent login button and emits login", async () => {
    const wrapper = mount(BusShelter, { props: { userName: null } });
    await buttonByText(wrapper, "家長登入").trigger("click");
    const alts = wrapper.findAll("img").map((img) => img.attributes("alt"));
    expect(alts).toContain("Google");
    expect(alts).toContain("LINE");
    expect(alts).toContain("Meta");
    const google = wrapper
      .findAll("button")
      .find((b) => b.find('img[alt="Google"]').exists());
    await google!.trigger("click");
    expect(wrapper.emitted("login")).toEqual([["google"]]);
  });

  it("hides the name and emits logout when logged in", async () => {
    const wrapper = mount(BusShelter, { props: { userName: "Huang" } });
    expect(wrapper.text()).not.toContain("Huang");
    await buttonByText(wrapper, "離開").trigger("click");
    expect(wrapper.emitted("logout")).toHaveLength(1);
  });

  it("emits enter from the town button", async () => {
    const wrapper = mount(BusShelter, { props: { userName: null } });
    await buttonByText(wrapper, "進入小鎮").trigger("click");
    expect(wrapper.emitted("enter")).toHaveLength(1);
  });
});
