import { beforeEach, describe, expect, it } from "vitest";

import { setCatalogEntries } from "@/state/catalog";
import { audioUrl } from "@/state/mediaAudio";
import { pictureLabel, pictureUrl } from "@/state/mediaPictures";
import {
  audioUrl as audioUrlFromMedia,
  pictureLabel as pictureLabelFromMedia,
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
        data: {},
        media: {
          image: {
            url: "media/catalog/prop-cup/image/abc.webp",
            label: "一隻杯子",
          },
          sound: {
            url: "media/catalog/prop-cup/sound/def.mp3",
            label: null,
          },
        },
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        key: "prop-empty",
        kind: "prop",
        name: "空道具",
        data: {},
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

  it("resolves a picture label for alt text", () => {
    expect(pictureLabel("prop-cup", "image")).toBe("一隻杯子");
  });

  it("gives an empty string for media without a label", () => {
    // No label means no alt text at all (US-079 D09), not an
    // error and not a borrowed name.
    expect(pictureLabel("prop-cup", "sound")).toBe("");
  });

  it("throws for picture labels of media that does not exist", () => {
    expect(() => pictureLabel("no-such-key", "image")).toThrow(
      'unknown catalog key "no-such-key"',
    );
    expect(() => pictureLabel("prop-empty", "image")).toThrow(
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
    expect(pictureLabelFromMedia("prop-cup", "image")).toBe("一隻杯子");
  });
});
