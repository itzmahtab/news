// Pure helpers for the view tracker (unit-tested).

const BOT_RE = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora link|whatsapp|telegram|discord|headless|lighthouse|pingdom|uptime|curl|wget|python-requests|go-http|axios|node-fetch/i;

export function isBot(ua: string | null | undefined): boolean {
  return !ua || BOT_RE.test(ua);
}

export function deviceClass(ua: string): "mobile" | "tablet" | "desktop" {
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "mobile";
  return "desktop";
}

/** Keep only the referring host; drop self-referrals and junk. */
export function referrerHost(ref: unknown, ownHost: string): string | null {
  if (typeof ref !== "string" || !ref) return null;
  try {
    const u = new URL(ref);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.replace(/^www\./, "");
    if (!host || host === ownHost.replace(/^www\./, "")) return null;
    return host.slice(0, 100);
  } catch {
    return null;
  }
}

export function isTrackablePath(path: unknown): path is string {
  return typeof path === "string" && path.length <= 300 && /^\/(en|bn)(\/|$)/.test(path);
}
