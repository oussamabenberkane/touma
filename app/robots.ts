import type { MetadataRoute } from "next";
import { absoluteUrl, siteConfig } from "@/lib/site";

/**
 * Crawling stays allowed while the site is unpublished: a crawler has to read a
 * page to see its `noindex`, and social networks have to read it for previews.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(siteConfig.published ? { sitemap: absoluteUrl("/sitemap.xml") } : {}),
  };
}
