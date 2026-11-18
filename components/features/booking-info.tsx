import { Bike, CalendarDays, Car, MapPin, StickyNote, UserRound } from "lucide-react";
import { WorkshopCover } from "@/components/shared/workshop-cover";
import { formatLongDate } from "@/lib/utils/format";
import type { BookingDetail } from "@/types";

/** Workshop + vehicle + schedule block shared by checkout and booking detail. */
export function BookingInfo({ booking: b }: { booking: BookingDetail }) {
  const VIcon = b.vehicle?.type === "mobil" ? Car : Bike;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <WorkshopCover workshop={b.workshop} size="sm" className="size-12 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{b.workshop.name}</p>
          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" /> {b.workshop.address}, {b.workshop.area}
          </p>
        </div>
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <Row icon={CalendarDays} label="Jadwal">
          {formatLongDate(b.scheduleDate)}, {b.timeSlot} WIB
        </Row>
        <Row icon={VIcon} label="Kendaraan">
          {b.vehicle ? `${b.vehicle.brand} ${b.vehicle.model} · ${b.vehicle.plate}` : "Kendaraan dihapus"}
        </Row>
        {b.mechanic && (
          <Row icon={UserRound} label="Mekanik">
            {b.mechanic.name}
          </Row>
        )}
        {b.notes && (
          <Row icon={StickyNote} label="Catatan">
            {b.notes}
          </Row>
        )}
      </dl>
    </div>
  );
}

function Row({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="font-medium">{children}</dd>
      </div>
    </div>
  );
}
