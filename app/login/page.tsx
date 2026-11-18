"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, ShieldCheck, Wallet, Wrench } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEMO_PASSWORD, DEMO_USER } from "@/lib/catalog/data";
import { errorMessage } from "@/lib/utils/errors";
import { authService } from "@/services/auth-service";
import { useAuth } from "@/store/auth-store";

const schema = z.object({
  email: z.email("Format email tidak valid"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});
type Values = z.infer<typeof schema>;

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const setUser = useAuth((s) => s.setUser);
  const [show, setShow] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    try {
      const user = await authService.login(email, password);
      setUser(user);
      toast.success(`Selamat datang, ${user.name.split(" ")[0]}!`);
      const next = params.get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  });

  const fillDemo = () => {
    form.setValue("email", DEMO_USER.email, { shouldValidate: true });
    form.setValue("password", DEMO_PASSWORD, { shouldValidate: true });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" placeholder="nama@email.com" className="h-12 rounded-xl px-4" {...form.register("email")} aria-invalid={!!errors.email} />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Kata sandi</Label>
        <div className="relative">
          <Input
            id="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            className="h-12 rounded-xl px-4 pr-12"
            {...form.register("password")}
            aria-invalid={!!errors.password}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground"
            aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          >
            {show ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </button>
        </div>
        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
      </div>
      <Button type="submit" size="xl" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />}
        Masuk
      </Button>

      {/* [SIMULATED] Demo account helper */}
      <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
        <p className="font-semibold">Akun demo</p>
        <p className="mt-0.5">
          {DEMO_USER.email} · {DEMO_PASSWORD}
        </p>
        <button type="button" onClick={fillDemo} className="mt-2 font-semibold text-primary underline-offset-2 hover:underline">
          Isi otomatis akun demo
        </button>
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground md:flex md:flex-col">
        <Logo light />
        <div className="my-auto max-w-md">
          <h2 className="text-4xl leading-tight font-extrabold">Servis kendaraan tanpa antre, bayar tanpa was-was.</h2>
          <ul className="mt-8 space-y-4 text-primary-foreground/90">
            {[
              { icon: Wrench, text: "Booking bengkel terpercaya di sekitar Anda" },
              { icon: ShieldCheck, text: "Dana diamankan sampai servis selesai" },
              { icon: Wallet, text: "Bayar via Virtual Account, QRIS, atau e-wallet" },
            ].map((f) => (
              <li key={f.text} className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-white/15">
                  <f.icon className="size-4.5" />
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
        <Wrench className="absolute -right-16 -bottom-16 size-80 opacity-10" strokeWidth={1} />
      </aside>

      <main className="flex flex-col px-6 py-10 md:items-center md:justify-center">
        <div className="w-full max-w-sm md:mx-auto">
          <div className="md:hidden">
            <Logo />
          </div>
          <h1 className="mt-10 text-2xl font-extrabold md:mt-0">Masuk ke akun Anda</h1>
          <p className="mt-1 text-sm text-muted-foreground">Kelola booking servis dan pembayaran dalam satu aplikasi.</p>
          <div className="mt-8">
            <Suspense>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
