import { Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-extrabold tracking-tight", className)}>
      <span
        className={cn(
          "grid size-8 place-items-center rounded-xl",
          light ? "bg-white/15 text-white" : "bg-primary text-primary-foreground",
        )}
      >
        <Wrench className="size-4.5" strokeWidth={2.5} />
      </span>
      <span className={cn("text-lg", light ? "text-white" : "text-foreground")}>
        Bengkel<span className={light ? "text-brand-amber" : "text-primary"}>in</span>
      </span>
    </span>
  );
}
