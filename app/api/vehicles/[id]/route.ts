import { currentUserId, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = route<Ctx>(async (_req, { params }) => {
  await useCases.removeVehicle(currentUserId(), (await params).id);
  return new Response(null, { status: 204 });
});
