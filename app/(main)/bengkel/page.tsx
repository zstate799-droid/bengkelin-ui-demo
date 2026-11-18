"use client";

import { Search, SearchX, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { WorkshopCard } from "@/components/features/workshop-card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { useCategories, useWorkshops } from "@/hooks/use-catalog";
import { cn } from "@/lib/utils";
import type { VehicleType } from "@/types";

function WorkshopList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const categoryId = params.get("kategori") ?? undefined;
  const vehicleType = (params.get("vehicle") as VehicleType | null) ?? undefined;
  const [text, setText] = useState(q);

  const { data: categories } = useCategories();
  const { data, isLoading, isError, refetch } = useWorkshops({ q, categoryId, vehicleType });

  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // Debounced search → URL
  useEffect(() => {
    const t = setTimeout(() => {
      if (text.trim() !== q) setParam("q", text.trim() || undefined);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const hasFilter = !!(q || categoryId || vehicleType);

  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-xl border bg-card px-3">
          <Search className="size-4.5 text-muted-foreground" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Cari nama bengkel, area, atau layanan"
            className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          {text && (
            <button type="button" onClick={() => setText("")} aria-label="Hapus pencarian">
              <X className="size-4 text-muted-foreground" />
            </button>
          )}
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
          {(["motor", "mobil"] as const).map((t) => (
            <Chip key={t} active={vehicleType === t} onClick={() => setParam("vehicle", vehicleType === t ? undefined : t)}>
              <span className="capitalize">{t}</span>
            </Chip>
          ))}
          <span className="mx-1 w-px shrink-0 bg-border" />
          {categories?.map((c) => (
            <Chip key={c.id} active={categoryId === c.id} onClick={() => setParam("kategori", categoryId === c.id ? undefined : c.id)}>
              {c.name}
            </Chip>
          ))}
        </div>
      </div>

      <div className="mt-5 mb-3 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{data ? `${data.length} bengkel ditemukan` : "Memuat…"}</span>
        {hasFilter && (
          <button
            type="button"
            className="font-semibold text-primary"
            onClick={() => {
              setText("");
              router.replace(pathname);
            }}
          >
            Reset filter
          </button>
        )}
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : data && data.length === 0 ? (
        <EmptyState icon={SearchX} title="Bengkel tidak ditemukan" description="Coba kata kunci lain atau hapus filter." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {data?.map((w) => (
            <WorkshopCard key={w.id} workshop={w} />
          ))}
        </div>
      )}
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50",
      )}
    >
      {children}
    </button>
  );
}

export default function WorkshopsPage() {
  return (
    <>
      <PageHeader title="Cari Bengkel" subtitle="Jakarta Selatan dan sekitarnya" />
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <WorkshopList />
      </Suspense>
    </>
  );
}
