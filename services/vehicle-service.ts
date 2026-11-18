import type { CreateVehicleInput, Vehicle } from "@/types";
import { mockVehicles } from "@/mocks/handlers";

export interface VehicleService {
  list(): Promise<Vehicle[]>;
  create(input: CreateVehicleInput): Promise<Vehicle>;
  remove(id: string): Promise<void>;
}

// [MOCK] TODO(BACKEND): Replace with GET/POST/DELETE /me/vehicles (proposed).
export const vehicleService: VehicleService = mockVehicles;
