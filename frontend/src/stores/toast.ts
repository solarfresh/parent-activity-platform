import { defineStore } from "pinia";

import {
  errorEntry,
  type ErrorCode,
  type ErrorSeverity,
} from "@/api/errors";

/**
 * Toast queue (toast T02, decided 2026-12-19): the store owns the
 * queue and timers, the component only renders, callers push.
 * Errors and warnings stay until the parent dismisses them;
 * info messages auto-dismiss after 5 seconds. The same error
 * code does not repeat while still open, and at most 3 toasts
 * show at once — extras wait in the queue and are promoted as
 * visible ones close, so a manual-dismiss error is never
 * silently dropped to make room. Hand-written, no toast package:
 * vue-sonner maintenance is slowing, vue-toastification is
 * stalled, and the placement/dismissal rules are custom anyway.
 */

export type ToastSeverity = ErrorSeverity;

export interface ToastItem {
  id: number;
  code?: string;
  message: string;
  severity: ToastSeverity;
}

export interface ToastPush {
  message: string;
  severity: ToastSeverity;
  /** Dedup key: an open toast with the same code blocks repeats. */
  code?: string;
}

export const TOAST_MAX_VISIBLE = 3;
export const TOAST_INFO_MS = 5000;

const timers = new Map<number, ReturnType<typeof setTimeout>>();

export const useToastStore = defineStore("toast", {
  state: () => ({
    toasts: [] as ToastItem[],
    queue: [] as ToastItem[],
    nextId: 1,
  }),
  actions: {
    push(input: ToastPush): number {
      if (input.code) {
        const open = [...this.toasts, ...this.queue].find(
          (toast) => toast.code === input.code,
        );
        if (open) return open.id;
      }
      const item: ToastItem = { id: this.nextId++, ...input };
      if (this.toasts.length < TOAST_MAX_VISIBLE) {
        this.show(item);
      } else {
        this.queue.push(item);
      }
      return item.id;
    },
    /** Push a registry error by code; message and severity come
     *  from the maintenance table (T01). */
    pushError(code: ErrorCode): number {
      const entry = errorEntry(code);
      return this.push({ code, message: entry.message, severity: entry.severity });
    },
    dismiss(id: number) {
      const timer = timers.get(id);
      if (timer) {
        clearTimeout(timer);
        timers.delete(id);
      }
      this.queue = this.queue.filter((toast) => toast.id !== id);
      const wasVisible = this.toasts.some((toast) => toast.id === id);
      this.toasts = this.toasts.filter((toast) => toast.id !== id);
      if (wasVisible) {
        while (
          this.toasts.length < TOAST_MAX_VISIBLE &&
          this.queue.length > 0
        ) {
          this.show(this.queue.shift()!);
        }
      }
    },
    show(item: ToastItem) {
      this.toasts.push(item);
      if (item.severity === "info") {
        timers.set(
          item.id,
          setTimeout(() => this.dismiss(item.id), TOAST_INFO_MS),
        );
      }
    },
  },
});
