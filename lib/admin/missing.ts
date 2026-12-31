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
