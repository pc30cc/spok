/**
 * Built-in plans, shown only when the plans synced from the app are unavailable
 * (settings.plans disabled or the plans API unreachable). The lineup is the app's three public
 * plans (owner, 2026-12-25: the same as WebYar's, in US dollars): Free (no AI), Growth
 * (slug startup-ai) and Pro (slug pro-ai, popular), in one list without tabs. Telegram is in all
 * three, WhatsApp and Instagram in Pro only; yearly = 10x monthly.
 * A plan with a price is never "Contact sales", whatever its slug.
 * Bale is never listed: it is an Iranian messenger the international site does not offer.
 */
import type { PricingGroup } from "@/lib/plans";
import type { FeatureNeed } from ".";

export interface StaticPlan {
  slug: string;
  name: string;
  description: string;
  /** Pricing tab ("Human support" or "Human + AI"), like pricing_group in the app. */
  group: PricingGroup;
  popular: boolean;
  /** Operators the plan allows; Infinity = unlimited (for the "Bigger team?" pointer). */
  operators: number;
  /** US-dollar prices (the app's plans); null = contact sales. */
  usd: { monthly: number; yearly: number } | null;
  limits: { label: string; value: string }[];
  features: { text: string; needs?: FeatureNeed }[];
}

/** Yearly = 10x monthly, as in the app. */
const usd = (monthly: number) => ({ monthly, yearly: monthly * 10 });

type Feature = StaticPlan["features"][number];

const FREE_FEATURES: Feature[] = [
  { text: "Live chat" },
  { text: "Website chat widget" },
  { text: "Telegram" },
  { text: "Knowledge base" },
];
const GROWTH_FEATURES: Feature[] = [
  ...FREE_FEATURES,
  { text: "AI assistant", needs: "ai" },
  { text: "Team chat" },
  { text: "Contact management" },
  { text: "Import contacts" },
  { text: "Export contacts" },
  { text: "Visitor tracking" },
];
const PRO_FEATURES: Feature[] = [
  ...GROWTH_FEATURES,
  { text: "AI assistance for operators", needs: "ai" },
  { text: "AI knowledge base builder", needs: "ai" },
  { text: "Voice and video calls", needs: "call" },
  { text: "Call center", needs: "call" },
  { text: "Call recording", needs: "call" },
  { text: "WhatsApp" },
  { text: "Instagram" },
  { text: "Store connectors (WooCommerce, OpenCart, WHMCS)" },
  { text: "Remove RESPOK branding from the widget" },
  { text: "Email inbox" },
  { text: "SEO tools" },
  { text: "Brand Radar" },
  { text: "Website analytics" },
];

const limits = (
  operators: string,
  conversations: string,
  contacts: string,
  domains: string,
  storage: string,
) => [
  { label: "Operators", value: operators },
  { label: "Monthly conversations", value: conversations },
  { label: "Contacts", value: contacts },
  { label: "Domains", value: domains },
  { label: "File storage", value: storage },
];

export const STATIC_PLANS: StaticPlan[] = [
  {
    slug: "free",
    name: "Free",
    description: "Live chat for your website, free forever",
    group: "human",
    popular: false,
    operators: 2,
    usd: usd(0),
    limits: limits("2", "1,000", "1,000", "1", "100 MB"),
    features: FREE_FEATURES,
  },
  {
    slug: "startup-ai",
    name: "Growth",
    description: "For growing teams: more operators, contacts and team chat",
    group: "human",
    popular: false,
    operators: 10,
    usd: usd(19),
    limits: limits("10", "5,000", "5,000", "1", "500 MB"),
    features: GROWTH_FEATURES,
  },
  {
    slug: "pro-ai",
    name: "Pro",
    description: "Everything in one plan: messengers, store connectors and SEO",
    group: "human",
    popular: true,
    operators: 15,
    usd: usd(39),
    limits: limits("15", "Unlimited", "Unlimited", "5", "2 GB"),
    features: PRO_FEATURES,
  },
];

export interface StaticComparison {
  columns: string[];
  rows: { label: string; values: (string | boolean)[]; needs?: FeatureNeed }[];
}

/** The comparison table of the built-in plans of one tab: their limits, then their features. */
function comparisonOf(group: PricingGroup): StaticComparison {
  const plans = STATIC_PLANS.filter((plan) => plan.group === group);
  const has = (plan: StaticPlan, text: string) => plan.features.some((f) => f.text === text);
  return {
    columns: plans.map((plan) => plan.name),
    rows: [
      ...(plans[0]?.limits ?? []).map(({ label }, i) => ({
        label,
        values: plans.map((plan) => plan.limits[i]?.value ?? "—"),
      })),
      ...(plans.at(-1)?.features ?? []).map(({ text, needs }) => ({
        label: text,
        values: plans.map((plan) => has(plan, text)),
        ...(needs ? { needs } : {}),
      })),
    ],
  };
}

export const STATIC_COMPARISON: Record<PricingGroup, StaticComparison> = {
  human: comparisonOf("human"),
  human_ai: comparisonOf("human_ai"),
};

export function getPricingContent(brand: string, call: boolean, ai: boolean) {
  return {
    question: "How much does it cost?",
    eyebrow: "Pricing",
    title: "Start free. Upgrade when you grow.",
    lede: `Live chat is free forever. ${ai ? "Add an AI agent when you need answers around the clock" : "Move up when your team grows"}${call ? ", and calls, messengers and your store when you want everything in one place" : ""}. All ${brand} prices are in US dollars.`,
    monthly: "Monthly",
    yearly: "Yearly",
    popular: "Most popular",
    limits: "Limits",
    features: "Features",
    includes: (plan: string) => `Everything in ${plan}, plus`,
    showAll: "Show all features",
    showLess: "Show less",
    comparisonTitle: "Compare plans",
    comparisonFeature: "Feature",
    included: "Included",
    notIncluded: "Not included",
    questionsTitle: "Questions about plans?",
    questionsBody: "Talk to us and we'll help you choose.",
    questionsCta: "Contact sales",
  };
}
