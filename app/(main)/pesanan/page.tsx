"use client";

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BookingCard } from "@/components/features/booking-card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/use-bookings";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/constants/status";
import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/types";

const TABS: { id: string; label: string; match: (s: BookingStatus) => boolean }[] = [
  { id: "aktif", label: "Aktif", match: (s) => ACTIVE_BOOKING_STATUSES.includes(s) },
  { id: "selesai", label: "Selesai", match: (s) => s === "DONE" },
  { id: "batal", label: "Dibatalkan", match: (s) => s === "CANCELLED" || s === "EXPIRED" },
];

export default function OrdersPage() {
  const [tab, setTab] = useState("aktif");
  const { data, isLoading, isError, refetch } = useBookings();
  const current = TABS.find((t) => t.id === tab)!;
  const list = (data ?? []).filter((b) => current.match(b.status));

  return (
    <>
      <PageHeader title="Pesanan Saya" />
      <div className="mb-4 grid grid-cols-3 rounded-xl bg-muted p-1 md:inline-grid md:w-96">
        {TABS.map((t) => {
          const count = (data ?? []).filter((b) => t.match(b.status)).length;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-lg py-2 text-sm font-semibold transition",
                tab === t.id ? "bg-card text-primary shadow-sm" : "text-muted-foreground",
              )}
            >
              {t.label}
              {count > 0 && <span className="ml-1 text-xs opacity-70">({count})</span>}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <ListSkeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tab === "aktif" ? "Belum ada pesanan aktif" : "Belum ada pesanan"}
          description="Booking servis di bengkel terdekat dan pantau statusnya di sini."
          action={
            <Button size="lg" nativeButton={false} render={<Link href="/bengkel" />}>
              Cari bengkel
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((b) => (
            <BookingCard key={b.id} booking={b} />
          ))}
        </div>
      )}
    </>
  );
}
