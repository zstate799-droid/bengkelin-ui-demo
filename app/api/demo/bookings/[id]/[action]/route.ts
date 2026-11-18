import { currentUserId, HttpError, requireDemoActions, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";

type Ctx = { params: Promise<{ id: string; action: string }> };

/**
 * [SIMULATED] Actions of external actors that have no app yet:
 *  start / complete  → workshop partner app (complete calls engine /complete)
 *  resolve-release / resolve-refund → Bengkelin admin panel (engine /disputes/resolve)
 * Disable with DEMO_ACTIONS_ENABLED=false.
 */
export const POST = route<Ctx>(async (_req, { params }) => {
  requireDemoActions();
  const { id, action } = await params;
  const user = currentUserId();
  switch (action) {
    case "start":
      await useCases.demoStartWork(user, id);
      break;
    case "complete":
      await useCases.demoCompleteWork(user, id);
      break;
    case "resolve-release":
      await useCases.demoResolveDispute(user, id, "RELEASE");
      break;
    case "resolve-refund":
      await useCases.demoResolveDispute(user, id, "REFUND");
      break;
    default:
      throw new HttpError(404, "UNKNOWN_ACTION", `Aksi demo tidak dikenal: ${action}`);
  }
  return new Response(null, { status: 204 });
});
