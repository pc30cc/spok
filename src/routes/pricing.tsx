import { RespokPage } from "@/components/respok/RespokPage";
import { getSiteLanguage } from "@/lib/site-i18n";
import { localizeStructuredData } from "@/lib/site-i18n";
import { useSiteTranslation } from "@/components/site/SiteLanguage";
import { useState, type KeyboardEvent, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Check, CheckCircle2, Zap, Rocket, Star, Crown, ChevronLeft } from "lucide-react";
import { fetchSettings } from "@/lib/settings.functions";
import { fetchPublicPlans } from "@/lib/plans.functions";
import {
  PRICING_GROUPS,
  PRICING_GROUP_LABELS_FA,
  biggerPlanInOtherTab,
  comparisonForGroup,
  parseDefaultTab,
  parsePricingGroup,
  planCtaState,
  planOperatorCount,
  planShownMonthlyPrice,
  planSortPrice,
  tabFromParam,
  withAiCreditLimit,
  withComparisonLimitRow,
  type PlansComparison,
  type PlansTabParam,
  type PricingGroup,
  type PublicPlan,
} from "@/lib/plans";
import { writeTabParam } from "@/components/respok/shared/pricing";
import { mentionsBale, withoutBale } from "@/components/respok/shared/gating";
import { useCurrentPlanSlug } from "@/lib/useCurrentPlan";
import { getPublicSeoPage } from "@/lib/seo.functions";
import { buildPageMeta, buildBreadcrumbJsonLd, safeJsonLdHtml } from "@/lib/seo-meta";
import { SiteLayout } from "@/components/site/SiteLayout";
import { StaggerChildren, childVariant } from "@/components/site/animations";

export const Route = createFileRoute("/pricing")({
  // ?plans=human or ?plans=ai opens that tab; optional, so links to /pricing need no change.
  validateSearch: (search: Record<string, unknown>): { plans?: PlansTabParam } => {
    const value = search["plans"];
    return value === "human" || value === "ai" ? { plans: value } : {};
  },
  loader: async () => {
    const [settings, seoOverride, remotePlans] = await Promise.all([
      fetchSettings(),
      getPublicSeoPage({ data: { path: "/pricing" } }),
      fetchPublicPlans(),
    ]);
    return { settings, seoOverride, remotePlans };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    return buildPageMeta({
      settings: loaderData.settings,
      path: "/pricing",
      override: loaderData.seoOverride,
      fallbackTitle: "امکانات و قیمت | وب‌یار",
      fallbackDescription: "پلن مناسب کسب‌وکار خود را از میان پلن‌های وب‌یار انتخاب کنید.",
    });
  },
  component: PricingPage,
});

interface DisplayPlan {
  slug: string;
  icon: typeof Zap;
  name: string;
  desc: string;
  price: string;
  unit: string;
  cta: string;
  /**
   * «تماس با فروش» (پیوند /contact) فقط برای پلنی که در این دوره قیمتی ندارد؛ هرگز بر اساس slug.
   * پلن قیمت‌دار همیشه دکمه‌ی ثبت‌نام بقیه را دارد.
   */
  contactSales?: boolean;
  note?: string | undefined;
  popular?: boolean;
  limits: { label: string; value: string }[];
  features: string[];
  /** تب پلن («پشتیبانی انسانی» یا «انسان + هوش مصنوعی»)؛ پلن‌های پیش‌فرض سایت هم تب دارند */
  group: PricingGroup;
  /**
   * قیمت ماهانه برای مقایسه با پلن فعلی کاربر (ارتقاء / در دسترس نیست)، نه جایگاه در فهرست:
   * رایگان ۰ و قیمت اعلام‌نشده (تماس بگیرید) بی‌نهایت.
   */
  sortPrice: number;
  /**
   * قیمت عددی پلن به تومان (ماهانه و کل سالانه) برای JSON-LD و درصد تخفیف سالانه، جدا از متن
   * نمایشی: رایگان ۰ و ۰، قیمت اعلام‌نشده (تماس بگیرید) null.
   */
  toman: { monthly: number; yearly: number | null } | null;
  /**
   * قیمت ماهانه‌ی تومانی که صفحه نشان می‌دهد (رایگان ۰، بدون قیمت بی‌نهایت) برای انتخاب میان
   * پلن‌های هم‌اندازه در راهنمای «تیم بزرگ‌تری دارید؟»؛ غایب یعنی sortPrice.
   */
  comparePrice?: number | undefined;
  /**
   * تعداد اپراتور پلن برای راهنمای «تیم بزرگ‌تری دارید؟»: نامحدود بی‌نهایت، نامعلوم NaN.
   */
  operators: number;
  /** تعداد اپراتور نامحدود (max_agents منفی در اپلیکیشن) */
  unlimitedOperators?: boolean | undefined;
}

const faNumber = new Intl.NumberFormat("fa-IR");

/** برچسب ردیف اعتبار هوش مصنوعی ماهانه‌ی پلن در «محدودیت‌ها و سقف‌ها» و جدول مقایسه */
const AI_CREDIT_LABEL = "اعتبار هوش مصنوعی ماهانه";

/**
 * اعتبار هوش مصنوعی ماهانه‌ی پلن به تومان با تخمین تعداد گفتگو، مثل «۱۵۰٬۰۰۰ تومان (حدود ۳۰۰
 * گفتگو)»؛ null یعنی پلن اعتبار ندارد. ai_credits_per_month قدیمی همچنان پنهان است.
 */
function aiCreditText(plan: PublicPlan): string | null {
  const credit = plan.aiCredit;
  if (!credit) return null;
  const amount = `${faNumber.format(credit.toman)} تومان`;
  return credit.conversations
    ? `${amount} (حدود ${faNumber.format(credit.conversations)} گفتگو)`
    : amount;
}

/** قیمت تومانی ماهانه‌ی پلن‌های پیش‌فرض؛ سالانه = ۱۰ برابر ماهانه (مثل اپلیکیشن) */
function staticPrice(
  monthly: number,
  period: "monthly" | "yearly",
): Pick<DisplayPlan, "price" | "unit" | "note" | "sortPrice" | "toman"> {
  const yearly = monthly * 10;
  return {
    toman: { monthly, yearly },
    price: faNumber.format(period === "yearly" ? Math.round(yearly / 12) : monthly),
    unit: period === "yearly" ? "تومان / ماه، سالانه" : "تومان / ماه",
    note: period === "yearly" ? `مجموع سالانه ${faNumber.format(yearly)} تومان` : undefined,
    sortPrice: monthly,
  };
}

const STARTUP_LIMITS_FA = [
  { label: "تعداد اپراتور", value: "۳" },
  { label: "گفتگوی ماهانه", value: "۱٬۰۰۰" },
  { label: "تعداد مخاطب", value: "۱٬۰۰۰" },
  { label: "تعداد دامنه", value: "۱" },
  { label: "فضای ذخیره‌سازی", value: "۱ گیگابایت" },
];
const PRO_LIMITS_FA = [
  { label: "تعداد اپراتور", value: "۱۰" },
  { label: "گفتگوی ماهانه", value: "۱۰٬۰۰۰" },
  { label: "تعداد مخاطب", value: "۱۰٬۰۰۰" },
  { label: "تعداد دامنه", value: "۱" },
  { label: "فضای ذخیره‌سازی", value: "۵ گیگابایت" },
];
const BUSINESS_LIMITS_FA = [
  { label: "تعداد اپراتور", value: "نامحدود" },
  { label: "گفتگوی ماهانه", value: "نامحدود" },
  { label: "تعداد مخاطب", value: "نامحدود" },
  { label: "تعداد دامنه", value: "۱" },
  { label: "فضای ذخیره‌سازی", value: "۵۰ گیگابایت" },
];

/**
 * پلن‌های پیش‌فرض سایت (فقط وقتی اپ هیچ پلنی نفرستاده): همان شش پلن عمومی اپ (مالک، ۱۴۰۵/۰۹/۱۱
 * = 2026-12-02) با همان slug، تب و ترتیب — «پشتیبانی انسانی»: استارتاپ (startup)، حرفه‌ای (pro،
 * پیشنهادی) و تجاری (business، همه امکانات تجاری بدون هوش مصنوعی)؛ «انسان + هوش مصنوعی»: همان
 * سه پلن با ایجنت هوش مصنوعی (startup-ai، pro-ai پیشنهادی، business-ai). پلن رایگان فقط پلن
 * جایگزین اپ است و نمی‌آید. اپراتور هر پلن «+ هوش مصنوعی» مثل پلن پایه‌اش، دامنه همه ۱ و سالانه
 * ۱۰ برابر ماهانه. بله در این سایت هرگز نمی‌آید.
 */
function getPlans(period: "monthly" | "yearly"): DisplayPlan[] {
  return [
    {
      slug: "startup",
      icon: Rocket,
      name: "استارتاپ",
      desc: "برای تیم‌های کوچک و سایت در حال رشد",
      ...staticPrice(399_000, period),
      cta: "شروع رایگان",
      group: "human",
      operators: 3,
      limits: STARTUP_LIMITS_FA,
      features: [
        "ابزارک چت سایت",
        "صندوق گفتگوی مشترک و پاسخ‌های آماده",
        "مدیریت مخاطبین",
        "پایگاه دانش",
      ],
    },
    {
      slug: "pro",
      icon: Star,
      name: "حرفه‌ای",
      desc: "برای تیم‌های در حال رشد",
      ...staticPrice(1_490_000, period),
      cta: "شروع رایگان",
      popular: true,
      group: "human",
      operators: 10,
      limits: PRO_LIMITS_FA,
      features: [
        "همه امکانات پلن استارتاپ",
        "تماس صوتی و تصویری",
        "تلگرام، واتس‌اپ و اینستاگرام در صندوق گفتگو",
        "گفتگوی تیمی",
        "تماس صوتی و تصویری با همکاران",
        "مدیریت کامل مخاطبین (ورود و خروجی)",
        "آنالیز وب‌سایت",
      ],
    },
    {
      slug: "business",
      icon: Crown,
      name: "تجاری",
      desc: "برای تیم‌های بزرگ‌تر و فروشگاه‌های آنلاین",
      ...staticPrice(3_990_000, period),
      cta: "شروع رایگان",
      group: "human",
      operators: Infinity,
      unlimitedOperators: true,
      limits: BUSINESS_LIMITS_FA,
      features: [
        "همه امکانات پلن حرفه‌ای",
        "مرکز تماس با ضبط تماس",
        "ابزارهای سئو و رادار برند",
        "اتصال فروشگاه (ووکامرس، اوپن‌کارت، WHMCS)",
        "دسترسی API",
        "پشتیبانی اولویت‌دار",
      ],
    },
    {
      slug: "startup-ai",
      icon: Rocket,
      name: "استارتاپ + هوش مصنوعی",
      desc: "استارتاپ با ایجنت هوش مصنوعی",
      ...staticPrice(599_000, period),
      cta: "شروع رایگان",
      group: "human_ai",
      operators: 3,
      limits: STARTUP_LIMITS_FA,
      features: ["همه امکانات پلن استارتاپ", "ایجنت هوش مصنوعی"],
    },
    {
      slug: "pro-ai",
      icon: Star,
      name: "حرفه‌ای + هوش مصنوعی",
      desc: "حرفه‌ای با ایجنت هوش مصنوعی",
      ...staticPrice(1_990_000, period),
      cta: "شروع رایگان",
      popular: true,
      group: "human_ai",
      operators: 10,
      limits: PRO_LIMITS_FA,
      features: ["همه امکانات پلن حرفه‌ای", "ایجنت هوش مصنوعی"],
    },
    {
      slug: "business-ai",
      icon: Crown,
      name: "تجاری + هوش مصنوعی",
      desc: "تجاری با ایجنت هوش مصنوعی",
      ...staticPrice(5_000_000, period),
      cta: "شروع رایگان",
      group: "human_ai",
      operators: Infinity,
      unlimitedOperators: true,
      limits: BUSINESS_LIMITS_FA,
      features: ["همه امکانات پلن تجاری", "ایجنت هوش مصنوعی"],
    },
  ];
}

/** جدول مقایسه‌ی سه پلن یک تب (استارتاپ، حرفه‌ای، تجاری)، با یا بدون ایجنت هوش مصنوعی */
function staticComparisonRows(ai: boolean): PlansComparison["rows"] {
  return [
    { label: "تعداد اپراتور", values: ["۳", "۱۰", "نامحدود"] },
    { label: "گفتگوی ماهانه", values: ["۱٬۰۰۰", "۱۰٬۰۰۰", "نامحدود"] },
    { label: "تعداد مخاطب", values: ["۱٬۰۰۰", "۱۰٬۰۰۰", "نامحدود"] },
    { label: "تعداد دامنه", values: ["۱", "۱", "۱"] },
    { label: "ایجنت هوش مصنوعی", values: [ai, ai, ai] },
    { label: "تماس صوتی و تصویری", values: [false, true, true] },
    { label: "مرکز تماس با ضبط تماس", values: [false, false, true] },
    { label: "ارتباط چندکاناله (تلگرام، واتس‌اپ، اینستاگرام)", values: [false, true, true] },
    { label: "گفتگوی تیمی", values: [false, true, true] },
    { label: "تماس صوتی و تصویری با همکاران", values: [false, true, true] },
    { label: "مدیریت مخاطبین", values: ["پایه", "کامل", "کامل"] },
    { label: "آنالیز وب‌سایت", values: [false, true, true] },
    { label: "ابزارهای سئو و رادار برند", values: [false, false, true] },
    { label: "اتصال فروشگاه (ووکامرس، اوپن‌کارت، WHMCS)", values: [false, false, true] },
    { label: "دسترسی API", values: [false, false, true] },
    { label: "پشتیبانی اولویت‌دار", values: [false, false, true] },
  ];
}

/** جدول مقایسه‌ی پلن‌های پیش‌فرض هر تب */
const staticComparison: Record<PricingGroup, PlansComparison> = {
  human: { plans: ["استارتاپ", "حرفه‌ای", "تجاری"], rows: staticComparisonRows(false) },
  human_ai: {
    plans: ["استارتاپ + هوش مصنوعی", "حرفه‌ای + هوش مصنوعی", "تجاری + هوش مصنوعی"],
    rows: staticComparisonRows(true),
  },
};

const PLAN_ICONS = [Zap, Star, Crown];

// وقتی videoCall.enabled یا aiMarketing.enabled خاموش است، هر آیتم امکانات/محدودیت یا ردیف
// مقایسه‌ای که به همان موضوع اشاره دارد حذف می‌شود — چه از پلن‌های استاتیک این فایل بیاید، چه از
// پلن‌های همگام‌شده با اپ (mapRemotePlans)، تا هیچ اشاره‌ای در صفحه باقی نماند. پیام‌رسان بله
// (فقط برای سایت ایرانی وب‌یار) در این سایت همیشه حذف می‌شود (mentionsBale).
const CALL_KEYWORDS = [
  "تماس تصویری",
  "تماس ویدیویی",
  "ویدیویی",
  "تماس صوتی",
  "مرکز تماس",
  "صف تماس",
  "اشتراک‌گذاری صفحه",
];
const AI_KEYWORDS = ["هوش مصنوعی", "دستیار هوشمند", "ایجنت"];
function mentionsCall(text: string): boolean {
  return CALL_KEYWORDS.some((k) => text.includes(k));
}
function mentionsAi(text: string): boolean {
  return AI_KEYWORDS.some((k) => text.includes(k));
}
function stripMentions(plans: DisplayPlan[], opts: { call: boolean; ai: boolean }): DisplayPlan[] {
  const keep = (text: string) =>
    !mentionsBale(text) && (opts.call || !mentionsCall(text)) && (opts.ai || !mentionsAi(text));
  return plans.map((p) => ({
    ...p,
    features: p.features.filter(keep),
    limits: p.limits.filter((l) => keep(l.label)),
  }));
}

/** تبدیل پلن‌های همگام‌شده اپلیکیشن به مدل نمایش صفحه قیمت‌گذاری */
function mapRemotePlans(
  remote: PublicPlan[],
  period: "monthly" | "yearly",
  english = false,
): DisplayPlan[] {
  // آیکن کارت بر اساس جایگاه پلن در تب خودش
  const positions: Record<PricingGroup, number> = { human: 0, human_ai: 0 };
  return remote.map((plan) => {
    const group = parsePricingGroup(plan.group);
    const index = positions[group]++;
    const yearlyTotal = plan.yearly;
    const amount = period === "yearly" ? yearlyTotal : plan.monthly;
    const perMonth = period === "yearly" && amount ? Math.round(amount / 12) : amount;
    const isFree = plan.isFree || perMonth === 0;
    // بدون قیمت در این دوره: «تماس بگیرید» و «تماس با فروش»؛ هر پلن قیمت‌دار مثل بقیه، با هر slug
    const contactSales = !isFree && !perMonth;
    const credit = aiCreditText(plan);
    return {
      note:
        period === "yearly" && !isFree && yearlyTotal
          ? `مجموع سالانه ${faNumber.format(yearlyTotal)} تومان`
          : undefined,
      slug: plan.slug,
      icon: PLAN_ICONS[Math.min(index, PLAN_ICONS.length - 1)] ?? Star,
      name: english && plan.nameEn ? plan.nameEn : plan.name,
      // توضیحی که نام بله را دارد کامل حذف می‌شود (withoutBale)
      desc: withoutBale(english && plan.descriptionEn ? plan.descriptionEn : plan.description),
      price: isFree ? "رایگان" : perMonth ? faNumber.format(perMonth) : "تماس بگیرید",
      unit: isFree || !perMonth ? "" : period === "yearly" ? "تومان / ماه، سالانه" : "تومان / ماه",
      cta: isFree ? "شروع کنید" : contactSales ? "تماس با فروش" : "شروع رایگان",
      contactSales,
      popular: plan.popular,
      limits: withAiCreditLimit(
        plan.limits,
        credit ? { label: AI_CREDIT_LABEL, value: credit } : null,
      ),
      features: plan.features,
      group,
      // مقایسه با پلن فعلی کاربر با قیمت اصلی پلن (تومان، وگرنه دلار)
      sortPrice: isFree ? 0 : planSortPrice(plan),
      comparePrice: isFree ? 0 : planShownMonthlyPrice(plan, "IRR"),
      operators: planOperatorCount(plan),
      unlimitedOperators: plan.unlimitedOperators === true,
      toman: isFree
        ? { monthly: 0, yearly: 0 }
        : plan.monthly
          ? { monthly: plan.monthly, yearly: plan.yearly }
          : null,
    };
  });
}

/**
 * چیدمان کارت‌ها به اندازه‌ی تعداد پلن‌های همان فهرست (هر تب ممکن است ۱، ۲ یا ۴ پلن داشته باشد).
 * کلاس‌ها کامل نوشته شده‌اند تا Tailwind آن‌ها را بسازد.
 */
const PLAN_GRID_CLASSES: Record<number, string> = {
  1: "mx-auto max-w-sm",
  2: "mx-auto max-w-3xl sm:grid-cols-2",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};
function planGridClass(count: number): string {
  return `mb-16 grid grid-cols-1 gap-5 ${PLAN_GRID_CLASSES[count] ?? "sm:grid-cols-3"}`;
}

/**
 * بیشترین درصد تخفیف سالانه‌ی پلن‌های پولی نمایش‌داده‌شده (۱ − کل سالانه ÷ ۱۲ ماه)، به همان روش
 * yearlySaving صفحه انگلیسی؛ ۰ یعنی نشان تخفیف دیده نمی‌شود. پلن‌های پیش‌فرض (سالانه = ۱۰ برابر
 * ماهانه) ۱۷٪ می‌دهند، پلن‌های همگام‌شده درصد واقعی قیمت‌های اپ را.
 */
function yearlySavingPercent(plans: DisplayPlan[]): number {
  const savings = plans.map((plan) =>
    plan.toman && plan.toman.monthly > 0 && plan.toman.yearly
      ? 1 - plan.toman.yearly / (plan.toman.monthly * 12)
      : 0,
  );
  return Math.round(Math.max(0, ...savings) * 100);
}

function pricingIntro(callEnabled: boolean, aiEnabled: boolean, english = false): string {
  if (english)
    return (
      (callEnabled ? "From live chat and video calls to " : "From live chat to ") +
      (aiEnabled
        ? "an AI assistant, CRM, automation and reporting. "
        : "CRM, automation and reporting. ") +
      "Choose the right plan from Webyar’s complete feature set."
    );
  const start = callEnabled ? "از چت زنده و تماس تصویری تا" : "از چت زنده تا";
  const mid = aiEnabled
    ? " دستیار هوش مصنوعی، CRM، اتوماسیون و گزارش‌گیری"
    : " CRM، اتوماسیون و گزارش‌گیری";
  return `${start}${mid}. پلن مناسب کسب‌وکار خود را از میان امکانات کامل وب‌یار انتخاب کنید.`;
}

function ComparisonCell({ value }: { value: string | boolean }) {
  const translateText = useSiteTranslation();

  if (typeof value === "boolean") {
    return value ? (
      <Check className="mx-auto h-4 w-4 text-success" />
    ) : (
      <span className="text-muted-foreground">-</span>
    );
  }
  return <span>{translateText(value)}</span>;
}

function filterComparison(
  comparison: PlansComparison,
  opts: { call: boolean; ai: boolean },
): PlansComparison {
  return {
    ...comparison,
    rows: comparison.rows.filter(
      (r) =>
        !mentionsBale(r.label) &&
        (opts.call || !mentionsCall(r.label)) &&
        (opts.ai || !mentionsAi(r.label)),
    ),
  };
}

function PersianPricingPage() {
  const translateText = useSiteTranslation();

  const { settings, remotePlans } = Route.useLoaderData();
  const search = Route.useSearch();
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  // نمایش همه امکانات برای همه پلن‌ها به‌صورت هم‌زمان تا ارتفاع کارت‌ها هماهنگ بماند
  const [expanded, setExpanded] = useState(false);
  // تب اولیه: ?plans= آدرس، وگرنه تب پیش‌فرض تنظیمات. پلن فعلی کاربر تب را عوض نمی‌کند.
  const [tab, setTab] = useState<PricingGroup>(
    () => tabFromParam(search.plans) ?? parseDefaultTab(settings.plans?.defaultTab),
  );
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const currentSlug = useCurrentPlanSlug(settings.plans?.apiUrl || "");
  const showYearly = settings.plans?.showYearly === true;
  const activePeriod = showYearly ? period : "monthly";
  const callEnabled = settings.videoCall.enabled;
  const aiEnabled = settings.aiMarketing.enabled;
  const mentions = { call: callEnabled, ai: aiEnabled };
  const remoteAll = remotePlans?.plans.length
    ? stripMentions(
        mapRemotePlans(remotePlans.plans, activePeriod, settings.localization.language === "en"),
        mentions,
      )
    : [];
  // پلن‌های پیش‌فرض سایت فقط وقتی اپ هیچ پلنی نفرستاده؛ نمایش هوش مصنوعی خاموش: تب «انسان +
  // هوش مصنوعی» و پلن‌هایش کاملاً پنهان می‌شوند (حتی اگر فهرست خالی شود، قیمت ساختگی نشان نمی‌دهیم)
  const fromApp = remoteAll.length > 0;
  const plans = (fromApp ? remoteAll : stripMentions(getPlans(activePeriod), mentions)).filter(
    (p) => aiEnabled || p.group !== "human_ai",
  );
  // تب‌ها فقط وقتی هر دو گروه حداقل یک پلن نمایشی دارند (پلن‌های همگام‌شده یا پیش‌فرض سایت)
  const groups = PRICING_GROUPS.filter((g) => plans.some((p) => p.group === g));
  const tabbed = groups.length === PRICING_GROUPS.length;
  // پلن فعلی کاربر حتی اگر در تب پنهان باشد، برای مقایسه قیمت پیدا می‌شود
  const currentPlan = currentSlug
    ? (fromApp ? remoteAll : plans).find((p) => p.slug === currentSlug)
    : undefined;
  const groupComparison = (group: PricingGroup): PlansComparison => {
    if (!fromApp) return filterComparison(staticComparison[group], mentions);
    const synced = remotePlans as NonNullable<typeof remotePlans>;
    const table = comparisonForGroup(synced, group);
    // ردیف اعتبار هوش مصنوعی، بعد از محدودیت‌ها، وقتی حداقل یک پلن این تب اعتبار دارد
    const credits = synced.plans
      .filter((plan) => parsePricingGroup(plan.group) === group)
      .map(aiCreditText);
    return filterComparison(
      { ...table, rows: withComparisonLimitRow(table.rows, AI_CREDIT_LABEL, credits) },
      mentions,
    );
  };
  // بدون تب: یک جدول، همان جدول تنها تب (همگام‌شده یا پیش‌فرض سایت)
  const comparison: PlansComparison = groups[0]
    ? groupComparison(groups[0])
    : { plans: [], rows: [] };
  const base = (settings.brand.siteUrl || "").replace(/\/$/, "");
  const yearlySaving = yearlySavingPercent(plans);

  const selectTab = (group: PricingGroup) => {
    setTab(group);
    // آدرس بدون ناوبری و پرش اسکرول به‌روز می‌شود؛ بقیه پارامترها حفظ می‌شوند
    writeTabParam(group);
  };

  /** تبی که از داخل صفحه انتخاب می‌شود: مثل کلیک روی خود تب، بعد فوکوس و اسکرول تا آن */
  const showTab = (group: PricingGroup) => {
    selectTab(group);
    const button = tabRefs.current[groups.indexOf(group)];
    if (!button) return;
    button.focus({ preventScroll: true });
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    button.scrollIntoView?.({ block: "start", behavior: reduce ? "auto" : "smooth" });
  };

  // آزمایش رایگان ثبت‌نام تازه، همان‌طور که اپ اعلام می‌کند؛ هرگز برای پلن‌های پیش‌فرض سایت
  const reportedTrial = remotePlans?.signupTrialDays;
  const trialDays =
    fromApp && typeof reportedTrial === "number" && reportedTrial > 0
      ? Math.floor(reportedTrial)
      : null;
  // فقط با تب‌ها: پلن «انسان + هوش مصنوعی» که از همه‌ی پلن‌های انسانی اپراتور بیشتری دارد
  // (با تعداد اپراتور و تب، نه slug)؛ با پلن‌های امروز (تجاری نامحدود) نشان داده نمی‌شود
  const biggerPlan = tabbed
    ? biggerPlanInOtherTab(
        plans.map((p) => ({ ...p, comparePrice: p.comparePrice ?? p.sortPrice })),
      )
    : undefined;

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = groups.indexOf(tab);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const previous = rtl ? "ArrowRight" : "ArrowLeft";
    let target: number;
    if (event.key === next) target = (index + 1) % groups.length;
    else if (event.key === previous) target = (index - 1 + groups.length) % groups.length;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = groups.length - 1;
    else return;
    event.preventDefault();
    const group = groups[target];
    if (!group) return;
    selectTab(group);
    tabRefs.current[target]?.focus();
  };

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: settings.brand.name,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: base ? `${base}/pricing` : undefined,
      // قیمت ماهانه‌ی واقعی به ریال (تومان × ۱۰)، چه نمای ماهانه باز باشد چه سالانه؛ پلن «تماس
      // بگیرید» پیشنهاد قیمت‌دار ندارد
      offers: plans
        .map((plan) => {
          if (!plan.toman) return null;
          return {
            "@type": "Offer",
            name: plan.name,
            price: String(plan.toman.monthly * 10),
            priceCurrency: "IRR",
            url: base ? `${base}/pricing` : undefined,
          };
        })
        .filter(Boolean),
    },
    buildBreadcrumbJsonLd(settings, [
      { name: "خانه", path: "/" },
      { name: "قیمت‌گذاری", path: "/pricing" },
    ]),
  ];

  // کارت‌ها به اندازه‌ی تعداد پلن‌های همان فهرست چیده می‌شوند (مثلاً سه پلن پیش‌فرض هر تب در یک ردیف)
  const renderPlans = (list: DisplayPlan[]) =>
    list.length === 0 ? null : (
      <StaggerChildren className={planGridClass(list.length)}>
        {list.map((plan) => {
          const state = planCtaState(plan, currentPlan);
          const isCurrent = state === "current";
          const isUpgrade = state === "upgrade";
          // پلن‌های ارزان‌تر و پلن رایگان برای کاربر واردشده قابل انتخاب نیستند
          const isBlocked = state === "blocked";
          const ctaLabel = isCurrent
            ? "پلن فعلی شما"
            : isBlocked
              ? "در دسترس نیست"
              : isUpgrade
                ? "ارتقاء پلن"
                : plan.cta;
          const hiddenCount =
            Math.max(0, plan.features.length - 5) + Math.max(0, plan.limits.length - 3);

          return (
            <motion.div
              key={plan.slug}
              variants={childVariant}
              className={`relative flex flex-col rounded-2xl border bg-card p-6 shadow-card transition-transform hover:scale-[1.02] ${plan.popular ? "border-primary ring-2 ring-primary/10" : "border-border"}`}
            >
              {plan.popular && (
                <div className="absolute -top-3 inset-x-0 mx-auto w-fit rounded-full bg-brand px-4 py-1 text-xs font-bold text-primary-foreground">
                  {translateText("پیشنهادی")}
                </div>
              )}
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/50">
                  <plan.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {translateText(plan.name)}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">{translateText(plan.desc)}</p>
                </div>
              </div>
              <div className="mb-5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className="text-2xl font-black text-foreground">
                  {translateText(plan.price)}
                </span>
                {plan.unit && (
                  <span className="text-xs text-muted-foreground">{translateText(plan.unit)}</span>
                )}
              </div>
              {plan.note && (
                <p className="-mt-3 mb-5 text-[11px] text-muted-foreground">
                  {translateText(plan.note)}
                </p>
              )}
              {plan.limits.length > 0 && (
                <div className="mb-5 rounded-xl border border-border/60 bg-secondary/30 p-3">
                  <p className="mb-2 text-[11px] font-bold text-foreground">
                    {translateText("محدودیت‌ها و سقف‌ها")}
                  </p>
                  <ul className="space-y-1.5">
                    {(expanded ? plan.limits : plan.limits.slice(0, 3)).map((l) => (
                      <li
                        key={l.label}
                        className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground"
                      >
                        <span>{translateText(l.label)}</span>
                        <span className="font-bold text-foreground">{translateText(l.value)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="mb-2 text-[11px] font-bold text-foreground">
                {translateText("امکانات")}
              </p>
              <ul className="mb-3 space-y-2">
                {(expanded ? plan.features : plan.features.slice(0, 5)).map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                    {translateText(f)}
                  </li>
                ))}
              </ul>
              <div className="mb-6 grow">
                {hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    {translateText(expanded ? "نمایش کمتر" : "مشاهده همه امکانات")}
                  </button>
                )}
              </div>
              {isCurrent ? (
                <div className="flex w-full items-center justify-center gap-1 rounded-xl border border-success/40 bg-success/10 px-4 py-2.5 text-sm font-bold text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {translateText(ctaLabel)}
                </div>
              ) : isBlocked ? (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="flex w-full cursor-not-allowed items-center justify-center gap-1 rounded-xl border border-border bg-secondary/40 px-4 py-2.5 text-sm font-bold text-muted-foreground opacity-70"
                >
                  {translateText(ctaLabel)}
                </button>
              ) : (
                <a
                  href={
                    // مثل صفحه انگلیسی: ارتقاء به پنل؛ /contact فقط برای پلن بی‌قیمت (contactSales)
                    isUpgrade
                      ? settings.auth.panelUrl || settings.auth.signupUrl || "/contact"
                      : plan.contactSales
                        ? "/contact"
                        : settings.auth.signupUrl || "/contact"
                  }
                  className={`flex w-full items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                    isUpgrade || (plan.popular && !currentPlan)
                      ? "bg-brand text-primary-foreground"
                      : "border border-border text-foreground hover:bg-secondary"
                  }`}
                >
                  {translateText(ctaLabel)} <ChevronLeft className="h-3.5 w-3.5" />
                </a>
              )}
            </motion.div>
          );
        })}
      </StaggerChildren>
    );

  /** بنر آزمایش رایگان: بالای کارت‌های تب «انسان + هوش مصنوعی»، یا بالای تنها فهرست بدون تب */
  const renderTrial = () =>
    trialDays === null ? null : (
      <aside
        aria-labelledby="pricing-trial-title"
        className="relative mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 overflow-hidden rounded-2xl bg-brand p-5 shadow-card sm:p-6"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -start-16 h-48 w-48 rounded-full bg-primary-foreground/15"
        />
        <div className="relative min-w-0 flex-[1_1_16rem]">
          <p
            id="pricing-trial-title"
            className="text-lg font-extrabold text-primary-foreground sm:text-xl"
          >
            {translateText(`${faNumber.format(trialDays)} روز آزمایش رایگان با همهٔ امکانات`)}
          </p>
          <p className="mt-1 text-sm text-primary-foreground/90">
            {translateText("بلافاصله بعد از ثبت‌نام، بدون پرداخت")}
          </p>
        </div>
        <a
          href={settings.auth.signupUrl || "/contact"}
          className="relative inline-flex w-full items-center justify-center gap-1 rounded-xl bg-card px-6 py-3 text-sm font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary sm:w-auto"
        >
          {translateText("شروع آزمایش رایگان")} <ChevronLeft className="h-3.5 w-3.5" />
        </a>
      </aside>
    );

  /** زیر کارت‌های تب «پشتیبانی انسانی»: پلن پراپراتورتر تب دیگر، با یک کلیک */
  const renderUpsell = () =>
    biggerPlan ? (
      <div className="-mt-10 mb-16 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5">
        <p
          id="pricing-upsell-text"
          className="min-w-0 flex-[1_1_16rem] text-sm leading-7 text-foreground"
        >
          {translateText(
            `تیم بزرگ‌تری دارید؟ پلن «${biggerPlan.name}»${
              biggerPlan.unlimitedOperators ? " با اپراتور نامحدود" : ""
            } در تب «${PRICING_GROUP_LABELS_FA.human_ai}» است.`,
          )}
        </p>
        <button
          type="button"
          onClick={() => showTab("human_ai")}
          aria-controls="pricing-panel-human_ai"
          aria-describedby="pricing-upsell-text"
          className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-border px-4 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
        >
          {translateText("دیدن پلن")} <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      </div>
    ) : null;

  const renderComparison = (table: PlansComparison) =>
    table.rows.length === 0 || table.plans.length === 0 ? null : (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="mb-6 text-center text-xl font-bold text-foreground">
          {translateText("مقایسه امکانات")}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                <th className="px-5 py-3 text-start text-xs font-semibold text-foreground">
                  {translateText("امکانات")}
                </th>
                {table.plans.map((name) => (
                  <th
                    key={name}
                    className="px-5 py-3 text-center text-xs font-semibold text-foreground"
                  >
                    {translateText(name)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row.label} className="border-b border-border/50 last:border-0">
                  <td className="px-5 py-3 text-muted-foreground">{translateText(row.label)}</td>
                  {row.values.map((value, i) => (
                    <td key={i} className="px-5 py-3 text-center text-foreground">
                      <ComparisonCell value={value} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    );

  return (
    <SiteLayout settings={settings}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={safeJsonLdHtml(localizeStructuredData(settings, jsonLd))}
      />
      <div className="container-page max-w-7xl py-16 sm:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center"
        >
          <h1 className="mb-4 text-3xl font-extrabold text-foreground sm:text-5xl">
            {translateText("امکانات و قیمت‌گذاری")}
          </h1>
          <p className="mx-auto max-w-2xl text-base leading-[1.9] text-muted-foreground">
            {translateText(
              pricingIntro(callEnabled, aiEnabled, settings.localization.language === "en"),
            )}
          </p>
        </motion.div>

        {showYearly && (
          <div className={`${tabbed ? "mb-6" : "mb-14"} flex justify-center`}>
            <div className="inline-flex rounded-full bg-card p-1.5 shadow-card">
              {(["monthly", "yearly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
                    period === p
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {translateText(p === "monthly" ? "ماهانه" : "سالانه")}
                  {p === "yearly" && yearlySaving > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        period === "yearly"
                          ? "bg-primary-foreground/20"
                          : "bg-success/15 text-success"
                      }`}
                    >
                      {translateText(`تا ${faNumber.format(yearlySaving)}٪ تخفیف`)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {tabbed ? (
          <>
            <div className="mb-14 flex justify-center">
              <div
                role="tablist"
                aria-label={translateText("نوع پلن‌ها")}
                className="inline-flex max-w-full rounded-2xl border border-border bg-card p-1.5 shadow-card"
              >
                {groups.map((group, index) => {
                  const selected = group === tab;
                  return (
                    <button
                      key={group}
                      ref={(el) => {
                        tabRefs.current[index] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`pricing-tab-${group}`}
                      aria-selected={selected}
                      aria-controls={`pricing-panel-${group}`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => selectTab(group)}
                      onKeyDown={onTabKeyDown}
                      className={`scroll-mt-28 rounded-xl px-4 py-2.5 text-center text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:px-6 ${
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {translateText(PRICING_GROUP_LABELS_FA[group])}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* هر دو پنل در HTML سرور هستند (سئو)؛ پنل غیرفعال فقط hidden است */}
            {groups.map((group) => (
              <div
                key={group}
                role="tabpanel"
                id={`pricing-panel-${group}`}
                aria-labelledby={`pricing-tab-${group}`}
                hidden={group !== tab}
                tabIndex={0}
                className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {group === "human_ai" && renderTrial()}
                {renderPlans(plans.filter((p) => p.group === group))}
                {group === "human" && renderUpsell()}
                {renderComparison(groupComparison(group))}
              </div>
            ))}
          </>
        ) : (
          <>
            {plans.length > 0 && renderTrial()}
            {renderPlans(plans)}
            {renderComparison(comparison)}
          </>
        )}
      </div>
    </SiteLayout>
  );
}

/** English site: the active Respok template; Persian site: the page above. */
function PricingPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  if (getSiteLanguage(data.settings) === "en")
    return <RespokPage page="pricing" data={{ ...data, plansTab: search.plans }} />;
  return <PersianPricingPage />;
}
