import type { Locale } from "@/lib/i18n/config";
import { format, type Dictionary } from "@/lib/i18n";
import type { Availability, PlayerFacts, SeasonStats, SiteContent } from "./types";

/** A labelled value ready to show. `null` renders as a marked placeholder. */
export interface Fact {
  label: string;
  value: string | null;
}

const number = (locale: Locale, digits: number) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

function metres(cm: number | null, locale: Locale): string | null {
  return cm === null ? null : `${number(locale, 2).format(cm / 100)}\u00a0m`;
}

/**
 * A reach that is not measured yet shows as a marked estimate from her height.
 * A measured value entered in the admin replaces it.
 */
function reach(measured: number | null, aboveHeight: number, heightCm: number | null, t: Dictionary, locale: Locale) {
  if (measured !== null || heightCm === null) return metres(measured, locale);
  return format(t.facts.estimate, { value: metres(heightCm + aboveHeight, locale)! });
}

function decimal(value: number | null, locale: Locale, digits: number): string | null {
  return value === null ? null : number(locale, digits).format(value);
}

function availableFact(a: Availability, t: Dictionary, locale: Locale): Fact {
  if (a.availableNow) return { label: t.availability.when, value: t.availability.now };
  return {
    label: t.availability.from,
    value:
      a.availableFrom === null
        ? null
        : new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
            new Date(`${a.availableFrom}T00:00:00Z`),
          ),
  };
}

/** What a scout looks for first. The attack reach joins in once it is measured. */
export function keyFacts({ player, availability }: SiteContent, t: Dictionary, locale: Locale): Fact[] {
  return [
    { label: t.facts.number, value: player.jerseyNumber === null ? null : String(player.jerseyNumber) },
    { label: t.facts.height, value: metres(player.heightCm, locale) },
    ...(player.attackReachCm === null
      ? []
      : [{ label: t.facts.attackReach, value: metres(player.attackReachCm, locale) }]),
    { label: t.facts.birthYear, value: player.birthYear === null ? null : String(player.birthYear) },
    { label: t.facts.nationality, value: player.nationality },
    availableFact(availability, t, locale),
  ];
}

export function profileFacts(player: PlayerFacts, t: Dictionary, locale: Locale): Fact[] {
  return [
    { label: t.facts.height, value: metres(player.heightCm, locale) },
    { label: t.facts.standingReach, value: reach(player.standingReachCm, 51, player.heightCm, t, locale) },
    { label: t.facts.attackReach, value: reach(player.attackReachCm, 112, player.heightCm, t, locale) },
    { label: t.facts.blockReach, value: reach(player.blockReachCm, 99, player.heightCm, t, locale) },
    { label: t.facts.hand, value: player.dominantHand && t.hand[player.dominantHand] },
    { label: t.facts.birthYear, value: player.birthYear === null ? null : String(player.birthYear) },
    { label: t.facts.nationality, value: player.nationality },
    { label: t.facts.languages, value: player.languages?.length ? player.languages.join(", ") : null },
  ];
}

export function statFacts(stats: SeasonStats, t: Dictionary, locale: Locale): Fact[] {
  const efficiency = decimal(stats.attackEfficiencyPct, locale, 0);
  return [
    { label: t.stats.blocksPerSet, value: decimal(stats.blocksPerSet, locale, 2) },
    { label: t.stats.attackEfficiency, value: efficiency && `${efficiency}\u00a0%` },
    { label: t.stats.acesPerSet, value: decimal(stats.acesPerSet, locale, 2) },
    { label: t.stats.setsPlayed, value: decimal(stats.setsPlayed, locale, 0) },
  ];
}

export function seasonLabel(stats: SeasonStats, t: Dictionary): string | null {
  return stats.season === null ? null : format(t.stats.season, { season: stats.season });
}

export function availabilityFacts(a: Availability, t: Dictionary, locale: Locale): Fact[] {
  return [
    { label: t.availability.abroad, value: a.openToAbroad ? t.availability.yes : t.availability.no },
    availableFact(a, t, locale),
    { label: t.availability.contract, value: a.contractStatus },
    { label: t.availability.regions, value: a.regions },
  ];
}
