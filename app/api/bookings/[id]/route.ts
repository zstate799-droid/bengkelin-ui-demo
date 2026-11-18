import { NextResponse } from "next/server";
import { currentUserId, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }) =>
  NextResponse.json(await useCases.getBooking(currentUserId(), (await params).id)),
);
