/**
 * The shape every page reads. `null` always means "not known yet": pages render
 * a marked placeholder for it. Never fill a gap with a guess.
 */

export type DominantHand = "right" | "left" | "both";

export interface PlayerFacts {
  name: string;
  jerseyNumber: number | null;
  /** Translated in the dictionaries. */
  position: "middleBlocker" | "opposite";
  heightCm: number | null;
  standingReachCm: number | null;
  attackReachCm: number | null;
  blockReachCm: number | null;
  dominantHand: DominantHand | null;
  /** The year only. An age would go stale. */
  birthYear: number | null;
  nationality: string | null;
  /** ISO 3166 country code behind `nationality`, for structured data. */
  nationalityCode: string | null;
  languages: string[] | null;
}

/** One season of middle-blocker numbers. */
export interface SeasonStats {
  season: string | null;
  setsPlayed: number | null;
  blocksPerSet: number | null;
  attackEfficiencyPct: number | null;
  acesPerSet: number | null;
}

export interface MediaImage {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface MediaVideo {
  /** A video file, or the player address of a YouTube or Vimeo video when `embed` is true. */
  src: string;
  embed?: boolean;
  title: string;
  posterSrc: string | null;
  captionsSrc: string | null;
}

export interface Availability {
  /** Confirmed: she is looking for a club abroad. */
  openToAbroad: boolean;
  /** True wins over `availableFrom`. */
  availableNow: boolean;
  /** ISO date, YYYY-MM-DD. */
  availableFrom: string | null;
  contractStatus: string | null;
  regions: string | null;
}

export interface CareerEntry {
  id: string;
  /** For example "2025–2026". */
  period: string;
  club: string;
  level: string | null;
  note: string | null;
}

export interface CoachReference {
  id: string;
  name: string;
  role: string;
  club: string | null;
  quote: string | null;
}

export interface PlayValue {
  id: string;
  title: string;
  text: string;
}

/** Wording Touma can edit. Fixed interface text lives in the dictionaries. */
export interface EditableCopy {
  heroIntro: string;
  profileIntro: string;
  playTitle: string;
  playIntro: string;
  playValues: PlayValue[];
  availabilityIntro: string;
  contactIntro: string;
  cvSummary: string;
  seoDescription: string;
}

export interface SiteContent {
  player: PlayerFacts;
  stats: SeasonStats;
  copy: EditableCopy;
  media: {
    hero: MediaImage | null;
    video: MediaVideo | null;
    gallery: MediaImage[];
  };
  availability: Availability;
  career: CareerEntry[];
  awards: string[];
  references: CoachReference[];
}
