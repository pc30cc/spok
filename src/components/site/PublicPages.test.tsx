import { afterEach, beforeAll, describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentType, ReactNode } from "react";
import { SiteLanguageProvider } from "./SiteLanguage";
import { DEFAULT_SETTINGS, type EnglishTemplate, type SiteSettings } from "@/lib/settings";
import type { PricingGroup, PublicPlan, RemotePlans } from "@/lib/plans";
import { loadRespokTemplate } from "@/components/respok/registry";

const state = vi.hoisted(() => ({
  data: {} as Record<string, unknown>,
  pathname: "/",
  search: {} as Record<string, unknown>,
  currentSlug: null as string | null,
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: (path: string) => (options: unknown) => ({
    options,
    fullPath: path,
    useLoaderData: () => state.data[path.replace(/\/$/, "") || "/"],
    useSearch: () => state.search,
  }),
  getRouteApi: () => ({ useLoaderData: () => state.data["root"] }),
  Link: ({
    children,
    to,
    params: _params,
    hash: _hash,
    search: _search,
    activeProps: _activeProps,
    inactiveProps: _inactiveProps,
    activeOptions: _activeOptions,
    preload: _preload,
    resetScroll: _resetScroll,
    ...props
  }: {
    children: ReactNode;
    to: string;
    params?: unknown;
    hash?: unknown;
    search?: unknown;
    activeProps?: unknown;
    inactiveProps?: unknown;
    activeOptions?: unknown;
    preload?: unknown;
    resetScroll?: unknown;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: state.pathname, hash: "", search: {} }),
  useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
    select({ location: { pathname: state.pathname } }),
  useNavigate: () => vi.fn(),
  notFound: () => new Error("not found"),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/settings.functions", () => ({ fetchSettings: vi.fn() }));
vi.mock("@/lib/seo.functions", () => ({ getPublicSeoPage: vi.fn() }));
vi.mock("@/lib/apps.functions", () => ({
  getPublicApps: vi.fn(),
  getPublicApp: vi.fn(),
}));
vi.mock("@/lib/catalog.functions", () => ({
  getPublicCatalog: vi.fn(),
  getPublicCatalogItem: vi.fn(),
}));
vi.mock("@/lib/plans.functions", () => ({
  getPublicPlans: vi.fn(),
  fetchPublicPlans: vi.fn(),
}));
vi.mock("@/lib/blog.functions", () => ({
  getPublishedPost: vi.fn(),
  listPublishedPosts: vi.fn(),
  listPublishedPostsPage: vi.fn(),
  listCategories: vi.fn(),
  BLOG_PAGE_SIZE: 9,
}));
vi.mock("@/lib/contact.functions", () => ({ submitContactMessage: vi.fn() }));
vi.mock("@/lib/captcha.functions", () => ({ getCaptchaChallenge: vi.fn() }));
vi.mock("@/lib/useCurrentPlan", () => ({ useCurrentPlanSlug: () => state.currentSlug }));

import { Route as Home } from "@/routes/index";
import { Route as About } from "@/routes/about";
import { Route as Pricing } from "@/routes/pricing";
import { Route as Products } from "@/routes/products.index";
import { Route as Product } from "@/routes/products.$slug";
import { Route as Solutions } from "@/routes/solutions.index";
import { Route as Solution } from "@/routes/solutions.$slug";
import { Route as Download } from "@/routes/download.index";
import { Route as App } from "@/routes/download.$slug";
import { Route as Contact } from "@/routes/contact";
import { Route as Sla } from "@/routes/sla";
import { Route as Help } from "@/routes/help";
import { Route as Terms } from "@/routes/terms";
import { Route as Privacy } from "@/routes/privacy";
import { Route as Blog } from "@/routes/blog.index";
import { Route as Post } from "@/routes/blog.$slug";
import { Route as Tag } from "@/routes/tag.$slug";

const routes = [
  ["/", Home],
  ["/about", About],
  ["/pricing", Pricing],
  ["/products", Products],
  ["/products/$slug", Product],
  ["/solutions", Solutions],
  ["/solutions/$slug", Solution],
  ["/download", Download],
  ["/download/$slug", App],
  ["/contact", Contact],
  ["/sla", Sla],
  ["/help", Help],
  ["/terms", Terms],
  ["/privacy", Privacy],
  ["/blog", Blog],
  ["/blog/$slug", Post],
  ["/tag/$slug", Tag],
] as const;

type RouteEntry = (typeof routes)[number];

/** Root of the last `hydrate` render, unmounted after each test that hydrates. */
let hydrated: Root | null = null;
function unmountHydrated() {
  const root = hydrated;
  hydrated = null;
  if (root) act(() => root.unmount());
}

/** Server-renders one public route component with the test fixtures. */
function renderRoute(
  [path, route]: RouteEntry,
  language: "fa" | "en",
  template: EnglishTemplate = "open",
  options: {
    remotePlans?: RemotePlans | null;
    search?: Record<string, unknown>;
    tweak?: (settings: SiteSettings) => void;
    /** Mount in the DOM (testing-library) instead of rendering server HTML. */
    client?: boolean;
    /** Render server HTML, then hydrate it in the DOM (checks for hydration mismatches). */
    hydrate?: boolean;
    /**
     * With `hydrate`: change the settings after the server render and before hydrating, so a
     * test can plant a server/client difference and prove the mismatch check catches it.
     */
    beforeHydrate?: (settings: SiteSettings) => void;
    /** Keep <script> tags (JSON-LD) in the server HTML; they are stripped by default. */
    keepScripts?: boolean;
  } = {},
) {
  const settings = structuredClone(DEFAULT_SETTINGS);
  settings.localization.language = language;
  settings.localization.englishTemplate = template;
  settings.brand.legalEnglishChrome = false;
  settings.localization.english = {
    "عنوان مقاله آزمایشی": "Sample article",
    "# متن مقاله آزمایشی": "# Sample article content",
  };
  options.tweak?.(settings);
  state.search = options.search ?? {};
  const item = {
    id: "1",
    title: "چت زنده",
    shortDesc: "چت زنده",
    description: "چت زنده",
    bullets: ["چت زنده"],
    slug: "chat",
    icon: "MessageSquare",
  };
  const app = {
    id: "1",
    platform: "ios",
    name: "وب‌یار برای آیفون",
    subtitle: "صندوق گفتگو و تماس، در جیب شما",
    shortDesc: "چت زنده",
    description: "چت زنده",
    features: ["چت زنده"],
    screenshots: [],
    downloadUrl: "",
    slug: "ios",
    version: "1.0",
    size: "",
    minOs: "",
  };
  const post = {
    id: "1",
    slug: "sample",
    title: "عنوان مقاله آزمایشی",
    excerpt: "چت زنده",
    content: "# متن مقاله آزمایشی",
    author: "سارا احمدی",
    tags: [],
    publishedAt: "2026-10-04T00:00:00Z",
    createdAt: "2026-10-04T00:00:00Z",
    updatedAt: "2026-10-04T00:00:00Z",
    coverImage: "",
  };
  state.pathname = path;
  state.data["root"] = {
    settings,
    productCatalog: [],
    solutionCatalog: [],
  };
  state.data[path] = {
    settings,
    seoOverride: null,
    apps: [app],
    app,
    others: [],
    categories: [],
    item,
    categoryTitle: "محصولات",
    related: [],
    remotePlans: options.remotePlans ?? null,
    page: { posts: [post], page: 1, total: 1, pageSize: 9 },
    post,
    posts: [post],
    slug: "CRM",
  };
  const Component = route.options.component as ComponentType;
  const tree = (
    <QueryClientProvider client={new QueryClient()}>
      <SiteLanguageProvider settings={settings}>
        <Component />
      </SiteLanguageProvider>
    </QueryClientProvider>
  );
  if (options.client) return { container: render(tree).container, post };
  if (options.hydrate) {
    const host = document.createElement("div");
    host.innerHTML = renderToString(tree);
    document.body.appendChild(host);
    options.beforeHydrate?.(settings);
    // Text and structure mismatches reach onRecoverableError, but React 19 only logs an
    // attribute mismatch (href, aria-*, hidden) with console.error and keeps the server's
    // value, so collect those logs too.
    const hydrationErrors: unknown[] = [];
    const consoleError = console.error;
    const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      const message = args.map((arg) => String(arg)).join(" ");
      if (/hydrat|didn't match/i.test(message)) hydrationErrors.push(message);
      else consoleError(...args);
    });
    try {
      act(() => {
        hydrated = hydrateRoot(host, tree, {
          onRecoverableError: (error) => hydrationErrors.push(error),
        });
      });
    } finally {
      spy.mockRestore();
    }
    return { container: host, post, hydrationErrors };
  }
  const html = renderToStaticMarkup(tree);
  const container = document.createElement("div");
  container.innerHTML = html;
  container
    .querySelectorAll(options.keepScripts ? "style" : "script,style")
    .forEach((node) => node.remove());
  return { container, post };
}

/** Blog content keeps its original language; strip it before checking the UI. */
function stripPostContent(
  container: HTMLElement,
  path: string,
  post: { title: string; excerpt: string; author: string },
) {
  if (!path.startsWith("/blog") && !path.startsWith("/tag")) return;
  expect(container.textContent).toContain(post.title);
  if (path === "/blog/$slug") expect(container.textContent).toContain("متن مقاله آزمایشی");
  for (const element of container.querySelectorAll("*")) {
    for (const attr of ["alt", "aria-label", "title"]) {
      const value = element.getAttribute(attr);
      if (value) element.setAttribute(attr, value.replace(post.title, ""));
    }
  }
  for (const node of container.querySelectorAll("*")) {
    for (const child of node.childNodes) {
      if (child.nodeType === 3)
        child.textContent =
          child.textContent
            ?.replace(post.title, "")
            .replace(post.excerpt, "")
            .replace(post.author, "")
            .replace("متن مقاله آزمایشی", "") ?? "";
    }
  }
}

for (const template of ["open", "thread"] as const) {
  describe(`public pages in English (${template} template)`, () => {
    beforeAll(async () => {
      await loadRespokTemplate(template);
    });
    for (const entry of routes) {
      const [path] = entry;
      it("renders " + path + " without Persian UI text", () => {
        const { container, post } = renderRoute(entry, "en", template);
        const root = container.querySelector(".respok");
        expect(root?.getAttribute("dir")).toBe("ltr");
        expect(root?.getAttribute("data-template")).toBe(template);
        expect(container.querySelector(".site-theme")).toBeNull();
        expect(container.querySelectorAll("h1").length).toBe(1);
        stripPostContent(container, path, post);
        const persian = container.textContent?.match(/[\u0600-\u06ff][\u0600-\u06ff\s،]*/g);
        expect(persian, path + ": " + persian?.join(" | ")).toBeNull();
        for (const element of container.querySelectorAll(
          "[alt],[title],[placeholder],[aria-label]",
        )) {
          for (const attribute of ["alt", "title", "placeholder", "aria-label"]) {
            expect(element.getAttribute(attribute) || "", path + " " + attribute).not.toMatch(
              /[\u0600-\u06ff]/,
            );
          }
        }
        expect(container.textContent).not.toMatch(/\bWebyar\b/);
      });
    }
  });
}

describe("public pages in Persian", () => {
  for (const entry of routes) {
    it("keeps the Persian design for " + entry[0], () => {
      const { container } = renderRoute(entry, "fa");
      expect(container.querySelector(".respok")).toBeNull();
      expect(container.querySelector(".site-theme")?.getAttribute("dir")).toBe("rtl");
    });
  }
});

/* ─── Pricing tabs ("Human support" / "Human + AI") ─────────────────────── */

function syncedPlan(
  slug: string,
  group: PricingGroup,
  usdMonthly: number,
  popular = false,
): PublicPlan {
  return {
    slug,
    name: slug,
    nameEn: `Plan ${slug}`,
    description: "",
    descriptionEn: `About ${slug}`,
    isFree: usdMonthly === 0,
    monthly: usdMonthly * 50_000,
    yearly: usdMonthly * 500_000,
    usdMonthly,
    usdYearly: usdMonthly * 10,
    features: ["Website chat widget"],
    limits: [],
    popular,
    group,
    maxOperators: 1,
  };
}

function syncedPlans(plans: PublicPlan[]): RemotePlans {
  const table = (list: PublicPlan[]) => ({
    plans: list.map((p) => p.name),
    rows: [{ label: "Operators", values: list.map((p) => String(p.usdMonthly)) }],
  });
  return {
    plans,
    comparison: table(plans),
    comparisons: {
      human: table(plans.filter((p) => p.group === "human")),
      human_ai: table(plans.filter((p) => p.group === "human_ai")),
    },
  };
}

const BOTH_TABS = syncedPlans([
  syncedPlan("h-free", "human", 0),
  syncedPlan("h-pro", "human", 29, true),
  syncedPlan("ai-start", "human_ai", 49),
  syncedPlan("ai-pro", "human_ai", 99, true),
]);

const pricingEntry = routes.find(([path]) => path === "/pricing") as RouteEntry;

function cardOf(container: HTMLElement, slug: string) {
  return container.querySelector(`#plan-${slug}`)?.closest("article") ?? null;
}

/** Text of a plan card, which holds its call to action (open: by heading id; thread: by name). */
function ctaOf(container: HTMLElement, slug: string): string {
  const card =
    cardOf(container, slug) ??
    [...container.querySelectorAll("article")].find(
      (a) => a.querySelector("h2")?.textContent?.trim() === `Plan ${slug}`,
    );
  return card?.textContent ?? "";
}

for (const template of ["open", "thread"] as const) {
  describe(`pricing tabs (${template} template)`, () => {
    beforeAll(async () => {
      await loadRespokTemplate(template);
    });
    afterEach(() => {
      cleanup();
      state.currentSlug = null;
    });

    it("server-renders both panels; the default tab comes from settings", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: BOTH_TABS,
      });
      const tablist = container.querySelector('[role="tablist"]');
      expect(tablist).not.toBeNull();
      const tabs = [...container.querySelectorAll('[role="tab"]')];
      expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(["Human support", "Human + AI"]);
      // Default setting: human_ai.
      expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["false", "true"]);
      expect(tabs.map((tab) => tab.getAttribute("tabindex"))).toEqual(["-1", "0"]);
      const panels = [...container.querySelectorAll('[role="tabpanel"]')];
      expect(panels).toHaveLength(2);
      for (const [i, tab] of tabs.entries()) {
        const panel = container.querySelector(`#${tab.getAttribute("aria-controls")}`);
        expect(panel?.getAttribute("role")).toBe("tabpanel");
        expect(panel?.getAttribute("aria-labelledby")).toBe(tab.id);
        expect(panel?.hasAttribute("hidden")).toBe(i === 0);
      }
      // Both panels are in the HTML, each with only its own plans and comparison.
      const [human, ai] = panels as [HTMLElement, HTMLElement];
      expect(human.textContent).toContain("Plan h-pro");
      // Its cards only (the "Bigger team?" pointer may name a Human + AI plan).
      const humanCards = [...human.querySelectorAll("article")].map((a) => a.textContent).join();
      expect(humanCards).not.toContain("Plan ai-pro");
      expect(ai.textContent).toContain("Plan ai-pro");
      expect(ai.textContent).not.toContain("Plan h-free");
      expect(ai.querySelectorAll("table thead th")).toHaveLength(3);
      // The badge follows is_popular, once per tab here.
      expect(human.textContent?.match(/Most popular/g)).toHaveLength(1);
      expect(ai.textContent?.match(/Most popular/g)).toHaveLength(1);
      // English labels only (no Persian from the app or the admin panel).
      expect(container.textContent).not.toMatch(/[\u0600-\u06ff]/);
      // One shared monthly/yearly control stays above the tabs.
      expect(container.querySelectorAll('[aria-label="Billing period"]').length).toBeLessThan(2);
    });

    it("opens the tab chosen in the admin panel", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: BOTH_TABS,
        tweak: (settings) => {
          settings.plans.defaultTab = "human";
        },
      });
      expect(container.querySelector("#plans-tab-human")?.getAttribute("aria-selected")).toBe(
        "true",
      );
      expect(container.querySelector("#plans-panel-ai")?.hasAttribute("hidden")).toBe(true);
    });

    it("?plans= overrides the setting", () => {
      const human = renderRoute(pricingEntry, "en", template, {
        remotePlans: BOTH_TABS,
        search: { plans: "human" },
      }).container;
      expect(human.querySelector("#plans-panel-human")?.hasAttribute("hidden")).toBe(false);
      expect(human.querySelector("#plans-panel-ai")?.hasAttribute("hidden")).toBe(true);
      const ai = renderRoute(pricingEntry, "en", template, {
        remotePlans: BOTH_TABS,
        search: { plans: "ai" },
        tweak: (settings) => {
          settings.plans.defaultTab = "human";
        },
      }).container;
      expect(ai.querySelector("#plans-panel-ai")?.hasAttribute("hidden")).toBe(false);
    });

    it("shows one list without tabs when a tab has no plans", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: syncedPlans([
          syncedPlan("h-free", "human", 0),
          syncedPlan("h-pro", "human", 29, true),
        ]),
      });
      expect(container.querySelector('[role="tablist"]')).toBeNull();
      expect(container.querySelector('[role="tabpanel"]')).toBeNull();
      expect(container.textContent).toContain("Plan h-pro");
    });

    it("hides the Human + AI tab and its plans when AI is switched off", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: BOTH_TABS,
        tweak: (settings) => {
          settings.aiMarketing.enabled = false;
        },
      });
      expect(container.querySelector('[role="tablist"]')).toBeNull();
      expect(container.textContent).toContain("Plan h-pro");
      expect(container.textContent).not.toContain("Plan ai-start");
      expect(container.textContent).not.toContain("Human + AI");
    });

    it("shows no built-in example plans when the AI switch hides every synced plan", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: syncedPlans([
          syncedPlan("ai-start", "human_ai", 49),
          syncedPlan("ai-pro", "human_ai", 99, true),
        ]),
        tweak: (settings) => {
          settings.aiMarketing.enabled = false;
        },
      });
      expect(container.querySelector('[role="tablist"]')).toBeNull();
      expect(container.textContent).not.toContain("Plan ai-start");
      expect(container.querySelector("table")).toBeNull();
      // The built-in example plans (Free / Startup / Pro / Business) are not shown instead.
      expect(container.querySelectorAll("article")).toHaveLength(0);
      expect(container.textContent).not.toMatch(/\$\d/);
    });

    it("compares the visitor's plan by price across tabs, without switching tab", () => {
      state.currentSlug = "h-pro";
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: BOTH_TABS,
        tweak: (settings) => {
          settings.plans.defaultTab = "human";
        },
      });
      // Still the default tab, although the user's plan decides nothing about it.
      expect(container.querySelector("#plans-panel-human")?.hasAttribute("hidden")).toBe(false);
      expect(ctaOf(container, "h-pro")).toContain("Your current plan");
      expect(ctaOf(container, "h-free")).toContain("Not available");
      // A pricier Human + AI plan is an upgrade from a human plan.
      expect(ctaOf(container, "ai-start")).toContain("Upgrade plan");
      expect(ctaOf(container, "ai-pro")).toContain("Upgrade plan");
    });

    it("treats cheaper plans of the other tab as not available", () => {
      state.currentSlug = "ai-start";
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: BOTH_TABS,
      });
      expect(ctaOf(container, "h-pro")).toContain("Not available");
      expect(ctaOf(container, "ai-start")).toContain("Your current plan");
      expect(ctaOf(container, "ai-pro")).toContain("Upgrade plan");
    });

    it("switches tabs on click and with the arrow keys, keeping other URL parameters", () => {
      window.history.replaceState(null, "", "/pricing?utm_source=mail");
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: BOTH_TABS,
        client: true,
      });
      const human = container.querySelector("#plans-tab-human") as HTMLElement;
      const ai = container.querySelector("#plans-tab-ai") as HTMLElement;
      act(() => {
        fireEvent.click(human);
      });
      expect(human.getAttribute("aria-selected")).toBe("true");
      expect(container.querySelector("#plans-panel-human")?.hasAttribute("hidden")).toBe(false);
      expect(container.querySelector("#plans-panel-ai")?.hasAttribute("hidden")).toBe(true);
      const params = new URLSearchParams(window.location.search);
      expect(params.get("plans")).toBe("human");
      expect(params.get("utm_source")).toBe("mail");

      act(() => {
        fireEvent.keyDown(human, { key: "ArrowRight" });
      });
      expect(ai.getAttribute("aria-selected")).toBe("true");
      expect(document.activeElement).toBe(ai);
      expect(new URLSearchParams(window.location.search).get("plans")).toBe("ai");
      act(() => {
        fireEvent.keyDown(ai, { key: "Home" });
      });
      expect(human.getAttribute("aria-selected")).toBe("true");
      window.history.replaceState(null, "", "/");
    });
  });
}

describe("pricing comparison (thread template)", () => {
  beforeAll(async () => {
    await loadRespokTemplate("thread");
  });

  it("shades every popular column, not only the first", () => {
    const { container } = renderRoute(pricingEntry, "en", "thread", {
      remotePlans: syncedPlans([
        syncedPlan("h-free", "human", 0),
        syncedPlan("h-pro", "human", 29, true),
        syncedPlan("h-team", "human", 59, true),
      ]),
    });
    const shaded = [...container.querySelectorAll("table thead th")].map((th) =>
      th.className.includes("bg-rpk-signal-soft"),
    );
    expect(shaded).toEqual([false, false, true, true]);
  });
});

/* ─── "Contact sales" only for a plan without a price, never by slug ─────── */

const SIGNUP = "https://app.example.test/signup";
const withSignup = (settings: SiteSettings) => {
  settings.auth.signupUrl = SIGNUP;
};

const PANEL = "https://app.example.test/panel";
const withSignupAndPanel = (settings: SiteSettings) => {
  settings.auth.signupUrl = SIGNUP;
  settings.auth.panelUrl = PANEL;
};

/** A synced plan with no price at all (the app's "contact us" plan). */
function unpricedPlan(slug: string, group: PricingGroup): PublicPlan {
  return {
    ...syncedPlan(slug, group, 0),
    isFree: false,
    monthly: null,
    yearly: null,
    usdMonthly: null,
    usdYearly: null,
  };
}

/** The app's public lineup (owner, 2026-11-30): Business sits in the Human + AI tab. */
const LINEUP = syncedPlans([
  syncedPlan("free", "human", 0),
  syncedPlan("startup", "human", 29),
  syncedPlan("pro", "human_ai", 59, true),
  syncedPlan("business", "human_ai", 99),
  // An old slug that used to be forced to "Contact sales": priced, so it is not.
  syncedPlan("enterprise", "human_ai", 199),
]);

/** Links of an English plan card (open: by heading id; thread: by name). */
function ctaLinksOf(container: HTMLElement, slug: string): string[] {
  const card =
    cardOf(container, slug) ??
    [...container.querySelectorAll("article")].find(
      (a) => a.querySelector("h2")?.textContent?.trim() === `Plan ${slug}`,
    );
  return [...(card?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href") ?? "");
}

for (const template of ["open", "thread"] as const) {
  describe(`pricing calls to action (${template} template)`, () => {
    beforeAll(async () => {
      await loadRespokTemplate(template);
    });
    afterEach(() => {
      cleanup();
      state.currentSlug = null;
    });

    it("never makes a priced plan Contact sales, whatever its slug", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: LINEUP,
        tweak: withSignup,
      });
      expect(ctaOf(container, "free")).toContain("Get started");
      expect(ctaLinksOf(container, "free")).toEqual([SIGNUP]);
      for (const slug of ["startup", "pro", "business", "enterprise"]) {
        expect(ctaOf(container, slug)).toContain("Start free");
        expect(ctaOf(container, slug)).not.toContain("Contact sales");
        expect(ctaLinksOf(container, slug)).toEqual([SIGNUP]);
      }
      // The page's own "Questions about plans?" section keeps its link; no plan card has one.
      const cards = [...container.querySelectorAll("article")];
      expect(cards).toHaveLength(5);
      expect(cards.filter((card) => card.textContent?.includes("Contact sales"))).toHaveLength(0);
    });

    it("keeps Contact sales for a plan without a price", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: syncedPlans([
          syncedPlan("startup", "human", 29),
          unpricedPlan("custom", "human"),
        ]),
        tweak: withSignup,
      });
      expect(ctaOf(container, "custom")).toContain("Contact sales");
      expect(ctaLinksOf(container, "custom")).toEqual(["/contact"]);
      expect(ctaOf(container, "startup")).toContain("Start free");
    });

    it("sends a signed-in visitor's upgrades to the panel, never to /contact", () => {
      state.currentSlug = "startup";
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: LINEUP,
        tweak: withSignupAndPanel,
      });
      expect(ctaOf(container, "startup")).toContain("Your current plan");
      expect(ctaOf(container, "free")).toContain("Not available");
      for (const slug of ["pro", "business", "enterprise"]) {
        expect(ctaOf(container, slug)).toContain("Upgrade plan");
        expect(ctaOf(container, slug)).not.toContain("Contact sales");
        expect(ctaLinksOf(container, slug)).toEqual([PANEL]);
      }
    });

    it("gives the built-in Business plan the same Start free button", () => {
      const { container } = renderRoute(pricingEntry, "en", template, { tweak: withSignup });
      const business = [...container.querySelectorAll("article")].find(
        (card) => card.querySelector("h2, h3")?.textContent?.trim() === "Business",
      );
      expect(business?.textContent).toContain("Start free");
      expect(business?.textContent).not.toContain("Contact sales");
      expect(
        [...(business?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href")),
      ).toEqual([SIGNUP]);
    });
  });
}

describe("pricing calls to action (Persian page)", () => {
  afterEach(() => {
    cleanup();
    state.currentSlug = null;
  });

  /** The card of a plan (the Persian card has no id; synced names are the slugs here). */
  function faCardOf(container: HTMLElement, name: string): HTMLElement | null {
    const heading = [...container.querySelectorAll("h3")].find(
      (h) => h.textContent?.trim() === name,
    );
    return heading?.closest<HTMLElement>(".rounded-2xl") ?? null;
  }
  const linksOf = (card: HTMLElement | null) =>
    [...(card?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href") ?? "");

  it("never makes a priced plan «تماس با فروش», whatever its slug", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: LINEUP,
      tweak: withSignup,
    });
    expect(faCardOf(container, "free")?.textContent).toContain("شروع کنید");
    for (const slug of ["startup", "pro", "business", "enterprise"]) {
      const card = faCardOf(container, slug);
      expect(card?.textContent).toContain("شروع رایگان");
      expect(card?.textContent).not.toContain("تماس با فروش");
      expect(linksOf(card)).toEqual([SIGNUP]);
    }
    expect(container.textContent).not.toContain("تماس با فروش");
  });

  it("keeps «تماس با فروش» for a plan without a price", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: syncedPlans([
        syncedPlan("startup", "human", 29),
        unpricedPlan("custom", "human"),
      ]),
      tweak: withSignup,
    });
    const card = faCardOf(container, "custom");
    expect(card?.textContent).toContain("تماس با فروش");
    expect(card?.textContent).toContain("تماس بگیرید");
    expect(linksOf(card)).toEqual(["/contact"]);
  });

  it("sends a signed-in visitor's upgrades to the panel, never to /contact", () => {
    state.currentSlug = "startup";
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: LINEUP,
      tweak: withSignupAndPanel,
    });
    expect(faCardOf(container, "startup")?.textContent).toContain("پلن فعلی شما");
    expect(faCardOf(container, "free")?.textContent).toContain("در دسترس نیست");
    for (const slug of ["pro", "business", "enterprise"]) {
      const card = faCardOf(container, slug);
      expect(card?.textContent).toContain("ارتقاء پلن");
      expect(card?.textContent).not.toContain("تماس با فروش");
      expect(linksOf(card)).toEqual([PANEL]);
    }
  });

  it("gives the built-in Business plan «شروع رایگان»", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", { tweak: withSignup });
    const card = faCardOf(container, "تجاری");
    expect(card?.textContent).toContain("شروع رایگان");
    expect(card?.textContent).not.toContain("تماس با فروش");
    expect(linksOf(card)).toEqual([SIGNUP]);
  });
});

/* ─── Persian pricing page: the same tabs with Persian labels ───────────── */

describe("pricing tabs (Persian page)", () => {
  afterEach(() => {
    cleanup();
    state.currentSlug = null;
  });

  /** Persian cards have no id; find the card by the plan name (slug here). */
  function faCard(container: HTMLElement, slug: string): string {
    const heading = [...container.querySelectorAll("h3")].find(
      (h) => h.textContent?.trim() === slug,
    );
    return heading?.closest(".rounded-2xl")?.textContent ?? "";
  }

  it("server-renders both panels with Persian labels; the default tab comes from settings", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", { remotePlans: BOTH_TABS });
    const tabs = [...container.querySelectorAll('[role="tab"]')];
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      "پشتیبانی انسانی",
      "انسان + هوش مصنوعی",
    ]);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    const panels = [...container.querySelectorAll('[role="tabpanel"]')] as HTMLElement[];
    expect(panels).toHaveLength(2);
    for (const [i, tab] of tabs.entries()) {
      const panel = container.querySelector(`#${tab.getAttribute("aria-controls")}`);
      expect(panel?.getAttribute("aria-labelledby")).toBe(tab.id);
      expect(panel?.hasAttribute("hidden")).toBe(i === 0);
    }
    const [human, ai] = panels as [HTMLElement, HTMLElement];
    expect(human.textContent).toContain("h-pro");
    // Its cards only (the "Bigger team?" pointer may name a Human + AI plan).
    const humanCards = [...human.querySelectorAll("h3")].map((h) => h.textContent).join();
    expect(humanCards).not.toContain("ai-pro");
    expect(ai.textContent).toContain("ai-pro");
    expect(ai.querySelectorAll("table thead th")).toHaveLength(3);
    expect(human.textContent?.match(/پیشنهادی/g)).toHaveLength(1);
  });

  it("follows plans.defaultTab and ?plans=", () => {
    const human = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: BOTH_TABS,
      tweak: (settings) => {
        settings.plans.defaultTab = "human";
      },
    }).container;
    expect(human.querySelector("#pricing-panel-human")?.hasAttribute("hidden")).toBe(false);
    expect(human.querySelector("#pricing-panel-human_ai")?.hasAttribute("hidden")).toBe(true);
    const ai = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: BOTH_TABS,
      search: { plans: "ai" },
      tweak: (settings) => {
        settings.plans.defaultTab = "human";
      },
    }).container;
    expect(ai.querySelector("#pricing-panel-human_ai")?.hasAttribute("hidden")).toBe(false);
  });

  it("hides the Human + AI tab and its plans when AI is switched off", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: BOTH_TABS,
      tweak: (settings) => {
        settings.aiMarketing.enabled = false;
      },
    });
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    expect(container.textContent).toContain("h-pro");
    expect(container.textContent).not.toContain("ai-start");
    expect(container.textContent).not.toContain("انسان + هوش مصنوعی");
  });

  it("shows no built-in example plans when the AI switch hides every synced plan", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: syncedPlans([syncedPlan("ai-start", "human_ai", 49)]),
      tweak: (settings) => {
        settings.aiMarketing.enabled = false;
      },
    });
    expect(container.textContent).not.toContain("ai-start");
    expect(container.textContent).not.toContain("استارتاپ");
    expect(container.textContent).not.toContain("حرفه‌ای");
    expect(container.querySelector("table")).toBeNull();
  });

  it("shows one list without tabs when a tab has no plans", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: syncedPlans([
        syncedPlan("h-free", "human", 0),
        syncedPlan("h-pro", "human", 29, true),
      ]),
    });
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    expect(container.textContent).toContain("h-pro");
  });

  it("decides the logged-in buttons by price, not list position", () => {
    state.currentSlug = "h-pro";
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      // sort_order puts the Human + AI plan first; it is still an upgrade (pricier).
      remotePlans: syncedPlans([
        syncedPlan("ai-start", "human_ai", 49),
        syncedPlan("h-free", "human", 0),
        syncedPlan("h-pro", "human", 29),
        syncedPlan("h-cheap", "human", 9),
      ]),
    });
    // Default tab stays human_ai although the visitor's plan is in the other tab.
    expect(container.querySelector("#pricing-panel-human_ai")?.hasAttribute("hidden")).toBe(false);
    expect(faCard(container, "ai-start")).toContain("ارتقاء پلن");
    expect(faCard(container, "h-pro")).toContain("پلن فعلی شما");
    expect(faCard(container, "h-free")).toContain("در دسترس نیست");
    expect(faCard(container, "h-cheap")).toContain("در دسترس نیست");
  });

  it("switches tabs on click and keeps other URL parameters", () => {
    // framer-motion's whileInView needs IntersectionObserver, which jsdom lacks.
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      },
    );
    window.history.replaceState(null, "", "/pricing?utm_source=mail");
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: BOTH_TABS,
      client: true,
    });
    const human = container.querySelector("#pricing-tab-human") as HTMLElement;
    act(() => {
      fireEvent.click(human);
    });
    expect(human.getAttribute("aria-selected")).toBe("true");
    expect(container.querySelector("#pricing-panel-human_ai")?.hasAttribute("hidden")).toBe(true);
    const params = new URLSearchParams(window.location.search);
    expect(params.get("plans")).toBe("human");
    expect(params.get("utm_source")).toBe("mail");
    window.history.replaceState(null, "", "/");
    vi.unstubAllGlobals();
  });
});

/* ─── Free-trial banner and the "Bigger team?" pointer ──────────────────── */

const SIGNUP_URL = "https://app.example.test/signup";

/** Both tabs, with a Human + AI plan pricier than every Human plan and unlimited operators. */
function withBusiness(trialDays: number | null | undefined): RemotePlans {
  const business: PublicPlan = {
    ...syncedPlan("ai-top", "human_ai", 199),
    name: "تجاری",
    nameEn: "Business",
    unlimitedOperators: true,
  };
  return {
    ...syncedPlans([...BOTH_TABS.plans, business]),
    signupTrialDays: trialDays,
  };
}

/** Stubs what jsdom lacks for the client renders: IntersectionObserver and scrollIntoView. */
function stubBrowser() {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  return scroll;
}

for (const template of ["open", "thread"] as const) {
  describe(`free trial and bigger-team pointer (${template} template)`, () => {
    beforeAll(async () => {
      await loadRespokTemplate(template);
    });
    afterEach(() => {
      cleanup();
      vi.unstubAllGlobals();
    });

    it("server-renders the trial banner in the Human + AI panel, above its cards", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: withBusiness(7),
        tweak: withSignup,
      });
      const ai = container.querySelector("#plans-panel-ai") as HTMLElement;
      const human = container.querySelector("#plans-panel-human") as HTMLElement;
      const banner = ai.querySelector("aside") as HTMLElement;
      expect(banner).not.toBeNull();
      expect(banner.textContent).toContain("Try everything free for 7 days");
      expect(banner.textContent).toContain("Starts the moment you sign up, no payment");
      const title = banner.querySelector(`#${CSS.escape(banner.getAttribute("aria-labelledby")!)}`);
      expect(title?.textContent).toContain("Try everything free for 7 days");
      const link = [...banner.querySelectorAll("a")].find((a) =>
        a.textContent?.includes("Start free trial"),
      );
      expect(link?.getAttribute("href")).toBe(SIGNUP_URL);
      // Above the cards: the banner comes before the first plan card in the panel.
      const firstCard = ai.querySelector("article") as HTMLElement;
      expect(banner.compareDocumentPosition(firstCard) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
      expect(human.textContent).not.toContain("Try everything free");
      expect(container.textContent).not.toContain("14 days");
    });

    it("shows the banner above the one list when there are no tabs", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: {
          ...syncedPlans([syncedPlan("h-free", "human", 0), syncedPlan("h-pro", "human", 29)]),
          signupTrialDays: 30,
        },
      });
      expect(container.querySelector('[role="tablist"]')).toBeNull();
      expect(container.textContent).toContain("Try everything free for 30 days");
      // No tabs: no pointer to another tab either.
      expect(container.textContent).not.toContain("Bigger team?");
    });

    it("shows no banner unless the app reports a trial", () => {
      for (const days of [null, undefined, 0, -3]) {
        const { container } = renderRoute(pricingEntry, "en", template, {
          remotePlans: withBusiness(days),
        });
        expect(container.textContent, String(days)).not.toContain("Try everything free");
        expect(container.textContent, String(days)).not.toContain("Start free trial");
      }
      // The built-in example plans never carry it.
      const { container } = renderRoute(pricingEntry, "en", template, { remotePlans: null });
      expect(container.textContent).not.toContain("Try everything free");
    });

    it("points from the Human support cards to a Human + AI plan with more operators", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: withBusiness(7),
      });
      const human = container.querySelector("#plans-panel-human") as HTMLElement;
      const ai = container.querySelector("#plans-panel-ai") as HTMLElement;
      expect(human.textContent).toContain(
        "Bigger team? The Business plan, with unlimited operators, is in the Human + AI tab.",
      );
      const button = [...human.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === "See plan",
      );
      expect(button?.getAttribute("type")).toBe("button");
      expect(button?.getAttribute("aria-controls")).toBe("plans-panel-ai");
      const described = human.querySelector(
        `#${CSS.escape(button!.getAttribute("aria-describedby")!)}`,
      );
      expect(described?.textContent).toContain("Bigger team?");
      // Under the cards: after the last plan card of the panel.
      const cards = human.querySelectorAll("article");
      expect(
        (cards[cards.length - 1] as HTMLElement).compareDocumentPosition(button!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(ai.textContent).not.toContain("Bigger team?");
    });

    it("chooses the plan by operators and tab only, and names unlimited operators only when so", () => {
      // The Human + AI plan with the most operators wins, though it is the cheaper one and
      // whatever its slug; its operators are not unlimited here.
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: syncedPlans([
          syncedPlan("free", "human", 0),
          { ...syncedPlan("business", "human", 59), nameEn: "Team", maxOperators: 10 },
          { ...syncedPlan("x1", "human_ai", 49), nameEn: "Scale", maxOperators: 25 },
          { ...syncedPlan("x2", "human_ai", 89), nameEn: "Assist", maxOperators: 5 },
        ]),
      });
      expect(container.textContent).toContain(
        "Bigger team? The Scale plan is in the Human + AI tab.",
      );
      // No plan of the other tab has more operators than every Human plan: no pointer, even
      // for a pricier unlimited plan when a Human plan is unlimited too (the owner's lineup).
      const none = renderRoute(pricingEntry, "en", template, {
        remotePlans: syncedPlans([
          syncedPlan("h-free", "human", 0),
          { ...syncedPlan("h-top", "human", 59), unlimitedOperators: true, maxOperators: null },
          { ...syncedPlan("enterprise", "human_ai", 199), unlimitedOperators: true },
        ]),
      }).container;
      expect(none.querySelector('[role="tablist"]')).not.toBeNull();
      expect(none.textContent).not.toContain("Bigger team?");
      // A pricier Human + AI plan with as many operators is not "bigger" either.
      const samePrice = renderRoute(pricingEntry, "en", template, {
        remotePlans: syncedPlans([
          { ...syncedPlan("h-pro", "human", 29), maxOperators: 10 },
          { ...syncedPlan("ai-pro", "human_ai", 99), maxOperators: 10 },
        ]),
      }).container;
      expect(samePrice.textContent).not.toContain("Bigger team?");
    });

    it("See plan opens the Human + AI tab like a click, focuses it and scrolls to it", () => {
      const scroll = stubBrowser();
      window.history.replaceState(null, "", "/pricing?plans=human&utm_source=mail");
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: withBusiness(7),
        search: { plans: "human" },
        client: true,
      });
      const aiTab = container.querySelector("#plans-tab-ai") as HTMLElement;
      expect(aiTab.getAttribute("aria-selected")).toBe("false");
      const button = [...container.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === "See plan",
      ) as HTMLElement;
      act(() => {
        fireEvent.click(button);
      });
      expect(aiTab.getAttribute("aria-selected")).toBe("true");
      expect(container.querySelector("#plans-panel-ai")?.hasAttribute("hidden")).toBe(false);
      expect(container.querySelector("#plans-panel-human")?.hasAttribute("hidden")).toBe(true);
      expect(document.activeElement).toBe(aiTab);
      expect(scroll).toHaveBeenCalled();
      const params = new URLSearchParams(window.location.search);
      expect(params.get("plans")).toBe("ai");
      expect(params.get("utm_source")).toBe("mail");
      expect(window.location.pathname).toBe("/pricing");
      window.history.replaceState(null, "", "/");
    });

    it("hydrates the server HTML without a mismatch", () => {
      stubBrowser();
      const { container, hydrationErrors } = renderRoute(pricingEntry, "en", template, {
        remotePlans: withBusiness(7),
        hydrate: true,
      });
      expect(hydrationErrors).toEqual([]);
      expect(container.textContent).toContain("Try everything free for 7 days");
      expect(container.textContent).toContain("Bigger team?");
      unmountHydrated();
    });

    it("catches an attribute that differs between server and client", () => {
      stubBrowser();
      const { hydrationErrors } = renderRoute(pricingEntry, "en", template, {
        remotePlans: withBusiness(7),
        hydrate: true,
        beforeHydrate: (settings) => {
          settings.auth.signupUrl = "https://example.test/client-only-signup";
        },
      });
      expect(hydrationErrors?.length).toBeGreaterThan(0);
      unmountHydrated();
    });
  });
}

describe("free trial and bigger-team pointer (Persian page)", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("server-renders the banner with Persian digits in the Human + AI panel", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: withBusiness(7),
      tweak: withSignup,
    });
    const ai = container.querySelector("#pricing-panel-human_ai") as HTMLElement;
    const human = container.querySelector("#pricing-panel-human") as HTMLElement;
    const banner = ai.querySelector("aside") as HTMLElement;
    expect(banner.textContent).toContain("۷ روز آزمایش رایگان با همهٔ امکانات");
    expect(banner.textContent).toContain("بلافاصله بعد از ثبت‌نام، بدون پرداخت");
    expect(banner.textContent).not.toMatch(/\d/);
    const link = banner.querySelector("a");
    expect(link?.textContent).toContain("شروع آزمایش رایگان");
    expect(link?.getAttribute("href")).toBe(SIGNUP_URL);
    expect(banner.getAttribute("aria-labelledby")).toBe("pricing-trial-title");
    expect(
      banner.compareDocumentPosition(ai.querySelector("h3") as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(human.textContent).not.toContain("آزمایش رایگان");
    expect(container.querySelector(".site-theme")?.getAttribute("dir")).toBe("rtl");
  });

  it("shows the banner above the one list without tabs, and nothing without a trial", () => {
    const single = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: {
        ...syncedPlans([syncedPlan("h-free", "human", 0), syncedPlan("h-pro", "human", 29)]),
        signupTrialDays: 14,
      },
    }).container;
    expect(single.textContent).toContain("۱۴ روز آزمایش رایگان با همهٔ امکانات");
    expect(single.textContent).not.toContain("تیم بزرگ‌تری دارید؟");
    for (const days of [null, undefined, 0]) {
      const { container } = renderRoute(pricingEntry, "fa", "open", {
        remotePlans: withBusiness(days),
      });
      expect(container.textContent, String(days)).not.toContain("آزمایش رایگان");
    }
    const builtIn = renderRoute(pricingEntry, "fa", "open", { remotePlans: null }).container;
    expect(builtIn.textContent).not.toContain("آزمایش رایگان");
  });

  it("points from the Human support panel to a Human + AI plan with more operators", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: withBusiness(7),
    });
    const human = container.querySelector("#pricing-panel-human") as HTMLElement;
    expect(human.textContent).toContain(
      "تیم بزرگ‌تری دارید؟ پلن «تجاری» با اپراتور نامحدود در تب «انسان + هوش مصنوعی» است.",
    );
    const button = [...human.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("دیدن پلن"),
    );
    expect(button?.getAttribute("aria-controls")).toBe("pricing-panel-human_ai");
    expect(container.querySelector("#pricing-panel-human_ai")?.textContent).not.toContain(
      "تیم بزرگ‌تری",
    );
    // Not by slug or price: a pricier plan named "business" in the Human + AI tab with no more
    // operators than a Human plan is never pointed at.
    const none = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: syncedPlans([
        { ...syncedPlan("h-top", "human", 59), unlimitedOperators: true, maxOperators: null },
        { ...syncedPlan("business", "human_ai", 199), unlimitedOperators: true },
      ]),
    }).container;
    expect(none.querySelector('[role="tablist"]')).not.toBeNull();
    expect(none.textContent).not.toContain("تیم بزرگ‌تری");
  });

  it("دیدن پلن switches to the Human + AI tab without a reload and focuses it", () => {
    const scroll = stubBrowser();
    window.history.replaceState(null, "", "/pricing?utm_source=mail");
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: withBusiness(7),
      search: { plans: "human" },
      client: true,
    });
    const aiTab = container.querySelector("#pricing-tab-human_ai") as HTMLElement;
    const button = [...container.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("دیدن پلن"),
    ) as HTMLElement;
    act(() => {
      fireEvent.click(button);
    });
    expect(aiTab.getAttribute("aria-selected")).toBe("true");
    expect(container.querySelector("#pricing-panel-human_ai")?.hasAttribute("hidden")).toBe(false);
    expect(container.querySelector("#pricing-panel-human")?.hasAttribute("hidden")).toBe(true);
    expect(document.activeElement).toBe(aiTab);
    expect(scroll).toHaveBeenCalled();
    const params = new URLSearchParams(window.location.search);
    expect(params.get("plans")).toBe("ai");
    expect(params.get("utm_source")).toBe("mail");
    window.history.replaceState(null, "", "/");
  });

  it("hydrates the server HTML without a mismatch", () => {
    stubBrowser();
    const { container, hydrationErrors } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: withBusiness(7),
      hydrate: true,
    });
    expect(hydrationErrors).toEqual([]);
    expect(container.textContent).toContain("۷ روز آزمایش رایگان");
    expect(container.textContent).toContain("تیم بزرگ‌تری دارید؟");
    unmountHydrated();
  });

  it("catches an attribute that differs between server and client", () => {
    stubBrowser();
    const { hydrationErrors } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: withBusiness(7),
      hydrate: true,
      beforeHydrate: (settings) => {
        settings.auth.signupUrl = "https://example.test/client-only-signup";
      },
    });
    expect(hydrationErrors?.length).toBeGreaterThan(0);
    unmountHydrated();
  });
});

/* ─── Built-in fallback plans and Bale (never on this site) ─────────────── */

const homeEntry = routes.find(([path]) => path === "/") as RouteEntry;

/**
 * Synced plans that list Bale, as an app with `bale: true` might send them, with Bale named in
 * a feature, a comparison row and the plan descriptions.
 */
function withBale(plans: RemotePlans): RemotePlans {
  const addRow = (table: RemotePlans["comparison"]) => ({
    ...table,
    rows: [...table.rows, { label: "بله", values: table.plans.map(() => true) }],
  });
  return {
    plans: plans.plans.map((plan) => ({
      ...plan,
      description: "تلگرام، واتس‌اپ و بله در صندوق گفتگو",
      descriptionEn: "Telegram, WhatsApp and Bale in the inbox",
      features: [...plan.features, "بله", "Bale"],
    })),
    comparison: addRow(plans.comparison),
    comparisons: plans.comparisons && {
      human: addRow(plans.comparisons.human),
      human_ai: addRow(plans.comparisons.human_ai),
    },
  };
}

for (const template of ["open", "thread"] as const) {
  describe(`built-in plans and Bale (${template} template)`, () => {
    beforeAll(async () => {
      await loadRespokTemplate(template);
    });

    it("shows the six-plan lineup in two tabs, in US dollars, when the app sends no plans", () => {
      const { container } = renderRoute(pricingEntry, "en", template);
      const text = container.textContent ?? "";
      const name = (card: Element) => card.querySelector("h2, h3")?.textContent?.trim();
      const tabs = [...container.querySelectorAll('[role="tab"]')];
      expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(["Human support", "Human + AI"]);
      const human = container.querySelector("#plans-panel-human") as HTMLElement;
      const ai = container.querySelector("#plans-panel-ai") as HTMLElement;
      // Each tab's plans in the app's order: the card heading is the plan name. No Free plan.
      expect([...human.querySelectorAll("article")].map(name)).toEqual([
        "Startup",
        "Pro",
        "Business",
      ]);
      expect([...ai.querySelectorAll("article")].map(name)).toEqual([
        "Startup + AI",
        "Pro + AI",
        "Business + AI",
      ]);
      expect(text).not.toMatch(/\bFree\b(?! trial)/);
      const priceOf = (panel: HTMLElement) =>
        [...panel.querySelectorAll("article")].map((card) => card.textContent?.match(/\$\d+/)?.[0]);
      expect(priceOf(human)).toEqual(["$12", "$29", "$59"]);
      expect(priceOf(ai)).toEqual(["$19", "$39", "$79"]);
      expect(text).not.toContain("Toman");
      expect(text).not.toContain("Enterprise");
      // "Most popular" on Pro and Pro + AI, once per tab.
      const popular = (panel: HTMLElement) =>
        [...panel.querySelectorAll("article")]
          .filter((card) => card.textContent?.includes("Most popular"))
          .map(name);
      expect(popular(human)).toEqual(["Pro"]);
      expect(popular(ai)).toEqual(["Pro + AI"]);
      // Operators: 3, 10 and unlimited; the "+ AI" plans as their base plan; one domain each.
      for (const panel of [human, ai]) {
        const cards = [...panel.querySelectorAll("article")];
        expect(cards.map((card) => limitRowsOf(card)[0])).toEqual([
          ["Operators", "3"],
          ["Operators", "10"],
          ["Operators", "Unlimited"],
        ]);
        for (const card of cards)
          expect(limitRowsOf(card).find(([label]) => label === "Domains")).toEqual([
            "Domains",
            "1",
          ]);
      }
      // Business is everything without AI; each "+ AI" plan has the AI agent.
      for (const card of human.querySelectorAll("article"))
        expect(card.textContent).not.toContain("AI agent");
      expect(comparisonRow(human, "AI agent")).toEqual([
        "Not included",
        "Not included",
        "Not included",
      ]);
      for (const card of ai.querySelectorAll("article"))
        expect(card.textContent).toContain("AI agent");
      expect(ai.querySelectorAll("table thead th")).toHaveLength(4);
      expect(comparisonRow(ai, "Operators")).toEqual(["3", "10", "Unlimited"]);
      // No pointer: no Human + AI plan has more operators than Business (unlimited).
      expect(text).not.toContain("Bigger team?");
      // Never a trial banner for the built-in plans.
      expect(text).not.toContain("Try everything free");
      expect(text).not.toMatch(/bale/i);
    });

    it("shows only the three Human support plans, without tabs, when AI is switched off", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        tweak: (settings) => {
          settings.aiMarketing.enabled = false;
        },
      });
      expect(container.querySelector('[role="tablist"]')).toBeNull();
      expect(
        [...container.querySelectorAll("article")].map((card) =>
          card.querySelector("h2, h3")?.textContent?.trim(),
        ),
      ).toEqual(["Startup", "Pro", "Business"]);
      expect(container.querySelector("table")).not.toBeNull();
      expect(container.textContent).not.toContain("AI");
    });

    it("works the yearly saving out from the built-in prices (yearly = 10x monthly)", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        tweak: (settings) => {
          settings.plans = { ...settings.plans, showYearly: true };
        },
      });
      expect(container.textContent).toContain("Save up to 17%");
      expect(container.textContent).not.toContain("20%");
    });

    it("gates call and AI features of the built-in plans by the admin switches", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        tweak: (settings) => {
          settings.videoCall.enabled = false;
          settings.aiMarketing.enabled = false;
        },
      });
      const text = container.textContent ?? "";
      expect(text).toContain("Startup");
      expect(text).not.toContain("AI agent");
      expect(text).not.toContain("Voice and video calls");
      expect(text).not.toContain("Call center");
    });

    it("never shows Bale, even when a synced plan lists it", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: withBale(BOTH_TABS),
      });
      expect(container.textContent).toContain("Plan h-pro");
      expect(container.textContent).not.toMatch(/bale|بله/i);
    });

    it("does not name Bale on the home page", () => {
      const { container } = renderRoute(homeEntry, "en", template);
      expect(container.textContent).toContain("Telegram");
      expect(container.innerHTML).not.toMatch(/bale/i);
    });
  });
}

describe("built-in plans and Bale (Persian page)", () => {
  /** The plan cards of the Persian page, in page order. */
  const persianCards = (container: HTMLElement) =>
    [...container.querySelectorAll("h3")]
      .map((heading) => heading.closest<HTMLElement>("div.rounded-2xl.shadow-card"))
      .filter((card): card is HTMLElement => card !== null);

  it("shows the six-plan lineup in two tabs, in Toman, when the app sends no plans", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open");
    const text = container.textContent ?? "";
    const tabs = [...container.querySelectorAll('[role="tab"]')];
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      "پشتیبانی انسانی",
      "انسان + هوش مصنوعی",
    ]);
    const human = container.querySelector("#pricing-panel-human") as HTMLElement;
    const ai = container.querySelector("#pricing-panel-human_ai") as HTMLElement;
    const name = (card: HTMLElement) => card.querySelector("h3")?.textContent?.trim();
    expect(persianCards(human).map(name)).toEqual(["استارتاپ", "حرفه‌ای", "تجاری"]);
    expect(persianCards(ai).map(name)).toEqual([
      "استارتاپ + هوش مصنوعی",
      "حرفه‌ای + هوش مصنوعی",
      "تجاری + هوش مصنوعی",
    ]);
    expect(text).not.toContain("رایگان»");
    expect(persianCards(container).map(name)).not.toContain("رایگان");
    // Prices in Toman, in each tab's order.
    const priceOf = (card: HTMLElement) => card.querySelector(".text-2xl")?.textContent?.trim();
    expect(persianCards(human).map(priceOf)).toEqual(["۳۹۹٬۰۰۰", "۱٬۴۹۰٬۰۰۰", "۳٬۹۹۰٬۰۰۰"]);
    expect(persianCards(ai).map(priceOf)).toEqual(["۵۹۹٬۰۰۰", "۱٬۹۹۰٬۰۰۰", "۵٬۰۰۰٬۰۰۰"]);
    // One "recommended" badge per tab: Pro and Pro + AI.
    const popular = (panel: HTMLElement) =>
      persianCards(panel)
        .filter((card) => card.textContent?.includes("پیشنهادی"))
        .map(name);
    expect(popular(human)).toEqual(["حرفه‌ای"]);
    expect(popular(ai)).toEqual(["حرفه‌ای + هوش مصنوعی"]);
    // Operators 3, 10 and unlimited in both tabs; Business without AI, each "+ AI" plan with it.
    expect(comparisonRow(human, "تعداد اپراتور")).toEqual(["۳", "۱۰", "نامحدود"]);
    expect(comparisonRow(ai, "تعداد اپراتور")).toEqual(["۳", "۱۰", "نامحدود"]);
    expect(comparisonRow(ai, "تعداد دامنه")).toEqual(["۱", "۱", "۱"]);
    expect(persianCards(human).some((card) => card.textContent?.includes("ایجنت"))).toBe(false);
    for (const card of persianCards(ai)) expect(card.textContent).toContain("ایجنت هوش مصنوعی");
    // No pointer (Business is unlimited) and no trial banner for the built-in plans.
    expect(text).not.toContain("تیم بزرگ‌تری");
    expect(text).not.toContain("آزمایش رایگان");
    expect(text).not.toContain("سازمانی");
    expect(text).not.toContain("بله");
  });

  it("shows only the three Human support plans, without tabs, when AI is switched off", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      tweak: (settings) => {
        settings.aiMarketing.enabled = false;
      },
    });
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    expect(
      persianCards(container).map((card) => card.querySelector("h3")?.textContent?.trim()),
    ).toEqual(["استارتاپ", "حرفه‌ای", "تجاری"]);
    expect(container.querySelector("table")).not.toBeNull();
    expect(container.textContent).not.toContain("هوش مصنوعی");
  });

  it("works the yearly discount badge out from the plan prices", () => {
    const yearly = (settings: SiteSettings) => {
      settings.plans = { ...settings.plans, showYearly: true };
    };
    // Built-in plans: yearly = 10x monthly, so 1 - 10/12 = 17%, not 20%.
    const builtIn = renderRoute(pricingEntry, "fa", "open", { tweak: yearly }).container;
    expect(builtIn.textContent).toContain("تا ۱۷٪ تخفیف");
    expect(builtIn.textContent).not.toContain("۲۰٪");
    // Synced plans: the real saving of their Toman prices (yearly 9x monthly here: 25%).
    const synced = syncedPlans([
      syncedPlan("h-free", "human", 0),
      { ...syncedPlan("h-pro", "human", 29), yearly: 29 * 50_000 * 9 },
    ]);
    const fromApp = renderRoute(pricingEntry, "fa", "open", {
      tweak: yearly,
      remotePlans: synced,
    }).container;
    expect(fromApp.textContent).toContain("تا ۲۵٪ تخفیف");
    // No saving: no badge.
    const flat = syncedPlans([{ ...syncedPlan("h-pro", "human", 29), yearly: 29 * 50_000 * 12 }]);
    const noSaving = renderRoute(pricingEntry, "fa", "open", {
      tweak: yearly,
      remotePlans: flat,
    }).container;
    expect(noSaving.textContent).toContain("سالانه");
    expect(noSaving.textContent).not.toContain("تخفیف");
  });

  it("gives the JSON-LD offers the monthly price in rials", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", { keepScripts: true });
    const offers = [...container.querySelectorAll('script[type="application/ld+json"]')]
      .flatMap((script) => {
        const data = JSON.parse(script.textContent ?? "null") as unknown;
        return Array.isArray(data) ? data : [data];
      })
      .flatMap(
        (item) => (item as { offers?: { price: string; priceCurrency: string }[] }).offers ?? [],
      );
    expect(offers.map((offer) => offer.price)).toEqual([
      "3990000",
      "14900000",
      "39900000",
      "5990000",
      "19900000",
      "50000000",
    ]);
    expect(offers.every((offer) => offer.priceCurrency === "IRR")).toBe(true);
  });

  it("never shows Bale, even when a synced plan lists it", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: withBale(BOTH_TABS),
    });
    expect(container.textContent).toContain("h-pro");
    expect(container.textContent).not.toMatch(/bale|بله/i);
  });

  it("does not name Bale on the home page", () => {
    const { container } = renderRoute(homeEntry, "fa", "open");
    expect(container.textContent).toContain("تلگرام");
    expect(container.innerHTML).not.toContain("bale");
    expect(container.textContent).not.toMatch(/(?:اینستاگرام|واتس‌اپ)\s*(?:،|و)\s*بله/);
  });
});

/* ─── The monthly AI credit of the Human + AI plans ─────────────────────── */

const FOUR_LIMITS_FA = [
  { label: "تعداد اپراتور", value: "۳" },
  { label: "گفتگوی ماهانه", value: "۱٬۰۰۰" },
  { label: "تعداد مخاطب", value: "۵۰۰" },
  { label: "تعداد دامنه", value: "۱" },
];

/** Both tabs; two Human + AI plans with a credit (one without its dollar amount), one without. */
function withAiCredit(): RemotePlans {
  return syncedPlans([
    syncedPlan("h-free", "human", 0),
    syncedPlan("h-pro", "human", 29, true),
    {
      ...syncedPlan("ai-start", "human_ai", 49),
      limits: FOUR_LIMITS_FA,
      aiCredit: { toman: 150_000, usd: 2.04, conversations: 300 },
    },
    {
      ...syncedPlan("ai-pro", "human_ai", 99, true),
      aiCredit: { toman: 500_000, usd: null, conversations: 1000 },
    },
    { ...syncedPlan("ai-none", "human_ai", 149), aiCredit: null },
  ]);
}

/** [label, value] of each limit row of an English plan card. */
function limitRowsOf(card: Element | null | undefined): [string, string][] {
  return [...(card?.querySelectorAll("dl > div") ?? [])].map((row) => [
    row.querySelector("dt")?.textContent?.trim() ?? "",
    row.querySelector("dd")?.textContent?.trim() ?? "",
  ]);
}

/** The English plan card (open: by heading id; thread: by its name). */
function englishCard(container: HTMLElement, slug: string): Element | undefined {
  return (
    cardOf(container, slug) ??
    [...container.querySelectorAll("article")].find(
      (a) => a.querySelector("h2")?.textContent?.trim() === `Plan ${slug}`,
    )
  );
}

/** Value cells of one row of a comparison table, by its label (its first cell). */
function comparisonRow(scope: Element, label: string): string[] | undefined {
  const row = [...scope.querySelectorAll("table tbody tr")].find(
    (tr) => tr.querySelector("th, td")?.textContent?.trim() === label,
  );
  return row
    ? [...row.querySelectorAll("th, td")].slice(1).map((cell) => cell.textContent?.trim() ?? "")
    : undefined;
}

for (const template of ["open", "thread"] as const) {
  describe(`monthly AI credit (${template} template)`, () => {
    beforeAll(async () => {
      await loadRespokTemplate(template);
    });

    it("lists the credit in US dollars with the conversations, third among the limits", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: withAiCredit(),
      });
      const start = limitRowsOf(englishCard(container, "ai-start"));
      expect(start[2]).toEqual(["Monthly AI credit", "$2 (about 300 conversations)"]);
      expect(start).toHaveLength(5);
      // No dollar amount from the app, or no credit at all: no row.
      for (const slug of ["ai-pro", "ai-none", "h-pro"])
        expect(limitRowsOf(englishCard(container, slug)).map(([label]) => label)).not.toContain(
          "Monthly AI credit",
        );
      // The Human + AI comparison gets the row; the Human support one does not.
      const ai = container.querySelector("#plans-panel-ai") as HTMLElement;
      const human = container.querySelector("#plans-panel-human") as HTMLElement;
      expect(comparisonRow(ai, "Monthly AI credit")).toEqual([
        "$2 (about 300 conversations)",
        "—",
        "—",
      ]);
      expect(comparisonRow(human, "Monthly AI credit")).toBeUndefined();
      expect(container.textContent).not.toMatch(/[؀-ۿ]/);
    });

    it("shows the credit in Toman when the page shows Toman prices", () => {
      const plans = withAiCredit();
      // A paid plan without a dollar price: the whole page falls back to Toman.
      plans.plans = plans.plans.map((p) =>
        p.slug === "ai-none" ? { ...p, usdMonthly: null, usdYearly: null } : p,
      );
      const { container } = renderRoute(pricingEntry, "en", template, { remotePlans: plans });
      expect(limitRowsOf(englishCard(container, "ai-start"))[2]).toEqual([
        "Monthly AI credit",
        "150,000 Toman (about 300 conversations)",
      ]);
      expect(limitRowsOf(englishCard(container, "ai-pro"))[0]).toEqual([
        "Monthly AI credit",
        "500,000 Toman (about 1,000 conversations)",
      ]);
    });

    it("shows no credit when AI is switched off", () => {
      const { container } = renderRoute(pricingEntry, "en", template, {
        remotePlans: withAiCredit(),
        tweak: (settings) => {
          settings.aiMarketing.enabled = false;
        },
      });
      expect(container.textContent).toContain("Plan h-pro");
      expect(container.textContent).not.toContain("AI credit");
    });
  });
}

describe("monthly AI credit (Persian page)", () => {
  /** [label, value] of each visible limit row of a Persian plan card (by its name). */
  function faLimitRows(container: HTMLElement, name: string): [string, string][] {
    const heading = [...container.querySelectorAll("h3")].find(
      (h) => h.textContent?.trim() === name,
    );
    const card = heading?.closest("div.rounded-2xl.shadow-card");
    return [...(card?.querySelectorAll("ul li") ?? [])]
      .filter((li) => li.querySelectorAll("span").length === 2)
      .map((li) => {
        const [label, value] = [...li.querySelectorAll("span")];
        return [label?.textContent?.trim() ?? "", value?.textContent?.trim() ?? ""];
      });
  }

  it("lists the credit in Toman with Persian digits, among the three rows shown", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: withAiCredit(),
    });
    const start = faLimitRows(container, "ai-start");
    // Only three limit rows are open before «مشاهده همه امکانات»; the credit is the third.
    expect(start).toHaveLength(3);
    expect(start[2]).toEqual(["اعتبار هوش مصنوعی ماهانه", "۱۵۰٬۰۰۰ تومان (حدود ۳۰۰ گفتگو)"]);
    // The Persian page shows Toman, so a plan without a dollar amount still has its row.
    expect(faLimitRows(container, "ai-pro")).toEqual([
      ["اعتبار هوش مصنوعی ماهانه", "۵۰۰٬۰۰۰ تومان (حدود ۱٬۰۰۰ گفتگو)"],
    ]);
    expect(faLimitRows(container, "ai-none")).toEqual([]);
    const ai = container.querySelector("#pricing-panel-human_ai") as HTMLElement;
    const human = container.querySelector("#pricing-panel-human") as HTMLElement;
    expect(comparisonRow(ai, "اعتبار هوش مصنوعی ماهانه")).toEqual([
      "۱۵۰٬۰۰۰ تومان (حدود ۳۰۰ گفتگو)",
      "۵۰۰٬۰۰۰ تومان (حدود ۱٬۰۰۰ گفتگو)",
      "—",
    ]);
    expect(comparisonRow(human, "اعتبار هوش مصنوعی ماهانه")).toBeUndefined();
  });

  it("shows no credit when AI is switched off", () => {
    const { container } = renderRoute(pricingEntry, "fa", "open", {
      remotePlans: withAiCredit(),
      tweak: (settings) => {
        settings.aiMarketing.enabled = false;
      },
    });
    expect(container.textContent).toContain("h-pro");
    expect(container.textContent).not.toContain("اعتبار هوش مصنوعی");
  });
});
