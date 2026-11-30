/**
 * Built-in plans, shown only when the plans synced from the app are unavailable
 * (settings.plans disabled or the plans API unreachable). The lineup, prices and limits are
 * the owner's public plans (Free, Startup, Pro, Business; same slugs and order as the app).
 * Bale is never listed: it is an Iranian messenger the international site does not offer.
 */
import type { FeatureNeed } from ".";

export interface StaticPlan {
  slug: string;
  name: string;
  description: string;
  popular: boolean;
  /** US-dollar prices (the app's seed plans); null = contact sales. */
  usd: { monthly: number; yearly: number } | null;
  limits: { label: string; value: string }[];
  features: { text: string; needs?: FeatureNeed }[];
}

export const STATIC_PLANS: StaticPlan[] = [
  {
    slug: "free",
    name: "Free",
    description: "To get started and try the product",
    popular: false,
    usd: { monthly: 0, yearly: 0 },
    limits: [
      { label: "Operators", value: "1" },
      { label: "Monthly conversations", value: "10" },
      { label: "Contacts", value: "20" },
      { label: "Domains", value: "1" },
    ],
    features: [
      { text: "Website chat widget" },
      { text: "Shared inbox and saved replies" },
      { text: "Contacts" },
      { text: "Knowledge base" },
    ],
  },
  {
    // The slug "pro" is the Startup plan (historical); slugs match the app and never change.
    slug: "pro",
    name: "Startup",
    description: "For a solo operator and a growing website",
    popular: false,
    usd: { monthly: 29, yearly: 290 },
    limits: [
      { label: "Operators", value: "1" },
      { label: "Monthly conversations", value: "1,000" },
      { label: "Contacts", value: "500" },
      { label: "Domains", value: "1" },
    ],
    features: [
      { text: "Website chat widget" },
      { text: "Shared inbox and saved replies" },
      { text: "Contacts" },
      { text: "Knowledge base" },
    ],
  },
  {
    slug: "professional",
    name: "Pro",
    description: "For growing teams",
    popular: true,
    usd: { monthly: 59, yearly: 590 },
    limits: [
      { label: "Operators", value: "5" },
      { label: "Monthly conversations", value: "5,000" },
      { label: "Contacts", value: "5,000" },
      { label: "Domains", value: "2" },
      { label: "Storage", value: "5 GB" },
    ],
    features: [
      { text: "Everything in Startup" },
      { text: "AI agent", needs: "ai" },
      { text: "Voice and video calls", needs: "call" },
      { text: "Telegram, WhatsApp and Instagram in the inbox" },
      { text: "Team chat" },
      { text: "Calls with colleagues", needs: "call" },
      { text: "Full contacts with import and export" },
      { text: "Website analytics" },
    ],
  },
  {
    slug: "enterprise",
    name: "Business",
    description: "For larger teams and online stores",
    popular: false,
    usd: { monthly: 99, yearly: 990 },
    limits: [
      { label: "Operators", value: "Unlimited" },
      { label: "Monthly conversations", value: "Unlimited" },
      { label: "Contacts", value: "Unlimited" },
      { label: "Domains", value: "2" },
      { label: "Storage", value: "50 GB" },
    ],
    features: [
      { text: "Everything in Pro" },
      { text: "Call center with call recording", needs: "call" },
      { text: "SEO tools and Brand Radar" },
      { text: "Store connectors for WooCommerce, OpenCart and WHMCS" },
      { text: "API" },
      { text: "Priority support" },
    ],
  },
];

export const STATIC_COMPARISON: {
  columns: string[];
  rows: { label: string; values: (string | boolean)[]; needs?: FeatureNeed }[];
} = {
  columns: ["Free", "Startup", "Pro", "Business"],
  rows: [
    { label: "Operators", values: ["1", "1", "5", "Unlimited"] },
    { label: "Monthly conversations", values: ["10", "1,000", "5,000", "Unlimited"] },
    { label: "Contacts", values: ["20", "500", "5,000", "Unlimited"] },
    { label: "Domains", values: ["1", "1", "2", "2"] },
    { label: "AI agent", values: [false, false, true, true], needs: "ai" },
    { label: "Voice and video calls", values: [false, false, true, true], needs: "call" },
    {
      label: "Call center with call recording",
      values: [false, false, false, true],
      needs: "call",
    },
    {
      label: "Messaging channels (Telegram, WhatsApp, Instagram)",
      values: [false, false, true, true],
    },
    { label: "Team chat", values: [false, false, true, true] },
    { label: "Calls with colleagues", values: [false, false, true, true], needs: "call" },
    { label: "Contact management", values: ["Basic", "Basic", "Full", "Full"] },
    { label: "Website analytics", values: [false, false, true, true] },
    { label: "SEO tools and Brand Radar", values: [false, false, false, true] },
    {
      label: "Store connectors (WooCommerce, OpenCart, WHMCS)",
      values: [false, false, false, true],
    },
    { label: "API", values: [false, false, false, true] },
    { label: "Priority support", values: [false, false, false, true] },
  ],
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
