/**
 * [MOCK] Fake Bengkelin backend. Each function = one future backend endpoint
 * (proposed contract in docs/DEMO_API_STATUS.md). Services in /services call these
 * while NEXT_PUBLIC_API_MODE=mock or while the real endpoint does not exist.
 *
 * Error codes intentionally reuse the Payment Engine's codes (ORDER_NOT_HELD, …)
 * so the UI already handles what the real backend will relay.
 */
import { ApiError } from "@/lib/api/client";
import { config } from "@/lib/config";
import { HOLD_DAYS, previewCustomerFee } from "@/lib/constants/status";
import { uid } from "@/lib/utils/id";
import type {
  Booking,
  BookingDetail,
  CreateBookingInput,
  CreateVehicleInput,
  PayBookingResult,
  PaymentChannel,
  PaymentInfo,
  User,
  Vehicle,
  WorkshopDetail,
  WorkshopFilter,
} from "@/types";
import { CATEGORIES, DEMO_PASSWORD, DEMO_USER, MECHANICS, SERVICES, WORKSHOPS } from "@/lib/catalog/data";
import { mockDb } from "./db";
import { addEvent, advanceBooking, MOCK_TRANSITION_MS, withPayment } from "./lifecycle";

const delay = (ms = 350 + Math.random() * 300) => new Promise((r) => setTimeout(r, ms));
const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------- catalog
export const mockCatalog = {
  async listCategories() {
    await delay(150);
    return CATEGORIES;
  },
  async listWorkshops(filter: WorkshopFilter = {}) {
    await delay();
    const q = filter.q?.trim().toLowerCase();
    return WORKSHOPS.filter((w) => {
      if (filter.categoryId && !w.categoryIds.includes(filter.categoryId)) return false;
      if (filter.vehicleType && !w.vehicleTypes.includes(filter.vehicleType)) return false;
      if (!q) return true;
      const svcNames = SERVICES.filter((s) => s.workshopId === w.id).map((s) => s.name.toLowerCase());
      return (
        w.name.toLowerCase().includes(q) ||
        w.area.toLowerCase().includes(q) ||
        svcNames.some((n) => n.includes(q))
      );
    }).sort((a, b) => a.distanceKm - b.distanceKm);
  },
  async getWorkshop(id: string): Promise<WorkshopDetail> {
    await delay();
    const w = WORKSHOPS.find((x) => x.id === id);
    if (!w) throw new ApiError(404, "WORKSHOP_NOT_FOUND", "Bengkel tidak ditemukan");
    return {
      ...w,
      services: SERVICES.filter((s) => s.workshopId === id),
      mechanics: MECHANICS.filter((m) => m.workshopId === id),
    };
  },
};

// ---------------------------------------------------------------- auth
export const mockAuth = {
  async login(email: string, password: string): Promise<User> {
    await delay(700);
    if (email.trim().toLowerCase() !== DEMO_USER.email || password !== DEMO_PASSWORD) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah");
    }
    return DEMO_USER;
  },
};

// ---------------------------------------------------------------- vehicles
export const mockVehicles = {
  async list(): Promise<Vehicle[]> {
    await delay(200);
    return mockDb().vehicles;
  },
  async create(input: CreateVehicleInput): Promise<Vehicle> {
    await delay();
    const plate = input.plate.toUpperCase().replace(/\s+/g, " ").trim();
    if (mockDb().vehicles.some((v) => v.plate === plate)) {
      throw new ApiError(409, "DUPLICATE_PLATE", "Nomor polisi sudah terdaftar");
    }
    const v: Vehicle = { ...input, plate, id: uid("veh") };
    mockDb().setVehicles((list) => [...list, v]);
    return v;
  },
  async remove(id: string): Promise<void> {
    await delay();
    const used = mockDb().bookings.some(
      (b) => b.vehicleId === id && !["DONE", "CANCELLED", "EXPIRED"].includes(b.status),
    );
    if (used) throw new ApiError(409, "VEHICLE_IN_USE", "Kendaraan masih dipakai di pesanan aktif");
    mockDb().setVehicles((list) => list.filter((v) => v.id !== id));
  },
};

// ---------------------------------------------------------------- bookings
function persistAdvanced(): Booking[] {
  const db = mockDb();
  const now = Date.now();
  let changed = false;
  const next = db.bookings.map((b) => {
    const a = advanceBooking(b, now);
    if (a !== b) changed = true;
    return a;
  });
  if (changed) db.setBookings(() => next);
  return next;
}

function findBooking(id: string): Booking {
  const b = persistAdvanced().find((x) => x.id === id);
  if (!b) throw new ApiError(404, "BOOKING_NOT_FOUND", "Pesanan tidak ditemukan");
  return b;
}

function save(b: Booking): Booking {
  mockDb().setBookings((list) => list.map((x) => (x.id === b.id ? b : x)));
  return b;
}

function toDetail(b: Booking): BookingDetail {
  return {
    ...b,
    workshop: WORKSHOPS.find((w) => w.id === b.workshopId)!,
    vehicle: mockDb().vehicles.find((v) => v.id === b.vehicleId) ?? null,
    mechanic: MECHANICS.find((m) => m.id === b.mechanicId) ?? null,
  };
}

function requireHeld(b: Booking) {
  if (b.payment?.status !== "HELD") {
    throw new ApiError(409, "ORDER_NOT_HELD", "Aksi ini hanya bisa dilakukan setelah pembayaran berhasil");
  }
}

export const mockBookings = {
  async list(): Promise<BookingDetail[]> {
    await delay();
    return persistAdvanced()
      .slice()
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(toDetail);
  },

  async get(id: string): Promise<BookingDetail> {
    await delay(250);
    return toDetail(findBooking(id));
  },

  async create(input: CreateBookingInput): Promise<BookingDetail> {
    await delay(700);
    const services = SERVICES.filter((s) => input.serviceIds.includes(s.id) && s.workshopId === input.workshopId);
    if (!services.length) throw new ApiError(400, "VALIDATION_FAILED", "Pilih minimal satu layanan");
    const mechanics = MECHANICS.filter((m) => m.workshopId === input.workshopId);
    const now = nowIso();
    const b: Booking = {
      id: uid("bk"),
      code: mockDb().nextCode(),
      userId: DEMO_USER.id,
      workshopId: input.workshopId,
      vehicleId: input.vehicleId,
      mechanicId: mechanics[0]?.id ?? null,
      items: services.map((s) => ({ serviceId: s.id, name: s.name, price: s.price, durationMinutes: s.durationMinutes })),
      scheduleDate: input.scheduleDate,
      timeSlot: input.timeSlot,
      notes: input.notes ?? "",
      status: "AWAITING_PAYMENT",
      payment: null,
      cancelReason: null,
      disputeReason: null,
      timeline: [{ at: now, title: "Booking dibuat" }],
      createdAt: now,
      updatedAt: now,
    };
    mockDb().setBookings((list) => [b, ...list]);
    return toDetail(b);
  },

  /**
   * Bengkelin BE: POST /bookings/{id}/pay → engine POST /api/v1/orders (Idempotency-Key).
   * Returns the existing order if one is still PENDING (same as engine idempotent replay).
   */
  async pay(id: string): Promise<PayBookingResult> {
    await delay(900);
    let b = findBooking(id);
    if (b.payment && b.payment.status !== "PENDING") {
      if (b.payment.status === "EXPIRED") throw new ApiError(409, "ORDER_EXPIRED", "Waktu pembayaran sudah habis");
      throw new ApiError(409, "ORDER_ALREADY_PAID", "Pesanan ini sudah dibayar");
    }
    if (!b.payment) {
      const serviceAmount = b.items.reduce((n, i) => n + i.price, 0);
      const fee = previewCustomerFee(serviceAmount);
      const orderId = uid("ord");
      const payment: PaymentInfo = {
        orderId,
        externalId: `ZS-${orderId.slice(4).toUpperCase()}`,
        merchantOrderRef: b.code,
        status: "PENDING",
        serviceAmount,
        customerFeeAmount: fee,
        totalAmount: serviceAmount + fee,
        // In production this is the Xendit checkout URL returned by the engine.
        paymentUrl: `/bayar/${orderId}`,
        expiresAt: new Date(Date.now() + config.mockPaymentExpirySeconds * 1000).toISOString(),
        paidAt: null,
        paymentChannel: null,
        holdUntil: null,
        refundAmount: null,
        needsReview: false,
        lastAttempt: null,
        createdAt: nowIso(),
      };
      b = addEvent({ ...b, payment }, "Tagihan pembayaran dibuat", "Menunggu pembayaran");
      save(b);
    }
    const p = b.payment!;
    return { bookingId: b.id, paymentUrl: p.paymentUrl!, totalAmount: p.totalAmount, expiresAt: p.expiresAt, status: p.status };
  },

  /** Bengkelin BE: GET /bookings/{id}/payment — polled by the status page. */
  async paymentStatus(id: string): Promise<BookingDetail> {
    await delay(200);
    return toDetail(findBooking(id));
  },

  /** Bengkelin BE → engine POST /orders/{id}/cancel (HELD only, full refund incl. fee). */
  async cancel(id: string, reason: string): Promise<BookingDetail> {
    await delay(800);
    let b = findBooking(id);
    requireHeld(b);
    if (b.status !== "SCHEDULED") throw new ApiError(409, "BOOKING_NOT_CANCELLABLE", "Servis sudah dimulai, tidak bisa dibatalkan");
    b = withPayment(
      { ...b, cancelReason: reason },
      {
        status: "REFUNDING",
        refundAmount: b.payment!.totalAmount,
        transitionAt: new Date(Date.now() + MOCK_TRANSITION_MS).toISOString(),
      },
      "CANCELLED",
    );
    b = addEvent(b, "Pesanan dibatalkan", reason);
    b = addEvent(b, "Pengembalian dana diproses", "Refund penuh termasuk biaya layanan");
    return toDetail(save(b));
  },

  /** Bengkelin BE → engine POST /orders/{id}/disputes. */
  async dispute(id: string, reason: string): Promise<BookingDetail> {
    await delay(800);
    let b = findBooking(id);
    requireHeld(b);
    b = withPayment({ ...b, disputeReason: reason }, { status: "DISPUTED" }, "DISPUTED");
    b = addEvent(b, "Komplain diajukan", reason);
    return toDetail(save(b));
  },

  /** Bengkelin BE → engine POST /orders/{id}/confirm → RELEASING → RELEASED. */
  async confirm(id: string): Promise<BookingDetail> {
    await delay(800);
    let b = findBooking(id);
    requireHeld(b);
    b = withPayment(b, { status: "RELEASING", transitionAt: new Date(Date.now() + MOCK_TRANSITION_MS).toISOString() }, "DONE");
    b = addEvent(b, "Pesanan dikonfirmasi", "Dana diteruskan ke bengkel");
    return toDetail(save(b));
  },
};

// ---------------------------------------------------------------- simulated payment page
/**
 * [SIMULATED] Stand-in for the Xendit checkout page (payment_url).
 * In production the user pays on Xendit; nothing here exists in the backend.
 */
function findByOrder(orderId: string): Booking {
  const b = persistAdvanced().find((x) => x.payment?.orderId === orderId);
  if (!b) throw new ApiError(404, "ORDER_NOT_FOUND", "Tagihan tidak ditemukan");
  return b;
}

export const mockGateway = {
  async getInvoice(orderId: string): Promise<BookingDetail> {
    await delay(300);
    return toDetail(findByOrder(orderId));
  },
  /** User pays → simulated webhook lands after `mockWebhookDelayMs`. */
  async pay(orderId: string, channel: PaymentChannel): Promise<BookingDetail> {
    await delay(1200);
    const b = findByOrder(orderId);
    if (b.payment?.status !== "PENDING") throw new ApiError(409, "ORDER_NOT_PENDING", "Tagihan ini tidak bisa dibayar lagi");
    const settleAt = new Date(Date.now() + config.mockWebhookDelayMs).toISOString();
    return toDetail(save(withPayment(b, { paymentChannel: channel, settleAt, lastAttempt: null })));
  },
  /** Payment attempt rejected (e.g. e-wallet declined). Invoice stays PENDING. */
  async fail(orderId: string, channel: PaymentChannel): Promise<BookingDetail> {
    await delay(1000);
    let b = findByOrder(orderId);
    if (b.payment?.status !== "PENDING") throw new ApiError(409, "ORDER_NOT_PENDING", "Tagihan ini tidak bisa dibayar lagi");
    b = withPayment(b, { paymentChannel: channel, lastAttempt: "FAILED" });
    b = addEvent(b, "Percobaan pembayaran gagal", "Silakan coba lagi atau pilih metode lain");
    return toDetail(save(b));
  },
};

// ---------------------------------------------------------------- demo controls
/**
 * [SIMULATED] Demo-only controls standing in for external actors
 * (Xendit, the workshop's partner app, Bengkelin admin, the engine's scheduler).
 */
export const mockDemo = {
  async markPaid(id: string, channel: PaymentChannel = "BCA_VA") {
    const b = findBooking(id);
    if (b.payment?.status !== "PENDING") throw new ApiError(409, "ORDER_NOT_PENDING", "Tagihan tidak dalam status menunggu");
    save(withPayment(b, { paymentChannel: b.payment.paymentChannel ?? channel, settleAt: nowIso(), lastAttempt: null }));
    persistAdvanced();
  },
  async markFailed(id: string) {
    const b = findBooking(id);
    if (b.payment?.status !== "PENDING") throw new ApiError(409, "ORDER_NOT_PENDING", "Tagihan tidak dalam status menunggu");
    save(addEvent(withPayment(b, { lastAttempt: "FAILED", paymentChannel: b.payment.paymentChannel ?? "OVO" }), "Percobaan pembayaran gagal"));
  },
  async expire(id: string) {
    const b = findBooking(id);
    if (!b.payment) {
      save(addEvent({ ...b, status: "EXPIRED" }, "Pesanan kedaluwarsa"));
      return;
    }
    if (b.payment.status !== "PENDING") throw new ApiError(409, "ORDER_NOT_PENDING", "Tagihan tidak dalam status menunggu");
    save(withPayment(b, { expiresAt: nowIso(), settleAt: null }));
    persistAdvanced();
  },
  async startWork(id: string) {
    const b = findBooking(id);
    if (b.status !== "SCHEDULED") throw new ApiError(409, "INVALID_STATE", "Booking belum terjadwal");
    const mech = MECHANICS.find((m) => m.id === b.mechanicId);
    save(addEvent({ ...b, status: "IN_PROGRESS" }, "Servis dimulai", mech ? `Mekanik: ${mech.name}` : undefined));
  },
  /** Workshop marks done → Bengkelin BE calls engine POST /orders/{id}/complete (hold_until = +3 days). */
  async completeWork(id: string) {
    const b = findBooking(id);
    if (b.status !== "IN_PROGRESS") throw new ApiError(409, "INVALID_STATE", "Servis belum dimulai");
    const holdUntil = new Date(Date.now() + HOLD_DAYS * 86_400_000).toISOString();
    save(addEvent(withPayment(b, { holdUntil }, "WAITING_CONFIRMATION"), "Servis selesai", "Ditandai selesai oleh bengkel"));
  },
  async skipHold(id: string) {
    const b = findBooking(id);
    if (b.status !== "WAITING_CONFIRMATION") throw new ApiError(409, "INVALID_STATE", "Belum menunggu konfirmasi");
    save(withPayment(b, { holdUntil: nowIso() }));
    persistAdvanced();
  },
  /** Admin decides the dispute → engine POST /orders/{id}/disputes/resolve. */
  async resolveDispute(id: string, resolution: "RELEASE" | "REFUND") {
    let b = findBooking(id);
    if (b.status !== "DISPUTED") throw new ApiError(409, "INVALID_STATE", "Tidak ada komplain aktif");
    const transitionAt = new Date(Date.now() + MOCK_TRANSITION_MS).toISOString();
    if (resolution === "RELEASE") {
      b = withPayment(b, { status: "RELEASING", transitionAt }, "DONE");
      b = addEvent(b, "Komplain ditolak", "Dana diteruskan ke bengkel");
    } else {
      b = withPayment(b, { status: "REFUNDING", refundAmount: b.payment!.totalAmount, transitionAt }, "CANCELLED");
      b = addEvent(b, "Komplain diterima", "Refund penuh diproses");
    }
    save(b);
  },
  async reset() {
    mockDb().reset();
  },
};
