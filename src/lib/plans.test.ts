import { describe, expect, it } from "vitest";
import {
  biggerPlanInOtherTab,
  comparisonForGroup,
  parseSignupTrialDays,
  planShownMonthlyPrice,
  type PricingGroup,
  type PublicPlan,
  type RemotePlans,
} from "./plans";

function plan(slug: string, group: PricingGroup): PublicPlan {
  return {
    slug,
    name: slug,
    description: "",
    isFree: false,
    monthly: 1,
    yearly: 10,
    features: [],
    limits: [],
    popular: false,
    group,
  };
}

const plans = [plan("a", "human"), plan("b", "human_ai"), plan("c", "human")];
const comparison = {
  plans: ["a", "b", "c"],
  rows: [{ label: "Operators", values: ["1", "2", "3"] }],
};

describe("comparisonForGroup", () => {
  it("uses the tab's own table when it matches the tab's plans", () => {
    const own = { plans: ["a", "c"], rows: [{ label: "X", values: [true, false] }] };
    const remote: RemotePlans = {
      plans,
      comparison,
      comparisons: { human: own, human_ai: { plans: ["b"], rows: [] } },
    };
    expect(comparisonForGroup(remote, "human")).toBe(own);
  });

  it("slices the shared table for older data without per-tab tables", () => {
    const remote: RemotePlans = { plans, comparison };
    expect(comparisonForGroup(remote, "human")).toEqual({
      plans: ["a", "c"],
      rows: [{ label: "Operators", values: ["1", "3"] }],
    });
    expect(comparisonForGroup(remote, "human_ai")).toEqual({
      plans: ["b"],
      rows: [{ label: "Operators", values: ["2"] }],
    });
  });
});

describe("parseSignupTrialDays", () => {
  it("keeps only a finite positive number of days", () => {
    expect(parseSignupTrialDays(14)).toBe(14);
    expect(parseSignupTrialDays(7.9)).toBe(7);
    for (const value of [null, undefined, 0, -3, 0.5, "14", Number.NaN, Infinity, {}])
      expect(parseSignupTrialDays(value), String(value)).toBeNull();
  });
});

describe("planShownMonthlyPrice", () => {
  const prices = {
    isFree: false,
    monthly: 1_450_000,
    yearly: null,
    usdMonthly: null,
    usdYearly: 290,
  };
  it("reads the shown currency only: monthly, else yearly / 12; free 0; none Infinity", () => {
    expect(planShownMonthlyPrice(prices, "IRR")).toBe(1_450_000);
    expect(planShownMonthlyPrice(prices, "USD")).toBeCloseTo(290 / 12);
    expect(planShownMonthlyPrice({ ...prices, usdYearly: null }, "USD")).toBe(Infinity);
    expect(planShownMonthlyPrice({ ...prices, isFree: true }, "USD")).toBe(0);
  });
});

describe("biggerPlanInOtherTab", () => {
  const p = (slug: string, group: PricingGroup, comparePrice: number) => ({
    slug,
    group,
    comparePrice,
  });
  it("picks the priciest Human + AI plan above every Human plan, by price and tab only", () => {
    const pick = biggerPlanInOtherTab([
      p("business", "human", 50),
      p("a", "human_ai", 90),
      p("b", "human_ai", 120),
      p("c", "human_ai", 40),
    ]);
    expect(pick?.slug).toBe("b");
  });
  it("finds nothing when no Human + AI plan costs more, or a tab is empty", () => {
    expect(biggerPlanInOtherTab([p("h", "human", 100), p("a", "human_ai", 100)])).toBeUndefined();
    expect(biggerPlanInOtherTab([p("a", "human_ai", 100)])).toBeUndefined();
    expect(biggerPlanInOtherTab([p("h", "human", 100)])).toBeUndefined();
  });
});
