import type { Locale } from "@/lib/i18n/config";
import type { EditableCopy, SiteContent } from "./types";

/** Facts that read the same in every language. Unknown stays `null`. */
const shared = {
  player: {
    name: "Touma",
    jerseyNumber: 5,
    position: "middleBlocker",
    heightCm: null,
    standingReachCm: null,
    attackReachCm: null,
    blockReachCm: null,
    dominantHand: null,
    birthYear: null,
    nationality: null,
    languages: null,
  },
  stats: {
    season: null,
    setsPlayed: null,
    blocksPerSet: null,
    attackEfficiencyPct: null,
    acesPerSet: null,
  },
  media: { hero: null, video: null, gallery: [] },
  availability: {
    openToAbroad: true,
    availableFrom: null,
    contractStatus: null,
    regions: null,
  },
  career: [],
  awards: [],
  references: [],
} satisfies Omit<SiteContent, "copy">;

/**
 * First person, feminine. The "play" copy polishes Touma's own words:
 * « Le jeu collectif et l'esprit d'équipe et la réflexion de second pour
 * trouver une solution ». She still has to approve this wording.
 */
const copy: Record<Locale, EditableCopy> = {
  fr: {
    heroIntro:
      "Je joue au volley en salle, au centre du filet, et je cherche un club à l’étranger.",
    profileIntro:
      "L’essentiel pour situer une centrale : la taille, les allonges et les chiffres de la saison.",
    playTitle: "Une seconde pour trouver la solution",
    playIntro:
      "Ce que j’aime dans le volley, c’est le jeu collectif, l’esprit d’équipe et cette seconde de réflexion où il faut trouver une solution.",
    playValues: [
      {
        id: "team-play",
        title: "Le jeu collectif",
        text: "Un point se construit à plusieurs. Je joue pour que l’action de l’équipe aille au bout.",
      },
      {
        id: "team-spirit",
        title: "L’esprit d’équipe",
        text: "Le groupe passe avant moi, dans les bons moments comme dans les autres.",
      },
      {
        id: "split-second",
        title: "La réflexion en une seconde",
        text: "Le ballon arrive, le jeu change. J’ai une seconde pour lire la situation et trouver la solution.",
      },
    ],
    availabilityIntro: "Je suis ouverte aux projets de clubs à l’étranger.",
    contactIntro:
      "Vous cherchez une centrale ? Parlez-moi de votre club et de votre projet.",
    cvSummary:
      "Centrale en volley en salle, je cherche un club à l’étranger. Mon jeu repose sur le collectif, l’esprit d’équipe et la capacité à trouver une solution en une seconde.",
    seoDescription:
      "Touma, numéro 5, centrale en volley en salle, cherche un club à l’étranger. Profil, façon de jouer, disponibilité et contact.",
  },
  en: {
    heroIntro:
      "I play indoor volleyball in the middle of the net, and I am looking for a club abroad.",
    profileIntro:
      "The essentials for placing a middle blocker: height, reaches and the season’s numbers.",
    playTitle: "One second to find the solution",
    playIntro:
      "What I love about volleyball is team play, team spirit and that split second of thinking when you have to find a solution.",
    playValues: [
      {
        id: "team-play",
        title: "Team play",
        text: "A point is built together. I play so that the team’s action goes all the way.",
      },
      {
        id: "team-spirit",
        title: "Team spirit",
        text: "The group comes before me, in the good moments and in the others.",
      },
      {
        id: "split-second",
        title: "Split-second thinking",
        text: "The ball arrives, the play changes. I have one second to read the situation and find the solution.",
      },
    ],
    availabilityIntro: "I am open to projects with clubs abroad.",
    contactIntro:
      "Are you looking for a middle blocker? Tell me about your club and your project.",
    cvSummary:
      "Indoor middle blocker looking for a club abroad. My game rests on team play, team spirit and the ability to find a solution in a split second.",
    seoDescription:
      "Touma, number 5, indoor volleyball middle blocker, is looking for a club abroad. Profile, playing style, availability and contact.",
  },
};

export function getSeedContent(locale: Locale): SiteContent {
  return { ...shared, copy: copy[locale] };
}
