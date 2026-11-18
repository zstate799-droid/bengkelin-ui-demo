import "server-only";

import { randomUUID } from "node:crypto";
import { DEMO_USER, MECHANICS, SERVICES, WORKSHOPS } from "@/lib/catalog/data";
import type { BookingDetail, CreateBookingInput, CreateVehicleInput, PayBookingResult, Vehicle } from "@/types";
import {
  addEvent,
  applyEngineOrder,
  bookingRepo,
  isTerminal,
  newBookingCode,
  newId,
  partnerRepo,
  type StoredBooking,
  toDetail,
  vehicleRepo,
} from "./bookings";
import { engine, EngineError } from "./engine";
import { serverEnv } from "./env";
import { HttpError } from "./http";

const REFRESH_MS = 4000;
const PROVIDER_SYNC_AFTER_MS = 60_000; // engine docs 5.2: sync if still PENDING ±1 min after redirect
const PROVIDER_SYNC_EVERY_MS = 30_000;

async function load(id: string, userId: string): Promise<StoredBooking> {
  const b = await bookingRepo.get(id, userId);
  if (!b) throw new HttpError(404, "BOOKING_NOT_FOUND", "Pesanan tidak ditemukan");
  return b;
}

/**
 * Pulls the latest order from the engine (fallback for missed/late webhooks).
 * Throttled per booking; engine outages keep the last known state.
 */
async function refresh(b: StoredBooking, force = false): Promise<StoredBooking> {
  const p = b.payment;
  if (!p || isTerminal(p.status)) return b;
  const age = b.engineSyncedAt ? Date.now() - Date.parse(b.engineSyncedAt) : Infinity;
  if (!force && age < REFRESH_MS) return b;
  try {
    return await bookingRepo.save(applyEngineOrder(b, await engine.getOrder(p.orderId)));
  } catch (e) {
    if (e instanceof EngineError) {
      console.warn(`[refresh] ${b.code}: ${e.code} ${e.message}`);
      return b;
    }
    throw e;
  }
}

async function ensurePartner(workshopId: string): Promise<string> {
  const known = await partnerRepo.get(workshopId);
  if (known) return known;
  const w = WORKSHOPS.find((x) => x.id === workshopId);
  if (!w) throw new HttpError(404, "WORKSHOP_NOT_FOUND", "Bengkel tidak ditemukan");
  // Engine: same external_ref → same partner (200), so this is safe to repeat.
  const partner = await engine.registerPartner({
    external_ref: w.id,
    display_name: w.name,
    email: `${w.id.replace(/^ws-/, "")}@demo.bengkelin.id`,
  });
  await partnerRepo.put(workshopId, partner.partner_id);
  return partner.partner_id;
}

export const useCases = {
  // ---------------------------------------------------------- vehicles
  listVehicles: (userId: string) => vehicleRepo.list(userId),

  async createVehicle(userId: string, input: CreateVehicleInput): Promise<Vehicle> {
    const plate = String(input.plate ?? "").toUpperCase().replace(/\s+/g, " ").trim();
    if (!["motor", "mobil"].includes(input.type) || !input.brand?.trim() || !input.model?.trim() || !plate) {
      throw new HttpError(400, "VALIDATION_FAILED", "Data kendaraan belum lengkap");
    }
    if (await vehicleRepo.findByPlate(plate, userId)) throw new HttpError(409, "DUPLICATE_PLATE", "Nomor polisi sudah terdaftar");
    const v: Vehicle = {
      id: newId("veh"),
      type: input.type,
      brand: input.brand.trim(),
      model: input.model.trim(),
      year: Number(input.year),
      plate,
      color: input.color?.trim() || undefined,
    };
    await vehicleRepo.insert(v, userId);
    return v;
  },

  async removeVehicle(userId: string, id: string) {
    const active = (await bookingRepo.list(userId)).some(
      (b) => b.vehicleId === id && !["DONE", "CANCELLED", "EXPIRED"].includes(b.status),
    );
    if (active) throw new HttpError(409, "VEHICLE_IN_USE", "Kendaraan masih dipakai di pesanan aktif");
    await vehicleRepo.remove(id, userId);
  },

  // ---------------------------------------------------------- bookings
  async listBookings(userId: string): Promise<BookingDetail[]> {
    const list = await bookingRepo.list(userId);
    return Promise.all(list.map(toDetail));
  },

  async getBooking(userId: string, id: string): Promise<BookingDetail> {
    return toDetail(await refresh(await load(id, userId)));
  },

  async createBooking(userId: string, input: CreateBookingInput): Promise<BookingDetail> {
    const ids = Array.isArray(input.serviceIds) ? input.serviceIds : [];
    const services = SERVICES.filter((s) => ids.includes(s.id) && s.workshopId === input.workshopId);
    if (!services.length) throw new HttpError(400, "VALIDATION_FAILED", "Pilih minimal satu layanan");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.scheduleDate ?? "") || !/^\d{2}:\d{2}$/.test(input.timeSlot ?? "")) {
      throw new HttpError(400, "VALIDATION_FAILED", "Jadwal tidak valid");
    }
    const vehicle = await vehicleRepo.get(input.vehicleId, userId);
    if (!vehicle) throw new HttpError(400, "VALIDATION_FAILED", "Kendaraan tidak ditemukan");
    if (services.some((s) => s.vehicleType !== vehicle.type)) {
      throw new HttpError(400, "VALIDATION_FAILED", "Layanan tidak sesuai jenis kendaraan");
    }
    const now = new Date().toISOString();
    const b: StoredBooking = {
      id: newId("bk"),
      code: newBookingCode(),
      userId,
      workshopId: input.workshopId,
      vehicleId: vehicle.id,
      mechanicId: MECHANICS.find((m) => m.workshopId === input.workshopId)?.id ?? null,
      items: services.map((s) => ({ serviceId: s.id, name: s.name, price: s.price, durationMinutes: s.durationMinutes })),
      scheduleDate: input.scheduleDate,
      timeSlot: input.timeSlot,
      notes: String(input.notes ?? "").slice(0, 300),
      status: "AWAITING_PAYMENT",
      payment: null,
      cancelReason: null,
      disputeReason: null,
      timeline: [{ at: now, title: "Booking dibuat" }],
      createdAt: now,
      updatedAt: now,
      idemKeyPay: null,
      engineSyncedAt: null,
      providerSyncedAt: null,
    };
    await bookingRepo.insert(b);
    return toDetail(b);
  },

  /** Engine POST /api/v1/orders (idempotent per booking). Returns payment_url. */
  async pay(userId: string, id: string, origin: string): Promise<PayBookingResult> {
    let b = await load(id, userId);
    if (b.payment) {
      b = await refresh(b, true);
      const p = b.payment!;
      if (p.status === "EXPIRED") throw new HttpError(409, "ORDER_EXPIRED", "Waktu pembayaran sudah habis");
      if (p.status !== "PENDING") throw new HttpError(409, "ORDER_ALREADY_PAID", "Pesanan ini sudah dibayar");
      if (p.paymentUrl) return { bookingId: b.id, paymentUrl: p.paymentUrl, totalAmount: p.totalAmount, expiresAt: p.expiresAt, status: p.status };
    }
    if (b.status !== "AWAITING_PAYMENT") throw new HttpError(409, "BOOKING_NOT_PAYABLE", "Pesanan ini tidak menunggu pembayaran");

    const partnerId = await ensurePartner(b.workshopId);
    // Save the key BEFORE calling the engine, so a retry reuses it (no double order).
    if (!b.idemKeyPay) b = await bookingRepo.save({ ...b, idemKeyPay: randomUUID() });

    const back = `${origin}/pembayaran/${b.id}`;
    const order = await engine.createOrder(
      {
        merchant_order_ref: b.code,
        partner_id: partnerId,
        customer_ref: userId,
        customer_email: DEMO_USER.email,
        description: `Bengkelin ${b.code}: ${b.items.map((i) => i.name).join(", ")}`.slice(0, 255),
        service_amount: b.items.reduce((n, i) => n + i.price, 0),
        expires_in_seconds: serverEnv.paymentExpiresInSeconds(),
        success_redirect_url: `${back}?hasil=sukses`,
        failure_redirect_url: `${back}?hasil=gagal`,
      },
      b.idemKeyPay!,
    );
    const hadPayment = !!b.payment;
    b = applyEngineOrder(b, order);
    if (!hadPayment) b = addEvent(b, "Tagihan pembayaran dibuat", "Menunggu pembayaran");
    await bookingRepo.save(b);
    if (!order.payment_url) {
      throw new HttpError(502, "INVOICE_CREATION_FAILED", "Tagihan belum siap. Silakan tekan bayar sekali lagi.");
    }
    return { bookingId: b.id, paymentUrl: order.payment_url, totalAmount: order.total_amount, expiresAt: order.expires_at, status: order.status as PayBookingResult["status"] };
  },

  /**
   * Polled by /pembayaran/{id}. `hasil` = which redirect the user came back from.
   * The redirect is never trusted as proof of payment — only the engine status is.
   */
  async paymentStatus(userId: string, id: string, hasil: string | null): Promise<BookingDetail> {
    let b = await load(id, userId);
    const p = b.payment;
    if (p?.status === "PENDING") {
      if (hasil === "gagal" && p.lastAttempt !== "FAILED") {
        b = addEvent({ ...b, payment: { ...p, lastAttempt: "FAILED" } }, "Percobaan pembayaran gagal", "Silakan coba lagi atau pilih metode lain");
        b = await bookingRepo.save(b);
      } else if (hasil === "sukses" && p.lastAttempt === "FAILED") {
        b = await bookingRepo.save({ ...b, payment: { ...p, lastAttempt: null } });
      }
    }
    b = await refresh(b);
    // Still PENDING well after the user returned → ask the engine to pull from Xendit.
    const q = b.payment;
    if (q?.status === "PENDING" && hasil === "sukses") {
      const sinceCreate = Date.now() - Date.parse(q.createdAt);
      const sinceSync = b.providerSyncedAt ? Date.now() - Date.parse(b.providerSyncedAt) : Infinity;
      if (sinceCreate > PROVIDER_SYNC_AFTER_MS && sinceSync > PROVIDER_SYNC_EVERY_MS) {
        try {
          const r = await engine.syncOrder(q.orderId);
          b = await bookingRepo.save({ ...applyEngineOrder(b, r.order), providerSyncedAt: new Date().toISOString() });
        } catch (e) {
          if (!(e instanceof EngineError)) throw e;
          console.warn(`[sync] ${b.code}: ${e.code}`);
          b = await bookingRepo.save({ ...b, providerSyncedAt: new Date().toISOString() });
        }
      }
    }
    return toDetail(b);
  },

  async cancel(userId: string, id: string, reason: string): Promise<BookingDetail> {
    if (!reason?.trim()) throw new HttpError(400, "VALIDATION_FAILED", "Alasan wajib diisi");
    let b = await refresh(await load(id, userId), true);
    if (b.status !== "SCHEDULED") throw new HttpError(409, "BOOKING_NOT_CANCELLABLE", "Pesanan hanya bisa dibatalkan sebelum servis dimulai");
    const order = await engine.cancel(b.payment!.orderId, reason);
    b = addEvent({ ...b, cancelReason: reason }, "Pesanan dibatalkan", reason);
    return toDetail(await bookingRepo.save(applyEngineOrder(b, order)));
  },

  async dispute(userId: string, id: string, reason: string): Promise<BookingDetail> {
    if (!reason?.trim()) throw new HttpError(400, "VALIDATION_FAILED", "Alasan wajib diisi");
    let b = await refresh(await load(id, userId), true);
    if (!["IN_PROGRESS", "WAITING_CONFIRMATION"].includes(b.status)) {
      throw new HttpError(409, "BOOKING_NOT_DISPUTABLE", "Komplain hanya bisa diajukan saat atau setelah servis dikerjakan");
    }
    const order = await engine.openDispute(b.payment!.orderId, reason);
    b = addEvent({ ...b, disputeReason: reason }, "Komplain diajukan", reason);
    return toDetail(await bookingRepo.save(applyEngineOrder(b, order)));
  },

  async confirm(userId: string, id: string): Promise<BookingDetail> {
    let b = await refresh(await load(id, userId), true);
    if (b.status !== "WAITING_CONFIRMATION") throw new HttpError(409, "BOOKING_NOT_CONFIRMABLE", "Servis belum ditandai selesai oleh bengkel");
    const order = await engine.confirm(b.payment!.orderId);
    b = addEvent(b, "Pesanan dikonfirmasi", "Dana diteruskan ke bengkel");
    return toDetail(await bookingRepo.save(applyEngineOrder(b, order)));
  },

  // ---------------------------------------------------------- [SIMULATED] workshop / admin
  async demoStartWork(userId: string, id: string) {
    let b = await refresh(await load(id, userId), true);
    if (b.status !== "SCHEDULED") throw new HttpError(409, "INVALID_STATE", "Booking belum terjadwal (belum dibayar)");
    const mech = MECHANICS.find((m) => m.id === b.mechanicId);
    b = addEvent({ ...b, status: "IN_PROGRESS" }, "Servis dimulai", mech ? `Mekanik: ${mech.name}` : undefined);
    await bookingRepo.save(b);
  },

  /** Workshop marks done → engine /complete → hold_until (+3 days) → WAITING_CONFIRMATION. */
  async demoCompleteWork(userId: string, id: string) {
    let b = await refresh(await load(id, userId), true);
    if (b.status !== "IN_PROGRESS") throw new HttpError(409, "INVALID_STATE", "Servis belum dimulai");
    const order = await engine.complete(b.payment!.orderId);
    b = addEvent(b, "Servis selesai", "Ditandai selesai oleh bengkel");
    await bookingRepo.save(applyEngineOrder(b, order));
  },

  /** Admin decision → engine /disputes/resolve (0 = reject, total = full refund). */
  async demoResolveDispute(userId: string, id: string, resolution: "RELEASE" | "REFUND") {
    let b = await refresh(await load(id, userId), true);
    if (b.status !== "DISPUTED") throw new HttpError(409, "INVALID_STATE", "Tidak ada komplain aktif");
    const p = b.payment!;
    const order = await engine.resolveDispute(p.orderId, {
      refund_amount: resolution === "REFUND" ? p.totalAmount : 0,
      note: resolution === "REFUND" ? "Komplain diterima (demo)" : "Komplain ditolak (demo)",
    });
    if (resolution === "REFUND") b = addEvent(b, "Komplain diterima", "Refund penuh diproses");
    await bookingRepo.save(applyEngineOrder(b, order));
  },

  /** Clears local demo data only. Engine orders stay in the engine (by design). */
  async demoReset(userId: string) {
    await bookingRepo.deleteForUser(userId);
    await vehicleRepo.deleteForUser(userId);
    await vehicleRepo.seed(userId);
  },
};
