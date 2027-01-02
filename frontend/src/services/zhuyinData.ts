import type { ZhuyinSeekData, ZhuyinSymbol } from "@/interfaces/zhuyin";
import { catalogEntries, catalogEntryOf } from "@/state/catalog";
import type { CatalogEntry } from "@/state/catalog";

/**
 * Zhuyin teaching data, derived from catalog entries at the
 * point of use (US-087 T02, architecture decisions D07/D09):
 * the backend seed carries each symbol's teaching data in its
 * anchor card item's data (`data.zhuyin`, US-087 T01), the
 * catalog query surface returns whole items, and the zhuyin
 * behaviour modules derive their symbols from those items when
 * they need them — no frontend copy of the curriculum and no
 * standing derived index.
 *
 * The derivation checks only what it reads (D09): the fields
 * it consumes must be present and of the expected type, and a
 * violation throws naming the catalog item and the field.
 * Content rules — the 37 symbols being complete, the order,
 * similarity groups being symmetric — are the backend
 * validator's single source of truth and are not re-checked
 * here.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(cardKey: string, detail: string): never {
  throw new Error(`zhuyin teaching data on catalog item "${cardKey}": ${detail}`);
}

function readString(
  record: Record<string, unknown>,
  cardKey: string,
  path: string,
  field: string,
): string {
  const value = record[field];
  if (typeof value !== "string" || !value) {
    fail(cardKey, `field "${path}" is not a non-empty string`);
  }
  return value as string;
}

function readGlyphList(
  record: Record<string, unknown>,
  cardKey: string,
  field: string,
): string[] {
  const value = record[field];
  if (
    !Array.isArray(value) ||
    value.some((glyph) => typeof glyph !== "string")
  ) {
    fail(cardKey, `field "${field}" is not an array of glyph strings`);
  }
  return value as string[];
}

function readPoint(
  record: Record<string, unknown>,
  cardKey: string,
  path: string,
  field: string,
  fields: readonly string[],
): Record<string, number> {
  const value = record[field];
  if (!isRecord(value)) {
    fail(cardKey, `field "${path}" is not an object`);
  }
  const point: Record<string, number> = {};
  for (const name of fields) {
    const coordinate = (value as Record<string, unknown>)[name];
    if (typeof coordinate !== "number") {
      fail(cardKey, `field "${path}.${name}" is not a number`);
    }
    point[name] = coordinate;
  }
  return point;
}

function readSeek(
  raw: unknown,
  cardKey: string,
  itemData: Record<string, unknown>,
): ZhuyinSeekData | undefined {
  if (raw === undefined) return undefined;
  if (!isRecord(raw)) {
    fail(cardKey, 'field "seek" is not an object');
  }
  const seek = raw as Record<string, unknown>;
  const hotspot = readPoint(seek, cardKey, "seek.hotspot", "hotspot", [
    "x",
    "y",
    "w",
    "h",
  ]);
  const reveal = readPoint(seek, cardKey, "seek.reveal", "reveal", ["x", "y"]);
  const result: ZhuyinSeekData = {
    anchorWord: readString(itemData, cardKey, "anchorWord", "anchorWord"),
    hotspot: {
      x: hotspot.x,
      y: hotspot.y,
      w: hotspot.w,
      h: hotspot.h,
    },
    reveal: { x: reveal.x, y: reveal.y },
    reaction: readString(seek, cardKey, "seek.reaction", "reaction"),
    intro: readString(seek, cardKey, "seek.intro", "intro"),
    found: readString(seek, cardKey, "seek.found", "found"),
    guide: readString(seek, cardKey, "seek.guide", "guide"),
    symbolAudio: readString(seek, cardKey, "seek.symbolAudio", "symbolAudio"),
  };
  for (const field of ["revealScaleX", "revealScaleY"] as const) {
    const value = seek[field];
    if (value !== undefined) {
      if (typeof value !== "number") {
        fail(cardKey, `field "seek.${field}" is not a number`);
      }
      result[field] = value;
    }
  }
  return result;
}

function symbolFromEntry(entry: CatalogEntry): ZhuyinSymbol | null {
  const raw = entry.data.zhuyin;
  if (raw === undefined) return null;
  if (!isRecord(raw)) {
    fail(entry.key, 'field "zhuyin" is not an object');
  }
  const data = raw as Record<string, unknown>;
  return {
    glyph: readString(data, entry.key, "glyph", "glyph"),
    cardKey: entry.key,
    shapeSimilar: readGlyphList(data, entry.key, "shapeSimilar"),
    soundSimilar: readGlyphList(data, entry.key, "soundSimilar"),
    seek: readSeek(data.seek, entry.key, entry.data),
    hint: readHint(data.hint, entry.key),
  };
}

/** The S4 hint line's dialogue item key (US-112): optional in
 *  the data — a card without one simply has no hint — but when
 *  the field is present it must be a non-empty string, like
 *  every field this derivation reads. */
function readHint(raw: unknown, cardKey: string): string | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string" || !raw) {
    fail(cardKey, 'field "hint" is not a non-empty string');
  }
  return raw as string;
}

/** The zhuyin symbol an anchor card item carries, or null when
 *  the item carries no zhuyin teaching data (not every card is
 *  a zhuyin card). An unknown key throws like every catalog
 *  lookup, and malformed teaching data throws naming the item
 *  and field — no silent skip. */
export function zhuyinSymbolForCardKey(cardKey: string): ZhuyinSymbol | null {
  return symbolFromEntry(catalogEntryOf(cardKey));
}

/** The zhuyin symbol for a glyph, resolved by scanning the
 *  catalog entries' teaching data, or null when no catalog item
 *  carries that glyph (an option whose text is not a zhuyin
 *  glyph simply takes no part in zhuyin dealing). */
export function zhuyinSymbolByGlyph(glyph: string): ZhuyinSymbol | null {
  for (const entry of catalogEntries()) {
    const raw = entry.data.zhuyin;
    if (isRecord(raw) && raw.glyph === glyph) {
      return symbolFromEntry(entry);
    }
  }
  return null;
}
