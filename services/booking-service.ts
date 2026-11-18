import type { BookingDetail, CreateBookingInput, PayBookingResult } from "@/types";
import { mockBookings } from "@/mocks/handlers";

/**
 * Booking + payment, as seen by the frontend. The Bengkelin backend owns these
 * endpoints and talks to the Payment Engine server-to-server:
 *
 *   pay()     → engine POST /api/v1/orders            (returns payment_url)
 *   cancel()  → engine POST /api/v1/orders/{id}/cancel
 *   dispute() → engine POST /api/v1/orders/{id}/disputes
 *   confirm() → engine POST /api/v1/orders/{id}/confirm
 *   paymentStatus() → BE's own DB, updated by engine events (order.paid, order.expired, …)
 *
 * The frontend NEVER calls the engine directly (its API key is a server secret).
 */
export interface BookingService {
  list(): Promise<BookingDetail[]>;
  get(id: string): Promise<BookingDetail>;
  create(input: CreateBookingInput): Promise<BookingDetail>;
  pay(id: string): Promise<PayBookingResult>;
  paymentStatus(id: string): Promise<BookingDetail>;
  cancel(id: string, reason: string): Promise<BookingDetail>;
  dispute(id: string, reason: string): Promise<BookingDetail>;
  confirm(id: string): Promise<BookingDetail>;
}

// [MOCK] TODO(BACKEND): Replace mock booking/payment calls with the Bengkelin backend
// endpoints listed in docs/DEMO_API_STATUS.md. Example for pay() with lib/api/client:
//   pay: (id) => apiRequest<PayBookingResult>("/bookings/" + id + "/pay", { method: "POST", idempotencyKey })
export const bookingService: BookingService = mockBookings;
