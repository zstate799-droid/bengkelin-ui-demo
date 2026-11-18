import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { applyEngineOrder, bookingRepo, eventRepo } from "@/lib/server/bookings";
import { engine } from "@/lib/server/engine";
import { serverEnv } from "@/lib/server/env";
import { problem } from "@/lib/server/http";

/**
 * Receiver for Payment Engine events (CLIENT_<ID>_WEBHOOK_URL → https://<app>/api/payment-events).
 *
 * Per engine docs bab 8.1 and OutboxRelay.java:
 *  - X-Signature = "sha256=" + hex(HMAC_SHA256(secret, X-Timestamp + "." + rawBody)), compared in constant time
 *  - reject if |now − X-Timestamp| > 300 s
 *  - idempotent per event_id; reply 2xx fast; non-2xx → engine retries with backoff
 *  - don't rely on order: re-read GET /orders/{id} and apply the latest snapshot
 */
const MAX_SKEW_SECONDS = 300;

interface EngineEvent {
  event_id: string;
  event_type: string;
  client_id: string;
  occurred_at: string;
  data: { order_id?: string; merchant_order_ref?: string; status?: string } & Record<string, unknown>;
}

function validSignature(secret: string, timestamp: string, rawBody: string, header: string): boolean {
  const expected = "sha256=" + createHmac("sha256", secret).update(`${timestamp}.${rawBody}`, "utf8").digest("hex");
  const a = Buffer.from(header, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  let secret: string;
  try {
    secret = serverEnv.engineWebhookSecret();
  } catch {
    return problem(500, "SERVER_NOT_CONFIGURED", "PAYMENT_ENGINE_WEBHOOK_SECRET belum diisi");
  }

  const raw = await req.text(); // raw body — must not be re-serialized before verifying
  const ts = req.headers.get("x-timestamp") ?? "";
  const sig = req.headers.get("x-signature") ?? "";
  if (!ts || !sig || !validSignature(secret, ts, raw, sig)) {
    return problem(401, "INVALID_SIGNATURE", "Signature tidak valid");
  }
  if (!/^\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > MAX_SKEW_SECONDS) {
    return problem(401, "STALE_TIMESTAMP", "Timestamp di luar toleransi");
  }

  let event: EngineEvent;
  try {
    event = JSON.parse(raw);
  } catch {
    return problem(400, "INVALID_JSON", "Body JSON tidak valid");
  }
  if (!event.event_id) return problem(400, "INVALID_EVENT", "event_id kosong");

  if (!(await eventRepo.markProcessed(event.event_id, event.event_type))) {
    return NextResponse.json({ status: "duplicate" });
  }

  try {
    const ref = event.data?.merchant_order_ref;
    const orderId = event.data?.order_id;
    if (!event.event_type.startsWith("order.") || !ref || !orderId) {
      return NextResponse.json({ status: "ignored" }); // partner.*, payment.unallocated, …
    }
    const booking = await bookingRepo.getByCode(ref);
    if (!booking) return NextResponse.json({ status: "unknown_booking" });

    const order = await engine.getOrder(orderId);
    await bookingRepo.save(applyEngineOrder(booking, order));
    console.info(`[payment-events] ${event.event_type} ${ref} → ${order.status}`);
    return NextResponse.json({ status: "processed" });
  } catch (e) {
    // Let the engine retry later: forget the id so the retry is processed.
    await eventRepo.forget(event.event_id).catch(() => {});
    console.error(`[payment-events] ${event.event_type} failed`, e);
    return problem(503, "PROCESSING_FAILED", "Event belum bisa diproses, silakan kirim ulang");
  }
}
