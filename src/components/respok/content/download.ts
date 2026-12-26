import { Bell, Lock, RefreshCw, Zap } from "lucide-react";
import type { AppPlatform } from "@/lib/apps.functions";
import { joinEn, type ContentFlags, type FeatureCopy } from ".";

/**
 * The WordPress plugin's zip. The dashboard builds and serves it, and this address
 * always holds the latest version.
 */
export const WORDPRESS_PLUGIN_URL = "https://app.respok.app/downloads/respok-live-chat.zip";

/** The plugin's section on the download page: /download#wordpress. */
export const WORDPRESS_PLUGIN_ANCHOR = "wordpress";

/** Platform names in display order, e.g. "iPhone, Android and Windows". */
export function platformList(platforms: AppPlatform[]): string {
  const order: AppPlatform[] = ["ios", "android", "mac", "windows"];
  const names: Record<AppPlatform, string> = {
    ios: "iPhone",
    android: "Android",
    mac: "Mac",
    windows: "Windows",
  };
  return joinEn(order.filter((p) => platforms.includes(p)).map((p) => names[p]));
}

/** Copy for /download; only the platforms that really have an app are named. */
export function getDownloadContent(
  { callEnabled: call, brand }: ContentFlags,
  platforms: AppPlatform[] = [],
) {
  const list = platformList(platforms);
  return {
    question: "Is there an app for that?",
    eyebrow: list ? `Apps · ${list.replace(" and ", ", ")}` : "Apps",
    title: ["Answer customers", "wherever you are"],
    lede: `Your inbox, chats${call ? ", calls" : ""} and email${list ? ` on ${list}` : ""}, with the same account as the web dashboard.`,
    appsTitle: "Choose the version for your device",
    viewDetails: "Details and screenshots",
    empty: "Apps will be available here soon.",
    perks: [
      {
        icon: Bell,
        title: "Instant notifications",
        body: call
          ? "New messages and calls reach your phone and desktop right away."
          : "New messages reach your phone and desktop right away.",
      },
      {
        icon: Zap,
        title: "Fast and native",
        body: "Native apps built with SwiftUI on Apple devices, Jetpack Compose on Android and WinUI on Windows.",
      },
      {
        icon: Lock,
        title: "Secure",
        body: "Encrypted sessions, a list of your signed-in devices, and account deletion from the iPhone app.",
      },
      {
        icon: RefreshCw,
        title: "Synced everywhere",
        body: "Start a conversation on your phone and finish it on your desktop.",
      },
    ] satisfies FeatureCopy[],
    wordpress: {
      question: "Is there a WordPress plugin?",
      eyebrow: "Plugin",
      title: `${brand} plugin for WordPress`,
      lede: "Add the chat widget to your WordPress site without code, and choose which pages show it.",
      cta: "Download the plugin",
      requires: "WordPress 6.0 and PHP 7.4 or later",
      steps: [
        "Download the zip file, then install and activate it in WordPress under Plugins → Add New → Upload Plugin.",
        `In your ${brand} dashboard, copy your Workspace ID from beside the widget code (Widget → Install).`,
        "Paste the ID on the plugin's page and press Connect. The chat appears on your site.",
      ],
    },
    app: {
      back: "Download apps",
      version: "Version",
      size: "Size",
      requires: "Requires",
      preview: "Preview",
      about: "About this app",
      features: "Features",
      others: "On your other devices",
      screenshot: (name: string, n: number) => `${name}, screenshot ${n}`,
      brandApp: `${brand} app`,
    },
  };
}
