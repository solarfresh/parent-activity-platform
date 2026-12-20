// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory } from "vue-router";

import AuthStatus from "@/components/organisms/AuthStatus.vue";
import { createAppRouter } from "@/router";
import { useAuthStore } from "@/stores/auth";

vi.mock("@/api/authApi", () => ({
  fetchMe: vi.fn(),
  logout: vi.fn().mockResolvedValue(undefined),
}));

function mountStatus() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createAppRouter(createMemoryHistory());
  const wrapper = mount(AuthStatus, { global: { plugins: [pinia, router] } });
  return { wrapper, router, store: useAuthStore() };
}

describe("AuthStatus (US-056 T04)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows login entry when logged out and routes to /login", async () => {
    const { wrapper, router, store } = mountStatus();
    store.loaded = true;
    await wrapper.vm.$nextTick();
    const button = wrapper.find("button");
    expect(button.text()).toBe("家長登入");
    await button.trigger("click");
    await router.isReady();
    await new Promise((r) => setTimeout(r, 0));
    expect(router.currentRoute.value.path).toBe("/login");
  });

  it("shows name and logout when logged in", async () => {
    const { wrapper, store } = mountStatus();
    store.user = { id: 1, name: "小明", roles: ["parent"] };
    store.loaded = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("小明");
    await wrapper.find("button").trigger("click");
    expect(store.isLoggedIn).toBe(false);
  });

  it("shows loading placeholder before loaded", () => {
    const { wrapper } = mountStatus();
    expect(wrapper.text()).toBe("…");
  });
});
