"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Mobile-style top bar with back navigation. Falls back to `backHref`
 * when there is no history (e.g. the page was opened directly).
 */
export function PageHeader({
  title,
  subtitle,
  backHref,
  right,
  className,
  preferHref,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  right?: React.ReactNode;
  className?: string;
  /** Always navigate to backHref instead of history (e.g. after an external redirect). */
  preferHref?: boolean;
}) {
  const router = useRouter();
  const goBack = () => {
    if (!preferHref && window.history.length > 1) router.back();
    else router.push(backHref ?? "/");
  };
  return (
    <div
      className={cn(
        "sticky top-0 z-30 -mx-4 mb-4 flex items-center gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur md:static md:mx-0 md:mb-6 md:border-0 md:bg-transparent md:px-0 md:pt-6 md:pb-0",
        className,
      )}
    >
      {backHref !== undefined && (
        <button
          type="button"
          onClick={goBack}
          aria-label="Kembali"
          className="grid size-9 shrink-0 place-items-center rounded-full border bg-card transition hover:bg-muted"
        >
          <ArrowLeft className="size-4.5" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-bold md:text-2xl">{title}</h1>
        {subtitle && <p className="truncate text-xs text-muted-foreground md:text-sm">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
