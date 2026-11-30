import { describe, expect, it } from "vitest";
import { comparisonForGroup, type PricingGroup, type PublicPlan, type RemotePlans } from "./plans";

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
