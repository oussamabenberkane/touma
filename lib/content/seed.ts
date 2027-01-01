import type { Locale } from "@/lib/i18n/config";
import type { CareerEntry, EditableCopy, SiteContent } from "./types";

const club = (period: string, name: string): CareerEntry => ({
  id: `${name}-${period}`.toLowerCase(),
  period,
  club: name,
  level: null,
  note: null,
});

/** Facts that read the same in every language. Unknown stays `null`. */
const shared = {
  player: {
    name: "Touma",
    jerseyNumber: 5,
    position: "opposite",
    heightCm: 183,
    standingReachCm: null,
    attackReachCm: null,
    blockReachCm: null,
    dominantHand: null,
    birthYear: 2008,
    nationalityCode: "DZ",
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
    availableNow: true,
    availableFrom: null,
  },
  // Most recent first.
  clubs: [club("2026–2027", "NCB"), club("2019–2026", "OCA"), club("2017–2019", "USPA")],
  references: [],
} as const;

/** Facts whose wording changes with the language. */
const localized: Record<
  Locale,
  { nationality: string; languages: string[]; contractStatus: string; regions: string; nationalTeam: CareerEntry; awards: string[] }
> = {
  fr: {
    nationality: "Algérienne",
    languages: ["Français", "Anglais", "Kabyle", "Italien"],
    contractStatus: "Au NCB, saison 2026–2027",
    regions: "Toutes les destinations",
    // The years still need Touma's confirmation.
    nationalTeam: {
      ...club("2025–2026", "Équipe nationale d’Algérie U21"),
      level: "Finaliste de la Coupe d’Afrique",
    },
    awards: ["Finaliste du Championnat arabe U19"],
  },
  en: {
    nationality: "Algerian",
    languages: ["French", "English", "Kabyle", "Italian"],
    contractStatus: "At NCB, 2026–2027 season",
    regions: "Open to any country",
    nationalTeam: {
      ...club("2025–2026", "Algerian U21 national team"),
      level: "Africa Cup runner-up",
    },
    awards: ["U19 Arab Championship runner-up"],
  },
};

/**
 * First person, feminine. The "play" copy polishes Touma's own words:
 * « Le jeu collectif et l'esprit d'équipe et la réflexion de second pour
 * trouver une solution ».
 */
const copy: Record<Locale, EditableCopy> = {
  fr: {
    heroIntro:
      "J’ai une seconde pour lire le jeu et trouver la solution. Finaliste de la Coupe d’Afrique U21 avec l’Algérie, je suis disponible immédiatement pour un club à l’étranger.",
    profileIntro:
      "Pointue de 1,83 m, née en 2008, en club depuis 2017, finaliste du Championnat arabe U19 et de la Coupe d’Afrique avec l’équipe d’Algérie U21. Et quatre langues pour m’intégrer vite dans une nouvelle équipe.",
    playTitle: "Une seconde pour trouver la solution",
    playIntro:
      "Ce que j’aime dans le volley, c’est le jeu collectif, l’esprit d’équipe et cette seconde de réflexion où il faut trouver une solution.",
    playValues: [
      {
        id: "team-play",
        title: "Le jeu collectif",
        text: "Un point se gagne à six. Je joue pour que chaque action de l’équipe aille au bout.",
      },
      {
        id: "team-spirit",
        title: "L’esprit d’équipe",
        text: "Le groupe passe avant moi, dans les bons moments comme dans les plus difficiles.",
      },
      {
        id: "split-second",
        title: "La réflexion en une seconde",
        text: "Le jeu change, le ballon arrive. Je lis la situation, je choisis, je trouve la solution.",
      },
    ],
    availabilityIntro: "Je suis disponible immédiatement et ouverte aux projets de clubs à l’étranger.",
    contactIntro:
      "Vous cherchez une pointue ? Parlez-moi de votre club, de votre équipe et de votre projet.",
    cvSummary:
      "Pointue de 1,83 m, je joue en club depuis 2017, j’ai été finaliste du Championnat arabe U19 et de la Coupe d’Afrique avec l’équipe d’Algérie U21, et je parle quatre langues. Mes forces : le jeu collectif, l’esprit d’équipe et la réflexion pour trouver la solution en une seconde. Disponible immédiatement pour un club à l’étranger.",
    seoDescription:
      "Touma, pointue de 1,83 m, internationale algérienne U21, née en 2008. Disponible immédiatement pour un club de volley à l’étranger. Profil, parcours, CV et contact.",
  },
  en: {
    heroIntro:
      "I have one second to read the play and find the solution. A U21 Africa Cup runner-up with Algeria, I am available immediately for a club abroad.",
    profileIntro:
      "A 1.83 m opposite, born in 2008, in club volleyball since 2017, a U19 Arab Championship runner-up and an Africa Cup runner-up with the Algerian U21 team. And four languages to settle quickly into a new team.",
    playTitle: "One second to find the solution",
    playIntro:
      "What I love about volleyball is team play, team spirit and that split second of thinking when you have to find a solution.",
    playValues: [
      {
        id: "team-play",
        title: "Team play",
        text: "It takes six to win a point. I play so that every team action goes all the way.",
      },
      {
        id: "team-spirit",
        title: "Team spirit",
        text: "The group comes before me, in the good moments and in the hardest ones.",
      },
      {
        id: "split-second",
        title: "Split-second thinking",
        text: "The play changes, the ball arrives. I read the situation, I choose, I find the solution.",
      },
    ],
    availabilityIntro: "I am available immediately and open to projects with clubs abroad.",
    contactIntro:
      "Are you looking for an opposite? Tell me about your club, your team and your project.",
    cvSummary:
      "A 1.83 m opposite, I have played in clubs since 2017, I was a U19 Arab Championship runner-up and an Africa Cup runner-up with the Algerian U21 team, and I speak four languages. My strengths: team play, team spirit and the split-second thinking that finds the solution. Available immediately for a club abroad.",
    seoDescription:
      "Touma, 1.83 m opposite, Algerian U21 international, born in 2008. Available immediately for a volleyball club abroad. Profile, career, CV and contact.",
  },
};

export function getSeedContent(locale: Locale): SiteContent {
  const { nationality, languages, contractStatus, regions, nationalTeam, awards } = localized[locale];
  const { clubs, ...facts } = shared;
  const [current, ...earlier] = clubs;
  return {
    ...facts,
    player: { ...shared.player, nationality, languages },
    availability: { ...shared.availability, contractStatus, regions },
    media: { ...shared.media, gallery: [...shared.media.gallery] },
    career: [current, nationalTeam, ...earlier],
    awards: [...awards],
    references: [...shared.references],
    copy: copy[locale],
  };
}
