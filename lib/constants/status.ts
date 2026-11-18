import type { BookingStatus, PaymentChannel, PaymentStatus } from "@/types";

export type Tone = "neutral" | "info" | "warning" | "success" | "danger" | "primary";

export const BOOKING_STATUS: Record<BookingStatus, { label: string; tone: Tone; description: string }> = {
  AWAITING_PAYMENT: {
    label: "Menunggu Pembayaran",
    tone: "warning",
    description: "Selesaikan pembayaran sebelum batas waktu agar jadwal servis terkunci.",
  },
  SCHEDULED: {
    label: "Terjadwal",
    tone: "info",
    description: "Pembayaran berhasil. Datang ke bengkel sesuai jadwal.",
  },
  IN_PROGRESS: {
    label: "Sedang Dikerjakan",
    tone: "primary",
    description: "Mekanik sedang mengerjakan kendaraan Anda.",
  },
  WAITING_CONFIRMATION: {
    label: "Menunggu Konfirmasi",
    tone: "warning",
    description: "Bengkel menandai servis selesai. Konfirmasi jika kendaraan sudah Anda terima.",
  },
  DONE: { label: "Selesai", tone: "success", description: "Servis selesai. Terima kasih telah menggunakan Bengkelin." },
  DISPUTED: { label: "Dalam Komplain", tone: "danger", description: "Komplain Anda sedang ditinjau tim Bengkelin." },
  CANCELLED: { label: "Dibatalkan", tone: "neutral", description: "Pesanan dibatalkan." },
  EXPIRED: { label: "Kedaluwarsa", tone: "neutral", description: "Waktu pembayaran habis. Silakan booking ulang." },
};

/** Customer-facing copy per engine status (Panduan Integrasi bab 7). */
export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Menunggu pembayaran", tone: "warning" },
  PAID: { label: "Pembayaran diterima", tone: "success" },
  HELD: { label: "Dibayar · dana diamankan", tone: "success" },
  EXPIRED: { label: "Waktu pembayaran habis", tone: "neutral" },
  DISPUTED: { label: "Komplain ditinjau", tone: "danger" },
  REFUNDING: { label: "Pengembalian dana diproses", tone: "warning" },
  REFUNDED: { label: "Dana dikembalikan", tone: "neutral" },
  RELEASING: { label: "Lunas · diteruskan ke bengkel", tone: "success" },
  RELEASED: { label: "Lunas", tone: "success" },
};

export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  "AWAITING_PAYMENT",
  "SCHEDULED",
  "IN_PROGRESS",
  "WAITING_CONFIRMATION",
  "DISPUTED",
];

export const PAYMENT_CHANNELS: { id: PaymentChannel; name: string; group: "Virtual Account" | "QRIS" | "E-Wallet" }[] = [
  { id: "BCA_VA", name: "BCA Virtual Account", group: "Virtual Account" },
  { id: "MANDIRI_VA", name: "Mandiri Virtual Account", group: "Virtual Account" },
  { id: "BRI_VA", name: "BRI Virtual Account", group: "Virtual Account" },
  { id: "BNI_VA", name: "BNI Virtual Account", group: "Virtual Account" },
  { id: "QRIS", name: "QRIS", group: "QRIS" },
  { id: "GOPAY", name: "GoPay", group: "E-Wallet" },
  { id: "OVO", name: "OVO", group: "E-Wallet" },
  { id: "DANA", name: "DANA", group: "E-Wallet" },
];

export function channelName(id: string | null): string {
  if (!id) return "-";
  const known = PAYMENT_CHANNELS.find((c) => c.id === id)?.name;
  if (known) return known;
  // Raw engine channel, e.g. "PERMATA_VA" → "PERMATA Virtual Account", "SHOPEEPAY" → "SHOPEEPAY"
  return id.endsWith("_VA") ? `${id.slice(0, -3)} Virtual Account` : id.replace(/_/g, " ");
}

/**
 * Customer service fee, mirroring the engine fee-rule example
 * `{ fee_kind: CUSTOMER_SERVICE_FEE, percent: 2, flat_amount: 1000 }`.
 * In production the ENGINE computes this when the order is created — the
 * frontend only displays what the backend returns. Used here for the checkout
 * preview and the mock layer.
 */
export function previewCustomerFee(serviceAmount: number): number {
  return Math.round(serviceAmount * 0.02) + 1000;
}

/** Escrow hold after the workshop marks the job complete (engine: 3 days). */
export const HOLD_DAYS = 3;

export const TIME_SLOTS = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
