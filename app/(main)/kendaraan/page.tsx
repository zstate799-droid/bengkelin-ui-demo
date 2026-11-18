"use client";

import { Bike, Car, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { VehicleFormDialog } from "@/components/features/vehicle-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useRemoveVehicle, useVehicles } from "@/hooks/use-vehicles";
import { errorMessage } from "@/lib/utils/errors";
import type { Vehicle } from "@/types";

export default function VehiclesPage() {
  const { data, isLoading, isError, refetch } = useVehicles();
  const remove = useRemoveVehicle();
  const [addOpen, setAddOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Vehicle | null>(null);

  return (
    <>
      <PageHeader
        title="Kendaraan Saya"
        right={
          <Button size="lg" onClick={() => setAddOpen(true)}>
            <Plus /> Tambah
          </Button>
        }
      />
      {isLoading ? (
        <ListSkeleton rows={2} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data?.length ? (
        <EmptyState
          icon={Car}
          title="Belum ada kendaraan"
          description="Tambahkan motor atau mobil Anda agar booking servis lebih cepat."
          action={
            <Button size="lg" onClick={() => setAddOpen(true)}>
              <Plus /> Tambah kendaraan
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {data.map((v) => {
            const Icon = v.type === "motor" ? Bike : Car;
            return (
              <div key={v.id} className="rounded-2xl border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
                    <Icon className="size-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {v.brand} {v.model}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {v.year}
                      {v.color && ` · ${v.color}`} · <span className="capitalize">{v.type}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setToDelete(v)}
                    className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Hapus ${v.brand} ${v.model}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="rounded-lg border-2 border-foreground/80 px-2.5 py-0.5 font-mono text-sm font-bold tracking-wider">{v.plate}</span>
                  <Link href={`/bengkel?vehicle=${v.type}`} className="text-sm font-semibold text-primary">
                    Cari servis
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VehicleFormDialog open={addOpen} onOpenChange={setAddOpen} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Hapus kendaraan?"
        description={toDelete ? `${toDelete.brand} ${toDelete.model} (${toDelete.plate}) akan dihapus dari akun Anda.` : undefined}
        confirmLabel="Hapus"
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await remove.mutateAsync(toDelete.id);
            toast.success("Kendaraan dihapus");
            setToDelete(null);
          } catch (e) {
            toast.error(errorMessage(e));
          }
        }}
      />
    </>
  );
}
