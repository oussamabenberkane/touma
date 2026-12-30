import type { SiteContent } from "@/lib/content/types";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";

export interface SectionProps {
  content: SiteContent;
  t: Dictionary;
  locale: Locale;
}
