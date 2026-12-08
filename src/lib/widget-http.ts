// Small helpers shared by the public widget routes.

export function widgetCors(origin: string | null, methods: string) {
  return {
    "Access-Control-Allow-Origin": origin ?? "*",
    "Access-Control-Allow-Methods": methods,
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");

/**
 * Is this website allowed to use the bot? An empty list allows every site (handy while testing).
 * "www.shop.com" and "shop.com" count as the same site.
 */
export function originAllowed(allowedDomains: string[], origin: string | null): boolean {
  if (allowedDomains.length === 0) return true;
  let host = "";
  try {
    host = origin ? new URL(origin).hostname : "";
  } catch {
    host = "";
  }
  return allowedDomains.some((d) => bare(d) === bare(host));
}
