import type { ZhuyinSymbol } from "@/constants/zhuyinSymbols";

/**
 * Batching for the pick-a-symbol scene (US-069 D06): the pool of
 * symbols that have cards is split into batches of up to three,
 * and a batch never contains two symbols that are shape- or
 * sound-similar — confusables are practised apart, not side by
 * side. Which symbols a child meets is random (D06: 隨機 3 個;
 * the script's ending gives the replay reason — every visit the
 * wind scatters different cards), so dealZhuyinBatches shuffles
 * the pool first; planZhuyinBatches is the deterministic grouping
 * step over whatever order it is given: symbols are placed in
 * order into the first batch they fit.
 */
export function dealZhuyinBatches(
  pool: ZhuyinSymbol[],
  rng: () => number = Math.random,
): ZhuyinSymbol[][] {
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return planZhuyinBatches(shuffled);
}

export function planZhuyinBatches(
  pool: ZhuyinSymbol[],
  batchSize = 3,
): ZhuyinSymbol[][] {
  const batches: ZhuyinSymbol[][] = [];
  for (const symbol of pool) {
    const target = batches.find(
      (batch) =>
        batch.length < batchSize &&
        batch.every(
          (other) =>
            !symbol.shapeSimilar.includes(other.glyph) &&
            !symbol.soundSimilar.includes(other.glyph) &&
            !other.shapeSimilar.includes(symbol.glyph) &&
            !other.soundSimilar.includes(symbol.glyph),
        ),
    );
    if (target) target.push(symbol);
    else batches.push([symbol]);
  }
  return batches;
}
