import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { CareerForm } from "@/components/admin/forms/list-forms";
import { getSection } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Parcours" };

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
