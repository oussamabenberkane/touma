/**
 * Site-wide switches.
 *
 * `published: false` keeps every page out of search engines (`noindex` and an
 * empty sitemap). Flip it once Touma has approved the content.
 */
export const siteConfig: { published: boolean; url: string } = {
  published: false,
  url: resolveSiteUrl(),
};

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url).toString();
}
