import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { AvailabilityForm } from "@/components/admin/forms/availability-form";
import { getSection } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Disponibilité" };

/** Waits for the session: nothing private can be shown in advance. */
export const instant = false;

export default async function Page() {
  const record = await getSection("availability");
  return (
    <>
      <h1>Disponibilité</h1>
      <p className={styles.intro}>C’est souvent la première chose qu’un club regarde.</p>
      <AvailabilityForm record={record} />
    </>
  );
}
