import type { RespokTemplateModule } from "../types";
import { OpenShell } from "./Shell";
import { pages } from "./pages";
import { HomeCompactPage } from "./pages/HomeCompact";

/**
 * Respok "Open Compact": Open with fuller rows and less empty space. Its own home page; the
 * other pages are Open's, tightened by the `compact:` variant and useCompactLayout().
 */
const template: RespokTemplateModule = {
  template: "open-compact",
  Shell: OpenShell,
  pages: { ...pages, home: HomeCompactPage },
};

export default template;
