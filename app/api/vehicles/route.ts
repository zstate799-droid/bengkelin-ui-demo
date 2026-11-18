import { NextResponse } from "next/server";
import { currentUserId, readJson, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";
import type { CreateVehicleInput } from "@/types";

export const GET = route(async () => NextResponse.json(await useCases.listVehicles(currentUserId())));

export const POST = route(async (req) =>
  NextResponse.json(await useCases.createVehicle(currentUserId(), await readJson<CreateVehicleInput>(req)), { status: 201 }),
);
