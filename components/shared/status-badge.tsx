import { cn } from "@/lib/utils";
import { BOOKING_STATUS, PAYMENT_STATUS, type Tone } from "@/lib/constants/status";
import type { BookingStatus, PaymentStatus } from "@/types";

export const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-info-soft text-primary",
  primary: "bg-primary text-primary-foreground",
  warning: "bg-warning-soft text-[oklch(0.5_0.13_60)]",
  success: "bg-success-soft text-[oklch(0.45_0.12_155)]",
  danger: "bg-destructive/10 text-destructive",
};

export function ToneBadge({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function BookingStatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  const s = BOOKING_STATUS[status];
  return (
    <ToneBadge tone={s.tone} className={className}>
      {s.label}
    </ToneBadge>
  );
}

export function PaymentStatusBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  const s = PAYMENT_STATUS[status];
  return (
    <ToneBadge tone={s.tone} className={className}>
      {s.label}
    </ToneBadge>
  );
}
