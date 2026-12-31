/** The admin's pages, in the order of the home screen. */
export const parts = [
  { href: "/admin/messages", name: "Messages des clubs" },
  { href: "/admin/photos", name: "Photos et vidéos" },
  { href: "/admin/profil", name: "Profil" },
  { href: "/admin/chiffres", name: "Chiffres de la saison" },
  { href: "/admin/disponibilite", name: "Disponibilité" },
  { href: "/admin/parcours", name: "Parcours" },
  { href: "/admin/distinctions", name: "Distinctions" },
  { href: "/admin/entraineurs", name: "Avis des entraîneurs" },
  { href: "/admin/textes", name: "Textes du site" },
] as const;

export type PartHref = (typeof parts)[number]["href"];
