import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useConfigStore } from "@/stores/config";

vi.mock("@/api/configApi", () => ({
  fetchRuntimeConfig: vi.fn(),
}));

vi.mock("@/api/vocabularyApi", () => ({
  fetchVocabularyCatalog: vi.fn().mockResolvedValue([]),
}));

import { fetchRuntimeConfig } from "@/api/configApi";

describe("config store (issue #189 T02)", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("loads the runtime config", async () => {
    vi.mocked(fetchRuntimeConfig).mockResolvedValue({
      auth: { googleClientId: "google-client-1" },
    });
    const store = useConfigStore();
    await store.load();
    expect(store.loaded).toBe(true);
    expect(store.config?.auth.googleClientId).toBe("google-client-1");
  });

  it("unconfigured values stay null", async () => {
    vi.mocked(fetchRuntimeConfig).mockResolvedValue({
      auth: { googleClientId: null },
    });
    const store = useConfigStore();
    await store.load();
    expect(store.config?.auth.googleClientId).toBeNull();
  });

  it("failure keeps the unloaded state so startup can retry", async () => {
    vi.mocked(fetchRuntimeConfig).mockRejectedValue(new Error("network"));
    const store = useConfigStore();
    await expect(store.load()).rejects.toThrow("network");
    expect(store.loaded).toBe(false);
    expect(store.config).toBeNull();
  });
});
