import { Info } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { formatRupiah } from "@/lib/utils/format";
import type { BookingItem } from "@/types";

/**
 * Price breakdown. Before the order exists we show a *preview* of the service fee;
 * once the backend returns the order, the amounts locked by the engine are shown.
 */
export function PaymentSummary({
  items,
  serviceAmount,
  customerFee,
  total,
  preview,
}: {
  items: BookingItem[];
  serviceAmount: number;
  customerFee: number;
  total: number;
  preview?: boolean;
}) {
  return (
    <div className="space-y-3 text-sm">
      {items.map((i) => (
        <div key={i.serviceId} className="flex justify-between gap-4">
          <span className="text-muted-foreground">{i.name}</span>
          <span className="shrink-0 font-medium">{formatRupiah(i.price)}</span>
        </div>
      ))}
      <Separator />
      <div className="flex justify-between">
        <span className="text-muted-foreground">Subtotal jasa</span>
        <span className="font-medium">{formatRupiah(serviceAmount)}</span>
      </div>
      <div className="flex justify-between">
        <span className="flex items-center gap-1 text-muted-foreground">
          Biaya layanan
          <span title="2% + Rp1.000, dihitung oleh sistem pembayaran saat tagihan dibuat">
            <Info className="size-3.5" />
          </span>
        </span>
        <span className="font-medium">{formatRupiah(customerFee)}</span>
      </div>
      <Separator />
      <div className="flex items-end justify-between">
        <span className="font-semibold">Total pembayaran</span>
        <span className="text-xl font-extrabold text-primary">{formatRupiah(total)}</span>
      </div>
      {preview && (
        <p className="text-xs text-muted-foreground">Nominal final dikunci saat tagihan pembayaran dibuat.</p>
      )}
    </div>
  );
}
