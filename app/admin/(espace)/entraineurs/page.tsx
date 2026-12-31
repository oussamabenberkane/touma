import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { ReferencesForm } from "@/components/admin/forms/list-forms";
import { getSection } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Avis des entraîneurs" };

/** Waits for the session: nothing private can be shown in advance. */
export const instant = false;

export default async function Page() {
  const record = await getSection("references");
  return (
    <>
      <h1>Avis des entraîneurs</h1>
      <p className={styles.intro}>Demande toujours l’accord de ton entraîneur avant de publier son nom et ses mots.</p>
      <ReferencesForm record={record} />
    </>
  );
}
