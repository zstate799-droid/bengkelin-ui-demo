import "server-only";

/**
 * Server-only configuration. NONE of these may be prefixed with NEXT_PUBLIC_:
 * the engine API key and webhook secret must never reach the browser.
 */
export class ConfigError extends Error {}

function required(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new ConfigError(`Env ${name} belum diisi (lihat .env.example / docs/DEPLOY_VERCEL.md)`);
  return v;
}

export const serverEnv = {
  engineUrl: () => required("PAYMENT_ENGINE_URL").replace(/\/+$/, ""),
  engineApiKey: () => required("PAYMENT_ENGINE_API_KEY"),
  engineWebhookSecret: () => required("PAYMENT_ENGINE_WEBHOOK_SECRET"),
  /** Postgres URL (Neon on Vercel). Empty locally → embedded PGlite in .data/pglite. */
  databaseUrl: () => process.env.DATABASE_URL?.trim() || null,
  /** Public base URL of this app for engine redirect URLs; default = request origin. */
  appBaseUrl: () => process.env.APP_BASE_URL?.trim().replace(/\/+$/, "") || null,
  paymentExpiresInSeconds: () => Number(process.env.PAYMENT_EXPIRES_IN_SECONDS ?? 3600),
  /** [SIMULATED] /api/demo/* endpoints (workshop & admin actions). */
  demoActionsEnabled: () => (process.env.DEMO_ACTIONS_ENABLED ?? "true") !== "false",
  isVercel: () => !!process.env.VERCEL,
};
