"use client";

import { ArrowRight, Bike, Car, ChevronRight, Plus, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BookingCard } from "@/components/features/booking-card";
import { VehicleFormDialog } from "@/components/features/vehicle-form-dialog";
import { WorkshopCard } from "@/components/features/workshop-card";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ListSkeleton } from "@/components/shared/states";
import { Skeleton } from "@/components/ui/skeleton";
import { useBookings } from "@/hooks/use-bookings";
import { useCategories, useWorkshops } from "@/hooks/use-catalog";
import { useVehicles } from "@/hooks/use-vehicles";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/constants/status";
import { greeting } from "@/lib/utils/format";
import { useAuth } from "@/store/auth-store";

export default function HomePage() {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const [q, setQ] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const { data: categories } = useCategories();
  const { data: workshops, isLoading: loadingWs } = useWorkshops();
  const { data: bookings } = useBookings();
  const { data: vehicles, isLoading: loadingVeh } = useVehicles();

  const active = (bookings ?? []).filter((b) => ACTIVE_BOOKING_STATUSES.includes(b.status));

  return (
    <div className="space-y-7 md:space-y-10">
      {/* Hero */}
      <section className="-mx-4 rounded-b-[2rem] bg-primary px-4 pt-6 pb-16 text-primary-foreground md:mx-0 md:mt-6 md:rounded-3xl md:px-10 md:pt-10 md:pb-20">
        <p className="text-sm text-primary-foreground/80">{greeting()},</p>
        <h1 className="text-2xl font-extrabold md:text-3xl">{user?.name.split(" ")[0]}</h1>
        <p className="mt-1 max-w-md text-sm text-primary-foreground/80">Kendaraan mana yang mau diservis hari ini?</p>
      </section>

      {/* Search (overlaps the hero) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          router.push(q.trim() ? `/bengkel?q=${encodeURIComponent(q.trim())}` : "/bengkel");
        }}
        className="relative -mt-14 md:-mt-20 md:px-10"
      >
        <div className="flex items-center gap-2 rounded-2xl border bg-card p-2 shadow-lg shadow-primary/5">
          <Search className="ml-2 size-5 shrink-0 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari bengkel atau layanan, mis. ganti oli"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button type="submit" className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
            Cari
          </button>
        </div>
      </form>

      {/* Vehicles */}
      <section>
        <SectionTitle title="Kendaraan saya" href="/kendaraan" />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:px-0">
          {loadingVeh && <Skeleton className="h-16 w-56 shrink-0 rounded-2xl" />}
          {vehicles?.map((v) => {
            const Icon = v.type === "motor" ? Bike : Car;
            return (
              <Link
                key={v.id}
                href={`/bengkel?vehicle=${v.type}`}
                className="flex shrink-0 items-center gap-3 rounded-2xl border bg-card py-3 pr-5 pl-3 transition hover:border-primary/40"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">
                    {v.brand} {v.model}
                  </span>
                  <span className="block text-xs text-muted-foreground">{v.plate}</span>
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex shrink-0 items-center gap-2 rounded-2xl border border-dashed px-4 text-sm font-medium text-muted-foreground transition hover:border-primary hover:text-primary"
          >
            <Plus className="size-4" /> Tambah
          </button>
        </div>
      </section>

      {/* Categories */}
      <section>
        <SectionTitle title="Layanan" href="/bengkel" />
        <div className="grid grid-cols-4 gap-x-2 gap-y-4 md:grid-cols-8">
          {(categories ?? Array.from({ length: 8 }, (_, i) => ({ id: String(i), name: "", icon: "" }))).map((c) => (
            <Link key={c.id} href={c.name ? `/bengkel?kategori=${c.id}` : "#"} className="group flex flex-col items-center gap-2 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                {c.icon && <CategoryIcon name={c.icon} className="size-6" />}
              </span>
              <span className="text-[11px] leading-tight font-medium md:text-xs">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Active bookings */}
      {active.length > 0 && (
        <section>
          <SectionTitle title="Pesanan aktif" href="/pesanan" />
          <div className="grid gap-3 md:grid-cols-2">
            {active.slice(0, 2).map((b) => (
              <BookingCard key={b.id} booking={b} />
            ))}
          </div>
        </section>
      )}

      {/* Escrow promo */}
      <section className="flex items-center gap-4 rounded-2xl bg-accent p-4 md:p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-amber text-white">
          <ShieldCheck className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-accent-foreground">Bayar aman dengan Bengkelin</p>
          <p className="text-xs text-muted-foreground md:text-sm">
            Dana Anda diamankan dan baru diteruskan ke bengkel setelah servis selesai.
          </p>
        </div>
        <Link href="/bengkel" className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-accent-foreground md:flex">
          Booking sekarang <ArrowRight className="size-4" />
        </Link>
      </section>

      {/* Nearby workshops */}
      <section>
        <SectionTitle title="Bengkel terdekat" href="/bengkel" />
        {loadingWs ? (
          <ListSkeleton rows={3} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {workshops?.slice(0, 6).map((w) => (
              <WorkshopCard key={w.id} workshop={w} />
            ))}
          </div>
        )}
      </section>

      <VehicleFormDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="font-bold md:text-lg">{title}</h2>
      <Link href={href} className="flex items-center text-sm font-semibold text-primary">
        Lihat semua <ChevronRight className="size-4" />
      </Link>
    </div>
  );
}
