import { useState, type KeyboardEvent } from "react";
import { useCurrentPlanSlug } from "@/lib/useCurrentPlan";
import {
  PRICING_GROUPS,
  PRICING_GROUP_LABELS_EN,
  aiCreditUsdShown,
  biggerPlanInOtherTab,
  comparisonForGroup,
  parseDefaultTab,
  parsePricingGroup,
  planCtaState,
  planOperatorCount,
  planShownMonthlyPrice,
  planSortPrice,
  tabFromParam,
  tabToParam,
  withAiCreditLimit,
  withComparisonLimitRow,
  type PricingGroup,
  type PublicPlan,
} from "@/lib/plans";
import type { PricingPageData } from "../types";
import { STATIC_COMPARISON, STATIC_PLANS } from "../content/pricing";
import { useRespok } from "./context";
import { isAllowedText, withoutBale } from "./gating";
import { useRespokAuth } from "./auth";
import { pricingDisplay, type ComparisonSection } from "./pricing-display";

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
  /** Name of the plan before it in the list, when `features` holds only what this one adds. */
  includes: string | undefined;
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
  /** The rows in titled groups (Capacity, AI, …). */
  sections: ComparisonSection[];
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

/**
 * Pointer from the "Human support" tab to a "Human + AI" plan only when that plan allows more
 * operators than every Human plan (the most operators, then the priciest). Chosen by operators
 * and tab only, never by slug; with the owner's lineup (Business is unlimited) it is hidden.
 */
export interface RespokUpsell {
  planName: string;
  unlimitedOperators: boolean;
  /** Label of the tab the plan is in ("Human + AI"). */
  tabLabel: string;
  /** DOM id of that tab's panel (aria-controls of the button). */
  panelId: string;
  /** Opens that tab like a click on it, then moves focus to it and scrolls it into view. */
  show: () => void;
}

/** Each template's words for the plan's monthly AI credit row (its copy.ts). */
export interface AiCreditCopy {
  label: string;
  /** "$2 (about 900 conversations)"; `conversations` is null when the app sent no estimate. */
  value: (amount: string, conversations: string | null) => string;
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

/**
 * The plan's monthly AI credit in the page's currency ("$2", "150,000 Toman") with the app's
 * estimate of conversations, or null: no credit, or no amount in that currency (usd unknown).
 */
function aiCreditValue(
  plan: PublicPlan,
  currency: "USD" | "Toman",
  copy: AiCreditCopy,
): string | null {
  const credit = plan.aiCredit;
  if (!credit) return null;
  const amount =
    currency === "USD"
      ? credit.usd
        ? formatUsd(aiCreditUsdShown(credit.usd))
        : null
      : `${plain.format(credit.toman)} Toman`;
  if (!amount) return null;
  return copy.value(amount, credit.conversations ? plain.format(credit.conversations) : null);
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

/** DOM ids of each tab and its panel, shared by both templates. */
const TAB_IDS: Record<PricingGroup, { tabId: string; panelId: string }> = {
  human: { tabId: "plans-tab-human", panelId: "plans-panel-human" },
  human_ai: { tabId: "plans-tab-ai", panelId: "plans-panel-ai" },
};

/**
 * Puts ?plans= in the address bar without a navigation. History.prototype is used on purpose:
 * the router wraps window.history.replaceState and would reload the route (and its data).
 */
export function writeTabParam(group: PricingGroup) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("plans", tabToParam(group));
    History.prototype.replaceState.call(window.history, window.history.state, "", url.toString());
  } catch {
    // No history API (old browser, sandbox): the tab still changes.
  }
}

type PlanDraft = Omit<RespokPlan, "cta" | "includes"> & {
  /** The plan's tab ("Human support" or "Human + AI"). */
  group: PricingGroup;
  sortPrice: number;
  /** Monthly price in the shown currency (free 0, no price Infinity), for the upsell pointer. */
  comparePrice: number;
  /** Operators allowed (Infinity = unlimited, NaN = unknown), for the upsell pointer. */
  operators: number;
  unlimitedOperators: boolean;
};

/**
 * Plans for the English pricing page: the plans synced from the app when available
 * (US-dollar prices when the app provides them, otherwise the app's Toman prices),
 * or the site's built-in plans (content/pricing.ts, in the same two tabs). Call/AI features follow
 * the admin switches. Bale (an Iranian
 * messenger) is never listed on this site: plans.ts gives its key no label, and isAllowedText
 * drops any feature, limit or comparison row naming it (gating.ts, mentionsBale); a plan
 * description naming it is left out (withoutBale).
 *
 * Plans sit in two tabs, "Human support" and "Human + AI" (pricing_group in the app; the
 * built-in plans' group). Tabs are shown only when both have a visible plan; with AI switched
 * off the "Human + AI" plans are hidden entirely. The first tab shown is ?plans=human|ai, else
 * settings.plans.defaultTab.
 *
 * A plan with a monthly AI credit (ai_credit in the app) gets one more limit row, in the
 * page's currency with the estimated conversations, and so does its tab's comparison table.
 */
export function usePricingModel(data: PricingPageData, aiCreditCopy: AiCreditCopy) {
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
  const display = pricingDisplay(t, aiCreditCopy.label);
  // Free trial of a new sign-up, as the app reports it; never for the built-in example plans.
  const days = data.remotePlans?.signupTrialDays;

  const remoteAll = (data.remotePlans?.plans ?? []).map((plan) => ({
    ...plan,
    group: parsePricingGroup(plan.group),
  }));
  // AI switched off: the "Human + AI" plans (and their tab) are not shown at all. The built-in
  // example plans stand in only when the app sent no plans; if the AI switch hides every synced
  // plan, the list is empty (the page's contact section remains) rather than showing made-up prices.
  const remoteVisible = remoteAll.filter((plan) => aiEnabled || plan.group !== "human_ai");
  const fromApp = remoteAll.length > 0;
  const remote = fromApp ? remoteVisible : null;
  // The English site shows US dollars whenever the app provides USD prices for every
  // paid plan (Super Admin → Plans); otherwise it falls back to the app's Toman prices.
  const paid = (remote ?? []).filter((p) => !p.isFree && (p.monthly || p.usdMonthly));
  const currency: "USD" | "Toman" =
    paid.length === 0 || paid.every((p) => !!p.usdMonthly) ? "USD" : "Toman";

  const trialDays = remote && typeof days === "number" && days > 0 ? Math.floor(days) : null;

  /** The AI credit of a plan as the page shows it, or null (also when AI text is not allowed). */
  const creditOf = (plan: PublicPlan): string | null =>
    keep(aiCreditCopy.label) ? aiCreditValue(plan, currency, aiCreditCopy) : null;

  const fromRemote = (plan: PublicPlan & { group: PricingGroup }): PlanDraft => {
    const credit = creditOf(plan);
    return {
      slug: plan.slug,
      name: plan.nameEn || t(plan.name),
      // A description naming Bale is dropped (gating.ts, withoutBale), like its features.
      description: withoutBale(plan.descriptionEn || t(plan.description)),
      popular: plan.popular,
      price: priceOf(plan, activePeriod, currency),
      // The AI credit is the third row (after operators and conversations), as on the Persian page.
      limits: withAiCreditLimit(
        plan.limits
          .filter((limit) => keep(limit.label, t(limit.label)))
          .map((limit) => ({ label: t(limit.label), value: t(limit.value) })),
        credit ? { label: aiCreditCopy.label, value: credit } : null,
      ),
      features: plan.features
        .filter((feature) => keep(feature, t(feature)))
        .map((feature) => t(feature)),
      group: plan.group,
      // Compared with the visitor's current plan by its own price (Toman, else US dollars),
      // whatever currency the page shows: plans sit in two tabs, so list position says nothing.
      sortPrice: planSortPrice(plan),
      comparePrice: planShownMonthlyPrice(plan, currency === "USD" ? "USD" : "IRR"),
      operators: planOperatorCount(plan),
      unlimitedOperators: plan.unlimitedOperators === true,
    };
  };

  const base: PlanDraft[] = remote
    ? remote.map(fromRemote)
    : STATIC_PLANS.filter((plan) => aiEnabled || plan.group !== "human_ai").map((plan) => ({
        slug: plan.slug,
        name: plan.name,
        description: plan.description,
        popular: plan.popular,
        price: staticPrice(plan, activePeriod),
        limits: plan.limits.filter((limit) => keep(limit.label)),
        features: plan.features
          .filter((feature) => !feature.needs || flags[`${feature.needs}Enabled`])
          .map((feature) => feature.text),
        group: plan.group,
        sortPrice: plan.usd === null ? Infinity : plan.usd.monthly,
        comparePrice: plan.usd === null ? Infinity : plan.usd.monthly,
        operators: plan.operators,
        unlimitedOperators: plan.operators === Infinity,
      }));

  // The visitor's plan is looked up among all synced plans, even one in a hidden tab, so
  // the other plans still compare against its price. It never switches the open tab.
  const current = currentSlug
    ? remote
      ? remoteAll.filter((plan) => plan.slug === currentSlug).map(fromRemote)[0]
      : base.find((plan) => plan.slug === currentSlug)
    : undefined;
  const loggedIn = !!current;
  const allPlans: (RespokPlan & { group: PricingGroup })[] = base.map(
    (
      {
        sortPrice,
        comparePrice: _price,
        operators: _operators,
        unlimitedOperators: _unlimited,
        ...plan
      },
      index,
    ) => {
      // Compared with the plan before it in the same tab.
      const previous = base
        .slice(0, index)
        .filter((other) => other.group === plan.group)
        .at(-1);
      const state = planCtaState({ slug: plan.slug, sortPrice }, current);
      // "Contact sales" only for a plan without a price in the shown currency, never by slug.
      const contactSales = plan.price.kind === "contact";
      return {
        ...plan,
        limits: display.cardLimits(plan.limits),
        ...display.cardFeatures(plan.features, previous),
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
                        : // A paid plan starts free only while a new sign-up gets a trial.
                          trialDays
                          ? "Start free"
                          : "Choose plan",
                    href: contactSales ? "/contact" : auth.ctaUrl,
                    state: "normal",
                    primary: !loggedIn && plan.popular,
                  },
      };
    },
  );

  /**
   * Comparison table of one tab's plans (the app sends one per tab; older data is sliced; the
   * built-in plans have their own per tab).
   */
  const comparisonOf = (group: PricingGroup): RespokComparison => {
    if (!remote) {
      const table = STATIC_COMPARISON[group];
      return {
        columns: table.columns,
        sections: display.sections(
          table.rows.filter((row) => !row.needs || flags[`${row.needs}Enabled`]),
        ),
      };
    }
    const synced = data.remotePlans as NonNullable<PricingPageData["remotePlans"]>;
    const members = remoteAll.filter((plan) => plan.group === group);
    const source = comparisonForGroup(synced, group);
    const rows = source.rows
      .filter((row) => keep(row.label, t(row.label)))
      .map((row) => ({
        label: t(row.label),
        values: row.values.map((v) => (typeof v === "string" ? t(v) : v)),
      }));
    return {
      columns: members.map((p) => p.nameEn || t(p.name)),
      // The AI credit row, third like on the cards, when any plan of the tab has one.
      sections: display.sections(
        withComparisonLimitRow(rows, aiCreditCopy.label, members.map(creditOf)),
      ),
    };
  };

  const groups = PRICING_GROUPS.filter((group) => allPlans.some((plan) => plan.group === group));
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
    : groups[0]
      ? comparisonOf(groups[0])
      : { columns: [], sections: [] };

  const selectTab = (group: PricingGroup) => {
    setActiveTab(group);
    writeTabParam(group);
  };

  /** A tab picked from inside the page: selected like a click, then focused and scrolled to. */
  const showTab = (group: PricingGroup) => {
    selectTab(group);
    const tab = document.getElementById(TAB_IDS[group].tabId);
    if (!tab) return;
    tab.focus({ preventScroll: true });
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    tab.scrollIntoView?.({ block: "start", behavior: reduce ? "auto" : "smooth" });
  };

  // Only with tabs: a Human + AI plan with more operators than every Human plan (never by slug).
  const bigger = tabs.length > 0 ? biggerPlanInOtherTab(base) : undefined;
  const upsell: RespokUpsell | undefined = bigger
    ? {
        planName: bigger.name,
        unlimitedOperators: bigger.unlimitedOperators,
        tabLabel: PRICING_GROUP_LABELS_EN.human_ai,
        panelId: TAB_IDS.human_ai.panelId,
        show: () => showTab("human_ai"),
      }
    : undefined;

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
    /** Days of the free trial a new sign-up gets (from the app), or null: no trial banner. */
    trialDays,
    /** Where the trial banner's button leads: the page's "Start free" sign-up target. */
    trialHref: auth.ctaUrl,
    /** "Bigger team?" pointer under the Human support plans, or undefined. */
    upsell,
    currency,
    showYearly,
    period: activePeriod,
    setPeriod,
    /** "Save 20%" style label for the yearly toggle, from the real prices. */
    yearlyBadge: yearlySaving(remote),
  };
}
