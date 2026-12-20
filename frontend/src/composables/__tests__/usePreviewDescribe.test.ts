import { describe, expect, it, vi } from "vitest";

import { usePreviewDescribe } from "@/composables/usePreviewDescribe";

/**
 * The map places and picker pictures share this behaviour:
 * hover/focus describes by voice, touch tap selects directly,
 * long press previews without selecting.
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

  it("touch tap selects directly without previewing", () => {
    const { preview, speakText, onSelect } = setup();

    preview.onClick(pointer("touch"), home);

    expect(onSelect).toHaveBeenCalledWith(home);
    expect(speakText).not.toHaveBeenCalled();
  });

  it("long press previews and suppresses the following click", () => {
    vi.useFakeTimers();
    const { preview, speakText, onSelect } = setup();

    preview.onPointerDown(pointer("touch"), home);
    vi.advanceTimersByTime(500);
    expect(preview.previewedId.value).toBe("home");
    expect(speakText).toHaveBeenCalledWith("家，注音二拼");

    preview.onPointerUp();
    preview.onClick(pointer("touch"), home);
    expect(onSelect).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("releasing before long press cancels the preview", () => {
    vi.useFakeTimers();
    const { preview, speakText, onSelect } = setup();

    preview.onPointerDown(pointer("touch"), home);
    vi.advanceTimersByTime(200);
    preview.onPointerUp();
    vi.advanceTimersByTime(500);
    expect(speakText).not.toHaveBeenCalled();

    preview.onClick(pointer("touch"), home);
    expect(onSelect).toHaveBeenCalledWith(home);
    vi.useRealTimers();
  });


  it("mouse click selects immediately without previewing first", () => {
    const { preview, onSelect } = setup();

    preview.onClick(pointer("mouse"), park);

    expect(onSelect).toHaveBeenCalledWith(park);
  });
});
