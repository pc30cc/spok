import { describe, expect, it } from "vitest";
import { CARD_LIMITS, pricingDisplay } from "./pricing-display";

const display = pricingDisplay((text) => text, "Monthly AI credit");

describe("pricing display", () => {
  it("lists only what a plan adds to the plan before it", () => {
    expect(display.cardFeatures(["a", "b", "c"], { name: "Free", features: ["a", "b"] })).toEqual({
      includes: "Free",
      features: ["c"],
    });
  });
  it("lists everything when the plan before it has something this one lacks", () => {
    expect(display.cardFeatures(["b", "c"], { name: "Free", features: ["a", "b"] })).toEqual({
      includes: undefined,
      features: ["b", "c"],
    });
  });
  it("shows six limits at most", () => {
    const limits = Array.from({ length: 9 }, (_, i) => ({ label: `l${i}`, value: "1" }));
    expect(display.cardLimits(limits)).toHaveLength(CARD_LIMITS);
  });
  it("drops rows no plan has and keeps unknown rows under More", () => {
    expect(
      display.sections([
        { label: "nobody", values: [false, false] },
        { label: "new thing", values: [false, true] },
      ]),
    ).toEqual([{ title: "More", rows: [{ label: "new thing", values: [false, true] }] }]);
  });
});
