import type { ZhuyinSymbol } from "@/constants/zhuyinSymbols";

/**
 * Batching for the pick-a-symbol scene (US-069 D06): the pool of
 * symbols that have cards is split into batches of up to three,
 * and a batch never contains two symbols that are shape- or
 * sound-similar — confusables are practised apart, not side by
 * side. Greedy and deterministic: symbols are placed in list
 * order into the first batch they fit, so the same pool always
 * deals the same batches and the reshuffle order is testable.
 */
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
