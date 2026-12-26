import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./settings";
import { englishAppSeo, englishHeading, getEnglishSeo, isRetiredEnglishSeo } from "./seo-english";
import { buildPageMeta } from "./seo-meta";
import type { SeoPageDto } from "./seo.functions";
import { isLeftOutOfSitemap } from "./sitemap-filter";

const PATHS = [
  "/",
  "/pricing",
  "/products",
  "/solutions",
  "/download",
  "/about",
  "/contact",
  "/help",
  ...["live-chat", "widget", "ai-assistant", "video-call", "multichannel", "automation"].map(
    (slug) => `/products/${slug}`,
  ),
  ...["crm", "analytics", "store-integrations"].map((slug) => `/products/${slug}`),
  ...["ecommerce", "hosting", "ai-support", "support-team", "site-calls"].map(
    (slug) => `/solutions/${slug}`,
  ),
];
const on = { callEnabled: true, aiEnabled: true, brand: "RESPOK" };
const OLD_TITLE = "RESPOK: Live Chat and Video Calls for Your Website";
const OLD_DESCRIPTION =
  "Add live chat and video calls to your website with just one line of code. RESPOK helps you talk with visitors and support customers in real time.";

function row(fields: Partial<SeoPageDto>): SeoPageDto {
  return {
    id: "x",
    pageKey: "x",
    path: "/",
    title: null,
    description: null,
    ogImage: null,
    canonicalUrl: null,
    robots: "index,follow",
    schemaJson: null,
    ...fields,
  } as SeoPageDto;
}

function head(language: "fa" | "en", override: SeoPageDto | null, path = "/") {
  const settings = structuredClone(DEFAULT_SETTINGS);
  settings.localization.language = language;
  settings.videoCall.enabled = true;
  settings.aiMarketing.enabled = true;
  const { meta } = buildPageMeta({
    settings,
    path,
    override,
    fallbackTitle: "عنوان پیش‌فرض",
    fallbackDescription: "توضیح پیش‌فرض",
  });
  const tags = meta as { title?: string; name?: string; property?: string; content?: string }[];
  return {
    title: tags.find((m) => m.title)?.title,
    description: tags.find((m) => m.name === "description")?.content,
    ogTitle: tags.find((m) => m.property === "og:title")?.content,
    twitterDescription: tags.find((m) => m.name === "twitter:description")?.content,
    imageAlt: tags.find((m) => m.property === "og:image:alt")?.content,
  };
}

describe("English search copy", () => {
  const copy = PATHS.map((path) => ({
    path,
    ...getEnglishSeo(path, { ...on, platforms: ["android", "mac", "windows"] })!,
  }));

  it("gives every page its own title and description of a sensible length", () => {
    expect(new Set(copy.map((c) => c.title)).size).toBe(PATHS.length);
    expect(new Set(copy.map((c) => c.description)).size).toBe(PATHS.length);
    for (const c of copy) {
      expect(c.title.length, `${c.path}: ${c.title}`).toBeLessThanOrEqual(60);
      expect(c.title, c.path).toContain("RESPOK");
      expect(c.description.length, `${c.path}: ${c.description}`).toBeGreaterThanOrEqual(125);
      expect(c.description.length, `${c.path}: ${c.description}`).toBeLessThanOrEqual(160);
    }
  });

  it("never calls a paid feature free", () => {
    for (const c of copy)
      for (const sentence of [c.title, ...c.description.split(/[.;]/)])
        if (/\bfree\b/i.test(sentence) && c.path !== "/pricing")
          expect(sentence, c.path).not.toMatch(
            /\bAI\b|video|voice|WhatsApp|Instagram|WooCommerce/i,
          );
  });

  it("does not name AI or calls while they are switched off", () => {
    const off = { callEnabled: false, aiEnabled: false, brand: "RESPOK" };
    for (const path of PATHS) {
      const seo = getEnglishSeo(path, off);
      if (seo) expect(`${seo.title} ${seo.description}`, path).not.toMatch(/\bAI\b|\bcalls?\b/i);
    }
    expect(getEnglishSeo("/products/ai-assistant", off)).toBeNull();
    expect(getEnglishSeo("/solutions/site-calls", off)).toBeNull();
  });

  it("names only the platforms that can be downloaded", () => {
    expect(getEnglishSeo("/download", { ...on, platforms: ["windows", "android"] })?.title).toBe(
      "Live Chat App for Android and Windows | RESPOK",
    );
    expect(getEnglishSeo("/download", on)?.title).not.toMatch(/iPhone|Android/);
    expect(englishAppSeo("mac", "RESPOK for Mac", true).title).toBe(
      "RESPOK for Mac: Live Chat App for Your Team",
    );
  });

  it("says an app without a download link is coming soon", () => {
    const { title, description } = englishAppSeo("ios", "RESPOK for iPhone", false);
    expect(`${title} ${description}`).toMatch(/coming soon/i);
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it("has nothing for other paths, including inherited object keys", () => {
    expect(getEnglishSeo("/blog", on)).toBeNull();
    expect(getEnglishSeo("constructor", on)).toBeNull();
  });
});

describe("what the page head shows", () => {
  const expected = getEnglishSeo("/", { ...on, brand: "Respok" })!;

  it("uses the new copy although the retired row is still stored", () => {
    const shown = head("en", row({ title: OLD_TITLE, description: OLD_DESCRIPTION }));
    expect(shown.title).toBe(expected.title);
    expect(shown.ogTitle).toBe(expected.title);
    expect(shown.imageAlt).toBe(expected.title);
    expect(shown.description).toBe(expected.description);
    expect(shown.twitterDescription).toBe(expected.description);
  });

  it("lets an admin's own text win, field by field", () => {
    const shown = head("en", row({ title: "My own title", description: OLD_DESCRIPTION }));
    expect(shown.title).toBe("My own title");
    expect(shown.description).toBe(expected.description);
  });

  it("leaves the Persian site alone", () => {
    expect(head("fa", null)).toEqual({
      title: "عنوان پیش‌فرض",
      description: "توضیح پیش‌فرض",
      ogTitle: "عنوان پیش‌فرض",
      twitterDescription: "توضیح پیش‌فرض",
      imageAlt: undefined,
    });
    expect(head("fa", row({ title: OLD_TITLE })).title).toBe(OLD_TITLE);
  });

  it("recognises a retired text whatever its case or spacing, and nothing else", () => {
    expect(isRetiredEnglishSeo(` ${OLD_TITLE.toUpperCase()}  `)).toBe(true);
    expect(isRetiredEnglishSeo(`${OLD_TITLE}!`)).toBe(false);
    expect(isRetiredEnglishSeo("")).toBe(false);
  });
});

describe("page headings", () => {
  it("replaces only the catalog title it was written for", () => {
    expect(englishHeading("/products/live-chat", "Live chat")).toBe("Live chat for your website");
    expect(englishHeading("/products/live-chat", "Renamed by an admin")).toBe(
      "Renamed by an admin",
    );
    expect(englishHeading("/products/new-item", "New item")).toBe("New item");
  });
});

describe("sitemap filter", () => {
  const robotsTxt =
    "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /blog\n\nUser-agent: BadBot\nDisallow: /";
  it("leaves out noindex and blocked pages only", () => {
    const rules = { noindex: ["/refund"], robotsTxt };
    expect(isLeftOutOfSitemap("/blog", rules)).toBe(true);
    expect(isLeftOutOfSitemap("/blog/post", rules)).toBe(true);
    expect(isLeftOutOfSitemap("/refund", rules)).toBe(true);
    expect(isLeftOutOfSitemap("/", rules)).toBe(false);
    expect(isLeftOutOfSitemap("/pricing", rules)).toBe(false);
  });
});
