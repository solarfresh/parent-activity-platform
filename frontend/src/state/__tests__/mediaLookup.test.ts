import { beforeEach, describe, expect, it } from "vitest";

import { setCatalogEntries } from "@/state/catalog";
import { audioUrl } from "@/state/mediaAudio";
import { pictureUrl } from "@/state/mediaPictures";
import {
  audioUrl as audioUrlFromMedia,
  pictureUrl as pictureUrlFromMedia,
} from "@/state/media";

/**
 * Media lookups (US-097 T06): picture and audio resolve through
 * the catalog data by key and media name; unknown keys or names
 * throw instead of falling back.
 */
describe("media lookups", () => {
  beforeEach(() => {
    setCatalogEntries([
      {
        id: "11111111-1111-4111-8111-111111111111",
        key: "prop-cup",
        kind: "prop",
        name: "杯子",
        media: {
          image: "media/catalog/prop-cup/image/abc.webp",
          sound: "media/catalog/prop-cup/sound/def.mp3",
        },
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        key: "prop-empty",
        kind: "prop",
        name: "空道具",
        media: {},
      },
    ]);
  });

  it("resolves a picture URL as a root-relative path", () => {
    expect(pictureUrl("prop-cup", "image")).toBe(
      "/media/catalog/prop-cup/image/abc.webp",
    );
  });

  it("resolves an audio URL as a root-relative path", () => {
    expect(audioUrl("prop-cup", "sound")).toBe(
      "/media/catalog/prop-cup/sound/def.mp3",
    );
  });

  it("throws naming the key for an unknown catalog key", () => {
    expect(() => pictureUrl("no-such-key", "image")).toThrow(
      'unknown catalog key "no-such-key"',
    );
  });

  it("throws naming the media name the item does not have", () => {
    expect(() => audioUrl("prop-cup", "voice")).toThrow(
      'catalog item "prop-cup" has no media "voice"',
    );
    expect(() => pictureUrl("prop-empty", "image")).toThrow(
      'catalog item "prop-empty" has no media "image"',
    );
  });

  it("the combined entry exposes both lookups", () => {
    expect(pictureUrlFromMedia("prop-cup", "image")).toBe(
      "/media/catalog/prop-cup/image/abc.webp",
    );
    expect(audioUrlFromMedia("prop-cup", "sound")).toBe(
      "/media/catalog/prop-cup/sound/def.mp3",
    );
  });
});
