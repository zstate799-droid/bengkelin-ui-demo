import { NextResponse } from "next/server";
import { currentUserId, publicOrigin, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";

type Ctx = { params: Promise<{ id: string }> };

/** Creates (or returns the existing) engine order and its payment_url. */
export const POST = route<Ctx>(async (req, { params }) =>
  NextResponse.json(await useCases.pay(currentUserId(), (await params).id, publicOrigin(req))),
);
