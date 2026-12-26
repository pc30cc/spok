/**
 * Pages a sitemap must not list: those an admin marked noindex and those robots.txt blocks.
 * A listed page that search engines may not index is reported as an error in Search Console.
 */
export function isLeftOutOfSitemap(
  path: string,
  { noindex, robotsTxt }: { noindex: readonly string[]; robotsTxt: string },
): boolean {
  return noindex.includes(path) || disallowed(path, robotsTxt);
}

/** Plain path prefixes under "User-agent: *" only; wildcard rules are left to the crawler. */
function disallowed(path: string, robotsTxt: string): boolean {
  let everyone = false;
  let inAgents = false;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const match = raw.replace(/#.*$/, "").match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!match) continue;
    const key = match[1]?.toLowerCase();
    const value = match[2] ?? "";
    if (key === "user-agent") {
      everyone = (inAgents && everyone) || value === "*";
      inAgents = true;
      continue;
    }
    inAgents = false;
    if (everyone && key === "disallow" && value && !/[*$]/.test(value) && path.startsWith(value))
      return true;
  }
  return false;
}
