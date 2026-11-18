"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bookingService } from "@/services/booking-service";
import type { BookingDetail, CreateBookingInput, PaymentStatus } from "@/types";

export const useBookings = () =>
  useQuery({ queryKey: ["bookings"], queryFn: () => bookingService.list(), refetchInterval: 5000 });

const SETTLING: PaymentStatus[] = ["RELEASING", "REFUNDING"];
function isSettling(b?: BookingDetail) {
  return !!b?.payment && (SETTLING.includes(b.payment.status) || !!b.payment.settleAt);
}

/** Status changes arrive from the backend (engine events), so detail views poll gently. */
export const useBooking = (id: string | undefined) =>
  useQuery({
    queryKey: ["booking", id],
    queryFn: () => bookingService.get(id!),
    enabled: !!id,
    refetchInterval: (q) => (isSettling(q.state.data) ? 1500 : 5000),
  });

/** Payment status page: poll every 2s while PENDING (engine docs: never trust the redirect). */
export const usePaymentStatus = (id: string | undefined, hasil?: string | null) =>
  useQuery({
    queryKey: ["booking", id, "payment", hasil ?? null],
    queryFn: () => bookingService.paymentStatus(id!, hasil),
    enabled: !!id,
    refetchInterval: (q) => {
      const s = q.state.data?.payment?.status;
      return !s || s === "PENDING" || SETTLING.includes(s) ? 2000 : false;
    },
  });

function useInvalidateBookings() {
  const qc = useQueryClient();
  return async () => {
    await qc.invalidateQueries({ queryKey: ["booking"] });
    await qc.invalidateQueries({ queryKey: ["bookings"] });
  };
}

export function useCreateBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({ mutationFn: (i: CreateBookingInput) => bookingService.create(i), onSuccess: invalidate });
}

export function usePayBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({ mutationFn: (id: string) => bookingService.pay(id), onSuccess: invalidate });
}

export function useCancelBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => bookingService.cancel(id, reason),
    onSuccess: invalidate,
  });
}

export function useDisputeBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => bookingService.dispute(id, reason),
    onSuccess: invalidate,
  });
}

export function useConfirmBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({ mutationFn: (id: string) => bookingService.confirm(id), onSuccess: invalidate });
}
