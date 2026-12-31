import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { CareerForm } from "@/components/admin/forms/list-forms";
import { getSection } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Parcours" };

/** Waits for the session: nothing private can be shown in advance. */
export const instant = false;

export default async function Page() {
  const record = await getSection("career");
  return (
    <>
      <h1>Parcours</h1>
      <p className={styles.intro}>Tes clubs et équipes, du plus récent au plus ancien.</p>
      <CareerForm record={record} />
    </>
  );
}
