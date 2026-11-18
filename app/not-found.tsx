import { Compass } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <Logo />
      <div className="mt-6 grid size-16 place-items-center rounded-2xl bg-secondary text-primary">
        <Compass className="size-7" />
      </div>
      <h1 className="text-xl font-extrabold">Halaman tidak ditemukan</h1>
      <p className="max-w-xs text-sm text-muted-foreground">Halaman yang Anda cari tidak tersedia atau sudah dipindahkan.</p>
      <Link href="/" className="mt-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">
        Kembali ke beranda
      </Link>
    </div>
  );
}
