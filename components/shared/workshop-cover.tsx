import { Bike, Car } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Workshop } from "@/types";

/**
 * Placeholder cover for a workshop (no photo assets available).
 * TODO(DESIGN): Replace with workshop photos from Figma/backend when available.
 */
export function WorkshopCover({ workshop, className, size = "md" }: { workshop: Workshop; className?: string; size?: "sm" | "md" | "lg" }) {
  const Icon = workshop.vehicleTypes.includes("mobil") ? Car : Bike;
  const initials = workshop.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <div
      className={cn("relative overflow-hidden text-white", className)}
      style={{ background: `linear-gradient(135deg, ${workshop.cover[0]}, ${workshop.cover[1]})` }}
    >
      <Icon
        className={cn(
          "absolute -right-3 -bottom-3 opacity-20",
          size === "sm" ? "size-12" : size === "md" ? "size-24" : "size-40",
        )}
        strokeWidth={1.5}
      />
      <span
        className={cn(
          "absolute font-extrabold tracking-tight",
          size === "sm" ? "top-2 left-2 text-base" : size === "md" ? "top-3 left-3 text-2xl" : "bottom-5 left-5 text-4xl",
        )}
      >
        {initials}
      </span>
    </div>
  );
}
