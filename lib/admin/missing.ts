import type { PartHref } from "@/components/admin/parts";
import type { StoredMedia, StoredSections } from "@/lib/content/sections";

export interface PartState {
  missing: boolean;
  text: string;
}

const count = (values: unknown[]) => values.filter((value) => value === null).length;
const toComplete = (n: number): PartState =>
  n === 0 ? { missing: false, text: "Complet" } : { missing: true, text: n === 1 ? "1 information à compléter" : `${n} informations à compléter` };
const listed = (n: number, one: string, many: string, none: string): PartState =>
  n === 0 ? { missing: true, text: none } : { missing: false, text: n === 1 ? `1 ${one}` : `${n} ${many}` };

/** What the home screen says about each part. */
export function partStates(
  { player, stats, availability, career, awards, references }: StoredSections, media: StoredMedia[],
): Record<Exclude<PartHref, "/admin/messages">, PartState> {
  const visible = media.filter((item) => !item.hidden);
  const photos = visible.filter((item) => item.kind === "photo").length;
  const videos = visible.length - photos;
  const wanted = [photos === 0 ? "des photos" : "", videos === 0 ? "une vidéo" : ""].filter(Boolean).join(" et ");
  return {
    "/admin/photos": wanted
      ? { missing: true, text: `Il manque ${wanted}` }
      : { missing: false, text: `${photos} photo${photos > 1 ? "s" : ""}, ${videos} vidéo${videos > 1 ? "s" : ""}` },
    "/admin/profil": toComplete(
      count([
        player.jerseyNumber, player.heightCm, player.standingReachCm, player.attackReachCm, player.blockReachCm,
        player.dominantHand, player.birthYear, player.nationality,
      ]) + (player.languages.length ? 0 : 1),
    ),
    "/admin/chiffres": toComplete(count(Object.values(stats))),
    "/admin/disponibilite": toComplete(
      count([availability.contractStatus, availability.regions, availability.availableNow || availability.availableFrom]),
    ),
    "/admin/parcours": listed(career.length, "étape", "étapes", "Aucune étape"),
    // Optional on the site, so never shown as missing.
    "/admin/distinctions": { ...listed(awards.length, "distinction", "distinctions", "Aucune, c’est facultatif"), missing: false },
    "/admin/entraineurs": listed(references.length, "avis", "avis", "Aucun avis pour l’instant"),
    "/admin/textes": { missing: false, text: "En français et en anglais" },
  };
}

export interface ScoutPoint {
  name: string;
  href: PartHref;
  /** What to do, or null when nothing is missing. */
  missing: string | null;
}

const words = new Intl.ListFormat("fr", { type: "conjunction" });
/** Names the empty ones, or null when all are filled. */
function empty(intro: string, values: Record<string, unknown>): string | null {
  const names = Object.keys(values).filter((name) => values[name] === null || values[name] === false);
  return names.length ? `${intro}\u00a0: ${words.format(names)}.` : null;
}

/** What a club looks for before it writes, most useful first. */
export function scoutPoints(
  { player, stats, availability, career, references }: StoredSections, media: StoredMedia[],
): ScoutPoint[] {
  const has = (kind: StoredMedia["kind"]) => media.some((item) => item.kind === kind && !item.hidden);
  return [
    { name: "Vidéo de match", href: "/admin/photos", missing: has("video") ? null : "Ajoute une vidéo où l’on te voit jouer." },
    {
      name: "Allonges",
      href: "/admin/profil",
      missing: empty("À mesurer", {
        "bras levé": player.standingReachCm, "en attaque": player.attackReachCm, "au bloc": player.blockReachCm,
      }),
    },
    {
      name: "Chiffres de la saison",
      href: "/admin/chiffres",
      missing: empty("À remplir", {
        saison: stats.season, "sets joués": stats.setsPlayed, "blocs par set": stats.blocksPerSet,
        "efficacité en attaque": stats.attackEfficiencyPct, "aces par set": stats.acesPerSet,
      }),
    },
    { name: "Photos", href: "/admin/photos", missing: has("photo") ? null : "Ajoute au moins une photo de jeu." },
    { name: "Avis des entraîneurs", href: "/admin/entraineurs", missing: references.length ? null : "Ajoute l’avis d’au moins un entraîneur." },
    {
      name: "Profil",
      href: "/admin/profil",
      missing: empty("À remplir", {
        numéro: player.jerseyNumber, taille: player.heightCm, "main dominante": player.dominantHand,
        "année de naissance": player.birthYear, nationalité: player.nationality, langues: player.languages.length > 0,
      }),
    },
    {
      name: "Disponibilité",
      href: "/admin/disponibilite",
      missing: empty("À remplir", {
        "situation actuelle": availability.contractStatus, "pays ou régions qui t’intéressent": availability.regions,
        date: availability.availableNow || availability.availableFrom,
      }),
    },
    { name: "Parcours", href: "/admin/parcours", missing: career.length ? null : "Ajoute au moins un club." },
  ];
}
