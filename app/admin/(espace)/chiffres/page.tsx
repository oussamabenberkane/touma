import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { StatsForm } from "@/components/admin/forms/stats-form";
import { getSection } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Chiffres de la saison" };

export default async function Page() {
  const record = await getSection("stats");
  return (
    <>
      <h1>Chiffres de la saison</h1>
      <p className={styles.intro}>Mets seulement des chiffres exacts : les clubs peuvent les vérifier. Une case vide affiche « à venir ».</p>
      <StatsForm record={record} />
    </>
  );
}
