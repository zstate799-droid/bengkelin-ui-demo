import type { ServiceCategory, Workshop, WorkshopDetail, WorkshopFilter } from "@/types";
import { mockCatalog } from "@/mocks/handlers";

export interface CatalogService {
  listCategories(): Promise<ServiceCategory[]>;
  listWorkshops(filter?: WorkshopFilter): Promise<Workshop[]>;
  getWorkshop(id: string): Promise<WorkshopDetail>;
}

// [MOCK] No Bengkelin catalog API exists yet.
// TODO(BACKEND): Replace with real endpoints, e.g. GET /workshops?q=&category=&vehicle_type=,
// GET /workshops/{id}, GET /service-categories (proposed — see docs/DEMO_API_STATUS.md).
export const catalogService: CatalogService = mockCatalog;
