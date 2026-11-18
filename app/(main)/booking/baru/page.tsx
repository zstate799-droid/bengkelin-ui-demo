"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Bike, Car, Check, Loader2, Plus, Store } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PaymentSummary } from "@/components/features/payment-summary";
import { VehicleFormDialog } from "@/components/features/vehicle-form-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ListSkeleton } from "@/components/shared/states";
import { WorkshopCover } from "@/components/shared/workshop-cover";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateBooking } from "@/hooks/use-bookings";
import { useWorkshop } from "@/hooks/use-catalog";
import { useVehicles } from "@/hooks/use-vehicles";
import { previewCustomerFee, TIME_SLOTS } from "@/lib/constants/status";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/utils/errors";
import { wibDate } from "@/lib/utils/format";

const schema = z.object({
  vehicleId: z.string().min(1, "Pilih kendaraan"),
  scheduleDate: z.string().min(1, "Pilih tanggal servis"),
  timeSlot: z.string().min(1, "Pilih jam kedatangan"),
  notes: z.string().max(300, "Maksimal 300 karakter").optional(),
});
type Values = z.infer<typeof schema>;

const DAYS = Array.from({ length: 7 }, (_, i) => wibDate(i + 1));

function dayLabel(ymd: string) {
  const d = new Date(`${ymd}T12:00:00+07:00`);
  return {
    weekday: d.toLocaleDateString("id-ID", { weekday: "short", timeZone: "Asia/Jakarta" }),
    day: d.toLocaleDateString("id-ID", { day: "numeric", timeZone: "Asia/Jakarta" }),
    month: d.toLocaleDateString("id-ID", { month: "short", timeZone: "Asia/Jakarta" }),
  };
}

function BookingForm() {
  const params = useSearchParams();
  const router = useRouter();
  const workshopId = params.get("bengkel") ?? undefined;
  const serviceIds = (params.get("layanan") ?? "").split(",").filter(Boolean);
  const { data: w, isLoading } = useWorkshop(workshopId);
  const { data: vehicles } = useVehicles();
  const create = useCreateBooking();
  const [addOpen, setAddOpen] = useState(false);

  const services = (w?.services ?? []).filter((s) => serviceIds.includes(s.id));
  const vehicleType = services[0]?.vehicleType;
  const eligible = (vehicles ?? []).filter((v) => v.type === vehicleType);
  const subtotal = services.reduce((n, s) => n + s.price, 0);
  const fee = previewCustomerFee(subtotal);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { vehicleId: "", scheduleDate: DAYS[0], timeSlot: "", notes: "" },
  });
  const { errors } = form.formState;

  if (isLoading) return <ListSkeleton rows={4} />;
  if (!w || services.length === 0) {
    return (
      <EmptyState
        icon={Store}
        title="Layanan belum dipilih"
        description="Pilih bengkel dan layanan terlebih dahulu."
        action={
          <Button size="lg" nativeButton={false} render={<Link href="/bengkel" />}>
            Cari bengkel
          </Button>
        }
      />
    );
  }

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      const b = await create.mutateAsync({ workshopId: w.id, serviceIds, ...v });
      toast.success(`Booking ${b.code} dibuat`);
      router.replace(`/checkout/${b.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="lg:grid lg:grid-cols-[1fr_380px] lg:gap-8">
      <div className="space-y-6">
        <div className="flex items-center gap-3 rounded-2xl border bg-card p-3">
          <WorkshopCover workshop={w} size="sm" className="size-12 shrink-0 rounded-xl" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{w.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {w.address}, {w.area}
            </p>
          </div>
        </div>

        {/* Vehicle */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-base font-bold">Kendaraan</Label>
            <button type="button" onClick={() => setAddOpen(true)} className="flex items-center gap-1 text-sm font-semibold text-primary">
              <Plus className="size-4" /> Tambah
            </button>
          </div>
          <Controller
            control={form.control}
            name="vehicleId"
            render={({ field }) => (
              <div className="grid gap-2 sm:grid-cols-2">
                {eligible.length === 0 && (
                  <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground sm:col-span-2">
                    Belum ada kendaraan jenis <b className="capitalize">{vehicleType}</b>. Tambahkan dulu untuk melanjutkan.
                  </p>
                )}
                {eligible.map((v) => {
                  const Icon = v.type === "motor" ? Bike : Car;
                  const on = field.value === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => field.onChange(v.id)}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border bg-card p-3 text-left transition",
                        on ? "border-primary ring-2 ring-primary/15" : "hover:border-primary/40",
                      )}
                    >
                      <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {v.brand} {v.model}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {v.plate} · {v.year}
                        </span>
                      </span>
                      {on && <Check className="size-5 text-primary" />}
                    </button>
                  );
                })}
              </div>
            )}
          />
          {errors.vehicleId && <p className="text-xs text-destructive">{errors.vehicleId.message}</p>}
        </section>

        {/* Date */}
        <section className="space-y-3">
          <Label className="text-base font-bold">Tanggal servis</Label>
          <Controller
            control={form.control}
            name="scheduleDate"
            render={({ field }) => (
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
                {DAYS.map((d) => {
                  const l = dayLabel(d);
                  const on = field.value === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => field.onChange(d)}
                      className={cn(
                        "flex w-16 shrink-0 flex-col items-center rounded-2xl border py-2.5 transition",
                        on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40",
                      )}
                    >
                      <span className={cn("text-[11px]", on ? "text-primary-foreground/80" : "text-muted-foreground")}>{l.weekday}</span>
                      <span className="text-lg font-bold">{l.day}</span>
                      <span className={cn("text-[11px]", on ? "text-primary-foreground/80" : "text-muted-foreground")}>{l.month}</span>
                    </button>
                  );
                })}
              </div>
            )}
          />
        </section>

        {/* Time */}
        <section className="space-y-3">
          <Label className="text-base font-bold">Jam kedatangan</Label>
          <Controller
            control={form.control}
            name="timeSlot"
            render={({ field }) => (
              <div className="grid grid-cols-4 gap-2">
                {TIME_SLOTS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => field.onChange(t)}
                    className={cn(
                      "h-10 rounded-xl border text-sm font-semibold transition",
                      field.value === t ? "border-primary bg-secondary text-primary" : "bg-card hover:border-primary/40",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          />
          {errors.timeSlot && <p className="text-xs text-destructive">{errors.timeSlot.message}</p>}
        </section>

        <section className="space-y-2">
          <Label htmlFor="notes" className="text-base font-bold">
            Catatan untuk mekanik <span className="font-normal text-muted-foreground">(opsional)</span>
          </Label>
          <Textarea id="notes" rows={3} placeholder="Contoh: rem depan bunyi saat direm mendadak" {...form.register("notes")} />
          {errors.notes && <p className="text-xs text-destructive">{errors.notes.message}</p>}
        </section>
      </div>

      <aside className="mt-6 lg:sticky lg:top-24 lg:mt-0 lg:self-start">
        <div className="rounded-2xl border bg-card p-5">
          <h3 className="mb-4 font-bold">Ringkasan biaya</h3>
          <PaymentSummary
            items={services.map((s) => ({ serviceId: s.id, name: s.name, price: s.price, durationMinutes: s.durationMinutes }))}
            serviceAmount={subtotal}
            customerFee={fee}
            total={subtotal + fee}
            preview
          />
          <Button type="submit" size="xl" className="mt-5 w-full" disabled={create.isPending}>
            {create.isPending && <Loader2 className="animate-spin" />}
            Buat booking
          </Button>
        </div>
      </aside>

      <VehicleFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        defaultType={vehicleType}
        onCreated={(v) => v.type === vehicleType && form.setValue("vehicleId", v.id, { shouldValidate: true })}
      />
    </form>
  );
}

export default function NewBookingPage() {
  return (
    <>
      <PageHeader title="Detail Booking" subtitle="Langkah 1 dari 2" backHref="/bengkel" />
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <BookingForm />
      </Suspense>
    </>
  );
}
