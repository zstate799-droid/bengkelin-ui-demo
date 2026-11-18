import { ApiError, apiRequest } from "@/lib/api/client";
import { isMock } from "@/lib/config";
import { mockDemo, mockGateway } from "@/mocks/handlers";

/**
 * [SIMULATED] Demo-only controls for external actors (Xendit, workshop partner app,
 * Bengkelin admin, engine scheduler).
 *
 * Real mode supports only what the Payment Engine allows us to trigger:
 * workshop start/complete (engine /complete) and dispute resolution (engine /disputes/resolve).
 * Payment outcomes then come from the real Xendit checkout page.
 */
export interface DemoService {
  /** Which actions this mode supports (the demo panel hides the rest). */
  supports: Set<DemoAction>;
  markPaid(id: string): Promise<void>;
  markFailed(id: string): Promise<void>;
  expire(id: string): Promise<void>;
  startWork(id: string): Promise<void>;
  completeWork(id: string): Promise<void>;
  skipHold(id: string): Promise<void>;
  resolveDispute(id: string, resolution: "RELEASE" | "REFUND"): Promise<void>;
  reset(): Promise<void>;
}

export type DemoAction = "markPaid" | "markFailed" | "expire" | "startWork" | "completeWork" | "skipHold" | "resolveDispute" | "reset";

const unsupported = async () => {
  throw new ApiError(400, "NOT_AVAILABLE", "Tidak tersedia di mode API asli");
};
const action = (id: string, name: string) =>
  apiRequest<void>(`/api/demo/bookings/${encodeURIComponent(id)}/${name}`, { method: "POST" });

const realDemo: DemoService = {
  supports: new Set<DemoAction>(["startWork", "completeWork", "resolveDispute", "reset"]),
  markPaid: unsupported,
  markFailed: unsupported,
  expire: unsupported,
  skipHold: unsupported,
  startWork: (id) => action(id, "start"),
  completeWork: (id) => action(id, "complete"),
  resolveDispute: (id, r) => action(id, r === "RELEASE" ? "resolve-release" : "resolve-refund"),
  reset: () => apiRequest<void>("/api/demo/reset", { method: "POST" }),
};

const mockDemoService: DemoService = {
  supports: new Set<DemoAction>(["markPaid", "markFailed", "expire", "startWork", "completeWork", "skipHold", "resolveDispute", "reset"]),
  ...mockDemo,
};

export const demoService: DemoService = isMock ? mockDemoService : realDemo;

/** Mock-only stand-in for the Xendit checkout page (app/bayar). */
export const gatewaySimulator = mockGateway;
