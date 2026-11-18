import { NextResponse } from "next/server";
import { currentUserId, readJson, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";
import type { CreateBookingInput } from "@/types";

export const GET = route(async () => NextResponse.json(await useCases.listBookings(currentUserId())));

export const POST = route(async (req) =>
  NextResponse.json(await useCases.createBooking(currentUserId(), await readJson<CreateBookingInput>(req)), { status: 201 }),
);
