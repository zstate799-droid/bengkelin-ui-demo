import { Suspense } from "react";

export default function SimulatedGatewayLayout({ children }: { children: React.ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
