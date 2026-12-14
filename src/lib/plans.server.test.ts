import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "./settings";

vi.mock("./settings.server", () => ({
  loadSettings: async () => DEFAULT_SETTINGS,
}));

import { loadRemotePlans } from "./plans.server";

afterEach(() => vi.unstubAllGlobals());

describe("plans synced from the app", () => {
  it("shows call limits only for a plan that has calls", async () => {
    const limits = { max_agents: 10, max_call_minutes_per_month: 0, max_concurrent_calls: 0 };
    const plan = (slug: string, entitlements: Record<string, unknown>, own = limits) => ({
      slug,
      name: slug,
      sort_order: 1,
      prices: { IRR: { monthly: 10_000_000, yearly: 100_000_000 } },
      entitlements,
      limits: own,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          plans: [
            plan("pro", { voice_video: false, voice: false, video: false }),
            plan(
              "business",
              { voice_video: true, voice: true, video: true },
              { max_agents: -1, max_call_minutes_per_month: -1, max_concurrent_calls: -1 },
            ),
          ],
        }),
      })),
    );
    const result = await loadRemotePlans();
    const labels = (slug: string) =>
      result?.plans.find((p) => p.slug === slug)?.limits.map((l) => l.label) ?? [];
    expect(labels("pro")).toEqual(["تعداد اپراتور"]);
    expect(labels("business")).toEqual(["تعداد اپراتور", "دقیقه تماس ماهانه", "تماس هم‌زمان"]);
    const row = (label: string) => result?.comparison.rows.find((r) => r.label === label);
    expect(row("دقیقه تماس ماهانه")?.values).toEqual(["—", "نامحدود"]);
    expect(row("تماس هم‌زمان")?.values).toEqual(["—", "نامحدود"]);
  });

  it("drops the call limit rows from the comparison when no plan has calls", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          plans: [
            {
              slug: "startup",
              name: "Startup",
              sort_order: 1,
              prices: { IRR: { monthly: 4_000_000, yearly: 40_000_000 } },
              entitlements: { voice_video: false },
              limits: { max_agents: 3, max_call_minutes_per_month: 0, max_concurrent_calls: 0 },
            },
          ],
        }),
      })),
    );
    const result = await loadRemotePlans();
    const labels = result?.comparison.rows.map((r) => r.label) ?? [];
    expect(labels).not.toContain("دقیقه تماس ماهانه");
    expect(labels).not.toContain("تماس هم‌زمان");
  });

  it("shows calls as one item on the card and one row in the comparison, never three", async () => {
    const plan = (slug: string, entitlements: Record<string, unknown>) => ({
      slug,
      name: slug,
      sort_order: 1,
      prices: { IRR: { monthly: 10_000_000, yearly: 100_000_000 } },
      entitlements,
      limits: {},
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          plans: [
            plan("both", { voice_video: true, voice: true, video: true }),
            plan("voice-only", { voice_video: true, voice: true, video: false }),
            plan("video-only", { voice_video: true, voice: false, video: true }),
            plan("channels-off", { voice_video: true, voice: false, video: false }),
            plan("no-module", { voice_video: false, voice: true, video: true }),
          ],
        }),
      })),
    );
    const result = await loadRemotePlans();
    const calls = (slug: string) =>
      result?.plans.find((p) => p.slug === slug)?.features.filter((f) => f.includes("تماس")) ?? [];
    expect(calls("both")).toEqual(["تماس صوتی و تصویری"]);
    expect(calls("voice-only")).toEqual(["تماس صوتی"]);
    expect(calls("video-only")).toEqual(["تماس تصویری"]);
    expect(calls("channels-off")).toEqual([]);
    expect(calls("no-module")).toEqual([]);
    const labels = result?.comparison.rows.map((row) => row.label) ?? [];
    expect(labels).not.toContain("تماس صوتی");
    expect(labels).not.toContain("تماس تصویری");
    const callRow = result?.comparison.rows.find((row) => row.label === "تماس صوتی و تصویری");
    expect(callRow?.values).toEqual([true, true, true, false, false]);
  });

  it("lists only real features, converts USD cents and keeps the billing currency", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          plans: [
            {
              slug: "pro",
              name: "Pro",
              sort_order: 1,
              default_currency: "irr",
              prices: {
                IRR: { monthly: 15_000_000, yearly: 150_000_000 },
                USD: { monthly: 2900, yearly: 29000 },
              },
              // Keys the app registry treats as no-ops must never be advertised.
              entitlements: {
                sso: true,
                api_access: true,
                email_campaigns: true,
                ai_assistant: true,
                voice_video: true,
                knowledge_base: false,
              },
              limits: { max_agents: 10, data_retention_days: 90, ai_credits_per_month: 5000 },
            },
          ],
        }),
      })),
    );
    const result = await loadRemotePlans();
    const plan = result?.plans[0];
    expect(plan?.monthly).toBe(1_500_000);
    expect(plan?.usdMonthly).toBe(29);
    expect(plan?.usdYearly).toBe(290);
    expect(plan?.defaultCurrency).toBe("IRR");
    expect(plan?.features).toContain("دستیار هوش مصنوعی");
    expect(plan?.features).toContain("تماس صوتی و تصویری");
    // Absent keys use the app's defaults: the chat widget and contacts are on.
    expect(plan?.features).toContain("ابزارک چت سایت");
    expect(plan?.features).toContain("مدیریت مخاطبین");
    // Explicitly off stays off.
    expect(plan?.features).not.toContain("پایگاه دانش");
    for (const label of ["ورود یکپارچه (SSO)", "دسترسی API", "کمپین ایمیلی"])
      expect(plan?.features).not.toContain(label);
    expect(plan?.limits.map((l) => l.label)).toEqual(["تعداد اپراتور"]);
    expect(result?.comparison.rows.some((row) => row.label === "دسترسی API")).toBe(false);
  });

  it("never lists Bale (RESPOK-only exclusion), even when the API sends bale: true", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          plans: [
            { slug: "free", name: "Free", sort_order: 0, is_free: true, entitlements: {} },
            {
              slug: "pro",
              name: "Startup",
              sort_order: 1,
              entitlements: { telegram: true, bale: true },
            },
          ],
        }),
      })),
    );
    const result = await loadRemotePlans();
    expect(result?.plans[1]?.features).toContain("تلگرام");
    const labels = [
      ...(result?.plans.flatMap((plan) => plan.features) ?? []),
      ...(result?.comparison.rows.map((row) => row.label) ?? []),
      ...Object.values(result?.comparisons ?? {}).flatMap((table) =>
        table.rows.map((row) => row.label),
      ),
    ];
    expect(labels).toContain("تلگرام");
    expect(labels).not.toContain("بله");
    expect(labels.join(" ")).not.toMatch(/bale/i);
  });

  it("shows storage in megabytes from storage_mb and ignores the old storage_gb", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          plans: [
            {
              slug: "free",
              name: "Free",
              sort_order: 0,
              is_free: true,
              limits: { storage_mb: 0, storage_gb: 0 },
            },
            {
              slug: "trial",
              name: "Trial",
              sort_order: 1,
              limits: { storage_mb: 1024, storage_gb: 1 },
            },
            { slug: "max", name: "Max", sort_order: 2, limits: { storage_mb: -1, storage_gb: -1 } },
          ],
        }),
      })),
    );
    const result = await loadRemotePlans();
    const labels = (result?.plans ?? []).flatMap((p) => p.limits.map((l) => l.label));
    expect(labels.every((label) => !label.includes("گیگابایت"))).toBe(true);
    expect(result?.plans[1]?.limits).toEqual([
      { label: "فضای ذخیره‌سازی (مگابایت)", value: "۱٬۰۲۴" },
    ]);
    const row = result?.comparison.rows.find((r) => r.label === "فضای ذخیره‌سازی (مگابایت)");
    expect(row?.values).toEqual(["۰", "۱٬۰۲۴", "نامحدود"]);
  });
});

const stubPlans = (plans: Record<string, unknown>[]) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, json: async () => ({ plans }) })),
  );

describe("pricing tabs and the popular badge", () => {
  it("reads pricing_group: missing or unknown values land in human", async () => {
    stubPlans([
      { slug: "a", name: "A", sort_order: 0 },
      { slug: "b", name: "B", sort_order: 1, pricing_group: "human_ai" },
      { slug: "c", name: "C", sort_order: 2, pricing_group: "robots" },
      { slug: "d", name: "D", sort_order: 3, pricing_group: "human" },
    ]);
    const result = await loadRemotePlans();
    expect(result?.plans.map((p) => [p.slug, p.group])).toEqual([
      ["a", "human"],
      ["b", "human_ai"],
      ["c", "human"],
      ["d", "human"],
    ]);
  });

  it("uses is_popular exactly when the app sends it (several plans may be popular)", async () => {
    stubPlans([
      { slug: "a", name: "A", sort_order: 0, is_popular: true },
      { slug: "b", name: "B", sort_order: 1, is_popular: false },
      { slug: "c", name: "C", sort_order: 2 },
      { slug: "d", name: "D", sort_order: 3, is_popular: true, pricing_group: "human_ai" },
    ]);
    const result = await loadRemotePlans();
    expect(result?.plans.map((p) => p.popular)).toEqual([true, false, false, true]);
  });

  it("is_popular false everywhere means no badge at all", async () => {
    stubPlans(
      ["a", "b", "c"].map((slug, i) => ({ slug, name: slug, sort_order: i, is_popular: false })),
    );
    const result = await loadRemotePlans();
    expect(result?.plans.some((p) => p.popular)).toBe(false);
  });

  it("older API without is_popular: the middle plan of each tab with 3+ plans", async () => {
    stubPlans([
      { slug: "h1", name: "H1", sort_order: 0 },
      { slug: "ai1", name: "AI1", sort_order: 1, pricing_group: "human_ai" },
      { slug: "h2", name: "H2", sort_order: 2 },
      { slug: "ai2", name: "AI2", sort_order: 3, pricing_group: "human_ai" },
      { slug: "h3", name: "H3", sort_order: 4 },
    ]);
    const result = await loadRemotePlans();
    const popular = result?.plans.filter((p) => p.popular).map((p) => p.slug);
    // human has three plans (h2 is its middle one); human_ai has only two → no badge there.
    expect(popular).toEqual(["h2"]);
  });

  it("builds one comparison table per tab", async () => {
    stubPlans([
      { slug: "h", name: "H", sort_order: 0, limits: { max_agents: 1 } },
      {
        slug: "ai",
        name: "AI",
        sort_order: 1,
        pricing_group: "human_ai",
        limits: { max_agents: 5, max_contacts: 100 },
      },
    ]);
    const result = await loadRemotePlans();
    expect(result?.comparison.plans).toEqual(["H", "AI"]);
    expect(result?.comparisons?.human.plans).toEqual(["H"]);
    expect(result?.comparisons?.human_ai.plans).toEqual(["AI"]);
    const agents = result?.comparisons?.human_ai.rows.find((r) => r.label === "تعداد اپراتور");
    expect(agents?.values).toEqual(["۵"]);
    // A limit no plan of the tab defines is left out of that tab's table.
    expect(result?.comparisons?.human.rows.some((r) => r.label === "تعداد مخاطب")).toBe(false);
  });
});

const stubBody = (body: Record<string, unknown>) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, json: async () => body })),
  );

describe("the sign-up free trial and unlimited operators", () => {
  const plans = [
    { slug: "a", name: "A", sort_order: 0, limits: { max_agents: 3 } },
    { slug: "b", name: "B", sort_order: 1, pricing_group: "human_ai", limits: { max_agents: -1 } },
    { slug: "c", name: "C", sort_order: 2 },
  ];

  it("passes signup_trial_days on with the plans", async () => {
    stubBody({ plans, signup_trial_days: 14 });
    const result = await loadRemotePlans();
    expect(result?.signupTrialDays).toBe(14);
    expect(result?.plans).toHaveLength(3);
  });

  it("reads a missing, null, zero, negative or non-numeric value as no trial", async () => {
    for (const value of [undefined, null, 0, -1, "14", "x", true]) {
      stubBody(value === undefined ? { plans } : { plans, signup_trial_days: value });
      const result = await loadRemotePlans();
      expect(result?.signupTrialDays, String(value)).toBeNull();
      expect(result?.plans).toHaveLength(3);
    }
  });

  it("marks a plan whose max_agents is negative as unlimited operators", async () => {
    stubBody({ plans });
    const result = await loadRemotePlans();
    expect(result?.plans.map((p) => p.unlimitedOperators)).toEqual([false, true, false]);
  });

  it("passes a zero or positive max_agents on as the operator cap, else null", async () => {
    stubBody({
      plans: [
        ...plans,
        { slug: "d", name: "D", sort_order: 3, limits: { max_agents: "10" } },
        { slug: "e", name: "E", sort_order: 4, limits: { max_agents: 0 } },
        { slug: "f", name: "F", sort_order: 5, limits: { max_agents: "lots" } },
        { slug: "g", name: "G", sort_order: 6, limits: { max_agents: true } },
      ],
    });
    const result = await loadRemotePlans();
    expect(result?.plans.map((p) => p.maxOperators)).toEqual([3, null, null, 10, 0, null, null]);
  });
});

describe("the monthly AI credit (ai_credit)", () => {
  it("reads irr as Toman, keeps usd and conversations, and leaves ai_credits_per_month hidden", async () => {
    stubPlans([
      { slug: "free", name: "Free", sort_order: 0, is_free: true, ai_credit: null },
      {
        slug: "startup-ai",
        name: "Startup AI",
        sort_order: 1,
        pricing_group: "human_ai",
        limits: { max_agents: 2, ai_credits_per_month: 5000 },
        ai_credit: { irr: 1_500_000, usd: 2.04, conversations: 300 },
      },
      {
        slug: "pro-ai",
        name: "Pro AI",
        sort_order: 2,
        pricing_group: "human_ai",
        ai_credit: { irr: 5_000_000, usd: null, conversations: 1000 },
      },
      // Older API without the field.
      { slug: "h", name: "H", sort_order: 3 },
    ]);
    const result = await loadRemotePlans();
    expect(result?.plans.map((p) => p.aiCredit)).toEqual([
      null,
      { toman: 150_000, usd: 2.04, conversations: 300 },
      { toman: 500_000, usd: null, conversations: 1000 },
      null,
    ]);
    // The page builds the row in its own currency; the legacy limit stays hidden everywhere.
    const labels = [
      ...(result?.plans.flatMap((p) => p.limits.map((l) => l.label)) ?? []),
      ...(result?.comparison.rows.map((r) => r.label) ?? []),
      ...Object.values(result?.comparisons ?? {}).flatMap((t) => t.rows.map((r) => r.label)),
    ];
    expect(labels).not.toContain("اعتبار هوش مصنوعی ماهانه");
  });

  it("reads a missing, zero or broken irr as no credit, and a broken usd or estimate as null", async () => {
    stubPlans([
      { slug: "a", name: "A", sort_order: 0, ai_credit: { irr: 0, usd: 0, conversations: 0 } },
      { slug: "b", name: "B", sort_order: 1, ai_credit: { usd: 2, conversations: 300 } },
      { slug: "c", name: "C", sort_order: 2, ai_credit: "1500000" },
      {
        slug: "d",
        name: "D",
        sort_order: 3,
        ai_credit: { irr: 4_500_000, usd: "x", conversations: -5 },
      },
    ]);
    const result = await loadRemotePlans();
    expect(result?.plans.map((p) => p.aiCredit)).toEqual([
      null,
      null,
      null,
      { toman: 450_000, usd: null, conversations: null },
    ]);
  });
});
