import type { RespokTemplateModule } from "../types";
import { ThreadShell } from "./Shell";
import { pages } from "./pages";
import { HomeCompactPage } from "./pages/HomeCompact";

/**
 * Respok "Thread Compact": Thread with fuller rows and less empty space. Its own home page;
 * the other pages are Thread's, tightened by the `compact:` variant and useCompactLayout().
 */
const template: RespokTemplateModule = {
  template: "thread-compact",
  Shell: ThreadShell,
  pages: { ...pages, home: HomeCompactPage },
};

export default template;
