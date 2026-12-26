import { Fragment, useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { PricingPageData } from "../../types";
import { getPricingContent } from "../../content/pricing";
import { useRespok } from "../../shared/context";
import { JsonLd } from "../../shared/JsonLd";
import { usePricingModel, type RespokPlan, type RespokUpsell } from "../../shared/pricing";
import { CARD_FEATURES } from "../../shared/pricing-display";
import { Reveal } from "../../shared/Reveal";
import { pricingJsonLd, withOverride } from "../../shared/structured";
import { THREAD_COPY } from "../copy";
import { SHAPE, actionClass, cx } from "../classes";
import {
  ActionButton,
  ActionLink,
  AnswerPill,
  CheckDot,
  CheckList,
  Container,
  Exchange,
  PageOpener,
  QuestionPill,
  Section,
  SectionHeader,
} from "../ui";

type PricingCopy = ReturnType<typeof getPricingContent>;

/** Features shown before "Show all features". */
const FEATURE_PREVIEW = CARD_FEATURES;

function PeriodToggle({
  period,
  setPeriod,
  copy,
  badge,
}: {
  period: "monthly" | "yearly";
  setPeriod: (period: "monthly" | "yearly") => void;
  copy: PricingCopy;
  badge: string;
}) {
  return (
    <div
      role="group"
      aria-label={THREAD_COPY.pricing.period}
      className="inline-flex items-center gap-1 rounded-full bg-rpk-paper p-1.5 ring-1 ring-rpk-mist ring-inset"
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
              "inline-flex h-11 items-center gap-2 px-5 text-[15px] font-semibold transition-colors duration-200",
              active
                ? cx(SHAPE.question, "bg-rpk-ink text-white")
                : "rounded-full text-rpk-ink hover:bg-white",
            )}
          >
            {value === "monthly" ? copy.monthly : copy.yearly}
            {value === "yearly" && badge && (
              <span
                className={cx(
                  "inline-flex h-6 items-center px-2.5 font-rpk-mono text-[11px] tracking-[0.04em] text-rpk-ink uppercase",
                  SHAPE.answer,
                  active ? "bg-rpk-signal" : "bg-rpk-signal-soft",
                )}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** "Human support" / "Human + AI": the period toggle's pill, as an ARIA tab list. */
function PlanTabs({ model }: { model: ReturnType<typeof usePricingModel> }) {
  return (
    <div
      role="tablist"
      aria-label={THREAD_COPY.pricing.tabs}
      className="inline-flex max-w-full items-center gap-1 rounded-full bg-rpk-paper p-1.5 ring-1 ring-rpk-mist ring-inset"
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
              "inline-flex h-11 scroll-mt-28 items-center px-4 text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 sm:px-5",
              active
                ? cx(SHAPE.question, "bg-rpk-ink text-white")
                : "rounded-full text-rpk-ink hover:bg-white",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

function PlanAction({ plan, dark }: { plan: RespokPlan; dark: boolean }) {
  const { cta } = plan;
  if (cta.state === "current")
    return (
      <p
        className={cx(
          "inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full text-[15px] font-semibold",
          dark
            ? "bg-white/10 text-white"
            : "bg-rpk-paper text-rpk-ink ring-1 ring-rpk-mist ring-inset",
        )}
      >
        <CheckDot tone={dark ? "signal" : "ink"} />
        {cta.label}
      </p>
    );
  if (cta.state === "blocked")
    return (
      <button type="button" disabled className={actionClass("outline", "md", "w-full")}>
        {cta.label}
      </button>
    );
  return (
    <ActionLink
      href={cta.href}
      variant={cta.primary ? "primary" : dark ? "outline" : "secondary"}
      arrow={cta.primary}
      className="w-full"
    >
      {cta.label}
    </ActionLink>
  );
}

function PlanCard({ plan, copy }: { plan: RespokPlan; copy: PricingCopy }) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const dark = plan.popular;
  const extra = plan.features.length - FEATURE_PREVIEW;
  const features = expanded || extra <= 0 ? plan.features : plan.features.slice(0, FEATURE_PREVIEW);
  const price = plan.price;

  return (
    <article
      className={cx(
        "relative flex h-full flex-col p-7 sm:p-8 compact:sm:p-7",
        dark
          ? cx(
              SHAPE.questionCard,
              "bg-rpk-ink text-white shadow-[0_30px_60px_-30px_rgb(22_20_43/0.55)]",
            )
          : cx(SHAPE.answerCard, "bg-white text-rpk-ink shadow-rpk-card"),
      )}
    >
      <div className="flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-[22px] leading-[1.2] font-bold tracking-[-0.01em]">{plan.name}</h2>
        {plan.popular && (
          <AnswerPill as="span" size="sm" className="shrink-0 whitespace-nowrap">
            {copy.popular}
          </AnswerPill>
        )}
      </div>
      <p
        className={cx(
          "mt-2 min-h-[46px] text-[15px] leading-[1.5]",
          dark ? "text-white/70" : "text-rpk-slate",
        )}
      >
        {plan.description}
      </p>

      <div className="mt-6 min-h-[92px]">
        <p
          className={cx(
            "leading-none font-extrabold tracking-[-0.03em] tabular-nums",
            price.amount.length > 7 ? "text-[40px] sm:text-[44px]" : "text-[48px]",
          )}
        >
          {price.amount}
        </p>
        {(price.unit || price.note) && (
          <p
            className={cx(
              "mt-3 font-rpk-mono text-[12px] leading-[1.5] tracking-[0.02em]",
              dark ? "text-white/65" : "text-rpk-slate",
            )}
          >
            {price.unit}
            {price.unit && price.note && <span aria-hidden="true"> · </span>}
            {price.note}
          </p>
        )}
      </div>

      <div className="mt-6">
        <PlanAction plan={plan} dark={dark} />
      </div>

      {plan.limits.length > 0 && (
        <div className={cx("mt-8 border-t pt-6", dark ? "border-rpk-ink-line" : "border-rpk-mist")}>
          <h3
            className={cx(
              "font-rpk-mono text-[12px] tracking-[0.08em] uppercase",
              dark ? "text-white/60" : "text-rpk-slate",
            )}
          >
            {copy.limits}
          </h3>
          <dl className="mt-3">
            {plan.limits.map((limit) => (
              <div
                key={limit.label}
                className={cx(
                  // A long value (the AI credit with its conversations) wraps under its label.
                  "flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-dashed py-2.5 last:border-0",
                  dark ? "border-rpk-ink-line" : "border-rpk-mist",
                )}
              >
                <dt
                  className={cx(
                    "text-[15px] lg:text-[14px] xl:text-[15px]",
                    dark ? "text-white/80" : "text-rpk-ink",
                  )}
                >
                  {limit.label}
                </dt>
                <dd className="ms-auto text-right font-rpk-mono text-[14px] tabular-nums lg:text-[13px] xl:text-[14px]">
                  {limit.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {plan.features.length > 0 && (
        <div className={cx("mt-6 border-t pt-6", dark ? "border-rpk-ink-line" : "border-rpk-mist")}>
          <h3
            className={cx(
              "font-rpk-mono text-[12px] tracking-[0.08em] uppercase",
              dark ? "text-white/60" : "text-rpk-slate",
            )}
          >
            {plan.includes ? copy.includes(plan.includes) : copy.features}
          </h3>
          <div id={listId}>
            <CheckList items={features} size="sm" tone={dark ? "dark" : "light"} className="mt-4" />
          </div>
          {extra > 0 && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={listId}
              onClick={() => setExpanded((value) => !value)}
              className={cx(
                "mt-4 inline-flex min-h-11 items-center gap-2 rounded-full text-[14px] font-semibold",
                dark ? "text-white" : "text-rpk-ink",
              )}
            >
              {expanded
                ? copy.showLess
                : `${copy.showAll} (${THREAD_COPY.pricing.featureCount(extra)})`}
              <ChevronDown
                aria-hidden="true"
                strokeWidth={2.4}
                className={cx("size-4 transition-transform duration-200", expanded && "rotate-180")}
              />
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function Comparison({
  comparison,
  copy,
  popular,
}: {
  comparison: ReturnType<typeof usePricingModel>["comparison"];
  copy: PricingCopy;
  /** Per column: is that plan marked popular? Several columns can be shaded. */
  popular: boolean[];
}) {
  const headingId = useId();
  if (comparison.sections.length === 0 || comparison.columns.length === 0) return null;
  return (
    <Section tone="white" labelledBy={headingId}>
      <Container>
        <SectionHeader
          id={headingId}
          question={THREAD_COPY.pricing.compareQuestion}
          title={copy.comparisonTitle}
        />
        <div
          role="region"
          aria-labelledby={headingId}
          tabIndex={0}
          className={cx(
            "mt-10 overflow-x-auto bg-white shadow-rpk-card ring-1 ring-rpk-mist sm:mt-12 compact:mt-7",
            "rounded-[28px] rounded-ee-[6px]",
          )}
        >
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="border-b border-rpk-mist">
                <th
                  scope="col"
                  className="sticky left-0 z-10 w-[148px] bg-white px-4 py-5 font-rpk-mono text-[12px] font-normal tracking-[0.08em] text-rpk-slate uppercase shadow-[1px_0_0_var(--color-rpk-mist)] sm:w-auto sm:px-7 sm:shadow-none"
                >
                  {copy.comparisonFeature}
                </th>
                {comparison.columns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={cx(
                      "px-4 py-5 text-center text-[16px] font-bold text-rpk-ink",
                      popular[index] && "bg-rpk-signal-soft/45",
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.sections.map((section) => (
                <Fragment key={section.title}>
                  {comparison.sections.length > 1 && (
                    <tr className="border-b border-rpk-mist bg-rpk-paper">
                      <th
                        scope="colgroup"
                        colSpan={comparison.columns.length + 1}
                        className="px-4 py-3 text-[13px] font-bold text-rpk-ink sm:px-7"
                      >
                        {section.title}
                      </th>
                    </tr>
                  )}
                  {section.rows.map((row) => (
                    <tr key={row.label} className="border-b border-rpk-mist last:border-0">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 w-[148px] bg-white px-4 py-4 text-[14px] leading-[1.4] font-medium text-rpk-ink shadow-[1px_0_0_var(--color-rpk-mist)] sm:w-auto sm:px-7 sm:text-[15px] sm:shadow-none"
                      >
                        {row.label}
                      </th>
                      {row.values.map((value, index) => (
                        <td
                          key={index}
                          className={cx(
                            "px-4 py-4 text-center text-[15px] leading-[1.4] text-rpk-ink",
                            popular[index] && "bg-rpk-signal-soft/45",
                          )}
                        >
                          {typeof value === "boolean" ? (
                            value ? (
                              <>
                                <CheckDot className="mx-auto" />
                                <span className="sr-only">{copy.included}</span>
                              </>
                            ) : (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="mx-auto block h-[2px] w-3 rounded-full bg-rpk-away"
                                />
                                <span className="sr-only">{copy.notIncluded}</span>
                              </>
                            )
                          ) : (
                            <span className="font-medium">{value}</span>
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
      </Container>
    </Section>
  );
}

/** The free-trial offer: Respok's answer, a Signal card with the answer's tail corner. */
function TrialBanner({ days, href }: { days: number; href: string }) {
  const titleId = useId();
  const trial = THREAD_COPY.pricing.trial;
  return (
    <aside
      aria-labelledby={titleId}
      className={cx(
        SHAPE.answerCard,
        "flex flex-wrap items-center justify-between gap-x-8 gap-y-5 bg-rpk-signal p-6 text-rpk-ink shadow-rpk-card sm:p-8",
      )}
    >
      <div className="min-w-0 flex-[1_1_18rem]">
        <p
          id={titleId}
          className="text-[22px] leading-[1.25] font-extrabold tracking-[-0.015em] text-balance sm:text-[26px]"
        >
          {trial.title(days)}
        </p>
        <p className="mt-2 text-[15px] leading-[1.5] font-medium sm:text-[16px]">{trial.body}</p>
      </div>
      <ActionLink href={href} variant="secondary" size="lg" arrow className="w-full sm:w-auto">
        {trial.cta}
      </ActionLink>
    </aside>
  );
}

/** Under the Human support cards: a Human + AI plan with more operators than every Human plan, one click away. */
function UpsellLine({ upsell }: { upsell: RespokUpsell }) {
  const textId = useId();
  const copy = THREAD_COPY.pricing.upsell;
  return (
    <div
      className={cx(
        SHAPE.questionSoft,
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-white p-5 ring-1 ring-rpk-mist ring-inset sm:p-6",
      )}
    >
      <p
        id={textId}
        className="min-w-0 flex-[1_1_18rem] text-[16px] leading-[1.5] font-medium text-rpk-ink"
      >
        {copy.line(upsell.planName, upsell.unlimitedOperators, upsell.tabLabel)}
      </p>
      <ActionButton
        variant="secondary"
        arrow
        onClick={upsell.show}
        aria-controls={upsell.panelId}
        aria-describedby={textId}
        className="w-full sm:w-auto"
      >
        {copy.cta}
      </ActionButton>
    </div>
  );
}

/** One tab's (or the whole page's) plan cards, with the trial banner above and the pointer under. */
function PlanList({
  plans,
  copy,
  lead,
  trail,
}: {
  plans: RespokPlan[];
  copy: PricingCopy;
  lead?: ReactNode;
  trail?: ReactNode;
}) {
  const count = plans.length;
  if (count === 0) return null;
  // The banner and the pointer take the width of the cards.
  const width = cx(
    "mx-auto",
    count === 1 && "max-w-md",
    count === 2 && "max-w-4xl",
    count === 3 && "max-w-xl lg:max-w-none",
  );
  return (
    <section
      aria-label={THREAD_COPY.pricing.plansLabel}
      className="bg-rpk-paper py-14 sm:py-16 lg:py-20 compact:py-10 compact:sm:py-11 compact:lg:py-12"
    >
      <Container>
        {lead ? <div className={cx(width, "mb-6 sm:mb-8")}>{lead}</div> : null}
        <ul
          className={cx(
            width,
            "grid gap-6",
            count === 2 && "md:grid-cols-2",
            count === 3 && "lg:grid-cols-3",
            count >= 4 && "md:grid-cols-2 lg:grid-cols-4 lg:gap-5",
          )}
        >
          {plans.map((plan, index) => (
            <Reveal as="li" key={plan.slug} delay={(index % 4) * 90}>
              <PlanCard plan={plan} copy={copy} />
            </Reveal>
          ))}
        </ul>
        {trail ? <div className={cx(width, "mt-8 sm:mt-10")}>{trail}</div> : null}
      </Container>
    </section>
  );
}

/** Plans plus their comparison table; the comparison highlights every popular column. */
function PlansAndComparison({
  plans,
  comparison,
  copy,
  lead,
  trail,
}: {
  plans: RespokPlan[];
  comparison: ReturnType<typeof usePricingModel>["comparison"];
  copy: PricingCopy;
  lead?: ReactNode;
  trail?: ReactNode;
}) {
  // Columns follow the plans' order; when they do not line up (built-in table), no shading.
  const popular =
    comparison.columns.length === plans.length
      ? plans.map((plan) => plan.popular)
      : comparison.columns.map(() => false);
  return (
    <>
      <PlanList plans={plans} copy={copy} lead={lead} trail={trail} />
      <Comparison comparison={comparison} copy={copy} popular={popular} />
    </>
  );
}

export function PricingPage(data: PricingPageData) {
  const { settings, seoOverride } = data;
  const { brand, callEnabled, aiEnabled } = useRespok();
  const copy = getPricingContent(brand, callEnabled, aiEnabled);
  const model = usePricingModel(data, THREAD_COPY.pricing.aiCredit);
  const { tabs } = model;
  const questionsId = useId();
  // Free trial of a new sign-up: above the Human + AI plans, or above the one list without tabs.
  const trial = model.trialDays ? (
    <TrialBanner days={model.trialDays} href={model.trialHref} />
  ) : null;

  return (
    <>
      <JsonLd
        data={withOverride(
          seoOverride,
          pricingJsonLd(settings, brand, model.allPlans, model.currency),
        )}
      />
      <PageOpener
        question={copy.question}
        eyebrow={copy.eyebrow}
        title={copy.title}
        lede={copy.lede}
      >
        {(model.showYearly || model.currency === "Toman" || tabs.length > 0) && (
          <div className="mt-10 flex flex-col items-start gap-4 compact:mt-7 compact:flex-row compact:flex-wrap">
            {(model.showYearly || model.currency === "Toman") && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {model.showYearly && (
                  <PeriodToggle
                    period={model.period}
                    setPeriod={model.setPeriod}
                    copy={copy}
                    badge={model.yearlyBadge}
                  />
                )}
                {model.currency === "Toman" && (
                  <p className="font-rpk-mono text-[12px] tracking-[0.08em] text-rpk-slate uppercase">
                    {THREAD_COPY.pricing.toman}
                  </p>
                )}
              </div>
            )}
            {tabs.length > 0 && <PlanTabs model={model} />}
          </div>
        )}
      </PageOpener>

      {tabs.length > 0 ? (
        tabs.map((tab) => (
          <div
            key={tab.key}
            role="tabpanel"
            id={tab.panelId}
            aria-labelledby={tab.tabId}
            hidden={tab.key !== model.activeTab}
          >
            <PlansAndComparison
              plans={tab.plans}
              comparison={tab.comparison}
              copy={copy}
              lead={tab.key === "human_ai" ? trial : null}
              trail={
                tab.key === "human" && model.upsell ? <UpsellLine upsell={model.upsell} /> : null
              }
            />
          </div>
        ))
      ) : (
        <PlansAndComparison
          plans={model.plans}
          comparison={model.comparison}
          copy={copy}
          lead={trial}
        />
      )}

      <section
        aria-labelledby={questionsId}
        className="bg-rpk-paper py-16 sm:py-20 compact:py-11 compact:sm:py-12"
      >
        <Container>
          <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
            <Exchange
              question={
                <Reveal effect="from-left">
                  <QuestionPill as="h2" size="xl">
                    <span id={questionsId}>{copy.questionsTitle}</span>
                  </QuestionPill>
                </Reveal>
              }
              answer={
                <Reveal effect="from-right" delay={120}>
                  <AnswerPill size="lg">{copy.questionsBody}</AnswerPill>
                </Reveal>
              }
            />
            <ActionLink
              href="/contact"
              variant="secondary"
              size="lg"
              arrow
              className="self-start lg:self-auto"
            >
              {copy.questionsCta}
            </ActionLink>
          </div>
        </Container>
      </section>
    </>
  );
}
