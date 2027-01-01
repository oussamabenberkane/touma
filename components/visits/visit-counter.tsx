"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { VisitEvent } from "@/lib/visits";

/** Lives as long as the page load. Nothing is written on the visitor's device. */
const counted = new Set<VisitEvent>();

function count(event: VisitEvent, locale: Locale) {
  if (counted.has(event) || navigator.webdriver) return;
  const events: VisitEvent[] = counted.has("visit") ? [event] : ["visit", event];
  events.forEach((name) => counted.add(name));
  navigator.sendBeacon("/api/visit", JSON.stringify({ events, locale }));
}

/** Counts a visit without cookies. See `app/api/visit/route.ts` for what is kept. */
export function VisitCounter({ page, locale }: { page: "home" | "cv"; locale: Locale }) {
  useEffect(() => {
    // A reload, or coming back with the browser's button, is not a new visit.
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (!counted.size && entry && entry.type !== "navigate") {
      counted.add("visit").add(page);
    }
    count(page, locale);
  }, [page, locale]);

  useEffect(() => {
    const inVideoSection = (element: EventTarget | null) => element instanceof Element && element.closest("#video") !== null;
    const onPlay = (event: Event) => {
      if (inVideoSection(event.target)) count("video", locale);
    };
    // A YouTube or Vimeo player does not say when it plays: a press inside it takes the focus away from the page.
    const onBlur = () => {
      if (document.activeElement instanceof HTMLIFrameElement && inVideoSection(document.activeElement)) count("video", locale);
    };
    document.addEventListener("play", onPlay, true);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("play", onPlay, true);
      window.removeEventListener("blur", onBlur);
    };
  }, [locale]);

  return null;
}
