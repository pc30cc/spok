import { describe, expect, it } from "vitest";
import { isAllowedText, mentionsBale, withoutBale } from "./gating";

describe("mentionsBale (Bale is never named on RESPOK)", () => {
  it.each([
    "Bale",
    "Telegram, WhatsApp and Bale in the inbox",
    "بله",
    " بله ",
    "پیام‌رسان بله",
    "اتصال به بله",
    "ربات بله",
    "کانال بله",
    "بله در صندوق گفتگو",
    "تلگرام، واتس‌اپ و بله در صندوق گفتگو",
    "تلگرام و بله",
    "ایتا، روبیکا و بله",
    "بله و تلگرام",
  ])("catches %s", (text) => {
    expect(mentionsBale(text)).toBe(true);
    expect(isAllowedText({ callEnabled: true, aiEnabled: true }, text)).toBe(false);
  });

  it.each([
    // "بله" also means "yes": answers and ordinary sentences stay.
    "بله، می‌توانید پلن خود را هر زمان تغییر دهید.",
    "آیا امکان لغو وجود دارد؟ بله.",
    "تلگرام، واتس‌اپ و اینستاگرام در صندوق گفتگو",
    "بلهِ",
    "Website chat widget",
  ])("leaves %s alone", (text) => {
    expect(mentionsBale(text)).toBe(false);
  });

  it("drops a description that names Bale and keeps any other", () => {
    expect(withoutBale("Telegram, WhatsApp and Bale in the inbox")).toBe("");
    expect(withoutBale("For growing teams")).toBe("For growing teams");
  });
});
