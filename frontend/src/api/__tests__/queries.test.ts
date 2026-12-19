import { QueryClient } from "@tanstack/vue-query";
import { describe, expect, it, vi } from "vitest";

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

  it("keys episode lists per location", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: false } },
    });
    await client.fetchQuery({
      queryKey: ["location-episodes", "home"],
      queryFn: async () => ["snack"],
    });
    const park = await client.fetchQuery({
      queryKey: ["location-episodes", "park"],
      queryFn: async () => ["friends"],
    });
    expect(park).toEqual(["friends"]);
    expect(client.getQueryData(["location-episodes", "home"])).toEqual(["snack"]);
  });

  it("does not retry a failed query", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: false } },
    });
    const queryFn = vi.fn(async () => {
      throw new Error("無法連上選集服務");
    });
    await expect(
      client.fetchQuery({ queryKey: ["location-episodes", "home"], queryFn }),
    ).rejects.toThrow("無法連上選集服務");
    expect(queryFn).toHaveBeenCalledTimes(1);
  });
});
