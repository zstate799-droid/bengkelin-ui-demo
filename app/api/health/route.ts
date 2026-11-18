import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/db";
import { serverEnv } from "@/lib/server/env";

/**
 * Deployment check: database + payment engine reachability and config presence.
 * Never returns secret values.
 */
export async function GET() {
  const result: Record<string, unknown> = {
    database: serverEnv.databaseUrl() ? "postgres" : "pglite (lokal)",
    engineApiKeySet: !!process.env.PAYMENT_ENGINE_API_KEY,
    webhookSecretSet: !!process.env.PAYMENT_ENGINE_WEBHOOK_SECRET,
  };
  let ok = true;
  try {
    await (await getDb()).query("select 1");
    result.databaseStatus = "UP";
  } catch (e) {
    ok = false;
    result.databaseStatus = `DOWN: ${(e as Error).message}`;
  }
  try {
    const url = serverEnv.engineUrl();
    const res = await fetch(`${url}/actuator/health/liveness`, {
      headers: { "ngrok-skip-browser-warning": "true" },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    result.engineStatus = res.ok ? "UP" : `HTTP ${res.status}`;
    if (!res.ok) ok = false;
  } catch (e) {
    ok = false;
    result.engineStatus = `DOWN: ${(e as Error).message}`;
  }
  return NextResponse.json({ status: ok ? "UP" : "DEGRADED", ...result }, { status: ok ? 200 : 503 });
}
