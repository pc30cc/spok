/**
 * Search titles, descriptions and page headings of the English site (RESPOK), one search
 * target per page. `buildPageMeta` uses them, so every route gets them without its own copy.
 *
 * Order of precedence, per field:
 *   1. what an admin wrote in SEO pages (`seo_pages`), unless it is a RETIRED value below;
 *   2. the copy in this file;
 *   3. the route's own fallback.
 *
 * Rules for the text: only features the product has; never call AI, calls, WhatsApp,
 * Instagram or connectors free (they are in paid plans); no numbers that a plan edit changes.
 * The Persian site never reads this file.
 */
import type { AppPlatform } from "./apps.functions";

export interface EnglishSeoFlags {
  callEnabled: boolean;
  aiEnabled: boolean;
  brand: string;
  /** Platforms whose app can really be downloaded (only /download names them). */
  platforms?: readonly AppPlatform[] | undefined;
}

export interface EnglishSeo {
  title: string;
  description: string;
}

type Build = (flags: EnglishSeoFlags) => EnglishSeo | null;

const PLATFORM_NAMES: [AppPlatform, string][] = [
  ["ios", "iPhone"],
  ["android", "Android"],
  ["mac", "Mac"],
  ["windows", "Windows"],
];

function platformNames(platforms: readonly AppPlatform[]): string {
  const names = PLATFORM_NAMES.filter(([key]) => platforms.includes(key)).map(([, name]) => name);
  return names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
    : (names[0] ?? "");
}

const PAGES: Record<string, Build> = {
  // Target: live chat software (for websites), with AI and video calls as the difference.
  "/": ({ callEnabled: call, aiEnabled: ai, brand }) => {
    const extras = [ai && "AI", call && "Video Calls"].filter(Boolean).join(" & ");
    const paid = [ai && "an AI agent", call && "in-browser video calls"].filter(Boolean);
    return {
      title: `Website Live Chat Software${extras ? ` with ${extras}` : ""} | ${brand}`,
      description: paid.length
        ? `Add live chat to your website and answer every visitor from one inbox. Live chat is free to start; paid plans add ${paid.join(" and ")}.`
        : "Add live chat to your website with one line of code and answer every visitor from one shared inbox. Live chat is free to start, so you can try it today.",
    };
  },
  "/pricing": ({ callEnabled: call, aiEnabled: ai, brand }) => {
    const paid = [ai && "an AI agent", call && "video calls", "WhatsApp and store connectors"]
      .filter(Boolean)
      .join(", ");
    return {
      title: `${brand} Pricing: Free Live Chat and Paid Plans`,
      description: `Start with free live chat for your website. Paid plans add more operators, ${paid}. Compare them side by side.`,
    };
  },
  "/products": ({ callEnabled: call, aiEnabled: ai, brand }) => ({
    title: `Customer Support Tools: ${["Chat", ai && "AI", call && "Calls"].filter(Boolean).join(", ")} | ${brand}`,
    description: `See every ${brand} product: live chat, a website widget${ai ? ", an AI agent" : ""}${call ? ", video calls" : ""}, messenger inbox, contacts, reports and store connectors in one place.`,
  }),
  "/solutions": ({ brand }) => ({
    title: `Customer Support Solutions for Online Business | ${brand}`,
    description: `See how online stores, hosting companies and support teams use ${brand} to answer order, billing and product questions straight from their website.`,
  }),
  "/download": ({ platforms = [], brand }) => {
    const names = platformNames(platforms);
    return {
      title: `Live Chat App${names ? ` for ${names}` : "s for Your Support Team"} | ${brand}`,
      description: `Download the ${brand} live chat app${names ? ` for ${names}` : ""}. Get instant notifications and answer website visitors with the same account as your dashboard.`,
    };
  },
  "/about": ({ brand }) => ({
    title: `About ${brand}: The Team Behind Your Website Chat`,
    description: `Learn what ${brand} builds and why: live chat and customer support tools that help businesses talk to website visitors and answer them from one inbox.`,
  }),
  "/contact": ({ brand }) => ({
    title: `Contact ${brand}: Sales and Product Support`,
    description: `Questions about plans, setup or your account? Contact the ${brand} team and we will help you add live chat to your website and choose the plan that fits.`,
  }),
  "/help": ({ brand }) => ({
    title: `Help Center: Setup, Account and Support | ${brand}`,
    description: `Get help with ${brand}: contact support by email, report a problem, request account deletion and read answers to the most common questions.`,
  }),

  // Target: live chat for website / free live chat for website (live chat is in every plan).
  "/products/live-chat": ({ brand }) => ({
    title: `Free Live Chat for Your Website | ${brand}`,
    description:
      "Talk to website visitors in real time and answer from the web dashboard or the apps. Live chat is included in every plan, and you can start for free.",
  }),
  // Target: free website chat widget (the widget is in every plan; its look is paid).
  "/products/widget": ({ brand }) => ({
    title: `Free Website Chat Widget, One Line of Code | ${brand}`,
    description:
      "Add a chat widget to any website with one snippet of code. The widget is in every plan; paid plans let you match its colors and logo to your brand.",
  }),
  "/products/ai-assistant": ({ aiEnabled, brand }) =>
    aiEnabled
      ? {
          title: `AI Agent and Chatbot for Your Website | ${brand}`,
          description:
            "Train an AI agent on your help articles, files and web pages. It answers visitors at any hour and hands the full conversation to your team when needed.",
        }
      : null,
  "/products/video-call": ({ callEnabled, brand }) =>
    callEnabled
      ? {
          title: `Video Chat and Voice Calls for Your Website | ${brand}`,
          description:
            "Let customers start a voice or video call from your website. Calls run in the browser with nothing to install, and include a call queue and recording.",
        }
      : null,
  "/products/multichannel": ({ brand }) => ({
    title: `WhatsApp, Instagram & Telegram Shared Inbox | ${brand}`,
    description:
      "Answer WhatsApp, Instagram and Telegram messages in the same inbox as your website chat, so your whole team sees each conversation in one place.",
  }),
  "/products/automation": ({ brand }) => ({
    title: `Proactive Chat Messages for Your Website | ${brand}`,
    description:
      "Start the conversation at the right moment. Send automatic chat messages based on the page, time spent, scroll depth, inactivity or exit intent.",
  }),
  "/products/crm": ({ brand }) => ({
    title: `Customer Contacts and Chat History | ${brand}`,
    description:
      "Keep each customer's contact details, past conversations, tags and team notes on one page. Import your customer list and export it as CSV anytime.",
  }),
  "/products/analytics": ({ brand }) => ({
    title: `Live Chat Reports and Website Analytics | ${brand}`,
    description:
      "Track replies, resolved conversations and customer ratings for each operator, spot your busiest days and see where your website visitors come from.",
  }),
  "/products/store-integrations": ({ brand }) => ({
    title: `Live Chat for WooCommerce and OpenCart | ${brand}`,
    description:
      "Connect WooCommerce, OpenCart or WHMCS to your live chat. The connector adds the widget and brings your store's products and orders into the conversation.",
  }),

  "/solutions/ecommerce": ({ aiEnabled: ai, brand }) => ({
    title: `Live Chat for Online Stores and Ecommerce | ${brand}`,
    description: ai
      ? "Answer shoppers before they leave. Live chat with an AI agent that reads price, stock and order status from your WooCommerce or OpenCart store."
      : "Answer shoppers before they leave. Add live chat to your WooCommerce or OpenCart store and reply to product and order questions in real time.",
  }),
  "/solutions/hosting": ({ aiEnabled: ai, brand }) => ({
    title: `WHMCS Live Chat for Hosting Companies | ${brand}`,
    description: ai
      ? "Add live chat to WHMCS. An AI agent answers signed-in clients about their services, domains, invoices and tickets, then passes the rest to your team."
      : "Add live chat to WHMCS and answer your hosting clients' questions about services, domains, invoices and tickets from one shared inbox for your team.",
  }),
  "/solutions/ai-support": ({ aiEnabled, brand }) =>
    aiEnabled
      ? {
          title: `24/7 Customer Support with AI | ${brand}`,
          description:
            "Answer customers at night and on weekends. AI replies come from your own content, and your team takes over with the whole conversation in view.",
        }
      : null,
  "/solutions/support-team": ({ brand }) => ({
    title: `Shared Inbox for Customer Support Teams | ${brand}`,
    description:
      "Give every conversation an owner. Assign chats automatically, leave internal notes, transfer between departments and see what each operator resolved.",
  }),
  "/solutions/site-calls": ({ callEnabled, brand }) =>
    callEnabled
      ? {
          title: `Click-to-Call Button for Your Website | ${brand}`,
          description:
            "Add a call button to your website. Customers reach your team by voice or video from the browser, with no phone number to dial and no app to install.",
        }
      : null,
};

const APPS: Record<AppPlatform, string> = {
  ios: "The live chat app for iPhone: read messages and answer website visitors from your phone, with the same inbox and account as your web dashboard.",
  android:
    "The live chat app for Android: answer website visitors from your phone and get notified of new messages, in sync with your web dashboard.",
  windows:
    "The live chat app for Windows: keep your inbox on the desktop, get notified of new messages and answer website visitors without a browser tab.",
  mac: "The live chat app for Mac: keep your inbox on the desktop, get notified of new messages and answer website visitors without a browser tab.",
};

/**
 * /download/<slug>: `name` is the app's own name, e.g. "RESPOK for Android". An app without a
 * download link is described as coming soon, as its page does.
 */
export function englishAppSeo(platform: AppPlatform, name: string, released: boolean): EnglishSeo {
  return {
    title: released ? `${name}: Live Chat App for Your Team` : `${name}: Live Chat App Coming Soon`,
    description: released
      ? APPS[platform]
      : `${name} is coming soon. See the live chat app that lets you read messages and answer website visitors with the same account as your web dashboard.`,
  };
}

/** The copy of one page, or null when this file has none (blog, legal pages, posts, …). */
export function getEnglishSeo(path: string, flags: EnglishSeoFlags): EnglishSeo | null {
  return Object.hasOwn(PAGES, path) ? (PAGES[path]?.(flags) ?? null) : null;
}

export function hasEnglishSeo(path: string): boolean {
  return Object.hasOwn(PAGES, path);
}

/**
 * Page headings (H1) of the product and solution pages, matching the search titles above.
 * Each replaces only the catalog title it was written for: once an admin renames the item,
 * the admin's title is the heading again.
 */
const HEADINGS: Record<string, { from: string; heading: string }> = {
  "/products/live-chat": { from: "Live chat", heading: "Live chat for your website" },
  "/products/widget": { from: "Customizable widget", heading: "A chat widget for your website" },
  "/products/ai-assistant": { from: "AI agent", heading: "AI agent and chatbot for your website" },
  "/products/video-call": {
    from: "Voice and video calls",
    heading: "Video chat and voice calls for your website",
  },
  "/products/multichannel": {
    from: "Messengers in one inbox",
    heading: "WhatsApp, Instagram and Telegram in one inbox",
  },
  "/products/automation": {
    from: "Automatic messages",
    heading: "Proactive chat messages for your website",
  },
  "/products/crm": { from: "Contacts", heading: "Customer contacts and chat history" },
  "/products/analytics": { from: "Reports", heading: "Live chat reports and website analytics" },
  "/products/store-integrations": {
    from: "Store and WHMCS connectors",
    heading: "Live chat for WooCommerce, OpenCart and WHMCS",
  },
  "/solutions/ecommerce": { from: "Online stores", heading: "Live chat for online stores" },
  "/solutions/hosting": {
    from: "Hosting companies",
    heading: "WHMCS live chat for hosting companies",
  },
  "/solutions/ai-support": {
    from: "Round-the-clock answers",
    heading: "24/7 customer support with AI",
  },
  "/solutions/support-team": {
    from: "Support teams",
    heading: "A shared inbox for support teams",
  },
  "/solutions/site-calls": {
    from: "Calls from your website",
    heading: "A call button for your website",
  },
};

export function englishHeading(path: string, title: string): string {
  const entry = Object.hasOwn(HEADINGS, path) ? HEADINGS[path] : undefined;
  return entry && entry.from.toLowerCase() === title.trim().toLowerCase() ? entry.heading : title;
}

/** Short descriptions that only repeat the names in the new heading above them. */
const LEADS: Record<string, { from: string; lead: string }> = {
  "/products/multichannel": {
    from: "Telegram, WhatsApp and Instagram next to your website chat",
    lead: "Your team replies from one shared inbox, and customers get the answer in the app they wrote from",
  },
  "/products/store-integrations": {
    from: "WooCommerce, OpenCart and WHMCS",
    lead: "Ready-made connectors that add the chat widget to your store for you",
  },
};

export function englishLead(path: string, lead: string): string {
  const entry = Object.hasOwn(LEADS, path) ? LEADS[path] : undefined;
  return entry && entry.from.toLowerCase() === lead.trim().toLowerCase() ? entry.lead : lead;
}

/**
 * The first English titles and descriptions, written into `seo_pages` on 2026-10-07. They
 * repeated one sentence on every page, and they would hide the copy above, so a field that
 * still holds one of them counts as empty. Any other text an admin saves is used as it is.
 */
const RETIRED = new Set(
  [
    "RESPOK: Live Chat and Video Calls for Your Website",
    "Add live chat and video calls to your website with just one line of code. RESPOK helps you talk with visitors and support customers in real time.",
    "About Us: Live Chat and Video Calling | RESPOK",
    "Learn about RESPOK and our live chat and video call services for websites, which you can set up with just one line of code to talk with visitors in real time.",
    "Contact Us | RESPOK",
    "Contact RESPOK about our live chat and video call services for websites. We can help you get started with just one line of code. Get in touch today.",
    "Pricing: Live Chat and Video Call Plans | RESPOK",
    "Compare RESPOK pricing for live chat and video calls on your website. Get set up with just one line of code and choose the plan that fits your team.",
    "Products: Live Chat and Video Calls | RESPOK",
    "Explore RESPOK products, including live chat and video calls for your website. Get started with just one line of code and connect with visitors in real time.",
    "Solutions for Live Chat and Video Calls | RESPOK",
    "Discover RESPOK solutions for live chat and video calls on your website. Install with just one line of code and start engaging your visitors in real time.",
  ].map(normalize),
);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/webyar/g, "respok")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when a stored SEO text is one of the retired ones (so the site no longer shows it). */
export function isRetiredEnglishSeo(text: string | null | undefined): boolean {
  return !!text && RETIRED.has(normalize(text));
}
