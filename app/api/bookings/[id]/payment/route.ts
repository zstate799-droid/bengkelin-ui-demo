import { NextResponse } from "next/server";
import { currentUserId, route } from "@/lib/server/http";
import { useCases } from "@/lib/server/use-cases";

type Ctx = { params: Promise<{ id: string }> };

/** Polled by the payment status page. ?hasil=sukses|gagal|batal = redirect the user came back from. */
export const GET = route<Ctx>(async (req, { params }) => {
  const hasil = new URL(req.url).searchParams.get("hasil");
  return NextResponse.json(await useCases.paymentStatus(currentUserId(), (await params).id, hasil));
});
