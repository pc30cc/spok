import { describe, expect, it } from "vitest";
import { retiredCatalogPath } from "./catalog-retired";

describe("retired catalog pages", () => {
  it("sends the old industry pages and the API page to their lists", () => {
    for (const slug of ["real-estate", "education", "saas", "services"])
      expect(retiredCatalogPath("solution", slug)).toBe("/solutions");
    expect(retiredCatalogPath("product", "api")).toBe("/products");
  });
  it("leaves every other address alone", () => {
    expect(retiredCatalogPath("solution", "ecommerce")).toBeFalsy();
    expect(retiredCatalogPath("product", "real-estate")).toBeFalsy();
  });
});
