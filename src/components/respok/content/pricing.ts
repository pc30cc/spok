/**
 * Built-in plans, shown only when the plans synced from the app are unavailable
 * (settings.plans disabled or the plans API unreachable). The lineup, prices and limits are
 * the owner's public plans (2026-12-02), in the app's two tabs and order:
 * - Human support: Startup, Pro (popular) and Business (everything of Business without AI);
 * - Human + AI: Startup + AI, Pro + AI (popular) and Business + AI (unlimited operators).
 * The Free plan is not listed (the app keeps it as the fallback plan only). Each "+ AI" plan has
 * its base plan's operators; one domain everywhere; yearly = 10x monthly, in US dollars.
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

const STARTUP_LIMITS = [
  { label: "Operators", value: "3" },
  { label: "Monthly conversations", value: "1,000" },
  { label: "Contacts", value: "1,000" },
  { label: "Domains", value: "1" },
  { label: "Storage", value: "1 GB" },
];
const PRO_LIMITS = [
  { label: "Operators", value: "10" },
  { label: "Monthly conversations", value: "10,000" },
  { label: "Contacts", value: "10,000" },
  { label: "Domains", value: "1" },
  { label: "Storage", value: "5 GB" },
];
const BUSINESS_LIMITS = [
  { label: "Operators", value: "Unlimited" },
  { label: "Monthly conversations", value: "Unlimited" },
  { label: "Contacts", value: "Unlimited" },
  { label: "Domains", value: "1" },
  { label: "Storage", value: "50 GB" },
];

/** Yearly = 10x monthly, as in the app. */
const usd = (monthly: number) => ({ monthly, yearly: monthly * 10 });

export const STATIC_PLANS: StaticPlan[] = [
  {
    slug: "startup",
    name: "Startup",
    description: "For a small team and a growing website",
    group: "human",
    popular: false,
    operators: 3,
    usd: usd(12),
    limits: STARTUP_LIMITS,
    features: [
      { text: "Website chat widget" },
      { text: "Shared inbox and saved replies" },
      { text: "Contacts" },
      { text: "Knowledge base" },
    ],
  },
  {
    slug: "pro",
    name: "Pro",
    description: "For growing teams",
    group: "human",
    popular: true,
    operators: 10,
    usd: usd(29),
    limits: PRO_LIMITS,
    features: [
      { text: "Everything in Startup" },
      { text: "Voice and video calls", needs: "call" },
      { text: "Telegram, WhatsApp and Instagram in the inbox" },
      { text: "Team chat" },
      { text: "Calls with colleagues", needs: "call" },
      { text: "Full contacts with import and export" },
      { text: "Website analytics" },
    ],
  },
  {
    slug: "business",
    name: "Business",
    description: "For larger teams and online stores",
    group: "human",
    popular: false,
    operators: Infinity,
    usd: usd(59),
    limits: BUSINESS_LIMITS,
    features: [
      { text: "Everything in Pro" },
      { text: "Call center with call recording", needs: "call" },
      { text: "SEO tools and Brand Radar" },
      { text: "Store connectors for WooCommerce, OpenCart and WHMCS" },
      { text: "API" },
      { text: "Priority support" },
    ],
  },
  {
    slug: "startup-ai",
    name: "Startup + AI",
    description: "Startup with an AI agent",
    group: "human_ai",
    popular: false,
    operators: 3,
    usd: usd(19),
    limits: STARTUP_LIMITS,
    features: [{ text: "Everything in Startup" }, { text: "AI agent", needs: "ai" }],
  },
  {
    slug: "pro-ai",
    name: "Pro + AI",
    description: "Pro with an AI agent",
    group: "human_ai",
    popular: true,
    operators: 10,
    usd: usd(39),
    limits: PRO_LIMITS,
    features: [{ text: "Everything in Pro" }, { text: "AI agent", needs: "ai" }],
  },
  {
    slug: "business-ai",
    name: "Business + AI",
    description: "Business with an AI agent",
    group: "human_ai",
    popular: false,
    operators: Infinity,
    usd: usd(79),
    limits: BUSINESS_LIMITS,
    features: [{ text: "Everything in Business" }, { text: "AI agent", needs: "ai" }],
  },
];

export interface StaticComparison {
  columns: string[];
  rows: { label: string; values: (string | boolean)[]; needs?: FeatureNeed }[];
}

/** One tab's comparison: its three plans (Startup, Pro, Business), with or without the AI agent. */
function comparisonRows(ai: boolean): StaticComparison["rows"] {
  return [
    { label: "Operators", values: ["3", "10", "Unlimited"] },
    { label: "Monthly conversations", values: ["1,000", "10,000", "Unlimited"] },
    { label: "Contacts", values: ["1,000", "10,000", "Unlimited"] },
    { label: "Domains", values: ["1", "1", "1"] },
    { label: "AI agent", values: [ai, ai, ai], needs: "ai" },
    { label: "Voice and video calls", values: [false, true, true], needs: "call" },
    { label: "Call center with call recording", values: [false, false, true], needs: "call" },
    {
      label: "Messaging channels (Telegram, WhatsApp, Instagram)",
      values: [false, true, true],
    },
    { label: "Team chat", values: [false, true, true] },
    { label: "Calls with colleagues", values: [false, true, true], needs: "call" },
    { label: "Contact management", values: ["Basic", "Full", "Full"] },
    { label: "Website analytics", values: [false, true, true] },
    { label: "SEO tools and Brand Radar", values: [false, false, true] },
    {
      label: "Store connectors (WooCommerce, OpenCart, WHMCS)",
      values: [false, false, true],
    },
    { label: "API", values: [false, false, true] },
    { label: "Priority support", values: [false, false, true] },
  ];
}

/** The comparison table of each tab's built-in plans. */
export const STATIC_COMPARISON: Record<PricingGroup, StaticComparison> = {
  human: { columns: ["Startup", "Pro", "Business"], rows: comparisonRows(false) },
  human_ai: {
    columns: ["Startup + AI", "Pro + AI", "Business + AI"],
    rows: comparisonRows(true),
  },
};

export function getPricingContent(brand: string, call: boolean, ai: boolean) {
  return {
    question: "How much does it cost?",
    eyebrow: "Pricing",
    title: "Features and pricing",
    lede: `${call ? "From live chat and calls" : "From live chat"} to ${ai ? "an AI agent, " : ""}contacts, SEO and analytics. Pick the plan that fits from ${brand}'s feature set.`,
    monthly: "Monthly",
    yearly: "Yearly",
    popular: "Most popular",
    limits: "Limits",
    features: "Features",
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
