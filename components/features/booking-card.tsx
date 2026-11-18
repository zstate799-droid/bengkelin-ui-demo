import { CalendarDays, ChevronRight } from "lucide-react";
import Link from "next/link";
import { BookingStatusBadge } from "@/components/shared/status-badge";
import { WorkshopCover } from "@/components/shared/workshop-cover";
import { formatRupiah, formatShortDate } from "@/lib/utils/format";
import type { BookingDetail } from "@/types";

export function bookingTotal(b: BookingDetail) {
  return b.payment?.totalAmount ?? b.items.reduce((n, i) => n + i.price, 0);
}

export function BookingCard({ booking }: { booking: BookingDetail }) {
  const b = booking;
  return (
    <Link
      href={`/pesanan/${b.id}`}
      className="block rounded-2xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-md"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{b.code}</span>
        <BookingStatusBadge status={b.status} />
      </div>
      <div className="mt-3 flex gap-3">
        <WorkshopCover workshop={b.workshop} size="sm" className="size-12 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{b.workshop.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {b.items[0]?.name}
            {b.items.length > 1 && ` +${b.items.length - 1} layanan`}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" />
            {formatShortDate(b.scheduleDate)}, {b.timeSlot} · {b.vehicle ? `${b.vehicle.brand} ${b.vehicle.model}` : "-"}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <span className="text-sm text-muted-foreground">Total</span>
        <span className="flex items-center gap-1 font-bold">
          {formatRupiah(bookingTotal(b))}
          <ChevronRight className="size-4 text-muted-foreground" />
        </span>
      </div>
    </Link>
  );
}
