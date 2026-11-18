/**
 * Domain types for the Bengkelin demo.
 *
 * `PaymentInfo` mirrors the order object of Zerostate Payment Engine
 * (docs: zerostate-payment-engine/docs/Zerostate-Payment-Engine-Panduan-Integrasi.pdf, bab 6–7, 15).
 * The frontend never talks to the engine directly — the Bengkelin backend relays
 * these fields. Money = integer rupiah, time = ISO-8601 string.
 */

export type VehicleType = "motor" | "mobil";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  memberSince: string;
}

export interface Vehicle {
  id: string;
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color?: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  /** lucide icon name, resolved in components/shared/category-icon.tsx */
  icon: string;
}

export interface WorkshopService {
  id: string;
  workshopId: string;
  categoryId: string;
  name: string;
  description: string;
  vehicleType: VehicleType;
  price: number;
  durationMinutes: number;
  includes?: string[];
}

export interface Mechanic {
  id: string;
  workshopId: string;
  name: string;
  specialty: string;
  experienceYears: number;
  rating: number;
}

export interface Workshop {
  id: string;
  name: string;
  tagline: string;
  address: string;
  area: string;
  city: string;
  phone: string;
  rating: number;
  reviewCount: number;
  distanceKm: number;
  openHours: string;
  vehicleTypes: VehicleType[];
  categoryIds: string[];
  /** two-color gradient for the cover (no photo assets available yet) */
  cover: [string, string];
  verified: boolean;
  facilities: string[];
}

/** Engine order status (Panduan Integrasi bab 7). */
export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "HELD"
  | "EXPIRED"
  | "DISPUTED"
  | "REFUNDING"
  | "REFUNDED"
  | "RELEASING"
  | "RELEASED";

export type PaymentChannel =
  | "BCA_VA"
  | "MANDIRI_VA"
  | "BRI_VA"
  | "BNI_VA"
  | "QRIS"
  | "GOPAY"
  | "OVO"
  | "DANA";

export interface PaymentInfo {
  orderId: string;
  externalId: string;
  merchantOrderRef: string;
  status: PaymentStatus;
  serviceAmount: number;
  customerFeeAmount: number;
  totalAmount: number;
  paymentUrl: string | null;
  expiresAt: string;
  paidAt: string | null;
  /** Our channel id (BCA_VA, QRIS, OVO, …) or a raw engine channel name. */
  paymentChannel: string | null;
  holdUntil: string | null;
  refundAmount: number | null;
  needsReview: boolean;
  /**
   * [SIMULATED] Result of the latest attempt on the payment page.
   * The engine has no FAILED order status — a failed e-wallet/VA attempt keeps the
   * invoice PENDING. Bengkelin BE would derive this from the failure redirect.
   */
  lastAttempt: "FAILED" | null;
  /** [MOCK] internal: when the simulated webhook lands (PENDING → HELD). */
  settleAt?: string | null;
  /** [MOCK] internal: when RELEASING/REFUNDING finishes. */
  transitionAt?: string | null;
  createdAt: string;
}

/** Bengkelin service workflow (owned by the Bengkelin backend, not the engine). */
export type BookingStatus =
  | "AWAITING_PAYMENT"
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "WAITING_CONFIRMATION"
  | "DONE"
  | "DISPUTED"
  | "CANCELLED"
  | "EXPIRED";

export interface BookingItem {
  serviceId: string;
  name: string;
  price: number;
  durationMinutes: number;
}

export interface TimelineEvent {
  at: string;
  title: string;
  description?: string;
}

export interface Booking {
  id: string;
  code: string;
  userId: string;
  workshopId: string;
  vehicleId: string;
  mechanicId: string | null;
  items: BookingItem[];
  scheduleDate: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  notes: string;
  status: BookingStatus;
  payment: PaymentInfo | null;
  cancelReason: string | null;
  disputeReason: string | null;
  timeline: TimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

/** Booking joined with workshop / vehicle / mechanic for display. */
export interface BookingDetail extends Booking {
  workshop: Workshop;
  vehicle: Vehicle | null;
  mechanic: Mechanic | null;
}

export interface WorkshopDetail extends Workshop {
  services: WorkshopService[];
  mechanics: Mechanic[];
}

export interface WorkshopFilter {
  q?: string;
  categoryId?: string;
  vehicleType?: VehicleType;
}

export interface CreateBookingInput {
  workshopId: string;
  vehicleId: string;
  serviceIds: string[];
  scheduleDate: string;
  timeSlot: string;
  notes?: string;
}

export interface PayBookingResult {
  bookingId: string;
  paymentUrl: string;
  totalAmount: number;
  expiresAt: string;
  status: PaymentStatus;
}

export interface CreateVehicleInput {
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color?: string;
}
