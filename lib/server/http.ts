import "server-only";

import { NextResponse } from "next/server";
import { DEMO_USER } from "@/lib/catalog/data";
import { ConfigError, serverEnv } from "./env";
import { EngineError } from "./engine";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** RFC 9457-style body; the frontend ApiError reads `code` + `detail`. */
export function problem(status: number, code: string, detail: string) {
  return NextResponse.json({ status, code, detail }, { status, headers: { "Content-Type": "application/problem+json" } });
}

const ENGINE_MESSAGES: Record<string, string> = {
  ORDER_NOT_HELD: "Aksi ini hanya bisa dilakukan setelah pembayaran berhasil",
  ENGINE_UNREACHABLE: "Layanan pembayaran sedang tidak dapat dihubungi. Coba lagi sebentar.",
  INVOICE_CREATION_FAILED: "Gagal membuat tagihan di penyedia pembayaran. Silakan coba lagi.",
  DUPLICATE_MERCHANT_ORDER_REF: "Nomor pesanan sudah dipakai untuk tagihan lain",
};

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wraps a route handler: maps HttpError / EngineError / ConfigError to problem responses. */
export function route<C>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return problem(e.status, e.code, e.message);
      if (e instanceof EngineError) {
        console.error(`[engine] ${e.status} ${e.code}: ${e.message}`);
        const status = e.status >= 500 || e.status === 401 || e.status === 403 ? 502 : e.status;
        const detail =
          e.status === 401 || e.status === 403
            ? "Konfigurasi API key payment engine tidak valid"
            : (ENGINE_MESSAGES[e.code] ?? e.message);
        return problem(status, e.code, detail);
      }
      if (e instanceof ConfigError) {
        console.error(`[config] ${e.message}`);
        return problem(500, "SERVER_NOT_CONFIGURED", e.message);
      }
      console.error(e);
      return problem(500, "INTERNAL_ERROR", "Terjadi kesalahan di server");
    }
  };
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "INVALID_JSON", "Body JSON tidak valid");
  }
}

/**
 * [SIMULATED] Current user. The demo uses one fixed account.
 * TODO(BACKEND): Read the user from a real session cookie.
 */
export function currentUserId(): string {
  return DEMO_USER.id;
}

/** Public origin for engine redirect URLs (APP_BASE_URL, else the request's origin). */
export function publicOrigin(req: Request): string {
  const configured = serverEnv.appBaseUrl();
  if (configured) return configured;
  const h = req.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  return host ? `${proto}://${host}` : new URL(req.url).origin;
}

export function requireDemoActions() {
  if (!serverEnv.demoActionsEnabled()) throw new HttpError(403, "DEMO_ACTIONS_DISABLED", "Aksi demo dinonaktifkan");
}
