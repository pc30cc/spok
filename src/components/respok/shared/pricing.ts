import { useState, type KeyboardEvent } from "react";
import { useCurrentPlanSlug } from "@/lib/useCurrentPlan";
import {
  PRICING_GROUPS,
  PRICING_GROUP_LABELS_EN,
  parseDefaultTab,
  parsePricingGroup,
  planCtaState,
  tabFromParam,
  tabToParam,
  type PlansComparison,
  type PricingGroup,
  type PublicPlan,
} from "@/lib/plans";
import type { PricingPageData } from "../types";
import { STATIC_COMPARISON, STATIC_PLANS } from "../content/pricing";
import { useRespok } from "./context";
import { isAllowedText } from "./gating";
import { useRespokAuth } from "./auth";

export type BillingPeriod = "monthly" | "yearly";

export interface RespokPrice {
  kind: "free" | "amount" | "contact";
  /** "$29" or "490,000" — empty for free/contact. */
  amount: string;
  /** "/ month", "Toman / month" … */
  unit: string;
  /** e.g. "Billed $348 yearly". */
  note: string;
}

export interface RespokPlan {
  slug: string;
  name: string;
  description: string;
  popular: boolean;
  price: RespokPrice;
  limits: { label: string; value: string }[];
  features: string[];
  cta: {
    label: string;
    href: string;
    /** current: the visitor's plan · blocked: not available for them · upgrade · normal */
    state: "current" | "blocked" | "upgrade" | "normal";
    /** Draw this plan's button as the primary one. */
    primary: boolean;
  };
}

export interface RespokComparison {
  columns: string[];
  rows: { label: string; values: (string | boolean)[] }[];
}

/** One pricing tab ("Human support" / "Human + AI") with its own plans and comparison. */
export interface RespokPlanTab {
  key: PricingGroup;
  label: string;
  /** DOM ids of the tab button and its panel (aria-controls / aria-labelledby). */
  tabId: string;
  panelId: string;
  plans: RespokPlan[];
  comparison: RespokComparison;
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usdCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
/** "$29" for whole dollars, "$82.50" otherwise. */
function formatUsd(n: number): string {
  return Number.isInteger(n) ? usd.format(n) : usdCents.format(n);
}
const plain = new Intl.NumberFormat("en-US");

function priceOf(plan: PublicPlan, period: BillingPeriod, currency: "USD" | "Toman"): RespokPrice {
  if (plan.isFree) return { kind: "free", amount: "Free", unit: "", note: "" };
  const monthly = currency === "USD" ? plan.usdMonthly : plan.monthly;
  const yearly = currency === "USD" ? plan.usdYearly : plan.yearly;
  const total = period === "yearly" ? yearly : monthly;
  if (!total) return { kind: "contact", amount: "Let's talk", unit: "", note: "" };
  const perMonth = period === "yearly" ? total / 12 : total;
  const format = (n: number) => (currency === "USD" ? formatUsd(n) : plain.format(Math.round(n)));
  return {
    kind: "amount",
    amount: format(perMonth),
    unit: currency === "USD" ? "/ month" : "Toman / month",
    note:
      period === "yearly"
        ? `Billed ${format(total)}${currency === "USD" ? "" : " Toman"} yearly`
        : "",
  };
}

function staticPrice(plan: (typeof STATIC_PLANS)[number], period: BillingPeriod): RespokPrice {
  if (plan.usd === null) return { kind: "contact", amount: "Let's talk", unit: "", note: "" };
  if (plan.usd.monthly === 0) return { kind: "free", amount: "Free", unit: "", note: "" };
  const total = period === "yearly" ? plan.usd.yearly : plan.usd.monthly;
  return {
    kind: "amount",
    amount: formatUsd(period === "yearly" ? total / 12 : total),
    unit: "/ month",
    note: period === "yearly" ? `Billed ${formatUsd(total)} yearly` : "",
  };
}

/**
 * Monthly price used to compare a plan with the visitor's current plan: free = 0, no price
 * (contact sales) = Infinity. Plans live in two tabs, so their list position says nothing.
 */
function sortPriceOf(plan: PublicPlan, currency: "USD" | "Toman"): number {
  if (plan.isFree) return 0;
  const monthly = currency === "USD" ? plan.usdMonthly : plan.monthly;
  const yearly = currency === "USD" ? plan.usdYearly : plan.yearly;
  return monthly || (yearly ? yearly / 12 : Infinity);
}

function yearlySaving(remote: PublicPlan[] | null): string {
  if (!remote) {
    const savings = STATIC_PLANS.filter((p) => p.usd && p.usd.monthly > 0).map(
      (p) =>
        1 -
        (p.usd as { yearly: number; monthly: number }).yearly /
          ((p.usd as { monthly: number }).monthly * 12),
    );
    const best = Math.round(Math.max(0, ...savings) * 100);
    return best > 0 ? `Save up to ${best}%` : "";
  }
  const savings = remote
    .filter((p) => p.usdMonthly && p.usdYearly)
    .map((p) => 1 - (p.usdYearly as number) / ((p.usdMonthly as number) * 12));
  const best = Math.round(Math.max(0, ...savings) * 100);
  return best > 0 ? `Save up to ${best}%` : "";
}

/** ?plans= value for each tab and the tab ids used by both templates. */
const TAB_IDS: Record<PricingGroup, { tabId: string; panelId: string }> = {
  human: { tabId: "plans-tab-human", panelId: "plans-panel-human" },
  human_ai: { tabId: "plans-tab-ai", panelId: "plans-panel-ai" },
};

/**
 * Puts ?plans= in the address bar without a navigation. History.prototype is used on purpose:
 * the router wraps window.history.replaceState and would reload the route (and its data).
 */
function writeTabParam(group: PricingGroup) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("plans", tabToParam(group));
    History.prototype.replaceState.call(window.history, window.history.state, "", url.toString());
  } catch {
    // No history API (old browser, sandbox): the tab still changes.
  }
}

type PlanDraft = Omit<RespokPlan, "cta"> & {
  /** Tab of a plan synced from the app; the built-in plans have none. */
  group?: PricingGroup | undefined;
  sortPrice: number;
};

/**
 * Plans for the English pricing page: the plans synced from the app when available
 * (US-dollar prices when the app provides them, otherwise the app's Toman prices),
 * or the site's built-in plans. Call/AI features follow the admin switches.
 *
 * Plans from the app sit in two tabs, "Human support" and "Human + AI" (pricing_group in
 * the app). Tabs are shown only when both have a visible plan; with AI switched off the
 * "Human + AI" plans are hidden entirely. The first tab shown is ?plans=human|ai, else
 * settings.plans.defaultTab.
 */
export function usePricingModel(data: PricingPageData) {
  const { settings, t, callEnabled, aiEnabled } = useRespok();
  const auth = useRespokAuth();
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const [activeTab, setActiveTab] = useState<PricingGroup>(
    () => tabFromParam(data.plansTab) ?? parseDefaultTab(settings.plans?.defaultTab),
  );
  const showYearly = settings.plans?.showYearly === true;
  const activePeriod: BillingPeriod = showYearly ? period : "monthly";
  const currentSlug = useCurrentPlanSlug(settings.plans?.apiUrl || "");
  const flags = { callEnabled, aiEnabled };
  const keep = (...texts: string[]) => isAllowedText(flags, ...texts);

  const remoteAll = (data.remotePlans?.plans ?? []).map((plan) => ({
    ...plan,
    group: parsePricingGroup(plan.group),
  }));
  // AI switched off: the "Human + AI" plans (and their tab) are not shown at all.
  const remoteVisible = remoteAll.filter((plan) => aiEnabled || plan.group !== "human_ai");
  const fromApp = remoteVisible.length > 0;
  const remote = fromApp ? remoteVisible : null;
  // The English site shows US dollars whenever the app provides USD prices for every
  // paid plan (Super Admin → Plans); otherwise it falls back to the app's Toman prices.
  const paid = (remote ?? []).filter((p) => !p.isFree && (p.monthly || p.usdMonthly));
  const currency: "USD" | "Toman" =
    paid.length === 0 || paid.every((p) => !!p.usdMonthly) ? "USD" : "Toman";

  const fromRemote = (plan: PublicPlan & { group: PricingGroup }): PlanDraft => ({
    slug: plan.slug,
    name: plan.nameEn || t(plan.name),
    description: plan.descriptionEn || t(plan.description),
    popular: plan.popular,
    price: priceOf(plan, activePeriod, currency),
    limits: plan.limits
      .filter((limit) => keep(limit.label, t(limit.label)))
      .map((limit) => ({ label: t(limit.label), value: t(limit.value) })),
    features: plan.features
      .filter((feature) => keep(feature, t(feature)))
      .map((feature) => t(feature)),
    group: plan.group,
    sortPrice: sortPriceOf(plan, currency),
  });

  const base: PlanDraft[] = remote
    ? remote.map(fromRemote)
    : STATIC_PLANS.map((plan) => ({
        slug: plan.slug,
        name: plan.name,
        description: plan.description,
        popular: plan.popular,
        price: staticPrice(plan, activePeriod),
        limits: plan.limits.filter((limit) => keep(limit.label)),
        features: plan.features
          .filter((feature) => !feature.needs || flags[`${feature.needs}Enabled`])
          .map((feature) => feature.text),
        sortPrice: plan.usd === null ? Infinity : plan.usd.monthly,
      }));

  // The visitor's plan is looked up among all synced plans, even one in a hidden tab, so
  // the other plans still compare against its price. It never switches the open tab.
  const current = currentSlug
    ? remote
      ? remoteAll.filter((plan) => plan.slug === currentSlug).map(fromRemote)[0]
      : base.find((plan) => plan.slug === currentSlug)
    : undefined;
  const loggedIn = !!current;
  const allPlans: (RespokPlan & { group?: PricingGroup | undefined })[] = base.map(
    ({ sortPrice, ...plan }) => {
      const state = planCtaState({ slug: plan.slug, sortPrice }, current);
      const contactSales = plan.slug === "enterprise" || plan.price.kind === "contact";
      return {
        ...plan,
        cta:
          state === "current"
            ? { label: "Your current plan", href: "", state: "current", primary: false }
            : state === "blocked"
              ? { label: "Not available", href: "", state: "blocked", primary: false }
              : state === "upgrade"
                ? {
                    label: "Upgrade plan",
                    href: settings.auth.panelUrl || auth.ctaUrl,
                    state: "upgrade",
                    primary: true,
                  }
                : {
                    label: contactSales
                      ? "Contact sales"
                      : plan.price.kind === "free"
                        ? "Get started"
                        : "Start free",
                    href: contactSales ? "/contact" : auth.ctaUrl,
                    state: "normal",
                    primary: !loggedIn && plan.popular,
                  },
      };
    },
  );

  /** Comparison table of one tab's plans (the app sends one per tab; older data is sliced). */
  const comparisonOf = (group: PricingGroup): RespokComparison => {
    const synced = data.remotePlans as NonNullable<PricingPageData["remotePlans"]>;
    const members = remoteAll.filter((plan) => plan.group === group);
    let source: PlansComparison | undefined = synced.comparisons?.[group];
    if (!source || source.plans.length !== members.length) {
      const indexes = remoteAll.flatMap((plan, i) => (plan.group === group ? [i] : []));
      source = {
        plans: indexes.map((i) => remoteAll[i]?.name ?? ""),
        rows: synced.comparison.rows.map((row) => ({
          label: row.label,
          values: indexes.map((i) => row.values[i] ?? false),
        })),
      };
    }
    return {
      columns: members.map((p) => p.nameEn || t(p.name)),
      rows: source.rows
        .filter((row) => keep(row.label, t(row.label)))
        .map((row) => ({
          label: t(row.label),
          values: row.values.map((v) => (typeof v === "string" ? t(v) : v)),
        })),
    };
  };

  const groups = remote
    ? PRICING_GROUPS.filter((group) => allPlans.some((plan) => plan.group === group))
    : [];
  const tabs: RespokPlanTab[] =
    groups.length === PRICING_GROUPS.length
      ? groups.map((group) => ({
          key: group,
          label: PRICING_GROUP_LABELS_EN[group],
          ...TAB_IDS[group],
          plans: allPlans.filter((plan) => plan.group === group),
          comparison: comparisonOf(group),
        }))
      : [];
  const active = tabs.find((tab) => tab.key === activeTab) ?? tabs[0];

  const comparison: RespokComparison = active
    ? active.comparison
    : remote && groups[0]
      ? comparisonOf(groups[0])
      : {
          columns: STATIC_COMPARISON.columns,
          rows: STATIC_COMPARISON.rows.filter((row) => !row.needs || flags[`${row.needs}Enabled`]),
        };

  const selectTab = (group: PricingGroup) => {
    setActiveTab(group);
    writeTabParam(group);
  };

  /** Arrow keys (mirrored in RTL), Home and End move between the tabs and select them. */
  const onTabKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (tabs.length === 0 || !active) return;
    const index = tabs.indexOf(active);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const previous = rtl ? "ArrowRight" : "ArrowLeft";
    let target: number;
    if (event.key === next) target = (index + 1) % tabs.length;
    else if (event.key === previous) target = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = tabs.length - 1;
    else return;
    event.preventDefault();
    const tab = tabs[target];
    if (!tab) return;
    selectTab(tab.key);
    document.getElementById(tab.tabId)?.focus();
  };

  return {
    /** The open tab's plans, or every plan when there are no tabs. */
    plans: active ? active.plans : allPlans,
    /** Every plan shown on the page (both tabs), e.g. for structured data. */
    allPlans: allPlans as RespokPlan[],
    comparison,
    /** Both tabs when the page is split, otherwise empty (one plain list). */
    tabs,
    activeTab: active?.key,
    selectTab,
    onTabKeyDown,
    currency,
    showYearly,
    period: activePeriod,
    setPeriod,
    /** "Save 20%" style label for the yearly toggle, from the real prices. */
    yearlyBadge: yearlySaving(remote),
  };
}
