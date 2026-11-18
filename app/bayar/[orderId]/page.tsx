"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Building2, Check, ChevronLeft, FlaskConical, Loader2, Lock, QrCode, Wallet } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { PAYMENT_CHANNELS } from "@/lib/constants/status";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/utils/errors";
import { formatCountdown, formatRupiah } from "@/lib/utils/format";
import { gatewaySimulator } from "@/services/demo-service";
import type { PaymentChannel } from "@/types";

/**
 * [SIMULATED] Stand-in for the Xendit checkout page (`payment_url`).
 * In production the user lands on Xendit, pays there, and Xendit redirects to
 * success/failure_redirect_url = /pembayaran/{bookingId}. This page reproduces that
 * hop so the full flow can be demoed without a payment gateway account.
 */
const GROUP_ICON = { "Virtual Account": Building2, QRIS: QrCode, "E-Wallet": Wallet } as const;

export default function SimulatedCheckoutPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const router = useRouter();
  const now = useNow();
  const [channel, setChannel] = useState<PaymentChannel | null>(null);
  const [busy, setBusy] = useState<"pay" | "fail" | null>(null);
  const { data: b, isLoading, isError } = useQuery({
    queryKey: ["gateway", orderId],
    queryFn: () => gatewaySimulator.getInvoice(orderId),
  });

  const back = (hasil: "sukses" | "gagal" | "batal") => b && router.replace(`/pembayaran/${b.id}?hasil=${hasil}`);

  const act = async (kind: "pay" | "fail") => {
    if (!channel) return toast.error("Pilih metode pembayaran");
    setBusy(kind);
    try {
      if (kind === "pay") await gatewaySimulator.pay(orderId, channel);
      else await gatewaySimulator.fail(orderId, channel);
      back(kind === "pay" ? "sukses" : "gagal");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const p = b?.payment;
  const remaining = p ? Date.parse(p.expiresAt) - now : 0;
  const groups = ["Virtual Account", "QRIS", "E-Wallet"] as const;

  return (
    <div className="min-h-dvh bg-[oklch(0.97_0.003_260)]">
      <div className="border-b border-dashed border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
        <FlaskConical className="mr-1 inline size-3.5" />
        Simulasi halaman pembayaran — menggantikan Xendit Checkout untuk demo.
      </div>

      <div className="mx-auto max-w-lg px-4 py-6">
        {isLoading && (
          <div className="grid h-64 place-items-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {(isError || (!isLoading && !b)) && (
          <div className="rounded-2xl bg-card p-6 text-center shadow-sm">
            <AlertTriangle className="mx-auto size-8 text-destructive" />
            <p className="mt-3 font-semibold">Tagihan tidak ditemukan</p>
            <Button className="mt-4" variant="outline" onClick={() => router.push("/pesanan")}>
              Kembali ke Bengkelin
            </Button>
          </div>
        )}

        {b && p && (
          <>
            <button type="button" onClick={() => back("batal")} className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              <ChevronLeft className="size-4" /> Kembali ke Bengkelin
            </button>

            <div className="rounded-2xl bg-card p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Tagihan dari</p>
                  <p className="font-bold">Bengkelin · {b.workshop.name}</p>
                  <p className="text-xs text-muted-foreground">{p.externalId}</p>
                </div>
                {p.status === "PENDING" && (
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Bayar dalam</p>
                    <p className="font-mono font-bold text-destructive">{formatCountdown(remaining)}</p>
                  </div>
                )}
              </div>
              <div className="mt-4 rounded-xl bg-muted p-4">
                <p className="text-xs text-muted-foreground">Total tagihan</p>
                <p className="text-2xl font-extrabold">{formatRupiah(p.totalAmount)}</p>
              </div>
            </div>

            {p.status !== "PENDING" || p.settleAt ? (
              <div className="mt-4 rounded-2xl bg-card p-6 text-center shadow-sm">
                <p className="font-semibold">{p.settleAt || p.status === "HELD" ? "Tagihan ini sudah dibayar" : "Tagihan tidak bisa dibayar lagi"}</p>
                <Button className="mt-4" onClick={() => back(p.settleAt || p.status === "HELD" ? "sukses" : "batal")}>
                  Kembali ke Bengkelin
                </Button>
              </div>
            ) : (
              <>
                <div className="mt-4 space-y-4 rounded-2xl bg-card p-5 shadow-sm">
                  <p className="font-semibold">Pilih metode pembayaran</p>
                  {groups.map((g) => {
                    const Icon = GROUP_ICON[g];
                    return (
                      <div key={g}>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                          <Icon className="size-3.5" /> {g}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {PAYMENT_CHANNELS.filter((c) => c.group === g).map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setChannel(c.id)}
                              className={cn(
                                "flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition",
                                channel === c.id ? "border-primary bg-secondary font-semibold" : "hover:bg-muted",
                              )}
                            >
                              {c.name.replace(" Virtual Account", " VA")}
                              {channel === c.id && <Check className="size-4 text-primary" />}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {channel && (
                    <div className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
                      {channel.endsWith("_VA") ? (
                        <>
                          Nomor Virtual Account: <b className="font-mono text-foreground">8808 {p.externalId.replace(/\D/g, "").padEnd(12, "0").slice(0, 12)}</b>
                        </>
                      ) : channel === "QRIS" ? (
                        "Pindai kode QR dengan aplikasi bank / e-wallet apa pun."
                      ) : (
                        "Anda akan diarahkan ke aplikasi e-wallet untuk menyetujui pembayaran."
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-2">
                  <Button size="xl" className="w-full" disabled={!channel || !!busy} onClick={() => act("pay")}>
                    {busy === "pay" ? <Loader2 className="animate-spin" /> : <Lock />}
                    Bayar {formatRupiah(p.totalAmount)}
                  </Button>
                  <Button size="lg" variant="outline" className="w-full" disabled={!channel || !!busy} onClick={() => act("fail")}>
                    {busy === "fail" && <Loader2 className="animate-spin" />}
                    Simulasikan pembayaran gagal
                  </Button>
                  <Button size="lg" variant="ghost" className="w-full" disabled={!!busy} onClick={() => back("batal")}>
                    Tutup tanpa bayar (tetap menunggu)
                  </Button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
