import { Loader2 } from "lucide-react";
import { Suspense } from "react";
import { AppShell } from "@/components/shared/app-shell";

function ShellFallback() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Loader2 className="size-6 animate-spin text-primary" />
    </div>
  );
}

// Client-only demo app: all data comes from the client-side service layer,
// so the shell streams in after the static prerender.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
