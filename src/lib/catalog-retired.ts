import type { CatalogType } from "./catalog.functions";

/**
 * Product and solution pages that were taken down (owner, 2026-12-25: only what the app really
 * does). An old address goes to its section's list. Used only when no published item has that
 * slug, so creating the same address again in the admin panel works.
 */
const RETIRED: Record<CatalogType, readonly string[]> = {
  solution: ["real-estate", "education", "saas", "services"],
  product: ["api"],
};

export function retiredCatalogPath(type: CatalogType, slug: string): string | null {
  if (!RETIRED[type].includes(slug)) return null;
  return type === "solution" ? "/solutions" : "/products";
}
