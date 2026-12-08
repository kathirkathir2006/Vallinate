const ALLOWED_FETCH_SITES = new Set(["same-origin", "none"]);

/**
 * Rejects cross-site state-changing requests when the browser sends Sec-Fetch-Site.
 * Does not compare Origin to Host.
 */
export function assertSameOriginMutation(request: Request): void {
  const site = request.headers.get("Sec-Fetch-Site");
  if (site === null || site === "") return;

  const normalized = site.toLowerCase();
  if (!ALLOWED_FETCH_SITES.has(normalized)) {
    throw new Error(`Cross-site mutation blocked (Sec-Fetch-Site: ${site}).`);
  }
}