import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/utils/format";
import type { TimelineEvent } from "@/types";

export function BookingTimeline({ events }: { events: TimelineEvent[] }) {
  const sorted = [...events].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return (
    <ol className="relative space-y-5">
      {sorted.map((e, i) => (
        <li key={`${e.at}-${e.title}`} className="relative flex gap-3">
          {i < sorted.length - 1 && <span className="absolute top-4 left-[5px] h-[calc(100%+0.5rem)] w-px bg-border" />}
          <span
            className={cn(
              "relative mt-1.5 size-[11px] shrink-0 rounded-full border-2",
              i === 0 ? "border-primary bg-primary ring-4 ring-primary/15" : "border-border bg-card",
            )}
          />
          <div className="min-w-0">
            <p className={cn("text-sm font-medium", i !== 0 && "text-muted-foreground")}>{e.title}</p>
            {e.description && <p className="text-xs text-muted-foreground">{e.description}</p>}
            <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDateTime(e.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
