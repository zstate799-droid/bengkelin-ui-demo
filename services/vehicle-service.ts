import type { CreateVehicleInput, Vehicle } from "@/types";
import { apiRequest } from "@/lib/api/client";
import { isMock } from "@/lib/config";
import { mockVehicles } from "@/mocks/handlers";

export interface VehicleService {
  list(): Promise<Vehicle[]>;
  create(input: CreateVehicleInput): Promise<Vehicle>;
  remove(id: string): Promise<void>;
}

// [REAL API] app/api/vehicles
const realVehicles: VehicleService = {
  list: () => apiRequest("/api/vehicles"),
  create: (input) => apiRequest("/api/vehicles", { method: "POST", body: input }),
  remove: (id) => apiRequest(`/api/vehicles/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

export const vehicleService: VehicleService = isMock ? mockVehicles : realVehicles;
