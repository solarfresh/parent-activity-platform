import { afterEach, describe, expect, it, vi } from "vitest";

import { preloadImageUrls } from "@/services/imagePreload";

/** Records every src assigned to a fake Image, in order. */
const loaded: string[] = [];

class FakeImage {
  set src(url: string) {
    loaded.push(url);
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  loaded.length = 0;
});

describe("preloadImageUrls", () => {
  it("requests each URL once, skipping duplicates and repeats", () => {
    vi.stubGlobal("Image", FakeImage);
    preloadImageUrls(["a.webp", "b.webp", "a.webp"]);
    preloadImageUrls(["b.webp", "c.webp"]);
    expect(loaded).toEqual(["a.webp", "b.webp", "c.webp"]);
  });

  it("skips empty URLs", () => {
    vi.stubGlobal("Image", FakeImage);
    preloadImageUrls(["", "d.webp"]);
    expect(loaded).toEqual(["d.webp"]);
  });
});
