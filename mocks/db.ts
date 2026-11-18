/**
 * [MOCK] In-browser "database" for the demo, persisted to localStorage so
 * bookings/payments stay consistent across pages and reloads.
 *
 * Only the mock handlers in /mocks/handlers read or write this store —
 * UI components never touch it directly (they go through /services + /hooks).
 *
 * TODO(BACKEND): Delete this file once the Bengkelin backend owns these records.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { browserStorage } from "@/lib/utils/browser-storage";
import type { Booking, PaymentInfo, Vehicle } from "@/types";
import { previewCustomerFee } from "@/lib/constants/status";
import { DEMO_USER, SEED_VEHICLES, SERVICES } from "@/lib/catalog/data";

interface MockDbState {
  vehicles: Vehicle[];
  bookings: Booking[];
  seq: number;
  setVehicles: (fn: (v: Vehicle[]) => Vehicle[]) => void;
  setBookings: (fn: (b: Booking[]) => Booking[]) => void;
  nextCode: () => string;
  reset: () => void;
}

const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const ymd = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

function items(ids: string[]) {
  return ids.map((id) => {
    const svc = SERVICES.find((x) => x.id === id)!;
    return { serviceId: svc.id, name: svc.name, price: svc.price, durationMinutes: svc.durationMinutes };
  });
}

function payment(code: string, serviceAmount: number, createdMs: number, patch: Partial<PaymentInfo>): PaymentInfo {
  const fee = previewCustomerFee(serviceAmount);
  const orderId = `ord-${code.toLowerCase()}`;
  return {
    orderId,
    externalId: `ZS-${code.replace(/-/g, "")}`,
    merchantOrderRef: code,
    status: "PENDING",
    serviceAmount,
    customerFeeAmount: fee,
    totalAmount: serviceAmount + fee,
    paymentUrl: `/bayar/${orderId}`,
    expiresAt: iso(createdMs + DAY),
    paidAt: null,
    paymentChannel: null,
    holdUntil: null,
    refundAmount: null,
    needsReview: false,
    lastAttempt: null,
    createdAt: iso(createdMs),
    ...patch,
  };
}

function seedBookings(): Booking[] {
  const now = Date.now();

  // 1) Finished job 16 days ago — payment RELEASED to the workshop.
  const t1 = now - 16 * DAY;
  const i1 = items(["svc-gp-2", "svc-gp-6"]);
  const a1 = i1.reduce((n, x) => n + x.price, 0);
  const s1 = Date.parse(`${ymd(t1 + DAY)}T09:00:00+07:00`); // scheduled slot
  const b1: Booking = {
    id: "bk-seed-1",
    code: "BKL-2026-000087",
    userId: DEMO_USER.id,
    workshopId: "ws-garasi-pratama",
    vehicleId: "veh-avanza",
    mechanicId: "mk-6",
    items: i1,
    scheduleDate: ymd(t1 + DAY),
    timeSlot: "09:00",
    notes: "Bunyi kasar di roda depan kiri saat belok.",
    status: "DONE",
    payment: payment("BKL-2026-000087", a1, t1, {
      status: "RELEASED",
      paidAt: iso(t1 + 10 * 60_000),
      paymentChannel: "BCA_VA",
      holdUntil: iso(s1 + 3 * 3_600_000 + 3 * DAY),
    }),
    cancelReason: null,
    disputeReason: null,
    timeline: [
      { at: iso(t1), title: "Booking dibuat" },
      { at: iso(t1 + 10 * 60_000), title: "Pembayaran berhasil", description: "BCA Virtual Account · dana diamankan Bengkelin" },
      { at: iso(s1), title: "Servis dimulai", description: "Mekanik: Bambang Wijaya" },
      { at: iso(s1 + 3 * 3_600_000), title: "Servis selesai", description: "Ditandai selesai oleh bengkel" },
      { at: iso(s1 + 5 * 3_600_000), title: "Pesanan dikonfirmasi", description: "Dana diteruskan ke bengkel" },
    ],
    createdAt: iso(t1),
    updatedAt: iso(s1 + 5 * 3_600_000),
  };

  // 2) Unpaid booking that expired 5 days ago.
  const t2 = now - 6 * DAY;
  const i2 = items(["svc-sa-2"]);
  const a2 = i2.reduce((n, x) => n + x.price, 0);
  const b2: Booking = {
    id: "bk-seed-2",
    code: "BKL-2026-000102",
    userId: DEMO_USER.id,
    workshopId: "ws-sinar-abadi",
    vehicleId: "veh-vario",
    mechanicId: null,
    items: i2,
    scheduleDate: ymd(t2 + DAY),
    timeSlot: "13:00",
    notes: "",
    status: "EXPIRED",
    payment: payment("BKL-2026-000102", a2, t2, { status: "EXPIRED" }),
    cancelReason: null,
    disputeReason: null,
    timeline: [
      { at: iso(t2), title: "Booking dibuat" },
      { at: iso(t2 + DAY), title: "Waktu pembayaran habis", description: "Pesanan otomatis dibatalkan" },
    ],
    createdAt: iso(t2),
    updatedAt: iso(t2 + DAY),
  };

  // 3) Paid booking scheduled for tomorrow — funds HELD (escrow).
  const t3 = now - DAY;
  const i3 = items(["svc-jm-1", "svc-jm-2"]);
  const a3 = i3.reduce((n, x) => n + x.price, 0);
  const b3: Booking = {
    id: "bk-seed-3",
    code: "BKL-2026-000115",
    userId: DEMO_USER.id,
    workshopId: "ws-jaya-motor",
    vehicleId: "veh-vario",
    mechanicId: "mk-1",
    items: i3,
    scheduleDate: ymd(now + DAY),
    timeSlot: "10:00",
    notes: "Tarikan terasa berat di tanjakan.",
    status: "SCHEDULED",
    payment: payment("BKL-2026-000115", a3, t3, {
      status: "HELD",
      paidAt: iso(t3 + 7 * 60_000),
      paymentChannel: "GOPAY",
    }),
    cancelReason: null,
    disputeReason: null,
    timeline: [
      { at: iso(t3), title: "Booking dibuat" },
      { at: iso(t3 + 7 * 60_000), title: "Pembayaran berhasil", description: "GoPay · dana diamankan Bengkelin" },
      { at: iso(t3 + 30 * 60_000), title: "Booking dikonfirmasi bengkel", description: "Mekanik: Slamet Riyadi" },
    ],
    createdAt: iso(t3),
    updatedAt: iso(t3 + 30 * 60_000),
  };

  return [b3, b2, b1];
}

const initial = () => ({ vehicles: SEED_VEHICLES, bookings: seedBookings(), seq: 120 });

export const useMockDb = create<MockDbState>()(
  persist(
    (set, get) => ({
      ...initial(),
      setVehicles: (fn) => set((s) => ({ vehicles: fn(s.vehicles) })),
      setBookings: (fn) => set((s) => ({ bookings: fn(s.bookings) })),
      nextCode: () => {
        const seq = get().seq + 1;
        set({ seq });
        return `BKL-2026-${String(seq).padStart(6, "0")}`;
      },
      reset: () => set(initial()),
    }),
    {
      name: "bengkelin-demo-db",
      version: 1,
      storage: createJSONStorage(browserStorage),
      partialize: (s) => ({ vehicles: s.vehicles, bookings: s.bookings, seq: s.seq }),
    },
  ),
);

export const mockDb = () => useMockDb.getState();
