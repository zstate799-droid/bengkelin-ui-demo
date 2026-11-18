import { BadgeCheck, Clock, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { WorkshopCover } from "@/components/shared/workshop-cover";
import { cn } from "@/lib/utils";
import type { Workshop } from "@/types";

export function WorkshopCard({ workshop, layout = "row" }: { workshop: Workshop; layout?: "row" | "tile" }) {
  return (
    <Link
      href={`/bengkel/${workshop.id}`}
      className={cn(
        "group flex overflow-hidden rounded-2xl border bg-card transition hover:border-primary/40 hover:shadow-md",
        layout === "row" ? "gap-3 p-3" : "flex-col",
      )}
    >
      <WorkshopCover
        workshop={workshop}
        size={layout === "row" ? "sm" : "md"}
        className={layout === "row" ? "size-20 shrink-0 rounded-xl" : "h-28 w-full"}
      />
      <div className={cn("min-w-0 flex-1", layout === "tile" && "p-3.5")}>
        <div className="flex items-center gap-1">
          <p className="truncate font-semibold group-hover:text-primary">{workshop.name}</p>
          {workshop.verified && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Terverifikasi" />}
        </div>
        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          {workshop.area}, {workshop.city}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Star className="size-3.5 fill-brand-amber text-brand-amber" />
            {workshop.rating.toLocaleString("id-ID")}
            <span className="font-normal text-muted-foreground">({workshop.reviewCount})</span>
          </span>
          <span className="text-muted-foreground">{workshop.distanceKm.toLocaleString("id-ID")} km</span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Clock className="size-3.5" />
            {workshop.openHours}
          </span>
        </div>
        <div className="mt-2 flex gap-1.5">
          {workshop.vehicleTypes.map((t) => (
            <span key={t} className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground capitalize">
              {t}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
