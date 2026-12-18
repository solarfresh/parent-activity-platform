import { describe, expect, it, vi } from "vitest";

import { usePreviewDescribe } from "@/composables/usePreviewDescribe";

/**
 * The map places and picker pictures share this behaviour
 * (T05): hover/focus describes by voice, first touch previews,
 * second touch selects. These cases pin that behaviour so the
 * deduplication cannot drift from what both components did.
 */
function setup() {
  const speakText = vi.fn();
  const onSelect = vi.fn();
  const preview = usePreviewDescribe({
    describeText: (item: { id: string; label: string }) => item.label,
    onSelect,
    speakText,
  });
  return { preview, speakText, onSelect };
}

const home = { id: "home", label: "家，注音二拼" };
const park = { id: "park", label: "公園，社會參照" };

function pointer(pointerType: string) {
  return { pointerType } as PointerEvent;
}

describe("usePreviewDescribe", () => {
  it("describes on hover and marks the item previewed", () => {
    const { preview, speakText, onSelect } = setup();

    preview.onPointerEnter(pointer("mouse"), home);

    expect(preview.previewedId.value).toBe("home");
    expect(speakText).toHaveBeenCalledWith("家，注音二拼");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("describes directly for focus", () => {
    const { preview, speakText } = setup();

    preview.describe(park);

    expect(preview.previewedId.value).toBe("park");
    expect(speakText).toHaveBeenCalledWith("公園，社會參照");
  });

  it("ignores touch pointerenter so a tap is not both", () => {
    const { preview, speakText } = setup();

    preview.onPointerEnter(pointer("touch"), home);

    expect(preview.previewedId.value).toBeNull();
    expect(speakText).not.toHaveBeenCalled();
  });

  it("first touch previews, second touch on same item selects", () => {
    const { preview, speakText, onSelect } = setup();

    preview.onClick(pointer("touch"), home);
    expect(preview.previewedId.value).toBe("home");
    expect(speakText).toHaveBeenCalledWith("家，注音二拼");
    expect(onSelect).not.toHaveBeenCalled();

    preview.onClick(pointer("touch"), home);
    expect(onSelect).toHaveBeenCalledWith(home);
  });

  it("touching a different item previews it instead of selecting", () => {
    const { preview, onSelect } = setup();

    preview.onClick(pointer("touch"), home);
    preview.onClick(pointer("touch"), park);

    expect(preview.previewedId.value).toBe("park");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("mouse click selects immediately without previewing first", () => {
    const { preview, onSelect } = setup();

    preview.onClick(pointer("mouse"), park);

    expect(onSelect).toHaveBeenCalledWith(park);
  });
});
