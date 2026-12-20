import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores/auth";

vi.mock("@/api/authApi", () => ({
  fetchMe: vi.fn(),
  logout: vi.fn(),
}));

import { fetchMe, logout } from "@/api/authApi";

describe("auth store (US-056 T01)", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("loads the logged-in user", async () => {
    vi.mocked(fetchMe).mockResolvedValue({
      id: 1, name: "小明", roles: ["parent"],
    });
    const store = useAuthStore();
    await store.loadMe();
    expect(store.isLoggedIn).toBe(true);
    expect(store.user?.name).toBe("小明");
  });

  it("401 means not logged in", async () => {
    vi.mocked(fetchMe).mockResolvedValue(null);
    const store = useAuthStore();
    await store.loadMe();
    expect(store.isLoggedIn).toBe(false);
    expect(store.loaded).toBe(true);
  });

  it("logout clears state", async () => {
    vi.mocked(fetchMe).mockResolvedValue({ id: 1, name: "小明", roles: [] });
    vi.mocked(logout).mockResolvedValue(undefined);
    const store = useAuthStore();
    await store.loadMe();
    await store.logout();
    expect(store.isLoggedIn).toBe(false);
  });

  it("network failure surfaces instead of pretending logged out", async () => {
    vi.mocked(fetchMe).mockRejectedValue(new Error("network"));
    const store = useAuthStore();
    await expect(store.loadMe()).rejects.toThrow("network");
    expect(store.loaded).toBe(false);
  });
});
