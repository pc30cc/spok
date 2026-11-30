import { afterEach, beforeAll, describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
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
  const html = renderToStaticMarkup(tree);
  const container = document.createElement("div");
  container.innerHTML = html;
  container.querySelectorAll("script,style").forEach((node) => node.remove());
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
      expect(human.textContent).not.toContain("Plan ai-pro");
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
      // The built-in example plans (Free / Pro / Enterprise) are not shown instead.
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
    expect(human.textContent).not.toContain("ai-pro");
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
