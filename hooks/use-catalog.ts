"use client";

import { useQuery } from "@tanstack/react-query";
import { catalogService } from "@/services/catalog-service";
import type { WorkshopFilter } from "@/types";

export const useCategories = () =>
  useQuery({ queryKey: ["categories"], queryFn: () => catalogService.listCategories(), staleTime: Infinity });

export const useWorkshops = (filter: WorkshopFilter = {}) =>
  useQuery({ queryKey: ["workshops", filter], queryFn: () => catalogService.listWorkshops(filter) });

export const useWorkshop = (id: string | undefined) =>
  useQuery({ queryKey: ["workshop", id], queryFn: () => catalogService.getWorkshop(id!), enabled: !!id });
