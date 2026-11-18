"use client";

import { Clock, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { BookingInfo } from "@/components/features/booking-info";
import { PaymentSummary } from "@/components/features/payment-summary";
import { PageHeader } from "@/components/shared/page-header";
import { BookingStatusBadge } from "@/components/shared/status-badge";
import { ErrorState, ListSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useBooking, usePayBooking } from "@/hooks/use-bookings";
import { useNow } from "@/hooks/use-now";
import { PAYMENT_CHANNELS, previewCustomerFee } from "@/lib/constants/status";
import { errorMessage } from "@/lib/utils/errors";
import { formatCountdown, formatDateTime } from "@/lib/utils/format";

export default function CheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: b, isLoading, isError, refetch } = useBooking(id);
  const pay = usePayBooking();
  const now = useNow();

  if (isLoading) return <ListSkeleton rows={3} className="pt-6" />;
  if (isError || !b) return <ErrorState onRetry={() => refetch()} message="Pesanan tidak ditemukan." />;

  const subtotal = b.items.reduce((n, i) => n + i.price, 0);
  const p = b.payment;
  const payable = b.status === "AWAITING_PAYMENT" && (!p || p.status === "PENDING");
  const remaining = p ? Date.parse(p.expiresAt) - now : 0;

  /**
   * Bengkelin BE creates the engine order and returns payment_url.
   * Real: Xendit checkout (external) → window.location. Mock: internal simulated page.
   */
  const onPay = async () => {
    try {
      const res = await pay.mutateAsync(b.id);
      if (/^https?:\/\//.test(res.paymentUrl)) window.location.assign(res.paymentUrl);
      else router.push(res.paymentUrl);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Checkout" subtitle={`${b.code} · Langkah 2 dari 2`} backHref={`/pesanan/${b.id}`} />
      <div className="lg:grid lg:grid-cols-[1fr_380px] lg:gap-8">
        <div className="space-y-4">
          {!payable && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4">
              <div>
                <p className="text-sm font-semibold">Pesanan ini tidak menunggu pembayaran</p>
                <p className="text-xs text-muted-foreground">Lihat status terbaru di detail pesanan.</p>
              </div>
              <BookingStatusBadge status={b.status} />
            </div>
          )}

          {p?.status === "PENDING" && (
            <div className="flex items-center gap-3 rounded-2xl bg-warning-soft p-4">
              <Clock className="size-5 shrink-0 text-warning" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">Selesaikan pembayaran dalam {formatCountdown(remaining)}</p>
                <p className="text-xs text-muted-foreground">Batas waktu {formatDateTime(p.expiresAt)}</p>
              </div>
            </div>
          )}

          <section className="rounded-2xl border bg-card p-4 md:p-5">
            <h2 className="mb-4 font-bold">Detail pesanan</h2>
            <BookingInfo booking={b} />
          </section>

          <section className="rounded-2xl border bg-card p-4 md:p-5">
            <h2 className="mb-1 font-bold">Metode pembayaran</h2>
            <p className="mb-3 text-xs text-muted-foreground">Pilih metode di halaman pembayaran setelah menekan tombol bayar.</p>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_CHANNELS.map((c) => (
                <span key={c.id} className="rounded-lg border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {c.name.replace(" Virtual Account", " VA")}
                </span>
              ))}
            </div>
          </section>

          <section className="flex gap-3 rounded-2xl bg-success-soft p-4">
            <ShieldCheck className="size-5 shrink-0 text-success" />
            <p className="text-sm text-[oklch(0.4_0.1_155)]">
              <b>Dana Anda diamankan.</b> Pembayaran baru diteruskan ke bengkel setelah servis selesai dan Anda konfirmasi.
              Batal sebelum servis dimulai? Dana kembali 100%.
            </p>
          </section>
        </div>

        <aside className="mt-4 lg:sticky lg:top-24 lg:mt-0 lg:self-start">
          <div className="rounded-2xl border bg-card p-5">
            <h2 className="mb-4 font-bold">Ringkasan pembayaran</h2>
            <PaymentSummary
              items={b.items}
              serviceAmount={p?.serviceAmount ?? subtotal}
              customerFee={p?.customerFeeAmount ?? previewCustomerFee(subtotal)}
              total={p?.totalAmount ?? subtotal + previewCustomerFee(subtotal)}
              preview={!p}
            />
            {payable ? (
              <Button size="xl" className="mt-5 w-full" onClick={onPay} disabled={pay.isPending}>
                {pay.isPending && <Loader2 className="animate-spin" />}
                {pay.isPending ? "Membuat tagihan…" : p ? "Lanjutkan pembayaran" : "Bayar sekarang"}
              </Button>
            ) : (
              <Button size="xl" variant="outline" className="mt-5 w-full" nativeButton={false} render={<Link href={`/pesanan/${b.id}`} />}>
                Lihat detail pesanan
              </Button>
            )}
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              Dengan membayar, Anda menyetujui Syarat & Ketentuan Bengkelin.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
