import { mockDemo, mockGateway } from "@/mocks/handlers";

// [SIMULATED] Demo-only. These replace external actors (Xendit checkout page, workshop
// partner app, Bengkelin admin, engine scheduler). Never wire these to a real backend.
export const gatewaySimulator = mockGateway;
export const demoService = mockDemo;
