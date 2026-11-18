import "server-only";

import { randomUUID } from "node:crypto";
import { serverEnv } from "./env";

/**
 * Server-to-server client for Zerostate Payment Engine (/api/v1).
 * Contract: zerostate-payment-engine/docs/Zerostate-Payment-Engine-Panduan-Integrasi.pdf
 * and web/api/OrderController.java. JSON is snake_case, money = integer rupiah.
 */

export interface EngineOrder {
  order_id: string;
  client_id: string;
  external_id: string;
  merchant_order_ref: string;
  partner_id: string;
  status: string;
  service_amount: number;
  customer_fee_amount: number;
  total_amount: number;
  partner_commission_amount: number;
  partner_net_amount: number;
  provider: string;
  payment_url: string | null;
  expires_at: string;
  payment_channel: string | null;
  payment_channel_group: string | null;
  paid_amount: number | null;
  paid_at: string | null;
  hold_until: string | null;
  service_completed_at: string | null;
  release_trigger: string | null;
  released_at: string | null;
  refund_amount: number;
  refunded_at: string | null;
  refund: { refund_id: string; status: string; amount: number } | null;
  dispute: { dispute_id: string; status: string; reason: string } | null;
  needs_review: boolean;
  review_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface EnginePartner {
  partner_id: string;
  external_ref: string;
  display_name: string;
}

/** Engine error, carrying the stable `code` from the RFC 9457 problem body. */
export class EngineError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(serverEnv.engineUrl() + path, {
      method,
      headers: {
        "X-Api-Key": serverEnv.engineApiKey(),
        Accept: "application/json",
        // Skips the ngrok free-tier interstitial when the engine runs behind ngrok.
        "ngrok-skip-browser-warning": "true",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(method === "POST" ? { "Idempotency-Key": idempotencyKey ?? randomUUID() } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
      cache: "no-store",
    });
  } catch (e) {
    throw new EngineError(502, "ENGINE_UNREACHABLE", `Payment engine tidak dapat dihubungi: ${(e as Error).message}`);
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // e.g. ngrok offline page (HTML)
  }
  if (!res.ok) {
    const p = (json ?? {}) as { code?: string; detail?: string; title?: string };
    throw new EngineError(res.status, p.code ?? `ENGINE_HTTP_${res.status}`, p.detail ?? p.title ?? res.statusText);
  }
  if (json === null) throw new EngineError(502, "ENGINE_BAD_RESPONSE", "Respons payment engine tidak valid");
  return json as T;
}

export const engine = {
  registerPartner: (body: { external_ref: string; display_name: string; email?: string }) =>
    call<EnginePartner>("POST", "/api/v1/partners", body),

  /** Pass the SAME idempotency key on retry (stored on the booking). */
  createOrder: (
    body: {
      merchant_order_ref: string;
      partner_id: string;
      customer_ref: string;
      customer_email?: string;
      description?: string;
      service_amount: number;
      expires_in_seconds?: number;
      success_redirect_url?: string;
      failure_redirect_url?: string;
    },
    idempotencyKey: string,
  ) => call<EngineOrder>("POST", "/api/v1/orders", body, idempotencyKey),

  getOrder: (orderId: string) => call<EngineOrder>("GET", `/api/v1/orders/${encodeURIComponent(orderId)}`),
  syncOrder: (orderId: string) =>
    call<{ provider_status: string; result: string; order: EngineOrder }>("POST", `/api/v1/orders/${encodeURIComponent(orderId)}/sync`),
  complete: (orderId: string) => call<EngineOrder>("POST", `/api/v1/orders/${encodeURIComponent(orderId)}/complete`, {}),
  confirm: (orderId: string) => call<EngineOrder>("POST", `/api/v1/orders/${encodeURIComponent(orderId)}/confirm`),
  cancel: (orderId: string, reason: string) =>
    call<EngineOrder>("POST", `/api/v1/orders/${encodeURIComponent(orderId)}/cancel`, { reason: reason.slice(0, 200) }),
  openDispute: (orderId: string, reason: string) =>
    call<EngineOrder>("POST", `/api/v1/orders/${encodeURIComponent(orderId)}/disputes`, { reason: reason.slice(0, 500) }),
  resolveDispute: (orderId: string, body: { refund_amount: number; note?: string }) =>
    call<EngineOrder>("POST", `/api/v1/orders/${encodeURIComponent(orderId)}/disputes/resolve`, body),
};
