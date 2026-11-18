/**
 * [MOCK] Time-driven state transitions, evaluated lazily whenever a booking is read.
 * Mirrors what the real system does asynchronously:
 *
 *  - PENDING  → HELD       Xendit webhook "invoice paid" → engine → event order.paid → Bengkelin BE
 *  - PENDING  → EXPIRED    engine expiry job → event order.expired
 *  - HELD     → RELEASING  auto-release after hold_until (3 days after "complete")
 *  - RELEASING→ RELEASED   transfer to the workshop sub-account finished → order.released
 *  - REFUNDING→ REFUNDED   refund finished → order.refunded
 *
 * TODO(BACKEND): Remove — the Bengkelin backend updates status from engine events.
 */
import type { Booking, BookingStatus, PaymentInfo, TimelineEvent } from "@/types";
import { channelName } from "@/lib/constants/status";

export const MOCK_TRANSITION_MS = 3000;

export function addEvent(b: Booking, title: string, description?: string, at = new Date().toISOString()): Booking {
  const ev: TimelineEvent = { at, title, description };
  return { ...b, timeline: [...b.timeline, ev], updatedAt: at };
}

export function withPayment(b: Booking, patch: Partial<PaymentInfo>, status?: BookingStatus): Booking {
  if (!b.payment) return b;
  return { ...b, status: status ?? b.status, payment: { ...b.payment, ...patch } };
}

export function advanceBooking(input: Booking, nowMs = Date.now()): Booking {
  let b = input;
  const p = () => b.payment!;
  if (!b.payment) return b;

  // Simulated webhook landed.
  if (p().status === "PENDING" && p().settleAt && nowMs >= Date.parse(p().settleAt!)) {
    const at = p().settleAt!;
    b = withPayment(b, { status: "HELD", paidAt: at, settleAt: null, lastAttempt: null }, "SCHEDULED");
    b = addEvent(b, "Pembayaran berhasil", `${channelName(p().paymentChannel)} · dana diamankan Bengkelin`, at);
    b = addEvent(b, "Booking dikonfirmasi bengkel", undefined, at);
  }

  // Expiry.
  if (p().status === "PENDING" && nowMs >= Date.parse(p().expiresAt)) {
    b = withPayment(b, { status: "EXPIRED", settleAt: null }, "EXPIRED");
    b = addEvent(b, "Waktu pembayaran habis", "Pesanan otomatis dibatalkan", p().expiresAt);
  }

  // Auto-release after the hold period.
  if (p().status === "HELD" && b.status === "WAITING_CONFIRMATION" && p().holdUntil && nowMs >= Date.parse(p().holdUntil!)) {
    const at = p().holdUntil!;
    b = withPayment(b, { status: "RELEASING", transitionAt: new Date(Date.parse(at) + MOCK_TRANSITION_MS).toISOString() }, "DONE");
    b = addEvent(b, "Pesanan selesai otomatis", "Masa konfirmasi berakhir · dana diteruskan ke bengkel", at);
  }

  if ((p().status === "RELEASING" || p().status === "REFUNDING") && p().transitionAt && nowMs >= Date.parse(p().transitionAt!)) {
    const at = p().transitionAt!;
    if (p().status === "RELEASING") {
      b = withPayment(b, { status: "RELEASED", transitionAt: null });
    } else {
      b = withPayment(b, { status: "REFUNDED", transitionAt: null });
      b = addEvent(b, "Dana dikembalikan", "Refund diteruskan ke metode pembayaran Anda", at);
    }
  }

  return b;
}
