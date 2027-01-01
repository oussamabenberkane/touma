/**
 * What is counted, at most once per visit each: an arrival on the site, the main
 * page opened, the CV opened, the match video started.
 */
export const visitEvents = ["visit", "home", "cv", "video"] as const;
export type VisitEvent = (typeof visitEvents)[number];

/** Days start at midnight where Touma lives. */
export const VISIT_TIME_ZONE = "Africa/Algiers";
