/**
 * Runtime config from env (see .env.example).
 *
 * API_MODE:
 *  - "mock" (default): every service uses the mock layer in /mocks — no backend needed.
 *  - "real": bookings, payments and vehicles go to the Bengkelin server layer
 *    (app/api/* route handlers by default), which calls the Payment Engine.
 *    Catalog and login stay static/simulated (see docs/DEMO_API_STATUS.md).
 */
export const config = {
  /** Empty = same origin (the app's own /api route handlers). */
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
  apiMode: (process.env.NEXT_PUBLIC_API_MODE ?? "mock") as "mock" | "real",
  showDemoPanel: (process.env.NEXT_PUBLIC_DEMO_PANEL ?? "true") !== "false",
  /** [MOCK] seconds a fresh payment order stays payable (engine default is 86400). */
  mockPaymentExpirySeconds: Number(process.env.NEXT_PUBLIC_MOCK_PAYMENT_EXPIRY_SECONDS ?? 900),
  /** [MOCK] delay between "Bayar" on the payment page and the simulated order.paid webhook. */
  mockWebhookDelayMs: Number(process.env.NEXT_PUBLIC_MOCK_WEBHOOK_DELAY_MS ?? 4000),
} as const;

export const isMock = config.apiMode === "mock";
