import { Link } from "@tanstack/react-router";
import type { FeatureCopy } from "../content";
import { useRespokCatalogNav } from "./nav";

/**
 * A feature card's title, linked to the page about that feature. A page that is not
 * published (or is switched off) leaves plain text, never a broken link.
 */
export function FeatureTitle({ feature }: { feature: Pick<FeatureCopy, "title" | "href"> }) {
  const { products, solutions } = useRespokCatalogNav();
  const [, section, slug] = feature.href?.split("/") ?? [];
  const published = (section === "solutions" ? solutions : products).some((category) =>
    category.items.some((item) => item.slug === slug),
  );
  if (!slug || !published) return <>{feature.title}</>;
  return (
    <Link
      to={section === "solutions" ? "/solutions/$slug" : "/products/$slug"}
      params={{ slug }}
      className="rounded-[4px] underline decoration-transparent decoration-2 underline-offset-[5px] transition-colors hover:decoration-rpk-signal"
    >
      {feature.title}
    </Link>
  );
}
