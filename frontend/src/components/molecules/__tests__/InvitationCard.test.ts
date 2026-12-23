// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import InvitationCard from "@/components/molecules/InvitationCard.vue";
import type { LearningSituationSummary } from "@/interfaces/map";
import { characterIds, propIds } from "@/__tests__/seedCatalog";

function situation(
  overrides: Partial<LearningSituationSummary> = {},
): LearningSituationSummary {
  return {
    id: "00000000-0000-5000-8000-000000000001",
    name: "校門聽音找卡",
    learningGoal: "認識注音",
    title: "校門聽音找卡",
    status: "published",
    locationId: "00000000-0000-5000-8000-000000000002",
    revision: 1,
    formatVersion: "1",
    senderId: characterIds.cat,
    representativePropId: propIds.symbolCardBox,
    invitationText: "我的卡片被風吹散了，來校門口幫我找一找，好嗎？",
    ...overrides,
  };
}

describe("InvitationCard", () => {
  it("renders the invitation text, corner label and both pictures", () => {
    const wrapper = mount(InvitationCard, { props: { situation: situation() } });
    expect(wrapper.text()).toContain("我的卡片被風吹散了");
    expect(wrapper.text()).toContain("校門聽音找卡");
    expect(wrapper.text()).toContain("認識注音");
    expect(wrapper.find("img.sender").exists()).toBe(true);
    expect(wrapper.find("img.prop").exists()).toBe(true);
  });

  it("emits select with the situation when clicked", async () => {
    const target = situation();
    const wrapper = mount(InvitationCard, { props: { situation: target } });
    await wrapper.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[target]]);
  });

  it("still renders the card when sender and prop have no artwork", () => {
    const wrapper = mount(InvitationCard, {
      props: { situation: situation({ senderId: null, representativePropId: null }) },
    });
    expect(wrapper.find("img.card-face").exists()).toBe(true);
    expect(wrapper.find("img.sender").exists()).toBe(false);
    expect(wrapper.find("img.prop").exists()).toBe(false);
  });
});
