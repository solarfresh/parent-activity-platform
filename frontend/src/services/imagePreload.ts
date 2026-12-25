/**
 * Warm the browser's image cache for pictures the player is
 * about to need. Card pictures are per-file assets loaded by
 * <img src> on first use: without a preload, every reshuffle
 * of the pick-a-symbol scene waited on three cold fetches and
 * the new batch visibly lagged (local verification 2026-12-24).
 * Each URL is requested once per page load; the module-level
 * set keeps replays and remounts from re-requesting.
 */
const preloaded = new Set<string>();

export function preloadImageUrls(urls: Iterable<string>): void {
  for (const url of urls) {
    if (!url || preloaded.has(url)) continue;
    preloaded.add(url);
    const img = new Image();
    img.src = url;
  }
}
