import { getSiteLanguage, localizeStructuredData } from "@/lib/site-i18n";
import type { ReactNode } from "react";
import { AdsMeasurementConsent } from "../AdsMeasurementConsent";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { ChatWidget } from "./ChatWidget";
import { CallCenterWidget } from "./CallCenterWidget";
import {
  getEnglishTemplate,
  getEnglishTemplateFamily,
  getPublicTagline,
  isEnglishChrome,
  type SiteSettings,
} from "@/lib/settings";
import { useRouterState } from "@tanstack/react-router";
import { safeJsonLdHtml } from "@/lib/seo-meta";

/** JSON-LD سازمانی + وب‌سایت، سراسری برای همه صفحات (سئو). */
export function buildSiteJsonLd(settings: SiteSettings): unknown[] {
  let organization: unknown | null = null;
  if (settings.seo.jsonLdOrganization) {
    try {
      organization = JSON.parse(settings.seo.jsonLdOrganization);
    } catch {
      organization = null;
    }
  }
  if (!organization) {
    organization = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: settings.brand.name,
      url: settings.brand.siteUrl || undefined,
      logo: settings.brand.logoUrl || undefined,
      description: getPublicTagline(settings),
      ...(settings.brand.email ? { email: settings.brand.email } : {}),
      ...(settings.brand.phone ? { telephone: settings.brand.phone } : {}),
      sameAs: [
        settings.social.instagram,
        settings.social.telegram,
        settings.social.linkedin,
        settings.social.twitter,
        settings.social.youtube,
        settings.social.whatsapp,
      ].filter(Boolean),
    };
  }

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: settings.brand.name,
    url: settings.brand.siteUrl || undefined,
  };

  if (getSiteLanguage(settings) === "en") {
    organization = englishOrganization(settings, organization);
    // Second-choice site name for Google, which asks for the domain when a name is new.
    const host = settings.brand.siteUrl?.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    return [organization, host ? { ...website, alternateName: host } : website];
  }

  return [organization, website];
}

/**
 * English site: Google reads a logo only from a crawlable image address, so an inline
 * (data:) or missing one is replaced by the template's own icon; an empty sameAs is dropped.
 */
function englishOrganization(settings: SiteSettings, organization: unknown): unknown {
  if (!organization || typeof organization !== "object" || Array.isArray(organization))
    return organization;
  const { sameAs, ...rest } = organization as Record<string, unknown>;
  const base = (settings.brand.siteUrl || "").replace(/\/$/, "");
  const crawlable = typeof rest["logo"] === "string" && !/^\s*(data:|$)/i.test(rest["logo"]);
  if (!crawlable && (!rest["logo"] || typeof rest["logo"] === "string") && base)
    rest["logo"] =
      `${base}/respok/${getEnglishTemplateFamily(getEnglishTemplate(settings))}/apple-touch-icon.png`;
  return Array.isArray(sameAs) && sameAs.length === 0 ? rest : { ...rest, ...(sameAs ? { sameAs } : {}) };
}

export function SiteLayout({
  settings,
  children,
}: {
  settings: SiteSettings;
  children: ReactNode;
}) {
  const siteJsonLd = buildSiteJsonLd(settings);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const english = isEnglishChrome(settings, pathname);
  return (
    <div
      dir={english ? "ltr" : "rtl"}
      lang={english ? "en" : "fa"}
      className={`site-theme ${settings.brand.siteTheme === "light" ? "site-light" : ""} relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground antialiased`}
    >
      {/* گرادیان‌های ملایم برند در گوشه‌های صفحه — پس‌زمینه یکدست در تمام صفحات، حتی در نمایش خیلی عریض */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -start-24 -z-10 h-72 w-72 rounded-full bg-accent/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -end-24 -z-10 h-72 w-72 rounded-full bg-primary/15 blur-3xl"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={safeJsonLdHtml(
          localizeStructuredData(settings, siteJsonLd),
        )}
      />
      <AdsMeasurementConsent english={english} />
      <SiteHeader settings={settings} english={english} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} english={english} />
      <ChatWidget settings={settings} />
      <CallCenterWidget settings={settings} />
    </div>
  );
}
