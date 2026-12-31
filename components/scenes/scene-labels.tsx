"use client";

import { createContext, type ReactNode } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";

export type SceneLabelText = Dictionary["scenes"];
export const LabelContext = createContext<SceneLabelText | null>(null);

/** Gives the scenes' pause buttons their words in the page's language. */
export function SceneLabels({ labels, children }: { labels: SceneLabelText; children: ReactNode }) {
  return <LabelContext value={labels}>{children}</LabelContext>;
}
