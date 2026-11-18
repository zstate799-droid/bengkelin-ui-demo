import type { BookingDetail, CreateBookingInput, PayBookingResult } from "@/types";
import { apiRequest } from "@/lib/api/client";
import { isMock } from "@/lib/config";
import { mockBookings } from "@/mocks/handlers";

/**
 * Booking + payment, as seen by the frontend. The Bengkelin server layer
 * (app/api/bookings/*) talks to the Payment Engine server-to-server:
 *
 *   pay()     → engine POST /api/v1/orders            (returns payment_url)
 *   cancel()  → engine POST /api/v1/orders/{id}/cancel
 *   dispute() → engine POST /api/v1/orders/{id}/disputes
 *   confirm() → engine POST /api/v1/orders/{id}/confirm
 *   paymentStatus() → server DB, updated by engine events + GET /orders/{id} fallback
 *
 * The frontend NEVER calls the engine directly (its API key is a server secret).
 */
export interface BookingService {
  list(): Promise<BookingDetail[]>;
  get(id: string): Promise<BookingDetail>;
  create(input: CreateBookingInput): Promise<BookingDetail>;
  pay(id: string): Promise<PayBookingResult>;
  /** `hasil` = which payment redirect the user came back from (sukses|gagal|batal). */
  paymentStatus(id: string, hasil?: string | null): Promise<BookingDetail>;
  cancel(id: string, reason: string): Promise<BookingDetail>;
  dispute(id: string, reason: string): Promise<BookingDetail>;
  confirm(id: string): Promise<BookingDetail>;
}

const enc = encodeURIComponent;

// [REAL API] Bengkelin server layer (NEXT_PUBLIC_API_MODE=real).
const realBookings: BookingService = {
  list: () => apiRequest("/api/bookings"),
  get: (id) => apiRequest(`/api/bookings/${enc(id)}`),
  create: (input) => apiRequest("/api/bookings", { method: "POST", body: input }),
  // Idempotency for the engine order is handled server-side (key stored on the booking).
  pay: (id) => apiRequest(`/api/bookings/${enc(id)}/pay`, { method: "POST" }),
  paymentStatus: (id, hasil) => apiRequest(`/api/bookings/${enc(id)}/payment${hasil ? `?hasil=${enc(hasil)}` : ""}`),
  cancel: (id, reason) => apiRequest(`/api/bookings/${enc(id)}/cancel`, { method: "POST", body: { reason } }),
  dispute: (id, reason) => apiRequest(`/api/bookings/${enc(id)}/disputes`, { method: "POST", body: { reason } }),
  confirm: (id) => apiRequest(`/api/bookings/${enc(id)}/confirm`, { method: "POST" }),
};

// [MOCK] in-browser simulation (NEXT_PUBLIC_API_MODE=mock, default).
export const bookingService: BookingService = isMock ? mockBookings : realBookings;
