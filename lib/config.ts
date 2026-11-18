/**
 * Runtime config from env (see .env.example).
 *
 * API_MODE:
 *  - "mock" (default): every service uses the mock layer in /mocks — no backend needed.
 *  - "real": services whose Bengkelin endpoint exists call API_BASE_URL.
 *    As of 2026-11-18 there is NO Bengkelin application backend yet, so every
 *    service still falls back to mock (see docs/DEMO_API_STATUS.md).
 */
export const config = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000",
  apiMode: (process.env.NEXT_PUBLIC_API_MODE ?? "mock") as "mock" | "real",
  showDemoPanel: (process.env.NEXT_PUBLIC_DEMO_PANEL ?? "true") !== "false",
  /** [MOCK] seconds a fresh payment order stays payable (engine default is 86400). */
  mockPaymentExpirySeconds: Number(process.env.NEXT_PUBLIC_MOCK_PAYMENT_EXPIRY_SECONDS ?? 900),
  /** [MOCK] delay between "Bayar" on the payment page and the simulated order.paid webhook. */
  mockWebhookDelayMs: Number(process.env.NEXT_PUBLIC_MOCK_WEBHOOK_DELAY_MS ?? 4000),
} as const;

export const isMock = config.apiMode === "mock";
