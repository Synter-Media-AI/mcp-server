/**
 * Structured error recovery taxonomy for @synterai/mcp-server (stdio).
 *
 * Classifies tool failures into the canonical 3-tier agent recovery model:
 *   - `transient`: temporary rate limit or upstream outage; includes integer `retry_after` seconds
 *   - `correctable`: caller input, auth, scope, mode, or configuration fix required
 *   - `terminal`: unexpected server/internal failure; do not blindly retry
 */

export type RecoveryType = "correctable" | "transient" | "terminal";

export interface StructuredErrorPayload {
  schema: "synter.error.v1";
  code: string;
  recovery: RecoveryType;
  retry_after?: number;
  http_status?: number;
  message: string;
  next_step: string;
  docs_url: string;
}

const DOCS_ORIGIN = "https://docs.synterai.com";
const MAX_RETRY_AFTER_SECONDS = 86400;

const DAILY_LIMIT_CODES = new Set([
  "DAILY_LIMIT_REACHED",
  "USAGE_LIMIT_REACHED",
]);

const RATE_LIMIT_CODES = new Set([
  "RATE_LIMIT_EXCEEDED",
  "TOO_MANY_REQUESTS",
  "RATE_LIMITED",
]);

const TRANSIENT_CODES = new Set([
  "RATE_LIMIT_EXCEEDED",
  "TOO_MANY_REQUESTS",
  "RATE_LIMITED",
  "DAILY_LIMIT_REACHED",
  "USAGE_LIMIT_REACHED",
  "TIMEOUT",
  "GATEWAY_TIMEOUT",
  "SERVICE_UNAVAILABLE",
  "BAD_GATEWAY",
  "UPSTREAM_TIMEOUT",
  "TEMPORARILY_UNAVAILABLE",
]);

const TERMINAL_CODES = new Set([
  "INTERNAL_ERROR",
  "INTERNAL",
  "ENVELOPE_VIOLATION",
  "SCRIPT_NOT_FOUND",
]);

const CORRECTABLE_CODES = new Set([
  "INVALID_PARAM",
  "INVALID_PARAMS",
  "INVALID_ARGS",
  "INVALID_ARGUMENT",
  "INVALID_ARGUMENTS",
  "MISSING_ARGUMENT",
  "MISSING_PARAM",
  "VALIDATION_ERROR",
  "BAD_REQUEST",
  "NOT_FOUND",
  "UNKNOWN_TOOL",
  "UNKNOWN_ACTION",
  "UNSUPPORTED_PLATFORM",
  "UNKNOWN_PLATFORM",
  "READ_ONLY_MODE",
  "TOOLSET_NOT_ENABLED",
  "TOOL_NOT_AVAILABLE",
  "SCOPE_MISSING",
  "INSUFFICIENT_SCOPE",
  "AUTHENTICATION_REQUIRED",
  "INVALID_API_KEY",
  "UNAUTHORIZED",
  "APPROVAL_REQUIRED",
  "CONFIRMATION_REQUIRED",
  "ACCOUNT_AMBIGUOUS",
  "WORKSPACE_AMBIGUOUS",
  "WORKSPACE_NAME_AMBIGUOUS",
  "ACCESS_DENIED",
  "FORBIDDEN",
]);

export function parseRetryAfterSeconds(raw: unknown): number | null {
  if (raw === null || raw === undefined || typeof raw === "boolean") return null;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    return Math.min(MAX_RETRY_AFTER_SECONDS, Math.max(1, Math.ceil(raw)));
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) {
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num <= 0) return null;
      return Math.min(MAX_RETRY_AFTER_SECONDS, Math.max(1, Math.ceil(num)));
    }
    const parsedMs = Date.parse(trimmed);
    if (Number.isFinite(parsedMs)) {
      const deltaSec = (parsedMs - Date.now()) / 1000;
      if (deltaSec <= 0) return 1;
      return Math.min(MAX_RETRY_AFTER_SECONDS, Math.max(1, Math.ceil(deltaSec)));
    }
  }
  return null;
}

export function resolveRetryAfterSeconds(opts: {
  raw?: unknown;
  code?: string | null;
  httpStatus?: number | null;
}): number {
  const parsed = parseRetryAfterSeconds(opts.raw);
  if (parsed !== null) return parsed;
  const norm = (opts.code ?? "").trim().toUpperCase();
  if (DAILY_LIMIT_CODES.has(norm)) return 300;
  if (RATE_LIMIT_CODES.has(norm) || opts.httpStatus === 429) return 60;
  return 5;
}

export class SynterApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly payload: Record<string, unknown>;
  readonly retryAfter: number | null;

  constructor(
    message: string,
    opts: {
      status: number;
      code?: string | null;
      payload?: Record<string, unknown>;
      retryAfter?: number | string | null;
    },
  ) {
    super(message);
    this.name = "SynterApiError";
    this.status = opts.status;
    this.code = opts.code ?? null;
    this.payload = opts.payload ?? {};
    this.retryAfter = parseRetryAfterSeconds(opts.retryAfter);
  }
}

function normalizeCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toUpperCase();
  return /^[A-Z][A-Z0-9_]{1,63}$/.test(trimmed) ? trimmed : null;
}

export function classifyStdioError(
  error: unknown,
  opts: {
    code?: string | null;
    httpStatus?: number | null;
    retryAfter?: number | string | null;
    payload?: Record<string, unknown> | null;
  } = {},
): StructuredErrorPayload {
  const message = error instanceof Error ? error.message : String(error);
  const apiErr = error instanceof SynterApiError ? error : null;
  const payload = opts.payload ?? apiErr?.payload ?? {};
  const httpStatus = opts.httpStatus ?? apiErr?.status ?? undefined;
  const msgLower = message.toLowerCase();

  let code =
    normalizeCode(opts.code) ??
    normalizeCode(apiErr?.code) ??
    normalizeCode(payload.code) ??
    normalizeCode(payload.error_code) ??
    normalizeCode(payload.error);

  if (!code) {
    if (httpStatus === 429 || msgLower.includes("rate limit") || msgLower.includes("too many requests")) {
      code = "RATE_LIMIT_EXCEEDED";
    } else if (
      httpStatus === 502 ||
      httpStatus === 503 ||
      httpStatus === 504 ||
      payload.retryable === true ||
      msgLower.includes("timed out") ||
      msgLower.includes("timeout") ||
      msgLower.includes("temporarily unavailable") ||
      msgLower.includes("service unavailable") ||
      msgLower.includes("bad gateway") ||
      msgLower.includes("econnreset") ||
      msgLower.includes("fetch failed")
    ) {
      code = "SERVICE_UNAVAILABLE";
    } else if (msgLower.includes("read-only mode") || msgLower.includes("--read-only")) {
      code = "READ_ONLY_MODE";
    } else if (msgLower.includes("--toolset")) {
      code = "TOOLSET_NOT_ENABLED";
    } else if (httpStatus === 401 || msgLower.includes("unauthorized") || msgLower.includes("invalid api key")) {
      code = "AUTHENTICATION_REQUIRED";
    } else if (httpStatus === 403 || msgLower.includes("scope") || msgLower.includes("forbidden")) {
      code = "SCOPE_MISSING";
    } else if (
      httpStatus === 400 ||
      httpStatus === 404 ||
      httpStatus === 422 ||
      msgLower.includes("required") ||
      msgLower.includes("invalid ") ||
      msgLower.includes("unknown tool") ||
      msgLower.includes("not allowed") ||
      msgLower.includes("not supported") ||
      msgLower.includes("must be ")
    ) {
      code = "INVALID_PARAM";
    } else {
      code = "INTERNAL_ERROR";
    }
  }

  let recovery: RecoveryType;
  if (
    !TERMINAL_CODES.has(code) &&
    (TRANSIENT_CODES.has(code) ||
      payload.retryable === true ||
      httpStatus === 429 ||
      httpStatus === 502 ||
      httpStatus === 503 ||
      httpStatus === 504)
  ) {
    recovery = "transient";
  } else if (
    !TERMINAL_CODES.has(code) &&
    (CORRECTABLE_CODES.has(code) ||
      /^(?:INVALID|MISSING)_/.test(code) ||
      httpStatus === 400 ||
      httpStatus === 401 ||
      httpStatus === 403 ||
      httpStatus === 404 ||
      httpStatus === 422)
  ) {
    recovery = "correctable";
  } else {
    recovery = "terminal";
  }

  const rawRetryAfter =
    opts.retryAfter ??
    apiErr?.retryAfter ??
    payload.retry_after ??
    payload.retryAfter ??
    payload.retry_after_seconds;

  const docsUrl =
    typeof payload.docs_url === "string" && payload.docs_url.startsWith("https://")
      ? payload.docs_url
      : recovery === "transient"
        ? `${DOCS_ORIGIN}/mcp/rate-limits`
        : `${DOCS_ORIGIN}/mcp/errors#${code}`;

  const nextStep =
    typeof payload.next_step === "string" && payload.next_step.trim()
      ? payload.next_step.trim()
      : recovery === "transient"
        ? `Temporary rate limit or upstream slowdown. Wait before retrying the same call (${docsUrl}).`
        : recovery === "correctable"
          ? `Fix the request arguments, credentials, or mode configuration per ${docsUrl} before retrying.`
          : `Unexpected server error (${code}). Do not retry blindly; inspect diagnostics or contact support (${docsUrl}).`;

  const result: StructuredErrorPayload = {
    schema: "synter.error.v1",
    code,
    recovery,
    ...(httpStatus !== undefined ? { http_status: httpStatus } : {}),
    message,
    next_step: nextStep,
    docs_url: docsUrl,
  };

  if (recovery === "transient") {
    result.retry_after = resolveRetryAfterSeconds({
      raw: rawRetryAfter,
      code,
      httpStatus: httpStatus ?? null,
    });
  }

  return result;
}

export function buildStructuredErrorResult(
  error: unknown,
  opts: {
    code?: string | null;
    httpStatus?: number | null;
    retryAfter?: number | string | null;
    payload?: Record<string, unknown> | null;
  } = {},
) {
  const structured = classifyStdioError(error, opts);
  const recoveryLine =
    structured.recovery === "transient" && typeof structured.retry_after === "number"
      ? `Recovery: ${structured.recovery} (retry_after: ${structured.retry_after}s)`
      : `Recovery: ${structured.recovery}`;
  return {
    content: [
      {
        type: "text" as const,
        text: `Error: ${structured.message}`,
      },
      {
        type: "text" as const,
        text: `${recoveryLine} | Code: ${structured.code} | Next: ${structured.next_step}`,
      },
    ],
    structuredContent: structured as unknown as Record<string, unknown>,
    isError: true as const,
  };
}
