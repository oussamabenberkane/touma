import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { AwardsForm } from "@/components/admin/forms/list-forms";
import { getSection } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Distinctions" };

/** Waits for the session: nothing private can be shown in advance. */
export const instant = false;

export default async function Page() {
  const record = await getSection("awards");
  return (
    <>
      <h1>Distinctions</h1>
      <p className={styles.intro}>Tes titres et récompenses, sous ton parcours.</p>
      <AwardsForm record={record} />
    </>
  );
}
