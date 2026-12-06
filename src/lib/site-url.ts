import "server-only";
import { headers } from "next/headers";

/** A bare host name or IP, optionally with a port: no scheme, path or spaces. */
const HOST = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?::\d{1,5})?$/i;

let warned = false;

/** A bare http(s) origin, or undefined. */
function origin(value: string | undefined) {
  const trimmed = value?.trim().replace(/\/+$/, "");
  return trimmed && /^https?:\/\/[^\s/?#]+$/.test(trimmed) ? trimmed : undefined;
}

/**
 * The public origin known without a request: SITE_URL, or on Vercel the
 * project's production domain (VERCEL_PROJECT_PRODUCTION_URL, a system
 * variable set on every deployment). Knowing it up front is also what lets
 * the public pages be prerendered and cached instead of rendered per request.
 */
export function configuredSiteUrl(value = process.env.SITE_URL) {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return (
    origin(value) ??
    (vercel && HOST.test(vercel) ? `https://${vercel}` : undefined)
  );
}

/**
 * Absolute site origin for canonical links, Open Graph, structured data,
 * sitemap.xml and robots.txt.
 *
 * Production should always set SITE_URL. Without it the origin is taken from
 * the request, which a client controls, so a forged Host header could make
 * those links name another domain. The fallback therefore only accepts a
 * well-formed host name and logs a warning once per server process, instead
 * of refusing to serve the site.
 */
export async function siteUrl() {
  const configured = configuredSiteUrl();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production" && !warned) {
    warned = true;
    console.warn(
      "SITE_URL is not set (or is not a bare http(s) origin). Canonical links, " +
        "the sitemap and structured data fall back to the request host. Set " +
        "SITE_URL=https://your-domain in production.",
    );
  }
  const h = await headers();
  const candidates = [
    h.get("x-forwarded-host")?.split(",")[0]?.trim(),
    h.get("host")?.trim(),
  ];
  const host =
    candidates.find((value): value is string => !!value && HOST.test(value)) ??
    "localhost:3000";
  const forwarded = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto =
    forwarded === "http" || forwarded === "https"
      ? forwarded
      : /^(localhost|127\.0\.0\.1)(:|$)/.test(host)
        ? "http"
        : "https";
  return `${proto}://${host}`;
}
