import { NextResponse } from "next/server";
import { currentUserId, readJson, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const { reason } = await readJson<{ reason: string }>(req);
  return NextResponse.json(await useCases.dispute(currentUserId(), (await params).id, reason));
});
