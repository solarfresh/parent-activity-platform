/**
 * Error-code registry (toast T01, decided 2026-12-19): parent
 * messages are maintained here as a code constant table — error
 * code, parent message, severity, retryable — and Notion only
 * records the design. The API layer throws coded errors; display
 * (pages today, toast in T02/T03) shows the registry message.
 * Status codes and field detail ride in `detail` for the console,
 * never in the parent message. Adding an error is one new row.
 */

export type ErrorSeverity = "error" | "warning" | "info";

export interface ErrorEntry {
  message: string;
  severity: ErrorSeverity;
  retryable: boolean;
}

export const ERROR_REGISTRY = {
  "api.network": {
    message: "無法連上服務，請檢查網路後再試一次",
    severity: "error",
    retryable: true,
  },
  "api.http": {
    message: "服務暫時無法回應，請稍後再試一次",
    severity: "error",
    retryable: true,
  },
  "api.invalid-json": {
    message: "服務回應格式不正確，請稍後再試一次",
    severity: "error",
    retryable: true,
  },
  "api.invalid-shape": {
    message: "服務回應格式不正確",
    severity: "error",
    retryable: false,
  },
  "script.invalid": {
    message: "這個情境教材內容有問題，暫時無法播放",
    severity: "error",
    retryable: false,
  },
} as const satisfies Record<string, ErrorEntry>;

export type ErrorCode = keyof typeof ERROR_REGISTRY;

/** A coded failure: `message` is the parent-facing registry text,
 *  `detail` keeps the technical context (status, field, problems)
 *  for the console. */
export class CodedError extends Error {
  readonly code: ErrorCode;
  readonly severity: ErrorSeverity;
  readonly retryable: boolean;
  readonly detail?: string;

  constructor(code: ErrorCode, detail?: string) {
    const entry = ERROR_REGISTRY[code];
    super(entry.message);
    this.name = "CodedError";
    this.code = code;
    this.severity = entry.severity;
    this.retryable = entry.retryable;
    this.detail = detail;
    if (detail) {
      console.error(`[${code}] ${detail}`);
    }
  }
}

export function errorEntry(code: ErrorCode): ErrorEntry {
  return ERROR_REGISTRY[code];
}
