"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { vehicleService } from "@/services/vehicle-service";
import type { CreateVehicleInput } from "@/types";

export const useVehicles = () => useQuery({ queryKey: ["vehicles"], queryFn: () => vehicleService.list() });

export function useCreateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateVehicleInput) => vehicleService.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vehicles"] }),
  });
}

export function useRemoveVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => vehicleService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vehicles"] }),
  });
}
