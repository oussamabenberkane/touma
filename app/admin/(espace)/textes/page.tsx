import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { CopyForm } from "@/components/admin/forms/copy-form";
import { getSection } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Textes du site" };

/** Waits for the session: nothing private can be shown in advance. */
export const instant = false;

export default async function Page() {
  const record = await getSection("copy");
  return (
    <>
      <h1>Textes du site</h1>
      <p className={styles.intro}>Chaque texte existe en français et en anglais. Quand tu changes l’un, pense à l’autre.</p>
      <CopyForm record={record} />
    </>
  );
}
