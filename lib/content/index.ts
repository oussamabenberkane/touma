import { cache } from "react";
import type { Locale } from "@/lib/i18n/config";
import { getSeedContent } from "./seed";
import type { SiteContent } from "./types";

/**
 * The only way pages read player facts, media, career, references and editable
 * copy. It is async so that a database can replace the seed without touching
 * a single page.
 */
export const getSiteContent = cache(
  async (locale: Locale): Promise<SiteContent> => getSeedContent(locale),
);
