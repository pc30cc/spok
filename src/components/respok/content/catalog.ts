import type { CatalogType } from "@/lib/catalog.functions";
import { joinEn, type ContentFlags } from ".";

export function getCatalogContent(
  kind: CatalogType,
  { callEnabled: call, aiEnabled: ai, brand }: ContentFlags,
) {
  if (kind === "product")
    return {
      question: "What can I do with it?",
      eyebrow: "Products",
      title: ["Everything you need for", "customer communication"],
      lede: `${joinEn(["Live chat", call && "voice and video calls", ai && "an AI agent", "contacts", "analytics"])}, all in one platform. Install in minutes, without a technical team.`,
      learnMore: "Learn more",
      empty: "Products will appear here soon.",
      band: {
        title: "See it at work",
        body: `How online stores, hosting companies and support teams use ${brand}.`,
        primary: { label: "Explore solutions", to: "/solutions" as const },
        secondary: { label: "View pricing", to: "/pricing" as const },
      },
      detail: {
        crumb: "Products",
        features: (title: string) => `What ${title} includes`,
        related: "More products in this category",
        back: "All products",
        primary: "Start free",
        secondary: { label: "View pricing", to: "/pricing" as const },
      },
    };
  return {
    question: "Will it work for my business?",
    eyebrow: "Solutions",
    title: ["What it does for you,", "starting today"],
    lede: `Real jobs ${brand} does right now, by type of business or by what you need.`,
    learnMore: "Learn more",
    empty: "Solutions will appear here soon.",
    band: {
      title: "Not sure where to start?",
      body: "Tell us what your visitors ask most and we'll show you how to set it up.",
      primary: { label: "Talk to us", to: "/contact" as const },
      secondary: { label: "Explore products", to: "/products" as const },
    },
    detail: {
      crumb: "Solutions",
      features: () => `What ${brand} does here`,
      related: "More solutions in this category",
      back: "All solutions",
      primary: "Talk to us",
      secondary: { label: "Explore products", to: "/products" as const },
    },
  };
}
