"use client";

import { Car, ClipboardList, Home, Loader2, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAuth } from "@/store/auth-store";
import { DemoPanel } from "./demo-panel";
import { Logo } from "./logo";

const NAV = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/bengkel", label: "Bengkel", icon: Store },
  { href: "/pesanan", label: "Pesanan", icon: ClipboardList },
  { href: "/kendaraan", label: "Kendaraan", icon: Car },
  { href: "/profil", label: "Profil", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Top-level pages show the bottom nav; deeper flows (detail, checkout) hide it on mobile. */
const ROOT_PATHS = new Set(NAV.map((n) => n.href));

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);

  useEffect(() => {
    if (hydrated && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [hydrated, user, router, pathname]);

  if (!hydrated || !user) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  const showBottomNav = ROOT_PATHS.has(pathname);

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Desktop / tablet top navigation (adapts the mobile bottom nav) */}
      <header className="sticky top-0 z-40 hidden border-b bg-card/90 backdrop-blur md:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6">
          <Link href="/">
            <Logo />
          </Link>
          <nav className="flex flex-1 items-center gap-1">
            {NAV.slice(0, 4).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground",
                  isActive(pathname, n.href) && "bg-secondary text-primary hover:bg-secondary hover:text-primary",
                )}
              >
                <n.icon className="size-4" />
                {n.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/profil"
            className={cn(
              "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm font-medium transition hover:bg-muted",
              isActive(pathname, "/profil") && "border-primary",
            )}
          >
            <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {user.name.charAt(0)}
            </span>
            {user.name.split(" ")[0]}
          </Link>
        </div>
      </header>

      <main className={cn("mx-auto w-full max-w-6xl flex-1 px-4 md:px-6 md:pb-12", showBottomNav ? "pb-24" : "pb-8")}>
        {children}
      </main>

      {/* Mobile bottom navigation */}
      {showBottomNav && (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-card md:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-5">
            {NAV.map((n) => {
              const active = isActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground",
                    active && "text-primary",
                  )}
                >
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-secondary")}>
                    <n.icon className="size-5" strokeWidth={active ? 2.4 : 2} />
                  </span>
                  {n.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      <DemoPanel />
    </div>
  );
}
