"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Car, ChevronRight, ClipboardList, FlaskConical, HelpCircle, LogOut, Mail, Phone, RotateCcw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { useBookings } from "@/hooks/use-bookings";
import { useVehicles } from "@/hooks/use-vehicles";
import { config } from "@/lib/config";
import { formatLongDate } from "@/lib/utils/format";
import { demoService } from "@/services/demo-service";
import { useAuth } from "@/store/auth-store";

export default function ProfilePage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, logout } = useAuth();
  const { data: bookings } = useBookings();
  const { data: vehicles } = useVehicles();
  const [dialog, setDialog] = useState<"logout" | "reset" | null>(null);
  const [busy, setBusy] = useState(false);

  if (!user) return null;
  const done = bookings?.filter((b) => b.status === "DONE").length ?? 0;

  return (
    <>
      <PageHeader title="Profil" />
      <div className="mx-auto max-w-2xl space-y-4">
        <section className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-primary-foreground">
          <span className="grid size-16 place-items-center rounded-full bg-white/20 text-2xl font-extrabold">{user.name.charAt(0)}</span>
          <div className="min-w-0">
            <p className="text-lg font-bold">{user.name}</p>
            <p className="text-sm text-primary-foreground/80">Member sejak {formatLongDate(user.memberSince).split(", ")[1]}</p>
          </div>
        </section>

        <section className="grid grid-cols-3 divide-x rounded-2xl border bg-card py-4 text-center">
          <Stat label="Pesanan" value={bookings?.length ?? 0} />
          <Stat label="Selesai" value={done} />
          <Stat label="Kendaraan" value={vehicles?.length ?? 0} />
        </section>

        <section className="divide-y rounded-2xl border bg-card">
          <Item icon={Mail} label="Email" value={user.email} />
          <Item icon={Phone} label="No. HP" value={user.phone} />
        </section>

        <section className="divide-y rounded-2xl border bg-card">
          <Item icon={ClipboardList} label="Pesanan saya" href="/pesanan" />
          <Item icon={Car} label="Kendaraan saya" href="/kendaraan" />
          <Item icon={ShieldCheck} label="Cara kerja pembayaran aman" onClick={() => toast.info("Dana Anda ditahan Bengkelin dan baru diteruskan ke bengkel setelah servis selesai & dikonfirmasi (otomatis 3 hari setelah ditandai selesai).", { duration: 8000 })} />
          <Item icon={HelpCircle} label="Pusat bantuan" onClick={() => toast.info("Hubungi kami di bantuan@bengkelin.id (demo)")} />
        </section>

        {config.showDemoPanel && (
          <section className="divide-y rounded-2xl border border-dashed border-amber-300 bg-amber-50/60">
            <div className="flex items-center gap-2 px-4 py-3 text-sm font-semibold text-amber-900">
              <FlaskConical className="size-4" /> Mode demo · API: {config.apiMode.toUpperCase()}
            </div>
            <Item icon={RotateCcw} label="Reset data demo" onClick={() => setDialog("reset")} />
          </section>
        )}

        <button
          type="button"
          onClick={() => setDialog("logout")}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border bg-card py-3.5 text-sm font-semibold text-destructive transition hover:bg-destructive/5"
        >
          <LogOut className="size-4" /> Keluar
        </button>
        <p className="text-center text-xs text-muted-foreground">Bengkelin Demo v0.1</p>
      </div>

      <ConfirmDialog
        open={dialog === "logout"}
        onOpenChange={(o) => setDialog(o ? "logout" : null)}
        title="Keluar dari akun?"
        confirmLabel="Keluar"
        destructive
        onConfirm={() => {
          logout();
          qc.clear();
          router.replace("/login");
        }}
      />
      <ConfirmDialog
        open={dialog === "reset"}
        onOpenChange={(o) => setDialog(o ? "reset" : null)}
        title="Reset data demo?"
        description="Semua pesanan dan kendaraan yang dibuat selama demo akan dihapus dan diganti data awal."
        confirmLabel="Reset"
        destructive
        loading={busy}
        onConfirm={async () => {
          setBusy(true);
          await demoService.reset();
          await qc.invalidateQueries();
          setBusy(false);
          setDialog(null);
          toast.success("Data demo dikembalikan ke awal");
        }}
      />
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xl font-extrabold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Item({
  icon: Icon,
  label,
  value,
  href,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value?: string;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <Icon className="size-4.5 text-muted-foreground" />
      <span className="flex-1 text-sm font-medium">{label}</span>
      {value ? <span className="truncate text-sm text-muted-foreground">{value}</span> : <ChevronRight className="size-4 text-muted-foreground" />}
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-muted/50";
  if (href)
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  return <div className="flex items-center gap-3 px-4 py-3.5">{inner}</div>;
}
