import type { Locale } from "@/lib/i18n/config";
import { getSeedContent } from "./seed";
import type {
  Availability, EditableCopy, MediaImage, MediaVideo, PlayerFacts, SeasonStats, SiteContent,
} from "./types";

/** How content is stored: one record per part of the site, both languages together. */
export type Pair = Record<Locale, string>;

export interface StoredPlayer extends Omit<PlayerFacts, "nationality" | "languages"> {
  nationality: Pair | null;
  languages: Pair[];
}
export interface StoredAvailability extends Omit<Availability, "contractStatus" | "regions"> {
  contractStatus: Pair | null;
  regions: Pair | null;
}
export interface StoredCareerEntry {
  id: string;
  period: string;
  club: Pair;
  level: Pair | null;
  note: Pair | null;
}
export interface StoredAward {
  id: string;
  text: Pair;
}
export interface StoredReference {
  id: string;
  name: string;
  role: Pair;
  club: string | null;
  quote: Pair | null;
}
export type StoredCopy = Record<Exclude<keyof EditableCopy, "playValues">, Pair> & {
  playValues: { id: string; title: Pair; text: Pair }[];
};

export interface StoredSections {
  player: StoredPlayer;
  stats: SeasonStats;
  availability: StoredAvailability;
  career: StoredCareerEntry[];
  awards: StoredAward[];
  references: StoredReference[];
  copy: StoredCopy;
}
export type SectionKey = keyof StoredSections;

export interface StoredMedia {
  id: string;
  kind: "photo" | "video";
  source: "file" | "embed";
  url: string;
  width: number | null;
  height: number | null;
  alt: Pair;
  hero: boolean;
  hidden: boolean;
}

/** Everything the site shows before Touma has edited it. */
export function seedSections(): StoredSections {
  const fr = getSeedContent("fr");
  const en = getSeedContent("en");
  const pair = (a: string, b: string): Pair => ({ fr: a, en: b });
  const maybe = (a: string | null, b: string | null) => (a === null || b === null ? null : pair(a, b));
  const { playValues, ...texts } = fr.copy;
  const languages = en.player.languages ?? [];
  return {
    player: {
      ...fr.player,
      nationality: maybe(fr.player.nationality, en.player.nationality),
      languages: (fr.player.languages ?? []).map((name, i) => pair(name, languages[i])),
    },
    stats: { ...fr.stats },
    availability: {
      ...fr.availability,
      contractStatus: maybe(fr.availability.contractStatus, en.availability.contractStatus),
      regions: maybe(fr.availability.regions, en.availability.regions),
    },
    career: fr.career.map((entry, i) => ({
      // French names can hold accents; ids stay plain.
      id: `seed-${i + 1}`,
      period: entry.period,
      club: pair(entry.club, en.career[i].club),
      level: maybe(entry.level, en.career[i].level),
      note: maybe(entry.note, en.career[i].note),
    })),
    awards: fr.awards.map((text, i) => ({ id: `seed-${i + 1}`, text: pair(text, en.awards[i]) })),
    references: fr.references.map((entry, i) => ({
      id: entry.id,
      name: entry.name,
      role: pair(entry.role, en.references[i].role),
      club: entry.club,
      quote: maybe(entry.quote, en.references[i].quote),
    })),
    copy: {
      ...(Object.fromEntries(
        (Object.keys(texts) as (keyof typeof texts)[]).map((key) => [key, pair(texts[key], en.copy[key])]),
      ) as Omit<StoredCopy, "playValues">),
      playValues: playValues.map((value, i) => ({
        id: value.id,
        title: pair(value.title, en.copy.playValues[i].title),
        text: pair(value.text, en.copy.playValues[i].text),
      })),
    },
  };
}

function toImage(item: StoredMedia, locale: Locale): MediaImage {
  return { id: item.id, src: item.url, alt: item.alt[locale], width: item.width ?? 0, height: item.height ?? 0 };
}

function toVideo(item: StoredMedia, locale: Locale): MediaVideo {
  return {
    src: item.url,
    title: item.alt[locale],
    posterSrc: null,
    captionsSrc: null,
    ...(item.source === "embed" ? { embed: true } : {}),
  };
}

/** Picks one language. `media` comes in display order. */
export function toSiteContent(stored: StoredSections, media: StoredMedia[], locale: Locale): SiteContent {
  const pick = (value: Pair | null) => (value === null ? null : value[locale]);
  const { playValues, ...texts } = stored.copy;
  const { languages } = stored.player;
  const visible = media.filter((item) => !item.hidden);
  const hero = visible.find((item) => item.hero);
  const video = visible.find((item) => item.kind === "video");
  return {
    player: {
      ...stored.player,
      nationality: pick(stored.player.nationality),
      languages: languages.length > 0 ? languages.map((name) => name[locale]) : null,
    },
    stats: stored.stats,
    availability: {
      ...stored.availability,
      contractStatus: pick(stored.availability.contractStatus),
      regions: pick(stored.availability.regions),
    },
    career: stored.career.map((entry) => ({
      ...entry, club: entry.club[locale], level: pick(entry.level), note: pick(entry.note),
    })),
    awards: stored.awards.map((award) => award.text[locale]),
    references: stored.references.map((entry) => ({
      ...entry, role: entry.role[locale], quote: pick(entry.quote),
    })),
    copy: {
      ...(Object.fromEntries(
        (Object.keys(texts) as (keyof typeof texts)[]).map((key) => [key, texts[key][locale]]),
      ) as Omit<EditableCopy, "playValues">),
      playValues: playValues.map(({ id, title, text }) => ({ id, title: title[locale], text: text[locale] })),
    },
    media: {
      hero: hero ? toImage(hero, locale) : null,
      video: video ? toVideo(video, locale) : null,
      gallery: visible
        .filter((item) => item.kind === "photo" && !item.hero)
        .map((item) => toImage(item, locale)),
    },
  };
}
