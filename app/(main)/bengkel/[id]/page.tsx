"use client";

import { BadgeCheck, Check, Clock, MapPin, Phone, Star, UserRound } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/states";
import { WorkshopCover } from "@/components/shared/workshop-cover";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories, useWorkshop } from "@/hooks/use-catalog";
import { cn } from "@/lib/utils";
import { formatDuration, formatRupiah } from "@/lib/utils/format";
import type { VehicleType } from "@/types";

export default function WorkshopDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: w, isLoading, isError, refetch } = useWorkshop(id);
  const { data: categories } = useCategories();
  const [selected, setSelected] = useState<string[]>([]);
  const [tab, setTab] = useState<VehicleType | null>(null);

  const vehicleTab = tab ?? w?.vehicleTypes[0] ?? "motor";
  const services = useMemo(() => (w?.services ?? []).filter((s) => s.vehicleType === vehicleTab), [w, vehicleTab]);
  const chosen = (w?.services ?? []).filter((s) => selected.includes(s.id));
  const subtotal = chosen.reduce((n, s) => n + s.price, 0);

  const toggle = (sid: string) => setSelected((cur) => (cur.includes(sid) ? cur.filter((x) => x !== sid) : [...cur, sid]));

  if (isLoading) {
    return (
      <div className="space-y-4 pt-4">
        <Skeleton className="h-48 w-full rounded-3xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }
  if (isError || !w) return <ErrorState onRetry={() => refetch()} message="Bengkel tidak ditemukan." />;

  return (
    <>
      <PageHeader title={w.name} subtitle={w.area} backHref="/bengkel" />
      <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-8">
        <div className="space-y-6">
          <WorkshopCover workshop={w} size="lg" className="h-44 rounded-3xl md:h-56" />

          <section>
            <div className="flex items-center gap-1.5">
              <h2 className="text-xl font-extrabold md:text-2xl">{w.name}</h2>
              {w.verified && <BadgeCheck className="size-5 text-primary" aria-label="Terverifikasi" />}
            </div>
            <p className="text-sm text-muted-foreground">{w.tagline}</p>
            <div className="mt-3 grid gap-2 text-sm">
              <span className="flex items-center gap-2">
                <Star className="size-4 fill-brand-amber text-brand-amber" />
                <b>{w.rating.toLocaleString("id-ID")}</b>
                <span className="text-muted-foreground">({w.reviewCount} ulasan) · {w.distanceKm.toLocaleString("id-ID")} km</span>
              </span>
              <span className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="size-4" /> {w.address}, {w.area}, {w.city}
              </span>
              <span className="flex items-center gap-2 text-muted-foreground">
                <Clock className="size-4" /> Buka setiap hari, {w.openHours} WIB
              </span>
              <a href={`tel:${w.phone.replace(/[^0-9]/g, "")}`} className="flex w-fit items-center gap-2 font-medium text-primary">
                <Phone className="size-4" /> {w.phone}
              </a>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {w.facilities.map((f) => (
                <span key={f} className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                  {f}
                </span>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold md:text-lg">Pilih layanan</h3>
              {w.vehicleTypes.length > 1 && (
                <div className="flex rounded-lg bg-muted p-1">
                  {w.vehicleTypes.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTab(t);
                        setSelected([]); // one booking = one vehicle type
                      }}
                      className={cn(
                        "rounded-md px-3 py-1 text-xs font-semibold capitalize",
                        vehicleTab === t ? "bg-card text-primary shadow-sm" : "text-muted-foreground",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-3">
              {services.map((s) => {
                const on = selected.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggle(s.id)}
                    aria-pressed={on}
                    className={cn(
                      "flex w-full gap-3 rounded-2xl border bg-card p-4 text-left transition",
                      on ? "border-primary ring-2 ring-primary/15" : "hover:border-primary/40",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold tracking-wide text-primary uppercase">
                        {categories?.find((c) => c.id === s.categoryId)?.name}
                      </p>
                      <p className="font-semibold">{s.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{s.description}</p>
                      {s.includes && (
                        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                          {s.includes.map((x) => (
                            <li key={x} className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Check className="size-3 text-success" /> {x}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-2 flex items-center gap-3">
                        <span className="font-bold">{formatRupiah(s.price)}</span>
                        <span className="text-xs text-muted-foreground">± {formatDuration(s.durationMinutes)}</span>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "mt-1 grid size-6 shrink-0 place-items-center rounded-full border-2 transition",
                        on ? "border-primary bg-primary text-primary-foreground" : "border-input",
                      )}
                    >
                      {on && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="mb-3 font-bold md:text-lg">Mekanik</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {w.mechanics.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
                  <span className="grid size-11 place-items-center rounded-full bg-secondary text-primary">
                    <UserRound className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {m.specialty} · {m.experienceYears} th
                    </p>
                  </div>
                  <span className="ml-auto flex items-center gap-1 text-xs font-semibold">
                    <Star className="size-3.5 fill-brand-amber text-brand-amber" /> {m.rating.toLocaleString("id-ID")}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Booking summary: sticky bottom bar on mobile, sidebar on desktop */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.15)] lg:static lg:rounded-2xl lg:border lg:p-5 lg:shadow-none">
            <div className="mx-auto flex max-w-6xl items-center gap-4 lg:block">
              <div className="min-w-0 flex-1 lg:mb-4">
                <p className="text-xs text-muted-foreground">{chosen.length ? `${chosen.length} layanan dipilih` : "Belum ada layanan dipilih"}</p>
                <p className="text-lg font-extrabold">{formatRupiah(subtotal)}</p>
                {chosen.length > 0 && (
                  <ul className="mt-3 hidden space-y-1 text-sm text-muted-foreground lg:block">
                    {chosen.map((s) => (
                      <li key={s.id} className="flex justify-between gap-2">
                        <span className="truncate">{s.name}</span>
                        <span>{formatRupiah(s.price)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Button
                size="xl"
                className="lg:w-full"
                disabled={!chosen.length}
                onClick={() => router.push(`/booking/baru?bengkel=${w.id}&layanan=${selected.join(",")}`)}
              >
                Lanjut booking
              </Button>
            </div>
          </div>
        </aside>
      </div>
      <div className="h-24 lg:hidden" />
    </>
  );
}
