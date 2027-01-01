import { z } from "zod";
import type { Pair, SectionKey, StoredSections } from "./sections";

/**
 * Checks everything the admin saves. Messages are read by Touma, so they are in
 * plain French. An empty optional field becomes `null`: "not known yet".
 */

const clean = (value: string) => value.replace(/\r\n/g, "\n").trim();

const text = (max: number) =>
  z.string().transform(clean).pipe(
    z.string().min(1, "Ce champ ne peut pas être vide.").max(max, `Trop long : ${max} caractères au maximum.`),
  );

const optionalText = (max: number) =>
  z.string().nullable().transform((value) => clean(value ?? "") || null)
    .pipe(z.string().max(max, `Trop long : ${max} caractères au maximum.`).nullable());

const pair = (max: number) => z.object({ fr: text(max), en: text(max) });

/** Both languages or neither, so no page shows a gap in one language only. */
const optionalPair = (max: number) =>
  z.object({ fr: optionalText(max), en: optionalText(max) }).nullable().transform((value, context): Pair | null => {
    if (!value || (value.fr === null && value.en === null)) return null;
    if (value.fr === null || value.en === null) {
      context.addIssue({
        code: "custom",
        path: [value.fr === null ? "fr" : "en"],
        message: value.fr === null ? "Ajoute aussi le texte en français." : "Ajoute aussi le texte en anglais.",
      });
      return z.NEVER;
    }
    return { fr: value.fr, en: value.en };
  });

/** A name that is often the same in both languages: English may stay empty. */
const namePair = (max: number) =>
  z.object({ fr: text(max), en: optionalText(max) }).transform(({ fr, en }): Pair => ({ fr, en: en ?? fr }));

/** Accepts what a phone keyboard gives, with a comma or a point. */
const number = (min: number, max: number, decimals = 0) =>
  z.union([z.string(), z.number(), z.null()]).transform((value, context): number | null => {
    const raw = String(value ?? "").trim().replace(",", ".");
    if (raw === "") return null;
    const pattern = decimals === 0 ? /^-?\d+$/ : new RegExp(`^-?\\d+(\\.\\d{1,${decimals}})?$`);
    if (!pattern.test(raw)) {
      context.addIssue({
        code: "custom",
        message: decimals === 0 ? "Écris un nombre entier, sans virgule." : `Écris un nombre, avec ${decimals} chiffres au plus après la virgule.`,
      });
      return z.NEVER;
    }
    const result = Number(raw);
    if (result < min || result > max) {
      context.addIssue({ code: "custom", message: `Ce nombre doit être entre ${min} et ${max}.` });
      return z.NEVER;
    }
    return result;
  });

const id = z.string().min(1).max(80);
const thisYear = () => new Date().getFullYear();

const player = z.object({
  name: text(60),
  jerseyNumber: number(1, 99),
  position: z.enum(["middleBlocker", "opposite"]),
  heightCm: number(120, 230),
  standingReachCm: number(150, 320),
  attackReachCm: number(180, 380),
  blockReachCm: number(180, 380),
  dominantHand: z.enum(["right", "left", "both"]).nullable(),
  birthYear: number(1980, 2020),
  nationality: optionalPair(60),
  nationalityCode: z.string().regex(/^[A-Z]{2}$/).nullable(),
  languages: z.array(pair(40)).max(12),
});

const stats = z.object({
  season: optionalText(20),
  setsPlayed: number(0, 400),
  blocksPerSet: number(0, 10, 2),
  attackEfficiencyPct: number(-100, 100),
  acesPerSet: number(0, 10, 2),
});

const availability = z.object({
  openToAbroad: z.boolean(),
  availableNow: z.boolean(),
  availableFrom: z.string().nullable().transform((value, context) => {
    if (!value) return null;
    const date = new Date(`${value}T00:00:00Z`);
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) &&
      date.toISOString().startsWith(value) && date.getUTCFullYear() <= thisYear() + 10;
    if (valid) return value;
    context.addIssue({ code: "custom", message: "Choisis une date valide." });
    return z.NEVER;
  }),
  contractStatus: optionalPair(120),
  regions: optionalPair(160),
});

const career = z.array(z.object({
  id, period: text(30), club: namePair(80), level: optionalPair(120), note: optionalPair(300),
})).max(40);

const awards = z.array(z.object({ id, text: pair(160) })).max(40);

const references = z.array(z.object({
  id, name: text(80), role: pair(80), club: optionalText(80), quote: optionalPair(700),
})).max(20);

const copy = z.object({
  heroIntro: pair(400),
  profileIntro: pair(500),
  playTitle: pair(80),
  playIntro: pair(500),
  playValues: z.array(z.object({ id, title: pair(60), text: pair(300) })).min(1).max(6),
  availabilityIntro: pair(400),
  contactIntro: pair(400),
  cvSummary: pair(700),
  seoDescription: pair(300),
});

export const sectionSchemas = { player, stats, availability, career, awards, references, copy } satisfies {
  [K in SectionKey]: z.ZodType<StoredSections[K]>;
};

export const altSchema = z.object({ fr: text(200), en: text(200) });

/** Error messages by field, for example `{ "0.club.fr": "…" }`. */
export type FieldErrors = Record<string, string>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    errors[path] ??= issue.code === "custom" || issue.code === "too_small" || issue.code === "too_big"
      ? issue.message
      : "Vérifie ce champ.";
  }
  return errors;
}
