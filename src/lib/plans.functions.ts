import { createServerFn } from "@tanstack/react-start";
import { brandSafe } from "./brand-scrub";
import type { RemotePlans } from "./plans";

/**
 * پلن‌های همگام‌شده با اپلیکیشن — null یعنی از پلن‌های پیش‌فرض سایت استفاده شود. signupTrialDays
 * روزهای آزمایش رایگان ثبت‌نام تازه است (null = بدون آزمایش).
 */
export const fetchPublicPlans = createServerFn({ method: "GET" }).handler(
  async (): Promise<RemotePlans | null> => {
    const { loadRemotePlans } = await import("./plans.server");
    return brandSafe(await loadRemotePlans());
  },
);
