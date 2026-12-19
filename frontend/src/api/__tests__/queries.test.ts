import { QueryClient } from "@tanstack/vue-query";
import { createPinia } from "pinia";
import { describe, expect, it, vi } from "vitest";

import { CodedError } from "@/api/errors";
import { createAppQueryClient } from "@/api/queries";
import { useToastStore } from "@/stores/toast";

// Query cache behavior (T09): fresh cache serves without
// refetch; retry off surfaces errors immediately. Exercised at
// QueryClient level, the layer pages read through useQuery.
describe("query cache (T09)", () => {
  it("serves fresh cached data without refetching", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: false } },
    });
    const queryFn = vi.fn(async () => ["home"]);
    const first = await client.fetchQuery({ queryKey: ["locations"], queryFn });
    const second = await client.fetchQuery({ queryKey: ["locations"], queryFn });
    expect(first).toEqual(["home"]);
    expect(second).toEqual(["home"]);
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("keys situation lists per location", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: false } },
    });
    await client.fetchQuery({
      queryKey: ["location-situations", "home"],
      queryFn: async () => ["snack"],
    });
    const park = await client.fetchQuery({
      queryKey: ["location-situations", "park"],
      queryFn: async () => ["friends"],
    });
    expect(park).toEqual(["friends"]);
    expect(client.getQueryData(["location-situations", "home"])).toEqual(["snack"]);
  });

  it("does not retry a failed query", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: false } },
    });
    const queryFn = vi.fn(async () => {
      throw new Error("無法連上情境列表服務");
    });
    await expect(
      client.fetchQuery({ queryKey: ["location-situations", "home"], queryFn }),
    ).rejects.toThrow("無法連上情境列表服務");
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("pushes one toast for a coded query failure, deduped by code", async () => {
    const pinia = createPinia();
    const client = createAppQueryClient(pinia);
    const failing = async () => {
      throw new CodedError("api.network", "offline");
    };
    await expect(
      client.fetchQuery({ queryKey: ["locations"], queryFn: failing }),
    ).rejects.toThrow();
    await expect(
      client.fetchQuery({ queryKey: ["location-situations", "home"], queryFn: failing }),
    ).rejects.toThrow();
    const store = useToastStore(pinia);
    expect(store.toasts).toHaveLength(1);
    expect(store.toasts[0].code).toBe("api.network");
    expect(store.toasts[0].severity).toBe("error");
  });

  it("toasts a background refetch failure over cached data", async () => {
    const pinia = createPinia();
    const client = createAppQueryClient(pinia);
    await client.fetchQuery({
      queryKey: ["locations"],
      queryFn: async () => ["home"],
    });
    await expect(
      client.fetchQuery({
        queryKey: ["locations"],
        queryFn: async () => {
          throw new CodedError("script.invalid", "bad scene");
        },
        staleTime: 0,
      }),
    ).rejects.toThrow();
    const store = useToastStore(pinia);
    expect(store.toasts.map((toast) => toast.code)).toEqual(["script.invalid"]);
    expect(client.getQueryData(["locations"])).toEqual(["home"]);
  });

  it("does not toast non-coded errors", async () => {
    const pinia = createPinia();
    const client = createAppQueryClient(pinia);
    await expect(
      client.fetchQuery({
        queryKey: ["locations"],
        queryFn: async () => {
          throw new Error("programming error");
        },
      }),
    ).rejects.toThrow("programming error");
    expect(useToastStore(pinia).toasts).toEqual([]);
  });
});
