import { currentUserId, requireDemoActions, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";

/** [SIMULATED] Clears this demo user's bookings & vehicles in the Bengkelin DB (engine orders are kept). */
export const POST = route(async () => {
  requireDemoActions();
  await useCases.demoReset(currentUserId());
  return new Response(null, { status: 204 });
});
