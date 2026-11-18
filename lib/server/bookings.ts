import "server-only";

import { randomBytes, randomUUID } from "node:crypto";
import { DEMO_USER, MECHANICS, SEED_VEHICLES, WORKSHOPS } from "@/lib/catalog/data";
import type { Booking, BookingDetail, BookingStatus, PaymentInfo, PaymentStatus, TimelineEvent, Vehicle } from "@/types";
import { getDb } from "./db";
import type { EngineOrder } from "./engine";

// ------------------------------------------------------------------ rows
type BookingRow = {
  id: string;
  code: string;
  user_id: string;
  workshop_id: string;
  vehicle_id: string;
  mechanic_id: string | null;
  items: unknown;
  schedule_date: string;
  time_slot: string;
  notes: string;
  status: string;
  payment: unknown;
  idem_key_pay: string | null;
  cancel_reason: string | null;
  dispute_reason: string | null;
  timeline: unknown;
  engine_synced_at: Date | string | null;
  provider_synced_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
};

export interface StoredBooking extends Booking {
  idemKeyPay: string | null;
  engineSyncedAt: string | null;
  providerSyncedAt: string | null;
}

const iso = (v: Date | string | null) => (v == null ? null : new Date(v).toISOString());
const json = <T>(v: unknown): T => (typeof v === "string" ? JSON.parse(v) : v) as T;

function fromRow(r: BookingRow): StoredBooking {
  return {
    id: r.id,
    code: r.code,
    userId: r.user_id,
    workshopId: r.workshop_id,
    vehicleId: r.vehicle_id,
    mechanicId: r.mechanic_id,
    items: json(r.items),
    scheduleDate: r.schedule_date,
    timeSlot: r.time_slot,
    notes: r.notes,
    status: r.status as BookingStatus,
    payment: r.payment == null ? null : json<PaymentInfo>(r.payment),
    cancelReason: r.cancel_reason,
    disputeReason: r.dispute_reason,
    timeline: json<TimelineEvent[]>(r.timeline),
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
    idemKeyPay: r.idem_key_pay,
    engineSyncedAt: iso(r.engine_synced_at),
    providerSyncedAt: iso(r.provider_synced_at),
  };
}

// ------------------------------------------------------------------ repo
export const bookingRepo = {
  async list(userId: string): Promise<StoredBooking[]> {
    const db = await getDb();
    const rows = await db.query<BookingRow>("select * from bookings where user_id = $1 order by created_at desc", [userId]);
    return rows.map(fromRow);
  },
  async get(id: string, userId?: string): Promise<StoredBooking | null> {
    const db = await getDb();
    const rows = userId
      ? await db.query<BookingRow>("select * from bookings where id = $1 and user_id = $2", [id, userId])
      : await db.query<BookingRow>("select * from bookings where id = $1", [id]);
    return rows[0] ? fromRow(rows[0]) : null;
  },
  async getByCode(code: string): Promise<StoredBooking | null> {
    const db = await getDb();
    const rows = await db.query<BookingRow>("select * from bookings where code = $1", [code]);
    return rows[0] ? fromRow(rows[0]) : null;
  },
  async insert(b: StoredBooking): Promise<void> {
    const db = await getDb();
    await db.query(
      `insert into bookings (id, code, user_id, workshop_id, vehicle_id, mechanic_id, items, schedule_date, time_slot,
         notes, status, payment, timeline, created_at, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14,$15)`,
      [
        b.id, b.code, b.userId, b.workshopId, b.vehicleId, b.mechanicId, JSON.stringify(b.items), b.scheduleDate,
        b.timeSlot, b.notes, b.status, b.payment ? JSON.stringify(b.payment) : null, JSON.stringify(b.timeline),
        b.createdAt, b.updatedAt,
      ],
    );
  },
  async save(b: StoredBooking): Promise<StoredBooking> {
    const db = await getDb();
    await db.query(
      `update bookings set status=$2, payment=$3::jsonb, idem_key_pay=$4, cancel_reason=$5, dispute_reason=$6,
         timeline=$7::jsonb, engine_synced_at=$8, provider_synced_at=$9, mechanic_id=$10, updated_at=now()
       where id=$1`,
      [
        b.id, b.status, b.payment ? JSON.stringify(b.payment) : null, b.idemKeyPay, b.cancelReason, b.disputeReason,
        JSON.stringify(b.timeline), b.engineSyncedAt, b.providerSyncedAt, b.mechanicId,
      ],
    );
    return b;
  },
  async deleteForUser(userId: string) {
    const db = await getDb();
    await db.query("delete from bookings where user_id = $1", [userId]);
  },
};

// ------------------------------------------------------------------ vehicles
type VehicleRow = { id: string; type: string; brand: string; model: string; year: number; plate: string; color: string | null };
const vehicleFromRow = (r: VehicleRow): Vehicle => ({
  id: r.id,
  type: r.type as Vehicle["type"],
  brand: r.brand,
  model: r.model,
  year: Number(r.year),
  plate: r.plate,
  color: r.color ?? undefined,
});

export const vehicleRepo = {
  async list(userId: string): Promise<Vehicle[]> {
    const db = await getDb();
    let rows = await db.query<VehicleRow>("select * from vehicles where user_id = $1 order by created_at", [userId]);
    if (rows.length === 0 && userId === DEMO_USER.id) {
      await vehicleRepo.seed(userId);
      rows = await db.query<VehicleRow>("select * from vehicles where user_id = $1 order by created_at", [userId]);
    }
    return rows.map(vehicleFromRow);
  },
  async seed(userId: string) {
    const db = await getDb();
    for (const v of SEED_VEHICLES) {
      await db.query(
        `insert into vehicles (id, user_id, type, brand, model, year, plate, color) values ($1,$2,$3,$4,$5,$6,$7,$8)
         on conflict do nothing`,
        [v.id, userId, v.type, v.brand, v.model, v.year, v.plate, v.color ?? null],
      );
    }
  },
  async get(id: string, userId: string): Promise<Vehicle | null> {
    const db = await getDb();
    const rows = await db.query<VehicleRow>("select * from vehicles where id = $1 and user_id = $2", [id, userId]);
    return rows[0] ? vehicleFromRow(rows[0]) : null;
  },
  async findByPlate(plate: string, userId: string) {
    const db = await getDb();
    return (await db.query<VehicleRow>("select * from vehicles where plate = $1 and user_id = $2", [plate, userId]))[0] ?? null;
  },
  async insert(v: Vehicle, userId: string) {
    const db = await getDb();
    await db.query(
      "insert into vehicles (id, user_id, type, brand, model, year, plate, color) values ($1,$2,$3,$4,$5,$6,$7,$8)",
      [v.id, userId, v.type, v.brand, v.model, v.year, v.plate, v.color ?? null],
    );
  },
  async remove(id: string, userId: string) {
    const db = await getDb();
    await db.query("delete from vehicles where id = $1 and user_id = $2", [id, userId]);
  },
  async deleteForUser(userId: string) {
    const db = await getDb();
    await db.query("delete from vehicles where user_id = $1", [userId]);
  },
};

// ------------------------------------------------------------------ partners & events
export const partnerRepo = {
  async get(workshopId: string): Promise<string | null> {
    const db = await getDb();
    const rows = await db.query<{ engine_partner_id: string }>("select engine_partner_id from workshop_partners where workshop_id = $1", [workshopId]);
    return rows[0]?.engine_partner_id ?? null;
  },
  async put(workshopId: string, partnerId: string) {
    const db = await getDb();
    await db.query(
      `insert into workshop_partners (workshop_id, engine_partner_id) values ($1,$2)
       on conflict (workshop_id) do update set engine_partner_id = excluded.engine_partner_id`,
      [workshopId, partnerId],
    );
  },
};

export const eventRepo = {
  /** Returns false when the event_id was already processed (idempotency). */
  async markProcessed(eventId: string, eventType: string): Promise<boolean> {
    const db = await getDb();
    const rows = await db.query(
      "insert into processed_events (event_id, event_type) values ($1,$2) on conflict do nothing returning event_id",
      [eventId, eventType],
    );
    return rows.length > 0;
  },
  async forget(eventId: string) {
    const db = await getDb();
    await db.query("delete from processed_events where event_id = $1", [eventId]);
  },
};

// ------------------------------------------------------------------ helpers
/** Unique across engine history even if the local DB is reset: BKL-261118-7Q2M. */
export function newBookingCode(): string {
  const d = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }).slice(2).replace(/-/g, "");
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const rand = Array.from(randomBytes(4), (b) => alphabet[b % alphabet.length]).join("");
  return `BKL-${d}-${rand}`;
}

export const newId = (prefix: string) => `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 12)}`;

export function addEvent<T extends Booking>(b: T, title: string, description?: string, at = new Date().toISOString()): T {
  return { ...b, timeline: [...b.timeline, { at, title, description }], updatedAt: at };
}

export async function toDetail(b: Booking): Promise<BookingDetail> {
  const vehicle = await vehicleRepo.get(b.vehicleId, b.userId);
  return {
    id: b.id,
    code: b.code,
    userId: b.userId,
    workshopId: b.workshopId,
    vehicleId: b.vehicleId,
    mechanicId: b.mechanicId,
    items: b.items,
    scheduleDate: b.scheduleDate,
    timeSlot: b.timeSlot,
    notes: b.notes,
    status: b.status,
    payment: b.payment,
    cancelReason: b.cancelReason,
    disputeReason: b.disputeReason,
    timeline: b.timeline,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
    workshop: WORKSHOPS.find((w) => w.id === b.workshopId)!,
    vehicle,
    mechanic: MECHANICS.find((m) => m.id === b.mechanicId) ?? null,
  };
}

// ------------------------------------------------------------------ engine → booking
const CHANNEL_GROUP_VA = /VA|VIRTUAL/i;

/** Engine gives e.g. channel "BCA" + group "VA" → our id "BCA_VA". */
function mapChannel(o: EngineOrder): string | null {
  if (!o.payment_channel) return null;
  const ch = o.payment_channel.toUpperCase();
  if (o.payment_channel_group && CHANNEL_GROUP_VA.test(o.payment_channel_group) && !ch.endsWith("_VA")) return `${ch}_VA`;
  return ch;
}

const TERMINAL: PaymentStatus[] = ["EXPIRED", "RELEASED", "REFUNDED"];
export const isTerminal = (s: PaymentStatus) => TERMINAL.includes(s);

/**
 * Applies the engine's order snapshot to a booking: payment fields, booking workflow
 * status, and timeline entries for each transition. Idempotent — safe to call on
 * every webhook / poll.
 */
export function applyEngineOrder(b: StoredBooking, o: EngineOrder): StoredBooking {
  const prev = b.payment;
  const status = o.status as PaymentStatus;
  const payment: PaymentInfo = {
    orderId: o.order_id,
    externalId: o.external_id,
    merchantOrderRef: o.merchant_order_ref,
    status,
    serviceAmount: o.service_amount,
    customerFeeAmount: o.customer_fee_amount,
    totalAmount: o.total_amount,
    paymentUrl: o.payment_url,
    expiresAt: o.expires_at,
    paidAt: o.paid_at,
    paymentChannel: mapChannel(o),
    holdUntil: o.hold_until,
    refundAmount: o.refund_amount > 0 ? o.refund_amount : null,
    needsReview: o.needs_review,
    lastAttempt: status === "PENDING" ? (prev?.lastAttempt ?? null) : null,
    createdAt: o.created_at,
  };

  let next: StoredBooking = { ...b, payment, engineSyncedAt: new Date().toISOString() };
  const was = prev?.status;
  if (was === status && b.status === deriveStatus(b.status, payment)) return next;

  const at = new Date().toISOString();
  if (was !== status) {
    switch (status) {
      case "PAID":
      case "HELD":
        if (was === "PENDING" || was === undefined) {
          next = addEvent(next, "Pembayaran berhasil", `${o.payment_channel ?? "Pembayaran"} · dana diamankan Bengkelin`, o.paid_at ?? at);
          next = addEvent(next, "Booking dikonfirmasi bengkel", undefined, o.paid_at ?? at);
          if (o.needs_review) next = addEvent(next, "Pembayaran sedang diverifikasi", o.review_reason ?? undefined);
        } else if (was === "DISPUTED") {
          next = addEvent(next, "Komplain ditutup");
        }
        break;
      case "EXPIRED":
        next = addEvent(next, "Waktu pembayaran habis", "Pesanan otomatis dibatalkan", o.expires_at);
        break;
      case "RELEASING":
        if (o.release_trigger === "AUTO") next = addEvent(next, "Pesanan selesai otomatis", "Masa konfirmasi berakhir · dana diteruskan ke bengkel");
        else if (o.release_trigger === "DISPUTE_REJECTED") next = addEvent(next, "Komplain ditolak", "Dana diteruskan ke bengkel");
        break;
      case "RELEASED":
        if (was !== "RELEASING" && o.release_trigger === "AUTO") next = addEvent(next, "Pesanan selesai otomatis", "Dana diteruskan ke bengkel");
        break;
      case "REFUNDING":
        next = addEvent(next, "Pengembalian dana diproses", o.refund ? `Status refund: ${o.refund.status}` : undefined);
        break;
      case "REFUNDED":
        next = addEvent(next, "Dana dikembalikan", "Refund diteruskan ke metode pembayaran Anda", o.refunded_at ?? at);
        break;
    }
  }
  return { ...next, status: deriveStatus(b.status, payment) };
}

/** Bengkelin workflow status from the engine payment status (+ current workflow step). */
export function deriveStatus(current: BookingStatus, p: PaymentInfo): BookingStatus {
  switch (p.status) {
    case "PENDING":
      return "AWAITING_PAYMENT";
    case "EXPIRED":
      return "EXPIRED";
    case "DISPUTED":
      return "DISPUTED";
    case "REFUNDING":
    case "REFUNDED":
      return "CANCELLED";
    case "RELEASING":
    case "RELEASED":
      return "DONE";
    case "PAID":
    case "HELD":
      if (p.holdUntil) return "WAITING_CONFIRMATION";
      if (current === "AWAITING_PAYMENT" || current === "DISPUTED" || current === "EXPIRED") return "SCHEDULED";
      return current; // SCHEDULED / IN_PROGRESS are workshop-driven
  }
}
