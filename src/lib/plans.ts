/** مدل پلن عمومی برای صفحه قیمت‌گذاری — خروجی نرمال‌شده‌ی API اپلیکیشن */
export interface PublicPlan {
  slug: string;
  name: string;
  description: string;
  nameEn?: string | undefined;
  descriptionEn?: string | undefined;
  isFree: boolean;
  /** قیمت ماهانه به تومان — null یعنی قیمت اعلام نشده (تماس بگیرید) */
  monthly: number | null;
  /** قیمت سالانه به تومان (کل مبلغ سالانه) */
  yearly: number | null;
  /** قیمت دلاری ماهانه برای سایت انگلیسی — فقط اگر API اپلیکیشن ارسال کند */
  usdMonthly?: number | null | undefined;
  /** قیمت دلاری سالانه (کل مبلغ سالانه) */
  usdYearly?: number | null | undefined;
  /** ارز پیش‌فرض پرداخت این پلن در اپلیکیشن (مثلاً IRR یا USD) */
  defaultCurrency?: string | undefined;
  /** امکانات فعال پلن با برچسب فارسی */
  features: string[];
  /** محدودیت‌های کلیدی با برچسب فارسی */
  limits: { label: string; value: string }[];
  /** برچسب «پیشنهادی» (is_popular در اپلیکیشن، یا در API قدیمی پلن میانی هر تب) */
  popular: boolean;
  /** تب صفحه قیمت‌گذاری (pricing_group در اپلیکیشن)؛ مقدار ناشناخته یا غایب یعنی human */
  group: PricingGroup;
  /** تعداد اپراتور نامحدود (max_agents منفی در اپلیکیشن) */
  unlimitedOperators?: boolean | undefined;
  /**
   * سقف تعداد اپراتور (max_agents صفر یا مثبت در اپلیکیشن)؛ null یا غایب یعنی اپ عددی نفرستاده
   * (یا نامحدود است که unlimitedOperators می‌گوید).
   */
  maxOperators?: number | null | undefined;
  /**
   * اعتبار هوش مصنوعی ماهانه‌ی پلن (ai_credit در GET /api/plans اپلیکیشن)؛ null یا غایب یعنی
   * پلن اعتبار هوش مصنوعی ندارد و ردیفی برایش نشان داده نمی‌شود.
   */
  aiCredit?: PlanAiCredit | null | undefined;
}

/**
 * اعتبار هوش مصنوعی ماهانه: مبلغ به تومان (ریال اپ ÷ ۱۰)، به دلار (با نرخ کیف پول هوش مصنوعی
 * اپ؛ null اگر اپ نرخ را نخواند) و تخمین تعداد گفتگو (null اگر اپ نفرستد).
 */
export interface PlanAiCredit {
  toman: number;
  usd: number | null;
  conversations: number | null;
}

/** عدد متناهی و مثبت، وگرنه null */
function positiveNumber(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * ai_credit پاسخ API ({ irr, usd, conversations } یا null): بدون مبلغ ریالی مثبت null (پلن
 * اعتبار ندارد)؛ usd یا conversations نامعتبر فقط همان بخش را null می‌کند.
 */
export function parseAiCredit(value: unknown): PlanAiCredit | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const irr = positiveNumber(raw["irr"]);
  if (irr === null) return null;
  const usd = positiveNumber(raw["usd"]);
  const conversations = positiveNumber(raw["conversations"]);
  return {
    toman: Math.round(irr / 10),
    usd: usd === null ? null : Math.round(usd * 100) / 100,
    conversations: conversations === null ? null : Math.round(conversations),
  };
}

/** مبلغ دلاری نمایشی اعتبار: از ۱ دلار به بالا دلار کامل، کمتر از آن با دو رقم اعشار */
export function aiCreditUsdShown(usd: number): number {
  return usd >= 1 ? Math.round(usd) : Math.round(usd * 100) / 100;
}

/**
 * ردیف اعتبار هوش مصنوعی در «محدودیت‌ها و سقف‌ها»ی کارت: سومین ردیف (بعد از تعداد اپراتور و
 * گفتگوی ماهانه)، تا در کارت فارسی که فقط سه ردیف اول را باز نشان می‌دهد پیدا باشد؛ null یعنی
 * ردیفی اضافه نمی‌شود.
 */
export const AI_CREDIT_LIMIT_POSITION = 2;
export function withAiCreditLimit<T extends { label: string; value: string }>(
  limits: readonly T[],
  row: T | null,
): T[] {
  if (!row) return [...limits];
  const at = Math.min(AI_CREDIT_LIMIT_POSITION, limits.length);
  return [...limits.slice(0, at), row, ...limits.slice(at)];
}

/**
 * ردیف «اعتبار هوش مصنوعی ماهانه» جدول مقایسه یک تب: فقط اگر حداقل یک پلن مقدار دارد (بقیه «—»)،
 * در همان جایگاه کارت‌ها (سومین ردیف) ولی هرگز بعد از اولین ردیف امکانات بله/خیر.
 */
export function withComparisonLimitRow(
  rows: PlansComparison["rows"],
  label: string,
  values: (string | null)[],
): PlansComparison["rows"] {
  if (!values.some((value) => value !== null)) return rows;
  const row = { label, values: values.map((value) => value ?? "—") };
  const features = rows.findIndex((r) => r.values.some((value) => typeof value === "boolean"));
  const limits = features < 0 ? rows.length : features;
  const at = Math.min(AI_CREDIT_LIMIT_POSITION, limits);
  return [...rows.slice(0, at), row, ...rows.slice(at)];
}

/** دو تب صفحه قیمت‌گذاری: «پشتیبانی انسانی» و «انسان + هوش مصنوعی» */
export type PricingGroup = "human" | "human_ai";
export const PRICING_GROUPS: readonly PricingGroup[] = ["human", "human_ai"];

/** برچسب فارسی تب‌ها (پنل مدیریت و سایت فارسی؛ زبان‌های دیگر سایت فارسی از site-translations.*.json) */
export const PRICING_GROUP_LABELS_FA: Record<PricingGroup, string> = {
  human: "پشتیبانی انسانی",
  human_ai: "انسان + هوش مصنوعی",
};

/** برچسب انگلیسی تب‌ها برای سایت انگلیسی (Respok) */
export const PRICING_GROUP_LABELS_EN: Record<PricingGroup, string> = {
  human: "Human support",
  human_ai: "Human + AI",
};

/** مقدار pricing_group از API؛ غایب یا ناشناخته = human */
export function parsePricingGroup(value: unknown): PricingGroup {
  return value === "human_ai" ? "human_ai" : "human";
}

/** تب پیش‌فرض ذخیره‌شده در تنظیمات؛ مقدار ناشناخته = human_ai */
export function parseDefaultTab(value: unknown): PricingGroup {
  return value === "human" ? "human" : "human_ai";
}

/** پارامتر ?plans= آدرس صفحه قیمت‌گذاری (human یا ai) */
export type PlansTabParam = "human" | "ai";
export function tabFromParam(value: unknown): PricingGroup | undefined {
  if (value === "human") return "human";
  if (value === "ai") return "human_ai";
  return undefined;
}
export function tabToParam(group: PricingGroup): PlansTabParam {
  return group === "human_ai" ? "ai" : "human";
}

interface PlanPrices {
  isFree: boolean;
  monthly: number | null;
  yearly: number | null;
  usdMonthly?: number | null | undefined;
  usdYearly?: number | null | undefined;
}

/** قیمت ماهانه‌ی پلن در یک ارز (ماهانه، وگرنه سالانه ÷ ۱۲)؛ undefined یعنی در آن ارز قیمتی ندارد */
function monthlyPriceIn(plan: PlanPrices, currency: "IRR" | "USD"): number | undefined {
  const [monthly, yearly] =
    currency === "USD" ? [plan.usdMonthly, plan.usdYearly] : [plan.monthly, plan.yearly];
  return monthly && monthly > 0 ? monthly : yearly && yearly > 0 ? yearly / 12 : undefined;
}

/**
 * قیمت ماهانه‌ی مقایسه پلن‌ها (sortPrice) مستقل از ارز نمایش صفحه: اول قیمت تومانی (ماهانه، بعد
 * سالانه ÷ ۱۲) که قیمت اصلی پلن در اپلیکیشن است و فقط اگر پلن قیمت تومانی ندارد قیمت دلاری.
 * رایگان ۰ و پلن بدون قیمت در هیچ ارزی (تماس بگیرید) بی‌نهایت. این‌طور دکمه‌ی کاربر واردشده در
 * صفحه دلاری (en/tr یا بازدیدکننده خارجی) همان نتیجه‌ی صفحه تومانی را دارد.
 */
export function planSortPrice(plan: PlanPrices): number {
  if (plan.isFree) return 0;
  return monthlyPriceIn(plan, "IRR") ?? monthlyPriceIn(plan, "USD") ?? Infinity;
}

/**
 * قیمت ماهانه‌ی پلن به ارزی که صفحه نشان می‌دهد (تومان یا دلار)، برای مقایسه‌ی پلن‌های دو تب
 * همان‌طور که بازدیدکننده می‌بیند: رایگان ۰ و پلن بدون قیمت در آن ارز (تماس بگیرید) بی‌نهایت.
 */
export function planShownMonthlyPrice(plan: PlanPrices, currency: "IRR" | "USD"): number {
  if (plan.isFree) return 0;
  return monthlyPriceIn(plan, currency) ?? Infinity;
}

/**
 * تعداد اپراتور پلن برای مقایسه: نامحدود بی‌نهایت، عدد اعلام‌شده همان عدد و نامعلوم NaN (که با
 * هیچ عددی «بیشتر» نمی‌شود).
 */
export function planOperatorCount(plan: {
  unlimitedOperators?: boolean | undefined;
  maxOperators?: number | null | undefined;
}): number {
  if (plan.unlimitedOperators === true) return Infinity;
  const n = plan.maxOperators;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : NaN;
}

/**
 * پلنی از تب «انسان + هوش مصنوعی» که از همه‌ی پلن‌های تب «پشتیبانی انسانی» اپراتور بیشتری دارد
 * (فقط با تعداد اپراتور و تب، نه قیمت، نام یا slug)؛ اگر چنین پلنی نیست undefined. اگر تعداد
 * اپراتور یک پلن انسانی نامعلوم باشد (NaN) هیچ پلنی بیشتر نیست. از چند پلن واجد شرایط، پلن با
 * اپراتور بیشتر، در تعداد برابر گران‌تر و در قیمت برابر پلن بعدی فهرست (ترتیب اپلیکیشن).
 */
export function biggerPlanInOtherTab<
  T extends { group?: PricingGroup | undefined; operators: number; comparePrice: number },
>(plans: readonly T[]): T | undefined {
  const human = plans.filter((p) => p.group === "human");
  const other = plans.filter((p) => p.group === "human_ai");
  if (human.length === 0 || other.length === 0) return undefined;
  const humanMax = Math.max(...human.map((p) => p.operators));
  let best: T | undefined;
  for (const plan of other) {
    if (!(plan.operators > humanMax)) continue;
    if (
      !best ||
      plan.operators > best.operators ||
      (plan.operators === best.operators && plan.comparePrice >= best.comparePrice)
    )
      best = plan;
  }
  return best;
}

export type PlanCtaState = "default" | "current" | "upgrade" | "blocked";

/**
 * دکمه کارت برای کاربر واردشده با مقایسه قیمت ماهانه (نه جایگاه در فهرست)، چون پلن‌ها در دو
 * تب‌اند: پلن فعلی «پلن فعلی شما»، پلن رایگان یا ارزان‌تر «در دسترس نیست» و بقیه «ارتقاء پلن» —
 * پس رفتن از پلن انسانی به پلن گران‌تر «انسان + هوش مصنوعی» ارتقاء است. sortPrice رایگان ۰ و
 * قیمت اعلام‌نشده (تماس بگیرید) بی‌نهایت است؛ بدون پلن فعلی (مهمان) default.
 */
export function planCtaState(
  plan: { slug: string; sortPrice: number },
  current: { slug: string; sortPrice: number } | undefined,
): PlanCtaState {
  if (!current) return "default";
  if (plan.slug === current.slug) return "current";
  if (plan.sortPrice === 0 || plan.sortPrice < current.sortPrice) return "blocked";
  return "upgrade";
}

export interface PlansComparison {
  /** ستون‌ها به ترتیب پلن‌ها */
  plans: string[];
  rows: { label: string; values: (string | boolean)[] }[];
}

/** خروجی همگام‌سازی پلن‌ها: comparison همه پلن‌ها و comparisons جدول هر تب جداگانه */
export interface RemotePlans {
  plans: PublicPlan[];
  comparison: PlansComparison;
  comparisons?: Record<PricingGroup, PlansComparison> | undefined;
  /**
   * روزهای آزمایش رایگانی که ثبت‌نام تازه در اپلیکیشن می‌گیرد (signup_trial_days در GET
   * /api/plans)؛ null یعنی ثبت‌نام آزمایشی ندارد و بنر آزمایش رایگان نشان داده نمی‌شود.
   */
  signupTrialDays?: number | null | undefined;
}

/** signup_trial_days پاسخ API: فقط عدد متناهی و مثبت (روز کامل)، وگرنه null */
export function parseSignupTrialDays(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const days = Math.floor(value);
  return days > 0 ? days : null;
}

/**
 * جدول مقایسه یک تب: جدول جداگانه‌ی همان تب (comparisons) اگر با تعداد پلن‌های تب جور باشد،
 * وگرنه (داده‌ی قدیمی بدون comparisons) ستون‌های همان تب از جدول کلی برداشته می‌شود.
 */
export function comparisonForGroup(remote: RemotePlans, group: PricingGroup): PlansComparison {
  const indexes = remote.plans.flatMap((plan, i) =>
    parsePricingGroup(plan.group) === group ? [i] : [],
  );
  const own = remote.comparisons?.[group];
  if (own && own.plans.length === indexes.length) return own;
  return {
    plans: indexes.map((i) => remote.comparison.plans[i] ?? remote.plans[i]?.name ?? ""),
    rows: remote.comparison.rows.map((row) => ({
      label: row.label,
      values: indexes.map((i) => row.values[i] ?? false),
    })),
  };
}

/** برچسب فارسی امکانات (کلیدهای entitlements در اپلیکیشن) */
export const FEATURE_LABELS_FA: Record<string, string> = {
  chat: "گفتگوی زنده",
  chat_widget: "ابزارک چت سایت",
  video: "تماس تصویری",
  voice: "تماس صوتی",
  voice_video: "تماس صوتی و تصویری",
  call_center: "مرکز تماس",
  call_queue: "صف تماس",
  call_recording: "ضبط تماس",
  call_callbacks: "درخواست تماس مجدد",
  email: "ایمیل",
  sms: "پیامک",
  telegram: "تلگرام",
  whatsapp: "واتس‌اپ",
  instagram: "اینستاگرام",
  // RESPOK-only: no "bale" entry here (see RESPOK_EXCLUDED_FEATURE_KEYS).
  omnichannel: "ارتباط چندکاناله",
  contacts: "مدیریت مخاطبین",
  contact_import: "ورود مخاطبین",
  contact_export: "خروجی مخاطبین",
  analytics: "گزارش و تحلیل",
  visitor_tracking: "رهگیری بازدیدکننده",
  automation: "اتوماسیون",
  ai_assistant: "دستیار هوش مصنوعی",
  advanced_ai_agent: "ایجنت هوش مصنوعی پیشرفته",
  ai_operator_assist: "کمک هوش مصنوعی به اپراتور",
  ai_kb_builder: "ساخت پایگاه دانش هوشمند",
  knowledge_base: "پایگاه دانش",
  help_center: "مرکز راهنما",
  seo: "ابزارهای سئو",
  api_access: "دسترسی API",
  audit_logs: "گزارش رویدادها",
  sso: "ورود یکپارچه (SSO)",
  white_label: "برچسب سفید",
  // The app's key (capabilityRegistry): the workspace may switch the widget's
  // "Powered by" credit off. The older remove_powered_by is deprecated there.
  widget_powered_by_toggle: "حذف برند وب‌یار از ابزارک",
  custom_branding: "برندسازی اختصاصی",
  priority_support: "پشتیبانی اولویت‌دار",
  email_campaigns: "کمپین ایمیلی",
  inbox_team_chat: "گفتگوی تیمی",
  email_inbox: "صندوق ایمیل",
  web_analytics: "آنالیز وب‌سایت",
  brand_radar: "رادار برند",
  commerce: "اتصال فروشگاه (ووکامرس، اوپن‌کارت، WHMCS)",
};

/**
 * کلیدهایی که در اپلیکیشن اصلی هیچ قابلیتی را فعال نمی‌کنند یا قابلیتشان اصلاً وجود ندارد
 * (بررسی‌شده در capabilityRegistry اپ): حتی اگر در پلنی true باشند، در سایت نمایش داده نمی‌شوند
 * تا فقط امکانات واقعی اپ تبلیغ شود.
 */
export const NOT_OFFERED_FEATURE_KEYS: ReadonlySet<string> = new Set([
  "api_access",
  "sso",
  "audit_logs",
  "white_label",
  "custom_branding",
  "priority_support",
  "email_campaigns",
  "automation",
  "analytics",
  "advanced_ai_agent",
  "help_center",
  "omnichannel",
  "sms",
  "email",
]);

/**
 * RESPOK-only exclusion — the one intended difference from webyarlanding's copy of this file.
 * Bale (بله) is an Iranian messenger: the Persian WebYar site offers it, the international
 * RESPOK site never mentions it. Its key therefore has no label in FEATURE_LABELS_FA (so it is
 * never listed as a plan feature or comparison row) and planHasFeature is always false for it,
 * even when the app's plans API sends `bale: true`. Everything else stays identical in logic.
 */
export const RESPOK_EXCLUDED_FEATURE_KEYS: ReadonlySet<string> = new Set(["bale"]);

/** کلیدهایی که اگر در پلن مشخص نشده باشند، در اپ به‌طور پیش‌فرض فعال‌اند */
export const DEFAULT_ON_FEATURE_KEYS: ReadonlySet<string> = new Set([
  "chat",
  "chat_widget",
  "knowledge_base",
  "contacts",
  "visitor_tracking",
  "seo",
  "inbox_team_chat",
]);

/** محدودیت‌هایی که اپ اعمال نمی‌کند یا واحدشان برای بازدیدکننده گمراه‌کننده است */
export const HIDDEN_LIMIT_KEYS: ReadonlySet<string> = new Set([
  "data_retention_days",
  "ai_credits_per_month",
]);

/** آیا پلن این قابلیت را واقعاً دارد؟ (کلید غایب = پیش‌فرض اپ) */
export function planHasFeature(entitlements: Record<string, unknown>, key: string): boolean {
  if (NOT_OFFERED_FEATURE_KEYS.has(key) || RESPOK_EXCLUDED_FEATURE_KEYS.has(key)) return false;
  const value = entitlements[key];
  return value === true || (value === undefined && DEFAULT_ON_FEATURE_KEYS.has(key));
}

/**
 * تماس‌ها یک قابلیت‌اند: ماژول voice_video با دو کانالش voice و video (در اپلیکیشن کانال‌ها بدون
 * ماژول کار نمی‌کنند). کارت پلن و جدول مقایسه یک ردیف تماس نشان می‌دهند، مثل کارت‌های پلن خود
 * اپلیکیشن، نه سه ردیف «تماس تصویری»، «تماس صوتی» و «تماس صوتی و تصویری» (مالک، ۲۰۲۶-۱۲-۱۴).
 */
export const CALL_CHANNEL_KEYS: ReadonlySet<string> = new Set(["voice", "video"]);

/**
 * برچسب تنها ردیف تماس پلن، یا null اگر پلن تماس ندارد: ماژول voice_video خاموش یعنی بدون تماس؛
 * هر دو کانال روشن «تماس صوتی و تصویری»؛ فقط یکی برچسب همان کانال؛ هر دو خاموش بدون تماس. اگر
 * API هیچ‌کدام از دو کانال را نفرستد، ماژول به تنهایی «تماس صوتی و تصویری» خوانده می‌شود (رفتار قبلی).
 */
export function planCallLabel(entitlements: Record<string, unknown>): string | null {
  if (!planHasFeature(entitlements, "voice_video")) return null;
  const voice = entitlements["voice"];
  const video = entitlements["video"];
  if (voice === undefined && video === undefined) return FEATURE_LABELS_FA["voice_video"] as string;
  if (voice === true && video === true) return FEATURE_LABELS_FA["voice_video"] as string;
  if (voice === true) return FEATURE_LABELS_FA["voice"] as string;
  if (video === true) return FEATURE_LABELS_FA["video"] as string;
  return null;
}

/**
 * سقف‌های تماس: پلنی که تماس ندارد (planCallLabel null) این ردیف‌ها را در کارت نشان نمی‌دهد و
 * در جدول مقایسه «—» می‌گیرد، نه «۰» (مالک، ۲۰۲۶-۱۲-۱۴: «وقتی فعال نیست نشون نده»).
 */
export const CALL_LIMIT_KEYS: ReadonlySet<string> = new Set([
  "max_call_minutes_per_month",
  "max_concurrent_calls",
]);

/** برچسب فارسی محدودیت‌ها (کلیدهای limits در اپلیکیشن) */
export const LIMIT_LABELS_FA: Record<string, string> = {
  max_agents: "تعداد اپراتور",
  max_conversations: "گفتگوی ماهانه",
  max_contacts: "تعداد مخاطب",
  max_visitors: "بازدیدکننده",
  max_widget_domains: "تعداد دامنه",
  storage_mb: "فضای ذخیره‌سازی (مگابایت)",
  data_retention_days: "نگهداری داده (روز)",
  max_call_minutes_per_month: "دقیقه تماس ماهانه",
  max_concurrent_calls: "تماس هم‌زمان",
  ai_credits_per_month: "اعتبار هوش مصنوعی ماهانه",
};

/** ترتیب نمایش امکانات و محدودیت‌های کلیدی در جدول مقایسه */
export const COMPARISON_LIMIT_KEYS = [
  "max_agents",
  "max_conversations",
  "max_contacts",
  "max_widget_domains",
  "storage_mb",
];
export const COMPARISON_FEATURE_KEYS = [
  "chat_widget",
  "voice_video",
  "call_center",
  "ai_assistant",
  "visitor_tracking",
  "knowledge_base",
  "contact_import",
];
