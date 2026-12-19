import { afterEach, describe, expect, it, vi } from "vitest";

import { CodedError, ERROR_REGISTRY } from "@/api/errors";
import { fetchJson } from "@/api/fetchJson";

// Toast T01: the three fetch failures resolve to registry
// messages; technical detail stays off the parent message.
describe("fetchJson coded errors (toast T01)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("network failure rejects as api.network with registry message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const error = (await fetchJson("/api/v1/locations").catch((e) => e)) as CodedError;
    expect(error).toBeInstanceOf(CodedError);
    expect(error.code).toBe("api.network");
    expect(error.message).toBe(ERROR_REGISTRY["api.network"].message);
    expect(error.retryable).toBe(true);
  });

  it("non-ok rejects as api.http, status in detail not message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503, json: () => Promise.resolve({}) }),
    );
    const error = (await fetchJson("/api/v1/locations").catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.http");
    expect(error.message).toBe(ERROR_REGISTRY["api.http"].message);
    expect(error.message).not.toContain("503");
    expect(error.detail).toContain("503");
  });

  it("non-JSON body rejects as api.invalid-json, no English SyntaxError", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.reject(new SyntaxError("Unexpected token <")),
      }),
    );
    const error = (await fetchJson("/api/v1/locations").catch((e) => e)) as CodedError;
    expect(error.code).toBe("api.invalid-json");
    expect(error.message).toBe(ERROR_REGISTRY["api.invalid-json"].message);
  });

  it("registry rows carry message, severity, and retryable", () => {
    for (const entry of Object.values(ERROR_REGISTRY)) {
      expect(entry.message.length).toBeGreaterThan(0);
      expect(["error", "warning", "info"]).toContain(entry.severity);
      expect(typeof entry.retryable).toBe("boolean");
    }
    expect(ERROR_REGISTRY["script.invalid"].retryable).toBe(false);
  });
});
