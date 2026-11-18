"use client";

import { Check, Clock, Copy, Loader2, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BookingInfo } from "@/components/features/booking-info";
import { BookingTimeline } from "@/components/features/booking-timeline";
import { PaymentSummary } from "@/components/features/payment-summary";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/shared/status-badge";
import { ErrorState, ListSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useBooking, useCancelBooking, useConfirmBooking, useDisputeBooking } from "@/hooks/use-bookings";
import { useNow } from "@/hooks/use-now";
import { BOOKING_STATUS, channelName, previewCustomerFee } from "@/lib/constants/status";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/utils/errors";
import { formatCountdown, formatDateTime, formatRupiah } from "@/lib/utils/format";
import type { BookingStatus } from "@/types";

const STEPS: { label: string; reached: BookingStatus[] }[] = [
  { label: "Dibayar", reached: ["SCHEDULED", "IN_PROGRESS", "WAITING_CONFIRMATION", "DONE", "DISPUTED"] },
  { label: "Dikerjakan", reached: ["IN_PROGRESS", "WAITING_CONFIRMATION", "DONE"] },
  { label: "Selesai", reached: ["WAITING_CONFIRMATION", "DONE"] },
  { label: "Dikonfirmasi", reached: ["DONE"] },
];

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: b, isLoading, isError, refetch } = useBooking(id);
  const cancel = useCancelBooking();
  const dispute = useDisputeBooking();
  const confirm = useConfirmBooking();
  const [dialog, setDialog] = useState<"cancel" | "dispute" | "confirm" | null>(null);
  const now = useNow();

  if (isLoading) return <ListSkeleton rows={4} className="pt-6" />;
  if (isError || !b) return <ErrorState onRetry={() => refetch()} message="Pesanan tidak ditemukan." />;

  const p = b.payment;
  const subtotal = b.items.reduce((n, i) => n + i.price, 0);
  const meta = BOOKING_STATUS[b.status];
  const showProgress = !["AWAITING_PAYMENT", "CANCELLED", "EXPIRED"].includes(b.status);

  const runAction = async (fn: () => Promise<unknown>, success: string) => {
    try {
      await fn();
      toast.success(success);
      setDialog(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const copyCode = () => {
    navigator.clipboard?.writeText(b.code).then(() => toast.success("Nomor pesanan disalin"));
  };

  return (
    <>
      <PageHeader
        title="Detail Pesanan"
        subtitle={b.code}
        backHref="/pesanan"
        right={
          <button type="button" onClick={copyCode} className="grid size-9 place-items-center rounded-full border bg-card hover:bg-muted" aria-label="Salin nomor pesanan">
            <Copy className="size-4" />
          </button>
        }
      />

      <div className="lg:grid lg:grid-cols-[1fr_380px] lg:gap-8">
        <div className="space-y-4">
          {/* Status hero */}
          <section className="rounded-2xl border bg-card p-4 md:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <BookingStatusBadge status={b.status} />
                <p className="mt-2 text-sm text-muted-foreground">{meta.description}</p>
              </div>
            </div>

            {b.status === "AWAITING_PAYMENT" && p?.status === "PENDING" && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-warning-soft p-3 text-sm">
                <Clock className="size-4 text-warning" />
                Bayar dalam <b className="font-mono">{formatCountdown(Date.parse(p.expiresAt) - now)}</b>
                {p.lastAttempt === "FAILED" && <span className="ml-auto text-xs font-semibold text-destructive">Percobaan terakhir gagal</span>}
              </div>
            )}

            {b.status === "WAITING_CONFIRMATION" && p?.holdUntil && (
              <div className="mt-4 flex gap-2 rounded-xl bg-info-soft p-3 text-sm">
                <ShieldCheck className="size-4 shrink-0 text-primary" />
                <span>
                  Dana otomatis diteruskan ke bengkel pada <b>{formatDateTime(p.holdUntil)}</b>. Ajukan komplain sebelum waktu ini jika ada masalah.
                </span>
              </div>
            )}

            {b.status === "CANCELLED" && b.cancelReason && (
              <p className="mt-3 text-sm">
                <span className="text-muted-foreground">Alasan: </span>
                {b.cancelReason}
              </p>
            )}
            {b.disputeReason && (
              <p className="mt-3 text-sm">
                <span className="text-muted-foreground">Komplain: </span>
                {b.disputeReason}
              </p>
            )}

            {showProgress && (
              <ol className="mt-5 grid grid-cols-4 gap-1">
                {STEPS.map((s) => {
                  const done = s.reached.includes(b.status);
                  return (
                    <li key={s.label} className="flex flex-col items-center gap-1.5 text-center">
                      <span className={cn("h-1.5 w-full rounded-full", done ? "bg-primary" : "bg-muted")} />
                      <span className={cn("flex items-center gap-1 text-[11px] font-medium", done ? "text-primary" : "text-muted-foreground")}>
                        {done && <Check className="size-3" strokeWidth={3} />}
                        {s.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="rounded-2xl border bg-card p-4 md:p-5">
            <h2 className="mb-4 font-bold">Informasi servis</h2>
            <BookingInfo booking={b} />
            <a
              href={`tel:${b.workshop.phone.replace(/[^0-9]/g, "")}`}
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >
              <Phone className="size-4" /> Hubungi bengkel
            </a>
          </section>

          <section className="rounded-2xl border bg-card p-4 md:p-5">
            <h2 className="mb-4 font-bold">Riwayat</h2>
            <BookingTimeline events={b.timeline} />
          </section>
        </div>

        <aside className="mt-4 space-y-4 lg:sticky lg:top-24 lg:mt-0 lg:self-start">
          <section className="rounded-2xl border bg-card p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-bold">Pembayaran</h2>
              {p && <PaymentStatusBadge status={p.status} />}
            </div>
            <PaymentSummary
              items={b.items}
              serviceAmount={p?.serviceAmount ?? subtotal}
              customerFee={p?.customerFeeAmount ?? previewCustomerFee(subtotal)}
              total={p?.totalAmount ?? subtotal + previewCustomerFee(subtotal)}
              preview={!p}
            />
            {p?.paidAt && (
              <p className="mt-3 text-xs text-muted-foreground">
                Dibayar via {channelName(p.paymentChannel)} · {formatDateTime(p.paidAt)}
              </p>
            )}
            {p?.refundAmount != null && (
              <p className="mt-2 rounded-lg bg-muted p-2 text-xs">
                {p.status === "REFUNDED" ? "Dana dikembalikan" : "Pengembalian dana diproses"}: <b>{formatRupiah(p.refundAmount)}</b>
              </p>
            )}

            {/* Actions per status */}
            <div className="mt-5 space-y-2">
              {b.status === "AWAITING_PAYMENT" && (
                <>
                  <Button size="xl" className="w-full" onClick={() => router.push(`/checkout/${b.id}`)}>
                    {p ? "Lanjutkan pembayaran" : "Bayar sekarang"}
                  </Button>
                  {p && (
                    <Button size="lg" variant="outline" className="w-full" nativeButton={false} render={<Link href={`/pembayaran/${b.id}`} />}>
                      Cek status pembayaran
                    </Button>
                  )}
                  <p className="text-center text-xs text-muted-foreground">Pesanan otomatis batal jika tidak dibayar sebelum batas waktu.</p>
                </>
              )}
              {b.status === "SCHEDULED" && (
                <Button size="lg" variant="outline" className="w-full text-destructive" onClick={() => setDialog("cancel")}>
                  Batalkan pesanan
                </Button>
              )}
              {b.status === "WAITING_CONFIRMATION" && (
                <Button size="xl" className="w-full" onClick={() => setDialog("confirm")}>
                  Pesanan diterima
                </Button>
              )}
              {(b.status === "IN_PROGRESS" || b.status === "WAITING_CONFIRMATION") && (
                <Button size="lg" variant="outline" className="w-full" onClick={() => setDialog("dispute")}>
                  Ajukan komplain
                </Button>
              )}
              {(b.status === "DONE" || b.status === "CANCELLED" || b.status === "EXPIRED") && (
                <Button size="xl" className="w-full" nativeButton={false} render={<Link href={`/bengkel/${b.workshopId}`} />}>
                  Booking lagi
                </Button>
              )}
              {(p?.status === "RELEASING" || p?.status === "REFUNDING") && (
                <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" /> Memproses dana…
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={dialog === "cancel"}
        onOpenChange={(o) => setDialog(o ? "cancel" : null)}
        title="Batalkan pesanan?"
        description={p ? `Dana ${formatRupiah(p.totalAmount)} (termasuk biaya layanan) akan dikembalikan penuh ke metode pembayaran Anda.` : undefined}
        reason="Alasan pembatalan"
        reasonPresets={["Jadwal bentrok", "Kendaraan sudah diperbaiki", "Salah pilih layanan"]}
        confirmLabel="Batalkan & refund"
        destructive
        loading={cancel.isPending}
        onConfirm={(reason) => runAction(() => cancel.mutateAsync({ id: b.id, reason }), "Pesanan dibatalkan, refund diproses")}
      />
      <ConfirmDialog
        open={dialog === "dispute"}
        onOpenChange={(o) => setDialog(o ? "dispute" : null)}
        title="Ajukan komplain"
        description="Dana ditahan selama komplain ditinjau tim Bengkelin. Kami akan menghubungi Anda dan bengkel."
        reason="Ceritakan masalahnya"
        reasonPresets={["Masalah belum teratasi", "Hasil servis tidak sesuai", "Biaya tidak sesuai"]}
        confirmLabel="Kirim komplain"
        loading={dispute.isPending}
        onConfirm={(reason) => runAction(() => dispute.mutateAsync({ id: b.id, reason }), "Komplain terkirim")}
      />
      <ConfirmDialog
        open={dialog === "confirm"}
        onOpenChange={(o) => setDialog(o ? "confirm" : null)}
        title="Konfirmasi pesanan diterima?"
        description="Pastikan kendaraan sudah Anda terima dalam kondisi baik. Dana akan langsung diteruskan ke bengkel dan tidak bisa dikomplain lagi."
        confirmLabel="Ya, sudah diterima"
        loading={confirm.isPending}
        onConfirm={() => runAction(() => confirm.mutateAsync(b.id), "Terima kasih! Pesanan selesai.")}
      />
    </>
  );
}
