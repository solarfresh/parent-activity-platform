import { describe, expect, it, vi } from "vitest";

import {
  useFullscreen,
  type FullscreenDocument,
} from "@/composables/useFullscreen";

/** Minimal fake document + container so the toggle logic runs
 *  in Node; entering sets fullscreenElement and fires the same
 *  fullscreenchange a browser would. */
function fakeBrowser({ api = true } = {}) {
  const listeners = new Map<string, () => void>();
  const doc: FullscreenDocument = {
    fullscreenElement: null,
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: (type) => listeners.delete(type),
  };
  const element = {
    requestFullscreen: vi.fn(async () => {
      doc.fullscreenElement = element as unknown as Element;
      listeners.get("fullscreenchange")?.();
    }),
  };
  if (api) {
    doc.exitFullscreen = vi.fn(async () => {
      doc.fullscreenElement = null;
      listeners.get("fullscreenchange")?.();
    });
  }
  return { doc, element, listeners };
}

describe("useFullscreen", () => {
  it("enters fullscreen on the target container and syncs state", async () => {
    const { doc, element } = fakeBrowser();
    const fs = useFullscreen(
      () => element as unknown as HTMLElement,
      doc,
    );
    expect(fs.supported.value).toBe(true);
    expect(fs.isFullscreen.value).toBe(false);

    await fs.toggle();
    expect(element.requestFullscreen).toHaveBeenCalledOnce();
    expect(fs.isFullscreen.value).toBe(true);
  });

  it("exits fullscreen on the second toggle", async () => {
    const { doc, element } = fakeBrowser();
    const fs = useFullscreen(
      () => element as unknown as HTMLElement,
      doc,
    );
    await fs.toggle();
    await fs.toggle();
    expect(doc.exitFullscreen).toHaveBeenCalledOnce();
    expect(fs.isFullscreen.value).toBe(false);
  });

  it("syncs state when the user exits outside the button (Esc)", async () => {
    const { doc, element, listeners } = fakeBrowser();
    const fs = useFullscreen(
      () => element as unknown as HTMLElement,
      doc,
    );
    await fs.toggle();
    expect(fs.isFullscreen.value).toBe(true);

    doc.fullscreenElement = null;
    listeners.get("fullscreenchange")?.();
    expect(fs.isFullscreen.value).toBe(false);
  });

  it("reports unsupported and does nothing without the API", async () => {
    const { doc, element } = fakeBrowser({ api: false });
    const fs = useFullscreen(
      () => element as unknown as HTMLElement,
      doc,
    );
    expect(fs.supported.value).toBe(false);

    await fs.toggle();
    expect(element.requestFullscreen).not.toHaveBeenCalled();
    expect(fs.isFullscreen.value).toBe(false);
  });

  it("marks unsupported when the container cannot request fullscreen", async () => {
    const { doc } = fakeBrowser();
    const fs = useFullscreen(() => ({}) as HTMLElement, doc);
    await fs.toggle();
    expect(fs.supported.value).toBe(false);
    expect(fs.isFullscreen.value).toBe(false);
  });
});
