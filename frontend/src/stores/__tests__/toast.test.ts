import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TOAST_INFO_MS, useToastStore } from "@/stores/toast";

describe("toast store (T02)", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("pushes and dismisses manually", () => {
    const store = useToastStore();
    const id = store.push({ message: "出錯了", severity: "error" });
    expect(store.toasts.map((toast) => toast.id)).toEqual([id]);
    store.dismiss(id);
    expect(store.toasts).toEqual([]);
  });

  it("does not repeat the same error code while open", () => {
    const store = useToastStore();
    const first = store.pushError("api.network");
    const again = store.pushError("api.network");
    expect(again).toBe(first);
    expect(store.toasts).toHaveLength(1);
    expect(store.toasts[0].severity).toBe("error");
    store.dismiss(first);
    const afterClose = store.pushError("api.network");
    expect(afterClose).not.toBe(first);
    expect(store.toasts).toHaveLength(1);
  });

  it("shows at most 3 and promotes queued toasts on dismiss", () => {
    const store = useToastStore();
    const ids = [1, 2, 3, 4].map((n) =>
      store.push({ message: `訊息 ${n}`, severity: "warning", code: `w${n}` }),
    );
    expect(store.toasts).toHaveLength(3);
    expect(store.queue).toHaveLength(1);
    // Dedup also covers queued toasts.
    expect(store.push({ message: "重複", severity: "warning", code: "w4" })).toBe(ids[3]);
    store.dismiss(ids[0]);
    expect(store.toasts.map((toast) => toast.id)).toEqual(ids.slice(1));
    expect(store.queue).toEqual([]);
  });

  it("auto-dismisses info after 5 seconds", () => {
    const store = useToastStore();
    store.push({ message: "已儲存", severity: "info" });
    vi.advanceTimersByTime(TOAST_INFO_MS - 1);
    expect(store.toasts).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(store.toasts).toEqual([]);
  });

  it("keeps errors and warnings until dismissed manually", () => {
    const store = useToastStore();
    store.push({ message: "錯誤", severity: "error" });
    store.push({ message: "警告", severity: "warning" });
    vi.advanceTimersByTime(60_000);
    expect(store.toasts).toHaveLength(2);
  });

  it("starts the info timer only once the toast is visible", () => {
    const store = useToastStore();
    const blockers = [1, 2, 3].map((n) =>
      store.push({ message: `錯誤 ${n}`, severity: "error", code: `e${n}` }),
    );
    store.push({ message: "排隊訊息", severity: "info" });
    vi.advanceTimersByTime(60_000);
    expect(store.queue).toHaveLength(1);
    store.dismiss(blockers[0]);
    expect(store.toasts).toHaveLength(3);
    vi.advanceTimersByTime(TOAST_INFO_MS);
    expect(store.toasts).toHaveLength(2);
  });
});
