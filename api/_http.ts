import type { IncomingMessage } from "node:http";
import { isIP } from "node:net";
import { APIConnectionError, APIConnectionTimeoutError } from "openai";

export const MAX_BODY_BYTES = 8 * 1024 * 1024;
export const MAX_ANALYSIS_BYTES = 1024 * 1024;
export const MAX_QUESTION_LENGTH = 2_000;

export class ApiFailure extends Error {
  constructor(public code: string, public status = 400) {
    super(code);
  }
}

// Every call to these routes spends model quota, and the routes are open: the
// address is meant to be handed to a jury, and nothing stands between a loop and an
// empty subscription. A window per caller is the whole defence — no dependency, no
// store, and it costs nothing when nobody is abusing it.
//
// Generous on purpose. An analysis takes about a minute to read, so twenty requests
// in ten minutes is far more than a person browsing their own contract will ever
// make, and far less than a script needs to be worth running.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 20;
const MAX_CALLERS = 10_000; // bounded: a burst of unique addresses must not grow it forever
const calls = new Map<string, number[]>();

/**
 * The client, as far as we can tell. Azure terminates TLS, so the socket address is
 * its front end and X-Forwarded-For carries the caller.
 *
 * The LAST entry, not the first. A reverse proxy appends the address it saw, so
 * everything before it is whatever the caller chose to send — reading the first
 * entry means a caller can rename itself on every request and never meet the limit
 * at all.
 *
 * No other client-IP header is trusted by default. App Service passes headers it
 * does not set (X-Azure-ClientIP is a Front Door header) straight through, so a
 * caller could pick a fresh value per request and reset its own window. A
 * deployment that really sits behind a proxy which overwrites such a header can
 * name it in TRUSTED_CLIENT_IP_HEADER.
 */
export function callerKey(req: any, trustedHeader = process.env.TRUSTED_CLIENT_IP_HEADER): string {
  const header = (name: string) => {
    const value = req?.headers?.[name];
    return Array.isArray(value) ? value[value.length - 1] : value;
  };
  const forwarded = header("x-forwarded-for");
  const nearest = typeof forwarded === "string" ? forwarded.split(",").pop()?.trim() : undefined;
  const trusted = trustedHeader ? header(trustedHeader.trim().toLowerCase()) : undefined;
  const source = trusted ?? nearest ?? req?.socket?.remoteAddress;
  const address = String(source || "").trim();
  if (isIP(address)) return address;
  const host = address.match(/^\[([^\]]+)\]:\d+$/)?.[1] ?? address.replace(/:\d+$/, "");
  return isIP(host) ? host : "unknown";
}

export function rateLimit(req: any, now = Date.now()) {
  const key = callerKey(req);
  const recent = (calls.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    calls.set(key, recent);
    throw new ApiFailure("too_many_requests", 429);
  }
  if (!calls.has(key) && calls.size >= MAX_CALLERS) {
    for (const [k, times] of calls) {
      if (times.every((at) => now - at >= WINDOW_MS)) calls.delete(k);
      if (calls.size < MAX_CALLERS) break;
    }
  }
  if (!calls.has(key) && calls.size >= MAX_CALLERS) throw new ApiFailure("too_many_requests", 429);
  recent.push(now);
  calls.set(key, recent);
}

/** Test hook: the window is process-wide state. */
export const resetRateLimitForTest = () => calls.clear();

export function validLanguage(value: unknown): value is string {
  return typeof value === "string" && value.length <= 35 && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(value);
}

export function requireJsonObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ApiFailure("invalid_request");
  return value as Record<string, unknown>;
}

export function checkAnalysisSize(analysis: unknown) {
  if (Buffer.byteLength(JSON.stringify(analysis) ?? "") > MAX_ANALYSIS_BYTES) throw new ApiFailure("too_large", 413);
}

// Never send provider messages or schema errors back to a browser: they can
// contain contract excerpts, infrastructure details, and request identifiers.
export function sendFailure(res: any, error: unknown, fallback: string) {
  if (res.destroyed || res.writableEnded) return;
  let failure: ApiFailure;
  const providerStatus = error && typeof error === "object" && "status" in error ? error.status : undefined;
  if (error instanceof ApiFailure) failure = error;
  else if (error instanceof APIConnectionTimeoutError) failure = new ApiFailure("request_timeout", 504);
  else if (providerStatus === 401) failure = new ApiFailure("service_authentication_failed", 503);
  else if (providerStatus === 403) failure = new ApiFailure("service_access_denied", 503);
  else if (providerStatus === 404) failure = new ApiFailure("service_configuration_error", 503);
  else if (providerStatus === 429) failure = new ApiFailure("service_limit_reached", 503);
  else if (error instanceof APIConnectionError || (typeof providerStatus === "number" && providerStatus >= 500)) {
    failure = new ApiFailure("service_unavailable", 503);
  } else failure = new ApiFailure(fallback, 502);
  // Log only our own fixed categories, never error.message/stack/body. Provider
  // errors can embed the submitted contract or authentication details.
  if (failure.status >= 500) console.warn("[SignWise request failed]", { operation: fallback, code: failure.code, status: failure.status });
  return res.status(failure.status).json({ error: failure.code });
}

export function requestSignal(req: any, res: any) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const close = () => { if (!res.writableEnded) abort(); };
  req.on?.("aborted", abort);
  res.on?.("close", close);
  if (req.aborted || res.destroyed) abort();
  return {
    signal: controller.signal,
    cleanup() {
      req.off?.("aborted", abort);
      res.off?.("close", close);
    },
  };
}

// JSON parsing belongs inside a rejecting promise. Throwing from an event
// callback bypasses middleware's catch block and can stop the dev server.
export function readApiJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let failed = false;
    req.on("data", (chunk: Buffer) => {
      if (failed) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        failed = true;
        chunks.length = 0;
        reject(new ApiFailure("too_large", 413));
      } else chunks.push(chunk);
    });
    req.on("end", () => {
      if (failed) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new ApiFailure("invalid_json"));
      }
    });
    req.on("error", reject);
    req.on("aborted", () => reject(new ApiFailure("request_aborted")));
  });
}
