"use client";

import { CheckCircle2, Clock, Loader2, RefreshCw, TimerOff, XCircle } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { usePaymentStatus } from "@/hooks/use-bookings";
import { useNow } from "@/hooks/use-now";
import { channelName } from "@/lib/constants/status";
import { cn } from "@/lib/utils";
import { formatCountdown, formatDateTime, formatRupiah } from "@/lib/utils/format";

/**
 * Landing page for success/failure_redirect_url.
 * The redirect itself proves nothing (engine docs 5.2) — we show what the
 * BACKEND says and poll until it reaches a final state.
 */
function PaymentStatusView() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const hasil = params.get("hasil");
  const { data: b, isLoading, isError, refetch, isFetching } = usePaymentStatus(id, hasil);
  const now = useNow();

  if (isLoading) return <Hero tone="muted" icon={<Loader2 className="size-10 animate-spin" />} title="Memuat status pembayaran…" />;
  if (isError || !b) return <ErrorState onRetry={() => refetch()} message="Status pembayaran tidak dapat dimuat." />;

  const p = b.payment;
  if (!p) {
    return (
      <Hero tone="muted" icon={<Clock className="size-10" />} title="Tagihan belum dibuat" description="Lanjutkan ke checkout untuk membuat tagihan pembayaran.">
        <Button size="xl" className="w-full" onClick={() => router.push(`/checkout/${b.id}`)}>
          Ke checkout
        </Button>
      </Hero>
    );
  }

  const detailBtn = (
    <Button size="xl" variant="outline" className="w-full" nativeButton={false} render={<Link href={`/pesanan/${b.id}`} />}>
      Lihat detail pesanan
    </Button>
  );
  // Real mode: Xendit checkout (absolute URL). Mock mode: internal simulated page.
  const continuePay = () => {
    if (!p.paymentUrl) return router.push(`/checkout/${b.id}`);
    if (/^https?:\/\//.test(p.paymentUrl)) window.location.assign(p.paymentUrl);
    else router.push(p.paymentUrl);
  };

  // Paid (or already further along).
  if (["HELD", "PAID", "RELEASING", "RELEASED", "DISPUTED"].includes(p.status)) {
    return (
      <Hero tone="success" icon={<CheckCircle2 className="size-12" />} title="Pembayaran berhasil" description="Dana Anda diamankan Bengkelin sampai servis selesai. Booking sudah dikonfirmasi bengkel.">
        <dl className="w-full space-y-2 rounded-2xl border bg-card p-4 text-left text-sm">
          <Line label="No. pesanan" value={b.code} />
          <Line label="Bengkel" value={b.workshop.name} />
          <Line label="Metode" value={channelName(p.paymentChannel)} />
          {p.paidAt && <Line label="Waktu bayar" value={formatDateTime(p.paidAt)} />}
          <Line label="Total" value={formatRupiah(p.totalAmount)} strong />
        </dl>
        <Button size="xl" className="w-full" nativeButton={false} render={<Link href={`/pesanan/${b.id}`} />}>
          Lihat pesanan
        </Button>
        <Button size="lg" variant="ghost" className="w-full" nativeButton={false} render={<Link href="/" />}>
          Kembali ke beranda
        </Button>
      </Hero>
    );
  }

  if (p.status === "EXPIRED") {
    return (
      <Hero tone="muted" icon={<TimerOff className="size-12" />} title="Waktu pembayaran habis" description="Tagihan sudah kedaluwarsa dan pesanan dibatalkan otomatis. Silakan booking ulang.">
        <Button size="xl" className="w-full" nativeButton={false} render={<Link href={`/bengkel/${b.workshopId}`} />}>
          Booking ulang
        </Button>
        {detailBtn}
      </Hero>
    );
  }

  if (p.status === "REFUNDING" || p.status === "REFUNDED") {
    return (
      <Hero tone="muted" icon={<RefreshCw className="size-12" />} title="Pesanan dibatalkan" description="Dana dikembalikan ke metode pembayaran Anda.">
        {detailBtn}
      </Hero>
    );
  }

  // PENDING from here on.
  if (p.settleAt || (hasil === "sukses" && !p.lastAttempt)) {
    return (
      <Hero tone="info" icon={<Loader2 className="size-12 animate-spin" />} title="Memverifikasi pembayaran…" description="Kami sedang menunggu konfirmasi dari penyedia pembayaran. Biasanya hanya beberapa detik — halaman ini diperbarui otomatis.">
        <p className="text-xs text-muted-foreground">Jangan tutup halaman ini.</p>
        {detailBtn}
      </Hero>
    );
  }

  // "batal" = user closed the payment page on purpose → show the pending view instead.
  if (p.lastAttempt === "FAILED" && hasil !== "batal") {
    return (
      <Hero tone="danger" icon={<XCircle className="size-12" />} title="Pembayaran gagal" description={`Percobaan pembayaran via ${channelName(p.paymentChannel)} ditolak. Tagihan masih aktif — Anda bisa mencoba lagi atau memilih metode lain.`}>
        <p className="text-sm">
          Sisa waktu <b className="font-mono">{formatCountdown(Date.parse(p.expiresAt) - now)}</b>
        </p>
        <Button size="xl" className="w-full" onClick={continuePay}>
          Coba bayar lagi
        </Button>
        {detailBtn}
      </Hero>
    );
  }

  return (
    <Hero tone="warning" icon={<Clock className="size-12" />} title="Menunggu pembayaran" description="Pembayaran belum kami terima. Selesaikan sebelum batas waktu agar jadwal servis terkunci.">
      <div className="w-full rounded-2xl border bg-card p-4">
        <p className="text-xs text-muted-foreground">Sisa waktu</p>
        <p className="font-mono text-2xl font-bold">{formatCountdown(Date.parse(p.expiresAt) - now)}</p>
        <p className="text-xs text-muted-foreground">Batas {formatDateTime(p.expiresAt)}</p>
        <p className="mt-3 text-sm">
          Total <b>{formatRupiah(p.totalAmount)}</b>
        </p>
      </div>
      <Button size="xl" className="w-full" onClick={continuePay}>
        Lanjutkan pembayaran
      </Button>
      <Button size="lg" variant="outline" className="w-full" onClick={() => refetch()} disabled={isFetching}>
        <RefreshCw className={cn(isFetching && "animate-spin")} /> Cek status pembayaran
      </Button>
      <Button size="lg" variant="ghost" className="w-full" nativeButton={false} render={<Link href={`/pesanan/${b.id}`} />}>
        Bayar nanti
      </Button>
    </Hero>
  );
}

const TONES = {
  success: "bg-success-soft text-success",
  danger: "bg-destructive/10 text-destructive",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-primary",
  muted: "bg-muted text-muted-foreground",
};

function Hero({
  tone,
  icon,
  title,
  description,
  children,
}: {
  tone: keyof typeof TONES;
  icon: React.ReactNode;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-8 text-center">
      <div className={cn("mb-2 grid size-24 place-items-center rounded-full", TONES[tone])}>{icon}</div>
      <h2 className="text-xl font-extrabold">{title}</h2>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      {children && <div className="mt-4 flex w-full flex-col items-center gap-2">{children}</div>}
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("text-right font-medium", strong && "font-extrabold text-primary")}>{value}</dd>
    </div>
  );
}

export default function PaymentStatusPage() {
  return (
    <>
      <PageHeader title="Status Pembayaran" backHref="/pesanan" preferHref />
      <Suspense>
        <PaymentStatusView />
      </Suspense>
    </>
  );
}
