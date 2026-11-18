import { NextResponse } from "next/server";
import { currentUserId, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (_req, { params }) =>
  NextResponse.json(await useCases.confirm(currentUserId(), (await params).id)),
);
