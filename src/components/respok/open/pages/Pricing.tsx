import { Fragment, useId, useState, type ReactNode } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import { useContent, type ContentFlags } from "../../content";
import { getPricingContent } from "../../content/pricing";
import { useRespok } from "../../shared/context";
import { JsonLd } from "../../shared/JsonLd";
import {
  usePricingModel,
  type RespokComparison,
  type RespokPlan,
  type RespokUpsell,
} from "../../shared/pricing";
import { CARD_FEATURES } from "../../shared/pricing-display";
import { Reveal } from "../../shared/Reveal";
import { pricingJsonLd, withOverride } from "../../shared/structured";
import type { PricingPageData } from "../../types";
import { CtaBubble } from "../blocks";
import { OPEN_COPY } from "../copy";
import {
  ActionLink,
  BUBBLE,
  Badge,
  Card,
  ChapterHero,
  Container,
  CornerDot,
  Dot,
  SectionHeader,
  type Surface,
} from "../ui";
import { buttonClass, cx } from "../tokens";

type PricingCopy = ReturnType<typeof getPricingContent>;

const pricingCopy = (f: ContentFlags) => getPricingContent(f.brand, f.callEnabled, f.aiEnabled);

/** Long feature lists fold after this many items. */
const FOLD_AFTER = CARD_FEATURES;
const FOLD_WHEN = CARD_FEATURES;

export function PricingPage(data: PricingPageData) {
  const { settings, brand } = useRespok();
  const copy = useContent(pricingCopy);
  const model = usePricingModel(data, OPEN_COPY.pricing.aiCredit);
  const { plans, comparison, currency, showYearly, period, setPeriod, yearlyBadge, tabs } = model;
  // Free trial of a new sign-up: above the Human + AI plans, or above the one list without tabs.
  const trial = model.trialDays ? (
    <TrialBanner days={model.trialDays} href={model.trialHref} />
  ) : null;

  return (
    <>
      <JsonLd
        data={withOverride(
          data.seoOverride,
          pricingJsonLd(settings, brand, model.allPlans, currency),
        )}
      />
      <ChapterHero
        running={`${brand} · ${copy.eyebrow}`}
        path="/pricing"
        question={copy.question}
        eyebrow={copy.eyebrow}
        title={copy.title}
        lede={copy.lede}
        className="pb-24 sm:pb-28"
      >
        {showYearly || currency === "Toman" || tabs.length > 0 ? (
          <div className="mt-10 flex flex-col items-start gap-4">
            {showYearly || currency === "Toman" ? (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                {showYearly ? (
                  <div
                    role="group"
                    aria-label={OPEN_COPY.pricing.period}
                    className="inline-flex rounded-[20px] rounded-br-[6px] bg-white/[0.08] p-1.5"
                  >
                    {(["monthly", "yearly"] as const).map((value) => {
                      const active = period === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setPeriod(value)}
                          className={cx(
                            "inline-flex h-11 items-center gap-2 rounded-[15px] rounded-br-[4px] px-4 text-[15px] font-semibold transition-colors duration-200 sm:px-5",
                            active ? "bg-white text-rpk-ink" : "text-white/75 hover:text-white",
                          )}
                        >
                          <Dot
                            size={7}
                            className={cx(
                              "transition-transform duration-300 ease-rpk-pop",
                              active ? "scale-100" : "-mr-2 scale-0",
                            )}
                          />
                          {value === "monthly" ? copy.monthly : copy.yearly}
                          {value === "yearly" && yearlyBadge ? (
                            <span className="rounded-[8px] rounded-br-[2px] bg-rpk-signal px-1.5 py-0.5 font-rpk-mono text-[11px] font-normal tracking-[0.02em] text-rpk-ink">
                              {yearlyBadge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                {currency === "Toman" ? (
                  <p className="font-rpk-mono text-[12px] tracking-[0.08em] text-white/60 uppercase">
                    {OPEN_COPY.pricing.toman}
                  </p>
                ) : null}
              </div>
            ) : null}
            {tabs.length > 0 ? <PlanTabs model={model} /> : null}
          </div>
        ) : null}
      </ChapterHero>

      {tabs.length > 0 ? (
        tabs.map((tab) => (
          <div
            key={tab.key}
            role="tabpanel"
            id={tab.panelId}
            aria-labelledby={tab.tabId}
            hidden={tab.key !== model.activeTab}
          >
            <PlanList
              plans={tab.plans}
              copy={copy}
              lead={tab.key === "human_ai" ? trial : null}
              trail={
                tab.key === "human" && model.upsell ? <UpsellLine upsell={model.upsell} /> : null
              }
            />
            <Comparison comparison={tab.comparison} plans={tab.plans} copy={copy} />
          </div>
        ))
      ) : (
        <>
          <PlanList plans={plans} copy={copy} lead={trial} />
          <Comparison comparison={comparison} plans={plans} copy={copy} />
        </>
      )}

      <section aria-labelledby="questions-title" className="bg-rpk-paper">
        <Container className="pb-24 sm:pb-32 compact:pb-16 compact:sm:pb-20">
          <CtaBubble
            size="md"
            index="03"
            eyebrow={OPEN_COPY.pricing.questions}
            title={copy.questionsTitle}
            titleId="questions-title"
            body={copy.questionsBody}
            actions={
              <ActionLink to="/contact" variant="primary" size="lg">
                {copy.questionsCta}
              </ActionLink>
            }
          />
        </Container>
      </section>
    </>
  );
}

/* ─── Tabs ──────────────────────────────────────────────────────────────── */

/** "Human support" / "Human + AI": the period toggle's bubble, as an ARIA tab list. */
function PlanTabs({ model }: { model: ReturnType<typeof usePricingModel> }) {
  return (
    <div
      role="tablist"
      aria-label={OPEN_COPY.pricing.tabs}
      className="inline-flex max-w-full rounded-[20px] rounded-br-[6px] bg-white/[0.08] p-1.5"
    >
      {model.tabs.map((tab) => {
        const active = tab.key === model.activeTab;
        return (
          <button
            key={tab.key}
            id={tab.tabId}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={tab.panelId}
            tabIndex={active ? 0 : -1}
            onClick={() => model.selectTab(tab.key)}
            onKeyDown={model.onTabKeyDown}
            className={cx(
              "inline-flex h-11 scroll-mt-28 items-center gap-2 rounded-[15px] rounded-br-[4px] px-4 text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 sm:px-5",
              active ? "bg-white text-rpk-ink" : "text-white/75 hover:text-white",
            )}
          >
            <Dot
              size={7}
              className={cx(
                "transition-transform duration-300 ease-rpk-pop",
                active ? "scale-100" : "-mr-2 scale-0",
              )}
            />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Free trial and the "Bigger team?" pointer ─────────────────────────── */

/** The free-trial offer: a Signal bubble rising out of the Ink chapter above the cards. */
function TrialBanner({ days, href }: { days: number; href: string }) {
  const titleId = useId();
  const trial = OPEN_COPY.pricing.trial;
  return (
    <aside aria-labelledby={titleId} className="relative mr-6 mb-6 md:mr-0 lg:mb-8">
      <div
        className={cx(
          BUBBLE.lg,
          "flex flex-wrap items-center justify-between gap-x-8 gap-y-5 bg-rpk-signal p-6 text-rpk-ink shadow-rpk-panel sm:p-8",
        )}
      >
        <div className="min-w-0 flex-[1_1_18rem]">
          <p
            id={titleId}
            className="flex items-start gap-3 text-[22px] leading-[1.2] font-extrabold tracking-[-0.015em] text-balance sm:text-[26px]"
          >
            <Dot tone="ink" size={10} className="mt-[0.45em]" />
            <span>{trial.title(days)}</span>
          </p>
          <p className="mt-2 ps-[22px] text-[15px] leading-[1.55] font-medium sm:text-[16px]">
            {trial.body}
          </p>
        </div>
        <ActionLink to={href} variant="ink" size="lg" className="w-full shrink-0 sm:w-auto">
          {trial.cta}
        </ActionLink>
      </div>
      <CornerDot size={16} tone="ink" />
    </aside>
  );
}

/** Under the Human support cards: a Human + AI plan with more operators than every Human plan, one click away. */
function UpsellLine({ upsell }: { upsell: RespokUpsell }) {
  const textId = useId();
  const copy = OPEN_COPY.pricing.upsell;
  return (
    <div
      className={cx(
        BUBBLE.md,
        "mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-white p-5 shadow-rpk-card sm:p-6 lg:mt-10",
      )}
    >
      <p
        id={textId}
        className="flex min-w-0 flex-[1_1_18rem] items-start gap-3 text-[16px] leading-[1.55] text-rpk-ink"
      >
        <Dot size={8} className="mt-[0.55em]" />
        <span>{copy.line(upsell.planName, upsell.unlimitedOperators, upsell.tabLabel)}</span>
      </p>
      <button
        type="button"
        onClick={upsell.show}
        aria-controls={upsell.panelId}
        aria-describedby={textId}
        className={cx(buttonClass("ink", "paper", "md"), "w-full shrink-0 sm:w-auto")}
      >
        <span>{copy.cta}</span>
        <span
          aria-hidden="true"
          className="size-2 rounded-full bg-rpk-signal transition-transform duration-300 ease-rpk-pop group-hover/btn:scale-[1.35]"
        />
      </button>
    </div>
  );
}

/* ─── Plan list ─────────────────────────────────────────────────────────── */

function PlanList({
  plans,
  copy,
  lead,
  trail,
}: {
  plans: RespokPlan[];
  copy: PricingCopy;
  /** Above the cards (the free-trial banner). */
  lead?: ReactNode;
  /** Under the cards (the "Bigger team?" pointer). */
  trail?: ReactNode;
}) {
  const titleId = useId();
  // Desktop columns follow the number of plans: never a lonely card on its own row.
  const n = plans.length;
  if (n === 0) return null;
  // The banner and the pointer take the width of the cards.
  const frame = n <= 1 ? "mx-auto max-w-[460px]" : n === 2 ? "mx-auto max-w-[920px]" : "";
  const grid =
    n <= 1
      ? "mx-auto max-w-[460px]"
      : n === 2
        ? "mx-auto max-w-[920px] md:grid-cols-2"
        : n === 3
          ? "md:grid-cols-2 lg:grid-cols-3"
          : n === 4
            ? "md:grid-cols-2 lg:grid-cols-4"
            : "md:grid-cols-2 lg:grid-cols-3";

  /* The plans rise out of the Ink chapter. */
  return (
    <section aria-labelledby={titleId} className="bg-rpk-paper">
      <h2 id={titleId} className="sr-only">
        {OPEN_COPY.pricing.plans}
      </h2>
      <Container className="relative -mt-16 sm:-mt-20">
        {lead ? <div className={frame}>{lead}</div> : null}
        <ul className={cx("grid items-stretch gap-6 lg:gap-8", grid)}>
          {plans.map((plan, i) => (
            <li
              key={plan.slug}
              className={cx(
                "min-w-0",
                plan.popular && "mr-6 md:mr-0",
                n === 3 && i === 2 && "md:col-span-2 lg:col-span-1",
              )}
            >
              <Reveal effect="corner" delay={i * 80} className="relative h-full">
                <PlanCard plan={plan} copy={copy} />
                {plan.popular ? <CornerDot size={20} /> : null}
              </Reveal>
            </li>
          ))}
        </ul>
        {trail ? <div className={frame}>{trail}</div> : null}
      </Container>
    </section>
  );
}

/* ─── Plan card ─────────────────────────────────────────────────────────── */

function PlanCta({ plan, surface }: { plan: RespokPlan; surface: Surface }) {
  const ink = surface === "ink";
  if (plan.cta.state === "current") {
    return (
      <p
        className={cx(
          "flex h-[52px] items-center justify-center gap-2.5 rounded-[22px] rounded-br-[6px] border text-[15px] font-semibold",
          ink ? "border-white/25 text-white" : "border-rpk-ink/20 text-rpk-ink",
        )}
      >
        <span
          aria-hidden="true"
          className={cx(
            "grid size-5 place-items-center rounded-full",
            ink ? "bg-white text-rpk-ink" : "bg-rpk-ink text-white",
          )}
        >
          <Check className="size-3" strokeWidth={3} />
        </span>
        {plan.cta.label}
      </p>
    );
  }
  if (plan.cta.state === "blocked") {
    return (
      <button
        type="button"
        disabled
        className={cx(buttonClass("secondary", surface, "lg"), "w-full")}
      >
        {plan.cta.label}
      </button>
    );
  }
  return (
    <ActionLink
      to={plan.cta.href}
      variant={plan.cta.primary ? "primary" : ink ? "secondary" : "ink"}
      surface={surface}
      size="lg"
      className="w-full"
    >
      {plan.cta.label}
    </ActionLink>
  );
}

function PlanCard({ plan, copy }: { plan: RespokPlan; copy: PricingCopy }) {
  const ink = plan.popular;
  const surface: Surface = ink ? "ink" : "paper";
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const foldable = plan.features.length > FOLD_WHEN;
  const features = foldable && !expanded ? plan.features.slice(0, FOLD_AFTER) : plan.features;
  const label = cx(
    "font-rpk-mono text-[12px] tracking-[0.08em] uppercase",
    ink ? "text-white/60" : "text-rpk-slate",
  );
  const rule = ink ? "border-rpk-ink-line" : "border-rpk-mist";
  const titleId = `plan-${plan.slug}`;

  return (
    <Card
      as="article"
      tone={ink ? "ink" : "white"}
      size="xl"
      aria-labelledby={titleId}
      className={cx(
        "flex h-full flex-col p-7 sm:p-9",
        ink ? "shadow-rpk-panel" : "shadow-rpk-card",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={titleId} className="text-[24px] leading-[1.2] font-bold tracking-[-0.015em]">
          {plan.name}
        </h3>
        {plan.popular ? (
          <Badge tone="signal">
            <Dot tone="ink" size={6} />
            {copy.popular}
          </Badge>
        ) : null}
      </div>
      {/* Two lines are reserved side by side, so prices and CTAs line up across cards. */}
      <p
        className={cx(
          "mt-2 text-[15px] leading-[1.55] md:min-h-[3.1em]",
          ink ? "text-white/70" : "text-rpk-slate",
        )}
      >
        {plan.description}
      </p>

      <div className={cx("mt-8 border-t pt-6", rule)}>
        <p
          className={cx(
            "flex min-h-[52px] items-end font-extrabold tracking-[-0.035em] tabular-nums",
            plan.price.kind === "amount"
              ? "text-[44px] leading-none sm:text-[52px]"
              : "text-[40px] leading-none sm:text-[46px]",
          )}
        >
          {plan.price.amount}
        </p>
        <p className={cx(label, "mt-3 min-h-[18px]")}>
          {[plan.price.unit, plan.price.note].filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="mt-6">
        <PlanCta plan={plan} surface={surface} />
      </div>

      {plan.limits.length > 0 ? (
        <div className="mt-9">
          <h4 className={label}>{copy.limits}</h4>
          <dl className={cx("mt-3 border-t", rule)}>
            {plan.limits.map((limit) => (
              <div
                key={limit.label}
                // A long value (the AI credit with its conversations) wraps under its label.
                className={cx(
                  "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b py-3",
                  rule,
                )}
              >
                <dt className={cx("text-[15px]", ink ? "text-white/75" : "text-rpk-slate")}>
                  {limit.label}
                </dt>
                <dd className="ms-auto text-right font-rpk-mono text-[14px]">{limit.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {plan.features.length > 0 ? (
        <div className="mt-9">
          <h4 className={label}>{plan.includes ? copy.includes(plan.includes) : copy.features}</h4>
          <ul id={listId} className="mt-4 grid gap-3">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-3 text-[15px] leading-[1.5]">
                <Dot size={7} tone={ink ? "signal" : "ink"} className="mt-[7px]" />
                <span className={ink ? "text-white/88" : "text-rpk-ink"}>{feature}</span>
              </li>
            ))}
          </ul>
          {foldable ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={listId}
              onClick={() => setExpanded((value) => !value)}
              className={cx(
                "mt-4 inline-flex min-h-11 items-center gap-2 rounded-[6px] text-[14px] font-semibold",
                ink ? "text-white" : "text-rpk-ink",
              )}
            >
              {expanded
                ? copy.showLess
                : `${copy.showAll} (${OPEN_COPY.pricing.more(plan.features.length - FOLD_AFTER)})`}
              <ChevronDown
                aria-hidden="true"
                className={cx("size-4 transition-transform", expanded && "rotate-180")}
              />
            </button>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

/* ─── Comparison ────────────────────────────────────────────────────────── */

function Comparison({
  comparison,
  plans,
  copy,
}: {
  comparison: RespokComparison;
  plans: RespokPlan[];
  copy: PricingCopy;
}) {
  const titleId = useId();
  if (comparison.sections.length === 0 || comparison.columns.length === 0) return null;
  const popular = comparison.columns.map(
    (column) => plans.find((plan) => plan.name === column)?.popular === true,
  );
  const cell = "px-5 py-4 text-center align-middle sm:px-6";
  return (
    <section aria-labelledby={titleId} className="bg-rpk-paper">
      <Container className="py-20 sm:py-28 compact:py-14 compact:sm:py-20">
        <SectionHeader
          index="02"
          eyebrow={OPEN_COPY.pricing.compare}
          title={copy.comparisonTitle}
          id={titleId}
        />
        <div className="relative mt-10 mr-6 sm:mt-14 sm:mr-8">
          <div
            role="region"
            aria-labelledby={titleId}
            tabIndex={0}
            className="overflow-x-auto rounded-[32px] rounded-br-[6px] bg-white shadow-rpk-card"
          >
            <table className="w-full min-w-[640px] border-collapse text-left">
              <caption className="sr-only">{copy.comparisonTitle}</caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-10 bg-white px-5 py-5 font-rpk-mono text-[12px] font-normal tracking-[0.08em] text-rpk-slate uppercase sm:px-8"
                  >
                    {copy.comparisonFeature}
                  </th>
                  {comparison.columns.map((column, i) => (
                    <th
                      key={column}
                      scope="col"
                      className={cx(
                        cell,
                        "py-5 text-[16px] font-bold text-rpk-ink",
                        popular[i] && "bg-rpk-paper",
                      )}
                    >
                      <span className="inline-flex items-center gap-2">
                        {popular[i] ? <Dot size={7} /> : null}
                        {column}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparison.sections.map((section) => (
                  <Fragment key={section.title}>
                    {comparison.sections.length > 1 ? (
                      <tr className="border-t border-rpk-mist bg-rpk-paper">
                        <th
                          scope="colgroup"
                          colSpan={comparison.columns.length + 1}
                          className="px-5 py-3 text-[13px] font-bold text-rpk-ink sm:px-8"
                        >
                          {section.title}
                        </th>
                      </tr>
                    ) : null}
                    {section.rows.map((row) => (
                      <tr key={row.label} className="border-t border-rpk-mist">
                        <th
                          scope="row"
                          className="sticky left-0 z-10 max-w-[260px] bg-white px-5 py-4 text-[15px] font-semibold text-rpk-ink sm:px-8"
                        >
                          {row.label}
                        </th>
                        {row.values.map((value, i) => (
                          <td
                            key={i}
                            className={cx(
                              cell,
                              "text-[15px] text-rpk-ink",
                              popular[i] && "bg-rpk-paper",
                            )}
                          >
                            {typeof value === "boolean" ? (
                              value ? (
                                <>
                                  <span
                                    aria-hidden="true"
                                    className="inline-grid size-6 place-items-center rounded-full bg-rpk-ink text-white"
                                  >
                                    <Check className="size-3.5" strokeWidth={3} />
                                  </span>
                                  <span className="sr-only">{copy.included}</span>
                                </>
                              ) : (
                                <>
                                  <Minus
                                    aria-hidden="true"
                                    className="inline size-4 text-rpk-away"
                                  />
                                  <span className="sr-only">{copy.notIncluded}</span>
                                </>
                              )
                            ) : (
                              <span
                                className={
                                  value.length <= 12 ? "font-rpk-mono text-[14px]" : "text-[14px]"
                                }
                              >
                                {value}
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <CornerDot size={18} />
        </div>
      </Container>
    </section>
  );
}
