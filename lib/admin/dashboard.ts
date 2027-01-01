import { VISIT_TIME_ZONE, type VisitEvent } from "@/lib/visits";

/** Turns what the database counted into what the home screen shows. No access to data here. */

export type Period = "30j" | "12m";
export const toPeriod = (value: unknown): Period => (value === "12m" ? "12m" : "30j");

/** One bar. `value` is null for the time before counting began: unknown, not zero. */
export interface Column {
  label: string;
  short: string;
  value: number | null;
}
export interface Share {
  name: string;
  value: number;
}
export interface VisitSummary {
  period: Period;
  /** The first day with a visit, or null when there is none yet. */
  since: string | null;
  total: number;
  /** The period before, when it was counted from start to end. */
  previous: number | null;
  columns: Column[];
  opened: Share[];
  countries: Share[];
  languages: Share[];
}
export interface MessageSummary {
  unread: number;
  read: number;
  done: number;
  suspects: number;
  months: Column[];
  /** The messages that have waited longest. */
  waiting: { id: string; from: string; date: string }[];
}

export interface DayRow { day: string; event: VisitEvent; count: number }
export interface PlaceRow { country: string; locale: string; count: number }

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr", { ...options, timeZone: "UTC" });
const longDay = format({ day: "numeric", month: "long", year: "numeric" });
const shortDay = format({ day: "numeric", month: "short" });
const longMonth = format({ month: "long", year: "numeric" });
const shortMonth = format({ month: "short" });
const localDay = new Intl.DateTimeFormat("en-CA", { timeZone: VISIT_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const countryNames = new Intl.DisplayNames("fr", { type: "region" });

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** Today where Touma lives, as YYYY-MM-DD. */
export const today = (now = new Date()) => localDay.format(now);
export const dayText = (day: string) => longDay.format(toDate(day));

/** The start of each bar, oldest first. `back` counts whole periods into the past. */
function starts(period: Period, now: string, back = 0): string[] {
  const date = toDate(now);
  const size = period === "30j" ? 30 : 12;
  return Array.from({ length: size }, (_, index) => {
    const offset = index + 1 - size * (back + 1);
    return period === "30j"
      ? toDay(new Date(date.getTime() + offset * 86_400_000))
      : toDay(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1)));
  });
}

/** The days to read: this period, and the one before it for comparison. */
export function periodBounds(period: Period, now: string) {
  return { from: starts(period, now)[0], before: starts(period, now, 1)[0] };
}

export function summarizeVisits(
  period: Period, now: string, since: string | null, days: DayRow[], places: PlaceRow[],
): VisitSummary {
  const { from, before } = periodBounds(period, now);
  const sum = (rows: { count: number }[]) => rows.reduce((total, row) => total + row.count, 0);
  const current = days.filter((row) => row.day >= from);
  const visits = current.filter((row) => row.event === "visit");
  const bucket = (day: string) => (period === "30j" ? day : `${day.slice(0, 7)}-01`);
  const perBucket = Map.groupBy(visits, (row) => bucket(row.day));
  const firstBucket = since && bucket(since);
  const opened = (event: VisitEvent) => sum(current.filter((row) => row.event === event));
  const grouped = (key: (row: PlaceRow) => string) =>
    [...Map.groupBy(places, key)].map(([name, rows]) => ({ name, value: sum(rows) })).sort((a, b) => b.value - a.value);

  const countries = grouped((row) => (row.country ? (countryNames.of(row.country) ?? row.country) : "Pays inconnu"));
  const rest = countries.splice(5);
  if (rest.length) countries.push({ name: rest.length === 1 ? rest[0].name : `${rest.length} autres pays`, value: rest.reduce((total, row) => total + row.value, 0) });

  return {
    period,
    since,
    total: sum(visits),
    // Comparing with days that were not counted would invent a rise.
    previous: since && since <= before ? sum(days.filter((row) => row.event === "visit" && row.day < from)) : null,
    columns: starts(period, now).map((start) => ({
      label: (period === "30j" ? longDay : longMonth).format(toDate(start)),
      short: (period === "30j" ? shortDay : shortMonth).format(toDate(start)),
      value: firstBucket && start >= firstBucket ? sum(perBucket.get(start) ?? []) : null,
    })),
    opened: [
      { name: "Page principale", value: opened("home") },
      { name: "CV", value: opened("cv") },
      { name: "Vidéo de match", value: opened("video") },
    ],
    countries,
    languages: grouped((row) => (row.locale === "en" ? "Anglais" : "Français")),
  };
}

/** The last six months, with the current one at the end. `rows` holds months as YYYY-MM. */
export function messageMonths(now: string, rows: { month: string; count: number }[]): Column[] {
  const counts = new Map(rows.map((row) => [row.month, row.count]));
  return starts("12m", now).slice(-6).map((start) => ({
    label: longMonth.format(toDate(start)),
    short: shortMonth.format(toDate(start)),
    value: counts.get(start.slice(0, 7)) ?? 0,
  }));
}
