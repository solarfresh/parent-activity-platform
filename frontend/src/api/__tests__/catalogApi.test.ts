import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type {
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

import { apiClient } from "@/api/client";
import { fetchCatalogEntries } from "@/api/catalogApi";
import { CodedError } from "@/api/errors";

// Transport is axios; stub its adapter instead of global fetch,
// the same harness as locationApi.test.ts.
const originalAdapter = apiClient.defaults.adapter;

function stubAdapter(
  handler: (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>,
): void {
  apiClient.defaults.adapter = handler;
}

function jsonResponse(payload: unknown) {
  return (config: InternalAxiosRequestConfig): Promise<AxiosResponse> =>
    Promise.resolve({
      data: payload,
      status: 200,
      statusText: "",
      headers: {},
      config,
    });
}

function item(overrides: Record<string, unknown> = {}) {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    key: "prop-zhuyin-card-cup",
    kind: "prop",
    name: "杯子卡",
    media: {},
    data: { zhuyin: { glyph: "ㄅ" } },
    ...overrides,
  };
}

describe("fetchCatalogEntries (US-087 T02)", () => {
  beforeEach(() => {
    stubAdapter(jsonResponse({ results: [item()] }));
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("carries each item's data object into the entry", async () => {
    const entries = await fetchCatalogEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].data).toEqual({ zhuyin: { glyph: "ㄅ" } });
  });

  it("accepts an empty data object", async () => {
    stubAdapter(jsonResponse({ results: [item({ data: {} })] }));
    const entries = await fetchCatalogEntries();
    expect(entries[0].data).toEqual({});
  });

  it.each([
    ["missing", undefined],
    ["null", null],
    ["an array", []],
    ["a string", "zhuyin"],
  ])(
    "rejects with api.invalid-shape when data is %s",
    async (_label, data) => {
      stubAdapter(jsonResponse({ results: [item({ data })] }));
      await expect(fetchCatalogEntries()).rejects.toEqual(
        new CodedError(
          "api.invalid-shape",
          'catalog catalog item 0 field "data" is not an object',
        ),
      );
    },
  );
});
