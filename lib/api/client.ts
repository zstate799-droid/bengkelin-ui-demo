import { config } from "@/lib/config";

/**
 * Thin fetch wrapper for the Bengkelin application backend.
 *
 * NOT for the Payment Engine: the engine API key is a server secret, so the
 * frontend only ever calls the Bengkelin backend, which calls the engine.
 *
 * Errors follow RFC 9457 problem+json (same convention as the engine) — use `code`.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public problem?: unknown,
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** For POSTs that must be safe to retry (e.g. pay). Reuse the same key on retry. */
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const res = await fetch(`${config.apiBaseUrl}${path}`, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
    },
    credentials: "include",
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, json?.code ?? `HTTP_${res.status}`, json?.detail ?? res.statusText, json);
  }
  return json as T;
}
