"use client";

import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical, Loader2, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BookingStatusBadge } from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useBookings } from "@/hooks/use-bookings";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/constants/status";
import { config, isMock } from "@/lib/config";
import { errorMessage } from "@/lib/utils/errors";
import { formatRupiah } from "@/lib/utils/format";
import { type DemoAction, demoService } from "@/services/demo-service";
import type { BookingDetail } from "@/types";

type Action = { need: DemoAction; label: string; hint: string; run: () => Promise<void>; variant?: "default" | "outline" | "destructive" };

function actionsFor(b: BookingDetail): Action[] {
  return allActionsFor(b).filter((a) => demoService.supports.has(a.need));
}

function allActionsFor(b: BookingDetail): Action[] {
  const p = b.payment;
  switch (b.status) {
    case "AWAITING_PAYMENT":
      if (!p) return [{ need: "expire", label: "Kedaluwarsakan", hint: "Booking belum dibayar", run: () => demoService.expire(b.id), variant: "outline" }];
      if (p.settleAt) return [];
      return [
        { need: "markPaid", label: "Pembayaran berhasil", hint: "Webhook order.paid → HELD", run: () => demoService.markPaid(b.id) },
        { need: "markFailed", label: "Pembayaran gagal", hint: "Percobaan ditolak, tetap PENDING", run: () => demoService.markFailed(b.id), variant: "outline" },
        { need: "expire", label: "Kedaluwarsa", hint: "Event order.expired", run: () => demoService.expire(b.id), variant: "outline" },
      ];
    case "SCHEDULED":
      return [{ need: "startWork", label: "Bengkel mulai kerjakan", hint: "Aksi dari aplikasi mitra", run: () => demoService.startWork(b.id) }];
    case "IN_PROGRESS":
      return [{ need: "completeWork", label: "Bengkel tandai selesai", hint: "Engine /complete · masa tahan 3 hari", run: () => demoService.completeWork(b.id) }];
    case "WAITING_CONFIRMATION":
      return [{ need: "skipHold", label: "Lewati masa tahan", hint: "Auto-release oleh engine", run: () => demoService.skipHold(b.id), variant: "outline" }];
    case "DISPUTED":
      return [
        { need: "resolveDispute", label: "Tolak komplain", hint: "refund_amount 0 → dana ke bengkel", run: () => demoService.resolveDispute(b.id, "RELEASE"), variant: "outline" },
        { need: "resolveDispute", label: "Refund penuh", hint: "Komplain diterima → REFUNDED", run: () => demoService.resolveDispute(b.id, "REFUND") },
      ];
    default:
      return [];
  }
}

/**
 * [SIMULATED] Floating developer panel to drive state changes that, in production,
 * come from outside the app (Xendit, the workshop, admins, engine schedulers).
 * Toggle with NEXT_PUBLIC_DEMO_PANEL=false.
 */
export function DemoPanel() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const qc = useQueryClient();
  const { data: bookings } = useBookings();

  if (!config.showDemoPanel) return null;

  const active = (bookings ?? []).filter((b) => ACTIVE_BOOKING_STATUSES.includes(b.status));

  const run = async (key: string, fn: () => Promise<void>, success: string) => {
    setBusy(key);
    try {
      await fn();
      await qc.invalidateQueries();
      toast.success(success);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-[5.5rem] z-40 inline-flex items-center gap-1.5 rounded-full border border-dashed border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 shadow-sm transition hover:bg-amber-100 md:bottom-5"
      >
        <FlaskConical className="size-3.5" />
        Demo Mode
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md">
          <SheetHeader className="border-b">
            <SheetTitle className="flex items-center gap-2">
              <FlaskConical className="size-4 text-amber-600" /> Panel Simulasi Demo
            </SheetTitle>
            <SheetDescription>
              Menggantikan aksi pihak luar: Xendit, aplikasi mitra bengkel, admin, dan scheduler payment engine. Mode
              API: <b className="text-foreground">{config.apiMode.toUpperCase()}</b>.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-3 p-4">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Pesanan aktif</p>
            {active.length === 0 && (
              <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
                Tidak ada pesanan aktif. Buat booking baru dari halaman Bengkel.
              </p>
            )}
            {active.map((b) => {
              const actions = actionsFor(b);
              return (
                <div key={b.id} className="space-y-3 rounded-xl border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{b.workshop.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.code}
                        {b.payment && ` · ${formatRupiah(b.payment.totalAmount)} · ${b.payment.status}`}
                      </p>
                    </div>
                    <BookingStatusBadge status={b.status} />
                  </div>
                  {b.payment?.settleAt && (
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="size-3 animate-spin" /> Menunggu webhook pembayaran…
                    </p>
                  )}
                  {b.status === "AWAITING_PAYMENT" && !b.payment && (
                    <p className="text-xs text-muted-foreground">Tagihan belum dibuat — tekan “Bayar” di checkout.</p>
                  )}
                  {!isMock && b.status === "AWAITING_PAYMENT" && b.payment && (
                    <p className="text-xs text-muted-foreground">Mode API asli: bayar di halaman Xendit (test mode) lewat tombol “Lanjutkan pembayaran”.</p>
                  )}
                  {!isMock && b.status === "WAITING_CONFIRMATION" && (
                    <p className="text-xs text-muted-foreground">Dana dirilis otomatis oleh engine setelah masa tahan, atau saat customer konfirmasi.</p>
                  )}
                  <div className="grid gap-2">
                    {actions.map((a) => {
                      const key = `${b.id}:${a.label}`;
                      return (
                        <Button
                          key={a.label}
                          variant={a.variant ?? "default"}
                          className="h-auto justify-between py-2 text-left"
                          disabled={!!busy}
                          onClick={() => run(key, a.run, `${a.label} · ${b.code}`)}
                        >
                          <span>
                            <span className="block text-sm">{a.label}</span>
                            <span className="block text-[11px] font-normal opacity-75">{a.hint}</span>
                          </span>
                          {busy === key && <Loader2 className="animate-spin" />}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="border-t pt-4">
              <Button variant="outline" className="w-full" onClick={() => setConfirmReset(true)} disabled={!!busy}>
                <RotateCcw /> Reset data demo
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                {isMock
                  ? "Mengembalikan pesanan & kendaraan ke data awal. Login tetap tersimpan."
                  : "Menghapus pesanan & kendaraan demo di database Bengkelin. Order di payment engine tetap tersimpan."}
              </p>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset data demo?"
        description="Semua pesanan dan kendaraan yang dibuat selama demo akan dihapus."
        confirmLabel="Reset"
        destructive
        loading={busy === "reset"}
        onConfirm={async () => {
          await run("reset", () => demoService.reset(), "Data demo dikembalikan ke awal");
          setConfirmReset(false);
        }}
      />
    </>
  );
}
