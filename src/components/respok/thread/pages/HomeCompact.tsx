import { Fragment, useId, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { AppDto } from "@/lib/apps.functions";
import type { HomePageData } from "../../types";
import { useContent } from "../../content";
import { getHomeContent, type HomeContent } from "../../content/home";
import { balancedSpans } from "../../shared/grid";
import { useRespokAuth } from "../../shared/auth";
import { sortApps } from "../../shared/apps";
import { useRespok } from "../../shared/context";
import { DeviceLineup } from "../../shared/DeviceLineup";
import { FeatureTitle } from "../../shared/FeatureTitle";
import { JsonLd } from "../../shared/JsonLd";
import { Reveal } from "../../shared/Reveal";
import { homeJsonLd, withOverride } from "../../shared/structured";
import { AppCard } from "../apps";
import { SHAPE, cx } from "../classes";
import { THREAD_COPY } from "../copy";
import { ThreadMotion } from "../motion";
import { useStage } from "../stage";
import {
  ActionLink,
  AnswerCard,
  AnswerPill,
  Container,
  Exchange,
  Eyebrow,
  IconBadge,
  QuestionPill,
  ReadTicks,
  Section,
  SectionHeader,
  Timestamp,
  TypingDots,
} from "../ui";
import { BrowserFrame, Launcher } from "../widget";
import { Calls, ChannelIcon, FaqThread, InboxCard, StagePanel, clock, type Tone } from "./Home";

/* ── Hero: the question, the answer and the widget in one screen ─────────── */

function Hero({ c, hasApps }: { c: HomeContent; hasApps: boolean }) {
  const auth = useRespokAuth();
  return (
    <section className="relative overflow-hidden bg-white">
      <Container className="grid gap-10 pt-9 pb-12 sm:pt-11 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:items-center lg:gap-10">
        <div>
          <Exchange
            question={
              <QuestionPill size="lg" className="tt-in-left">
                {c.hero.question}
              </QuestionPill>
            }
            answer={
              <div className="relative">
                <AnswerPill size="lg" className="tt-hero-answer">
                  {c.hero.answer}
                </AnswerPill>
                <span
                  aria-hidden="true"
                  className={cx(
                    "tt-hero-typing absolute top-0 right-0 inline-flex h-12 min-w-[104px] items-center justify-center bg-rpk-signal sm:h-14 sm:min-w-[124px]",
                    SHAPE.answer,
                  )}
                >
                  <TypingDots className="tt-typing" />
                </span>
              </div>
            }
          />
          <Eyebrow className="mt-8">{c.hero.eyebrow}</Eyebrow>
          <h1 className="mt-3 text-[42px] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance text-rpk-ink min-[400px]:text-[46px] sm:text-[60px] lg:text-[48px] xl:text-[58px] xl:tracking-[-0.035em]">
            {c.hero.title.join(" ")}
          </h1>
          <p className="mt-5 max-w-[36rem] text-[18px] leading-[1.55] text-pretty text-rpk-slate">
            {c.hero.lede}
          </p>
          <div className="mt-7 flex flex-col items-stretch gap-3 min-[480px]:flex-row min-[480px]:items-center">
            <ActionLink href={auth.ctaUrl} size="lg" arrow>
              {c.hero.primaryCta}
            </ActionLink>
            <ActionLink href="/pricing" variant="outline" size="lg">
              {c.hero.secondaryCta}
            </ActionLink>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
            <p className="inline-flex min-h-11 items-center gap-2 font-rpk-mono text-[13px] tracking-[0.02em] text-rpk-slate">
              <ReadTicks className="shrink-0 text-rpk-signal-deep" />
              {c.hero.install}
            </p>
            {hasApps && (
              <Link
                to="/download"
                className="group/apps inline-flex min-h-11 items-center gap-2 rounded-full text-[15px] font-semibold text-rpk-ink"
              >
                <span className="underline decoration-rpk-mist decoration-2 underline-offset-[6px] transition-colors group-hover/apps:decoration-rpk-signal">
                  {c.hero.appsCta}
                </span>
                <ArrowRight
                  aria-hidden="true"
                  strokeWidth={2.4}
                  className="size-4 transition-transform duration-200 ease-rpk-spring group-hover/apps:translate-x-0.5"
                />
              </Link>
            )}
          </div>
        </div>
        <Stage c={c} />
      </Container>
    </section>
  );
}

/** A quiet page behind the widget (the visitor's site, not ours). */
function SiteSketch() {
  return (
    <div className="flex h-full flex-col gap-4 py-1">
      <span className="h-5 w-[88%] rounded-full bg-rpk-haze" />
      <span className="h-5 w-[60%] rounded-full bg-rpk-haze" />
      <span className="mt-2 h-2 w-[94%] rounded-full bg-rpk-mist" />
      <span className="h-2 w-[72%] rounded-full bg-rpk-mist" />
      <span className="mt-2 h-8 w-24 rounded-full bg-rpk-haze" />
      <span className="mt-3 min-h-24 flex-1 rounded-[18px] bg-rpk-paper ring-1 ring-rpk-mist" />
      <span className="grid grid-cols-2 gap-3">
        <span className="h-20 rounded-[16px] bg-rpk-paper ring-1 ring-rpk-mist" />
        <span className="h-20 rounded-[16px] bg-rpk-paper ring-1 ring-rpk-mist" />
      </span>
    </div>
  );
}

function Stage({ c }: { c: HomeContent }) {
  const [ref, stage] = useStage<HTMLDivElement>();
  const launcher = (
    <Launcher unread={1} size={52} accentClassName="tt-st-accent" badgeClassName="tt-st-badge" />
  );
  return (
    <figure className="m-0 min-w-0">
      <div
        ref={ref}
        data-stage={stage}
        role="img"
        aria-label={THREAD_COPY.home.stageLabel}
        className="rounded-[32px] rounded-ee-[8px] bg-rpk-paper p-4 ring-1 ring-rpk-mist sm:p-5"
      >
        {/* Phones: the panel and the launcher, as on a small screen. */}
        <div className="mx-auto flex max-w-[372px] flex-col items-end gap-4 md:hidden">
          <StagePanel c={c} className="w-full" />
          {launcher}
        </div>
        {/* Tablets and up: the widget on a website. */}
        <BrowserFrame className="hidden md:block">
          <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-4 lg:p-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <SiteSketch />
            <div className="flex flex-col items-end gap-3">
              <StagePanel c={c} className="w-full" />
              {launcher}
            </div>
          </div>
        </BrowserFrame>
      </div>
      <figcaption className="mt-4 text-center font-rpk-mono text-[12px] leading-[1.6] tracking-[0.04em] text-rpk-slate">
        {c.hero.note}
      </figcaption>
    </figure>
  );
}

/* ── Channels: every channel in view, grouped ───────────────────────────── */

function Channels({ c }: { c: HomeContent }) {
  const headingId = useId();
  const groups = (["inbox", "email", "store"] as const)
    .map((kind) => ({ kind, items: c.channels.items.filter((item) => item.kind === kind) }))
    .filter((group) => group.items.length > 0);
  return (
    <Section tone="white" labelledBy={headingId} className="!pt-2 sm:!pt-4">
      <Container>
        <SectionHeader
          id={headingId}
          question={c.channels.question}
          meta={c.channels.eyebrow}
          title={c.channels.title}
          lede={c.channels.lede}
          split
        />
        <ul
          aria-label={THREAD_COPY.home.channelsLabel}
          className="mt-7 grid gap-4 sm:flex sm:flex-wrap xl:flex-nowrap"
        >
          {groups.map(({ kind, items }) => (
            <li
              key={kind}
              className={cx("bg-rpk-paper p-4 ring-1 ring-rpk-mist", SHAPE.answerCard)}
              style={{ flex: `${items.length} 1 auto` }}
            >
              <p className="px-1 font-rpk-mono text-[12px] tracking-[0.06em] text-rpk-slate uppercase">
                <FeatureTitle
                  feature={{ title: c.channels.groups[kind], href: c.channels.links[kind] }}
                />
              </p>
              <ul className="mt-3 flex flex-wrap gap-2 xl:flex-nowrap">
                {items.map((item) => (
                  <li
                    key={item.name}
                    className={cx(
                      "inline-flex h-12 flex-1 items-center justify-center gap-2 bg-white pr-4 pl-3.5 text-[15px] font-semibold whitespace-nowrap text-rpk-ink ring-1 ring-rpk-mist ring-inset",
                      SHAPE.question,
                    )}
                  >
                    <ChannelIcon item={item} />
                    {item.name}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/* ── Apps ───────────────────────────────────────────────────────────────── */

function Apps({ c, apps, tone }: { c: HomeContent; apps: AppDto[]; tone: Tone }) {
  const { brand } = useRespok();
  const headingId = useId();
  const sorted = sortApps(apps);
  return (
    <Section tone={tone} labelledBy={headingId}>
      <Container>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <SectionHeader
              id={headingId}
              question={c.apps.question}
              meta={c.apps.eyebrow}
              title={c.apps.title}
              lede={c.apps.lede}
            />
            <ActionLink href="/download" variant="secondary" arrow className="mt-6">
              {c.apps.allApps}
            </ActionLink>
          </div>
          <DeviceLineup
            apps={sorted}
            brand={brand}
            avatars={c.chat.conversations.map((row) => row.avatar)}
            className="mx-auto w-full max-w-[520px]"
          />
        </div>
        <ul
          className={cx(
            "-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-1 pb-6 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:p-0 [&::-webkit-scrollbar]:hidden",
            sorted.length === 1 && "sm:grid-cols-1",
            sorted.length === 3 && "lg:grid-cols-3",
            sorted.length >= 4 && "lg:grid-cols-4",
          )}
        >
          {sorted.map((app, index) => (
            <Reveal
              as="li"
              key={app.id}
              delay={(index % 4) * 80}
              className={cx(
                "shrink-0 snap-start sm:w-auto",
                sorted.length > 1 ? "w-[84%]" : "w-full",
              )}
            >
              <AppCard app={app} detailsLabel={THREAD_COPY.home.appDetails} store compact />
            </Reveal>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/* ── Live chat (#features) ──────────────────────────────────────────────── */

function LiveChat({ c, tone }: { c: HomeContent; tone: Tone }) {
  const headingId = useId();
  return (
    <Section id="features" tone={tone} labelledBy={headingId}>
      <Container>
        <SectionHeader
          id={headingId}
          question={c.chat.question}
          meta={c.chat.eyebrow}
          title={c.chat.title}
          lede={c.chat.lede}
          split
        />
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:items-center lg:gap-10">
          <Reveal effect="rise">
            <InboxCard c={c} />
          </Reveal>
          <ol className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
            {c.chat.features.map((feature, index) => (
              <li key={feature.title} className="flex flex-col gap-2">
                <Reveal effect="from-left" className="flex items-center gap-3">
                  <QuestionPill as="h3" size="md">
                    <FeatureTitle feature={feature} />
                  </QuestionPill>
                </Reveal>
                <Reveal effect="from-right" delay={120} className="ml-6 flex-1">
                  <AnswerCard
                    className={cx(
                      "flex h-full flex-col px-5 pt-4 pb-3.5",
                      tone === "white" && "ring-1 ring-rpk-mist/60",
                    )}
                  >
                    <p className="text-[15px] leading-[1.55] text-rpk-ink/85">{feature.body}</p>
                    <p className="mt-auto flex items-center justify-end gap-1.5 pt-1.5 text-rpk-signal-deep">
                      <Timestamp>{clock(index * 2 + 1)}</Timestamp>
                      <ReadTicks />
                    </p>
                  </AnswerCard>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}

/* ── Platform ───────────────────────────────────────────────────────────── */

function Platform({ c, tone }: { c: HomeContent; tone: Tone }) {
  const headingId = useId();
  const features = c.platform.features;
  const spans = balancedSpans(features.length, 4);
  return (
    <Section tone={tone} labelledBy={headingId}>
      <Container>
        <SectionHeader
          id={headingId}
          question={c.platform.question}
          meta={c.platform.eyebrow}
          title={c.platform.title}
          lede={c.platform.lede}
          split
        />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            const question = index % 2 === 1;
            return (
              <Reveal
                as="li"
                key={feature.title}
                delay={(index % 4) * 70}
                className={spans[index] ?? ""}
              >
                <article
                  className={cx(
                    "h-full bg-white p-5 shadow-rpk-card",
                    tone === "white" && "ring-1 ring-rpk-mist/70",
                    question ? SHAPE.questionCard : SHAPE.answerCard,
                  )}
                >
                  <div className="flex items-center gap-3">
                    {Icon && <IconBadge icon={Icon} tone={question ? "paper" : "soft"} />}
                    <h3 className="min-w-0 flex-1 text-[17px] leading-[1.25] font-bold tracking-[-0.01em] text-rpk-ink">
                      <FeatureTitle feature={feature} />
                    </h3>
                  </div>
                  <p className="mt-3 text-[15px] leading-[1.55] text-rpk-slate">{feature.body}</p>
                </article>
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}

/* ── Steps ──────────────────────────────────────────────────────────────── */

function Steps({ c, tone }: { c: HomeContent; tone: Tone }) {
  const headingId = useId();
  const last = c.steps.items.length - 1;
  return (
    <Section tone={tone} labelledBy={headingId}>
      <Container>
        <div className="grid gap-8 xl:grid-cols-[340px_minmax(0,1fr)] xl:items-center">
          <SectionHeader
            id={headingId}
            question={c.steps.question}
            meta={c.steps.eyebrow}
            title={c.steps.title}
          />
          <ol className="grid gap-5 md:grid-cols-3">
            {c.steps.items.map((step, index) => (
              <Reveal as="li" key={step.title} delay={index * 120} className="flex flex-col">
                <div className="flex items-center gap-3">
                  <span
                    className={cx(
                      "inline-flex h-10 shrink-0 items-center px-4 font-rpk-mono text-[15px] tabular-nums",
                      index === last
                        ? cx(SHAPE.answer, "bg-rpk-signal text-rpk-ink")
                        : cx(SHAPE.question, "bg-rpk-ink text-white"),
                    )}
                  >
                    {step.time}
                  </span>
                  {index < last && (
                    <span
                      aria-hidden="true"
                      className="hidden h-px flex-1 border-t-2 border-dotted border-rpk-haze md:block"
                    />
                  )}
                </div>
                <AnswerCard
                  className={cx(
                    "mt-4 flex flex-1 flex-col p-5",
                    tone === "white" && "ring-1 ring-rpk-mist/70",
                  )}
                >
                  <h3 className="text-[18px] leading-[1.25] font-bold tracking-[-0.01em] text-rpk-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.55] text-rpk-slate">{step.body}</p>
                  <p className="mt-auto flex justify-end pt-3 text-rpk-signal-deep">
                    <ReadTicks />
                  </p>
                </AnswerCard>
              </Reveal>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}

/* ── Modules ────────────────────────────────────────────────────────────── */

function Modules({ c, tone }: { c: HomeContent; tone: Tone }) {
  const headingId = useId();
  const spans = balancedSpans(c.modules.groups.length, 3);
  return (
    <Section tone={tone} labelledBy={headingId}>
      <Container>
        <SectionHeader
          id={headingId}
          question={c.modules.question}
          meta={c.modules.eyebrow}
          title={c.modules.title}
          lede={
            <>
              {c.modules.lede}{" "}
              <Link
                to="/pricing"
                className="rounded-sm font-semibold text-rpk-ink underline decoration-rpk-signal decoration-2 underline-offset-4 transition-colors hover:text-rpk-signal-deep"
              >
                {c.modules.cta}
              </Link>
            </>
          }
          split
        />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-12">
          {c.modules.groups.map((group, index) => {
            const dark = index % 2 === 1;
            return (
              <Reveal
                as="li"
                key={group.title}
                delay={(index % 3) * 90}
                className={spans[index] ?? ""}
              >
                <article
                  className={cx(
                    "h-full p-6",
                    dark
                      ? cx(SHAPE.questionCard, "bg-rpk-ink text-white")
                      : cx(
                          SHAPE.answerCard,
                          "bg-white shadow-rpk-card",
                          tone === "white" && "ring-1 ring-rpk-mist/70",
                        ),
                  )}
                >
                  <div className="flex items-center gap-3.5">
                    <IconBadge icon={group.icon} tone={dark ? "signal" : "paper"} />
                    <h3 className="text-[18px] leading-[1.25] font-bold tracking-[-0.01em]">
                      {group.title}
                    </h3>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className={cx(
                          "inline-flex min-h-8 items-center px-3 py-1 text-[13.5px] leading-[1.3] font-medium",
                          SHAPE.answerSoft,
                          dark
                            ? "bg-rpk-ink-raised text-white"
                            : "bg-rpk-paper text-rpk-ink ring-1 ring-rpk-mist ring-inset",
                        )}
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}

/* ── FAQ ────────────────────────────────────────────────────────────────── */

function Faq({ c, tone }: { c: HomeContent; tone: Tone }) {
  const headingId = useId();
  const half = Math.ceil(c.faq.items.length / 2);
  return (
    <Section tone={tone} labelledBy={headingId}>
      <Container>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeader
            id={headingId}
            question={c.faq.question}
            meta={c.faq.eyebrow}
            title={c.faq.title}
          />
          <ActionLink href="/contact" variant="secondary" arrow className="self-start sm:self-auto">
            {THREAD_COPY.footer.answer}
          </ActionLink>
        </div>
        {/* Two independent columns: an opened answer never leaves a hole beside it. */}
        <div className="mt-8 grid gap-4 lg:grid-cols-2 lg:gap-8">
          <FaqThread items={c.faq.items.slice(0, half)} />
          <FaqThread items={c.faq.items.slice(half)} />
        </div>
      </Container>
    </Section>
  );
}

/* ── Final CTA ──────────────────────────────────────────────────────────── */

function FinalCta({ c, tone }: { c: HomeContent; tone: Tone }) {
  const auth = useRespokAuth();
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cx("py-10 sm:py-12 lg:py-14", tone === "paper" ? "bg-rpk-paper" : "bg-white")}
    >
      <Container wide>
        <div className="grid items-center gap-9 rounded-[32px] rounded-ee-[10px] bg-rpk-ink px-5 py-10 text-white sm:rounded-[40px] sm:rounded-ee-[12px] sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12 lg:px-14 xl:px-16">
          <Exchange
            question={
              <Reveal effect="from-left">
                <QuestionPill
                  tone="white"
                  className="min-h-14 px-6 py-3.5 text-[20px] leading-[1.2] font-bold sm:min-h-18 sm:px-8 sm:text-[28px] xl:text-[32px] xl:tracking-[-0.02em]"
                >
                  {c.finalCta.question}
                </QuestionPill>
              </Reveal>
            }
            answer={
              <Reveal effect="from-right" delay={160}>
                <ActionLink
                  href={auth.ctaUrl}
                  arrow
                  className="!h-14 !px-7 !text-[18px] sm:!h-18 sm:!px-9 sm:!text-[24px]"
                >
                  {c.hero.primaryCta}
                </ActionLink>
              </Reveal>
            }
          />
          <div>
            <h2
              id={headingId}
              className="text-[28px] leading-[1.12] font-bold tracking-[-0.02em] text-balance sm:text-[34px]"
            >
              {c.finalCta.title}
            </h2>
            <p className="mt-3 text-[17px] leading-[1.6] text-pretty text-white/70">
              {c.finalCta.lede}
            </p>
            <ActionLink
              href="/pricing"
              variant="text"
              arrow
              className="mt-3 !text-white hover:!text-white/80"
            >
              {c.hero.secondaryCta}
            </ActionLink>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */

/**
 * Home page of the "Thread Compact" template: the sections of Home.tsx laid out so every row
 * is filled. The chat panel, inbox, call and FAQ thread are the classic page's.
 */
export function HomeCompactPage({ settings, seoOverride, apps }: HomePageData) {
  const { brand } = useRespok();
  const c = useContent(getHomeContent);
  const video = c.video;

  // Bands alternate Paper / White whatever the switches remove.
  const order: { key: string; render: (tone: Tone) => ReactNode }[] = [
    ...(apps.length > 0
      ? [{ key: "apps", render: (tone: Tone) => <Apps c={c} apps={apps} tone={tone} /> }]
      : []),
    { key: "chat", render: (tone: Tone) => <LiveChat c={c} tone={tone} /> },
    ...(video
      ? [{ key: "video", render: (tone: Tone) => <Calls video={video} tone={tone} /> }]
      : []),
    { key: "platform", render: (tone: Tone) => <Platform c={c} tone={tone} /> },
    { key: "steps", render: (tone: Tone) => <Steps c={c} tone={tone} /> },
    { key: "modules", render: (tone: Tone) => <Modules c={c} tone={tone} /> },
    { key: "faq", render: (tone: Tone) => <Faq c={c} tone={tone} /> },
    { key: "cta", render: (tone: Tone) => <FinalCta c={c} tone={tone} /> },
  ];

  return (
    <>
      <ThreadMotion />
      <JsonLd
        data={withOverride(seoOverride, homeJsonLd(settings, brand, c.hero.lede, c.faq.items))}
      />
      <Hero c={c} hasApps={apps.length > 0} />
      <Channels c={c} />
      {order.map((section, index) => (
        <Fragment key={section.key}>{section.render(index % 2 === 0 ? "paper" : "white")}</Fragment>
      ))}
    </>
  );
}
