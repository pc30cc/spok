import { FEATURE_LABELS_FA, LIMIT_LABELS_FA } from "@/lib/plans";

/**
 * How the pricing page shows the plans (order, grouping, what each plan adds to the one before),
 * like WebYar's page. No number or feature is made up here: everything comes from the app's plans
 * (or the site's built-in ones). Labels are already in English when they get here, so the keys
 * below are turned into the same English labels with the page's translator.
 */

type Translate = (text: string) => string;
type Row = { label: string; values: (string | boolean)[] };

export interface ComparisonSection {
  title: string;
  rows: Row[];
}

export const STORAGE_LABEL = "File storage";
/** Limits and features a card shows before "Show all features". */
export const CARD_LIMITS = 6;
export const CARD_FEATURES = 11;

const LIMIT_PRIORITY = [
  "max_agents",
  "ai_credit",
  "max_conversations",
  "max_widget_domains",
  "max_call_minutes_per_month",
  "storage_mb",
];

const FEATURE_PRIORITY = [
  "ai_assistant",
  "ai_operator_assist",
  "ai_kb_builder",
  "voice_video",
  "call_center",
  "whatsapp",
  "instagram",
  "commerce",
  "chat",
  "chat_widget",
  "telegram",
  "knowledge_base",
  "widget_powered_by_toggle",
  "email_inbox",
  "seo",
  "inbox_team_chat",
  "web_analytics",
];

const SECTIONS: { title: string; keys: string[] }[] = [
  {
    title: "Capacity",
    keys: [
      "max_agents",
      "max_conversations",
      "max_contacts",
      "max_visitors",
      "max_widget_domains",
      "storage_mb",
    ],
  },
  { title: "AI", keys: ["ai_assistant", "ai_credit", "ai_operator_assist", "ai_kb_builder"] },
  {
    title: "Chat and channels",
    keys: [
      "chat",
      "chat_widget",
      "widget_powered_by_toggle",
      "knowledge_base",
      "telegram",
      "whatsapp",
      "instagram",
      "email_inbox",
      "inbox_team_chat",
    ],
  },
  {
    title: "Calls",
    keys: [
      "voice_video",
      "call_center",
      "call_queue",
      "call_recording",
      "max_call_minutes_per_month",
      "max_concurrent_calls",
    ],
  },
  {
    title: "Customers and growth",
    keys: [
      "contacts",
      "contact_import",
      "contact_export",
      "visitor_tracking",
      "web_analytics",
      "commerce",
      "seo",
      "brand_radar",
    ],
  },
];

function byPriority<T>(list: readonly T[], priority: string[], label: (item: T) => string): T[] {
  const rank = (item: T) => {
    const index = priority.indexOf(label(item));
    return index < 0 ? priority.length : index;
  };
  return [...list].sort((a, b) => rank(a) - rank(b));
}

export function pricingDisplay(t: Translate, aiCreditLabel: string) {
  const storageMb = t(LIMIT_LABELS_FA["storage_mb"] as string);
  const labelOf = (key: string): string => {
    if (key === "ai_credit") return aiCreditLabel;
    if (key === "storage_mb") return STORAGE_LABEL;
    return t(LIMIT_LABELS_FA[key] ?? FEATURE_LABELS_FA[key] ?? key);
  };

  /** "Storage (MB): 2,048" reads "File storage: 2 GB". */
  const readable = (label: string, value: string) => {
    if (label !== storageMb) return { label, value };
    const mb = Number(value.replace(/,/g, ""));
    if (!Number.isFinite(mb)) return { label: STORAGE_LABEL, value };
    return {
      label: STORAGE_LABEL,
      value: mb >= 1024 && mb % 1024 === 0 ? `${mb / 1024} GB` : `${value} MB`,
    };
  };

  /** The card's limits: the ones people compare first, six at most (the table has them all). */
  const cardLimits = (limits: readonly { label: string; value: string }[]) =>
    byPriority(
      limits.map((limit) => readable(limit.label, limit.value)),
      LIMIT_PRIORITY.map(labelOf),
      (limit) => limit.label,
    ).slice(0, CARD_LIMITS);

  /**
   * The card's features: when the plan has everything the plan before it has, only what it adds
   * (under "Everything in Free, plus"); otherwise all of its own.
   */
  const cardFeatures = (
    features: readonly string[],
    previous: { name: string; features: readonly string[] } | undefined,
  ): { includes: string | undefined; features: string[] } => {
    const sorted = (list: readonly string[]) =>
      byPriority(list, FEATURE_PRIORITY.map(labelOf), (feature) => feature);
    if (previous?.features.length && previous.features.every((f) => features.includes(f))) {
      const added = features.filter((f) => !previous.features.includes(f));
      if (added.length > 0) return { includes: previous.name, features: sorted(added) };
    }
    return { includes: undefined, features: sorted(features) };
  };

  /** The comparison in sections; a row no plan has is dropped, an unknown row goes to "More". */
  const sections = (rows: readonly Row[]): ComparisonSection[] => {
    const shown = rows
      .filter((row) => !row.values.every((value) => value === false))
      .map((row) => ({
        label: readable(row.label, "").label,
        values: row.values.map((v) => (typeof v === "string" ? readable(row.label, v).value : v)),
      }));
    const known = new Set<string>();
    const grouped = SECTIONS.map(({ title, keys }) => {
      const labels = keys.map(labelOf);
      labels.forEach((label) => known.add(label));
      return { title, rows: labels.flatMap((label) => shown.filter((row) => row.label === label)) };
    });
    return [
      ...grouped,
      { title: "More", rows: shown.filter((row) => !known.has(row.label)) },
    ].filter((section) => section.rows.length > 0);
  };

  return { cardLimits, cardFeatures, sections };
}
