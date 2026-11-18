"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Bike, Car, Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateVehicle } from "@/hooks/use-vehicles";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/utils/errors";
import type { Vehicle } from "@/types";

const thisYear = new Date().getFullYear();

const schema = z.object({
  type: z.enum(["motor", "mobil"]),
  brand: z.string().trim().min(2, "Merek wajib diisi"),
  model: z.string().trim().min(1, "Model wajib diisi"),
  year: z.coerce
    .number<string>()
    .int("Tahun tidak valid")
    .min(1980, "Tahun minimal 1980")
    .max(thisYear + 1, `Tahun maksimal ${thisYear + 1}`),
  plate: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{1,2}\s?\d{1,4}\s?[A-Za-z]{0,3}$/, "Format nomor polisi, contoh: B 1234 ABC"),
  color: z.string().trim().optional(),
});

type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export function VehicleFormDialog({
  open,
  onOpenChange,
  onCreated,
  defaultType = "motor",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated?: (v: Vehicle) => void;
  defaultType?: "motor" | "mobil";
}) {
  const create = useCreateVehicle();
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { type: defaultType, brand: "", model: "", year: String(thisYear), plate: "", color: "" },
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      const v = await create.mutateAsync(values);
      toast.success(`${v.brand} ${v.model} ditambahkan`);
      form.reset();
      onOpenChange(false);
      onCreated?.(v);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tambah kendaraan</DialogTitle>
          <DialogDescription>Data kendaraan dipakai bengkel untuk menyiapkan servis.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <div className="grid grid-cols-2 gap-2">
                {(["motor", "mobil"] as const).map((t) => {
                  const Icon = t === "motor" ? Bike : Car;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => field.onChange(t)}
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium capitalize transition",
                        field.value === t ? "border-primary bg-secondary text-primary" : "hover:bg-muted",
                      )}
                    >
                      <Icon className="size-4" />
                      {t}
                    </button>
                  );
                })}
              </div>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Merek" error={errors.brand?.message}>
              <Input placeholder="Honda" className="h-10" {...form.register("brand")} aria-invalid={!!errors.brand} />
            </Field>
            <Field label="Model" error={errors.model?.message}>
              <Input placeholder="Beat Street" className="h-10" {...form.register("model")} aria-invalid={!!errors.model} />
            </Field>
            <Field label="Tahun" error={errors.year?.message}>
              <Input inputMode="numeric" className="h-10" {...form.register("year")} aria-invalid={!!errors.year} />
            </Field>
            <Field label="Warna (opsional)">
              <Input placeholder="Hitam" className="h-10" {...form.register("color")} />
            </Field>
          </div>
          <Field label="Nomor polisi" error={errors.plate?.message}>
            <Input placeholder="B 1234 ABC" className="h-10 uppercase" {...form.register("plate")} aria-invalid={!!errors.plate} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" size="lg" disabled={create.isPending}>
              {create.isPending && <Loader2 className="animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
